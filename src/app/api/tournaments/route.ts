import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { canManageTournaments } from "@/lib/authRole";
import { ensureDbSeeded } from "@/lib/bootstrapDb";
import { getServerRole, getSignedSessionFromRequest } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

// GET /api/tournaments - Fetch all tournaments from database
export async function GET() {
  try {
    await ensureDbSeeded();
    const tournaments = await prisma.tournament.findMany({
      include: {
        registrations: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const parsed = tournaments.map((t) => ({
      ...t,
      registrations: t.registrations || [],
      rules: JSON.parse(t.rules || "[]"),
      schedule: JSON.parse(t.schedule || "[]"),
      brackets: JSON.parse(t.brackets || "[]"),
      organizer: {
        id: t.organizerId || "org-addis-esports",
        tag: t.organizerTag,
        name: t.organizerName,
        logo: t.organizerLogo,
        verified: t.organizerVerified,
      },
      location: {
        regionName: t.regionName,
        venueName: t.venueName,
        address: t.address,
      },
      dates: {
        registrationDeadline: t.registrationDeadline,
        startsAt: t.startsAt,
        endsAt: t.endsAt,
      },
    }));

    return NextResponse.json({ success: true, tournaments: parsed });
  } catch (error) {
    console.error("Failed to fetch tournaments from SQLite:", error);
    return NextResponse.json({ success: false, error: "Database error" }, { status: 500 });
  }
}

// POST /api/tournaments - Create a new tournament (Verified Organizer/Organization or Admin)
export async function POST(req: Request) {
  try {
    await ensureDbSeeded();
    const callerRole = getServerRole(req);
    const signed = getSignedSessionFromRequest(req);
    if (!canManageTournaments(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Organizer, Organization, or Admin role required to create tournaments" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const requestedOrgId = signed?.organizationId || req.headers.get("x-ethora-id") || body.organizer?.id || "";
    const requestedOrgTag = signed?.tag || req.headers.get("x-ethora-tag") || body.organizer?.tag || "";

    let orgRecord = null;
    if (requestedOrgId || requestedOrgTag) {
      orgRecord = await prisma.organization.findFirst({
        where: {
          OR: [
            ...(requestedOrgId ? [{ id: requestedOrgId }] : []),
            ...(requestedOrgTag ? [{ tag: requestedOrgTag }] : []),
          ],
        },
      });
    }

    if (callerRole !== "admin" && (!orgRecord || !orgRecord.verified)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Verification Required: Your organization is pending Admin approval. Submit verification proof and wait for an ETHORA Admin to approve before hosting tournaments.",
        },
        { status: 403 }
      );
    }

    const id = body.id || `tournament-${Date.now()}`;
    const slug = body.slug || body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const finalOrgId = orgRecord?.id || body.organizer?.id || "org-addis-esports";

    const created = await prisma.tournament.create({
      data: {
        id,
        slug,
        title: body.title,
        description: body.description || "",
        gameId: body.gameId,
        gameName: body.gameName,
        bannerUrl: body.bannerUrl || "/images/ethora-stadium-banner.jpg",
        organizerId: finalOrgId,
        organizerTag: orgRecord?.tag || body.organizer?.tag || "LCE",
        organizerName: orgRecord?.name || body.organizer?.name || "Lion City Esports",
        organizerLogo: orgRecord?.logo || body.organizer?.logo || "/images/avatars/avatar-lion.jpg",
        organizerVerified: orgRecord ? orgRecord.verified : body.organizer?.verified ?? true,
        prizePoolETB: Number(body.prizePoolETB || 0),
        prizePoolUSD: Number(body.prizePoolUSD || 0),
        format: body.format || "Double Elimination",
        status: body.status || "registration_open",
        leagueCategory: body.leagueCategory || "open",
        universityId: body.universityId || null,
        streamUrl: body.streamUrl || null,
        registrationDeadline: body.dates?.registrationDeadline || body.registrationDeadline,
        startsAt: body.dates?.startsAt || body.startsAt,
        endsAt: body.dates?.endsAt || body.endsAt,
        venueType: body.venueType || "LAN / Arena",
        regionName: body.location?.regionName || body.regionName || "Addis Ababa",
        venueName: body.location?.venueName || body.venueName || "Millennium Hall Arena",
        address: body.location?.address || body.address || "Addis Ababa",
        entryFeeETB: Number(body.entryFeeETB || 0),
        maxParticipants: Number(body.maxParticipants || 16),
        registeredCount: 0,
        rules: JSON.stringify(body.rules || []),
        schedule: JSON.stringify(body.schedule || []),
        brackets: JSON.stringify(body.brackets || []),
      },
    });

    if (orgRecord) {
      await prisma.organization.update({
        where: { id: orgRecord.id },
        data: { hostedTournaments: { increment: 1 } },
      });
    }

    return NextResponse.json({ success: true, tournament: created });
  } catch (error) {
    console.error("Failed to create tournament in SQLite:", error);
    return NextResponse.json({ success: false, error: "Database create failed" }, { status: 500 });
  }
}
