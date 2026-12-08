import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { unlockAchievementForGamer } from "@/lib/achievements";
import { canCompeteAsGamer } from "@/lib/authRole";
import { getServerRole, getSignedSessionFromRequest } from "@/lib/sessionAuth";
import { ensureDbSeeded } from "@/lib/bootstrapDb";

export const dynamic = "force-dynamic";

// POST /api/tournaments/[id]/register - Record paid/free registration in SQLite
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await ensureDbSeeded();
    const role = getServerRole(req);
    const signedSession = getSignedSessionFromRequest(req);
    if (!canCompeteAsGamer(role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Gamer account required to register for tournaments" },
        { status: 403 }
      );
    }

    const tournamentId = params.id;
    const body = await req.json();

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });
    if (!tournament) {
      return NextResponse.json(
        { success: false, error: "Tournament not found in database. Please refresh and try again." },
        { status: 404 }
      );
    }

    // Resolve valid GamerProfile foreign key safely
    const requestedGamerId = signedSession?.gamerId || body.gamerId || "";
    const requestedTag = signedSession?.tag || body.gamerTag || "";
    const gamerRecord = await prisma.gamerProfile.findFirst({
      where: {
        OR: [
          ...(requestedGamerId ? [{ id: requestedGamerId }] : []),
          ...(requestedTag ? [{ gamerTag: requestedTag }] : []),
        ],
      },
    });
    if (!gamerRecord) {
      return NextResponse.json(
        { success: false, error: "Gamer profile not found in database. Please sign in again." },
        { status: 404 }
      );
    }

    const gamerId = gamerRecord.id;
    const existingReg = await prisma.tournamentRegistration.findFirst({
      where: { tournamentId, gamerId },
    });
    if (existingReg) {
      return NextResponse.json(
        { success: false, error: "You have already registered for this tournament." },
        { status: 409 }
      );
    }

    const regId = body.id || `reg-${Date.now()}`;
    const isPaid = body.paymentStatus === "paid";
    const amountETB = Number(body.amountETB ?? tournament.entryFeeETB ?? 0);
    const paymentMethod = body.paymentMethod || (isPaid ? "Telebirr (Mock API)" : "Free Entry");
    const transactionRef =
      body.transactionRef ||
      `${isPaid ? "TLB-ETH" : "ET-FREE"}-${Math.floor(100000 + Math.random() * 900000)}`;

    const registration = await prisma.tournamentRegistration.create({
      data: {
        id: regId,
        tournamentId,
        gamerId,
        gamerTag: gamerRecord.gamerTag,
        realName: gamerRecord.realName,
        avatar: gamerRecord.avatar || "/images/avatars/avatar-viper.jpg",
        ethoraId: gamerRecord.ethoraId,
        inGameName: String(body.inGameName || gamerRecord.gamerTag).trim(),
        rankTier: body.rankTier || gamerRecord.rankTier || "Diamond",
        location: body.location || `${gamerRecord.woredaName}, ${gamerRecord.regionName}`,
        registeredAt: new Date().toISOString().split("T")[0],
        // Registration ALWAYS starts pending Admin/Organizer approval so Admin reviews payment first
        status: "pending",
        checkInStatus: false,
        paymentStatus: isPaid ? "paid" : "free",
        paymentMethod,
        transactionRef,
        amountETB,
        paidAt: isPaid ? new Date().toISOString() : null,
      },
    });

    // Increment registered count
    const updatedTourn = await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        registeredCount: {
          increment: 1,
        },
      },
    });

    // Notify Admin (and Organizer) immediately when payment or registration is submitted
    try {
      await prisma.notification.create({
        data: {
          id: `notif-adm-${Date.now()}`,
          userId: "admin",
          title: isPaid
            ? `Payment Received: ETB ${amountETB} (${paymentMethod})`
            : `New Entry Request: ${body.gamerTag || "Gamer"}`,
          message: isPaid
            ? `${body.gamerTag || "Gamer"} sent ETB ${amountETB} via ${paymentMethod} (Ref: ${transactionRef}) for "${updatedTourn.title}". Review & approve registration in Admin Console.`
            : `${body.gamerTag || "Gamer"} registered for "${updatedTourn.title}". Review & approve in Admin Console.`,
          type: isPaid ? "payment" : "tournament",
          read: false,
        },
      });
    } catch (notifErr) {
      console.warn("Could not persist admin payment notification:", notifErr);
    }

    // Auto-unlock achievement badges
    await unlockAchievementForGamer(gamerId, "first_tournament");
    if (updatedTourn.leagueCategory === "university") {
      await unlockAchievementForGamer(gamerId, "campus_competitor");
    }

    return NextResponse.json({ success: true, registration });
  } catch (error) {
    console.error("Failed to register in SQLite:", error);
    return NextResponse.json({ success: false, error: "Database error" }, { status: 500 });
  }
}
