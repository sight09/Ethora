import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { unlockAchievementForGamer } from "@/lib/achievements";
import { canAccessAdmin, canRequestVerification } from "@/lib/authRole";
import { ensureDbSeeded } from "@/lib/bootstrapDb";
import { getServerRole, getSignedSessionFromRequest } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

// GET /api/admin/verifications - Fetch athlete/organizer verification queue items
export async function GET(req: Request) {
  try {
    await ensureDbSeeded();
    const { searchParams } = new URL(req.url);
    const tag = searchParams.get("tag")?.trim();

    const queue = await prisma.verificationRequest.findMany({
      where: tag ? { gamerTag: tag } : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ success: true, queue });
  } catch (error) {
    console.error("Failed to fetch verification queue:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// POST /api/admin/verifications - Submit a verification request (Gamers, Organizers, Organizations only)
export async function POST(req: Request) {
  try {
    const callerRole = getServerRole(req);
    const signedSession = getSignedSessionFromRequest(req);
    if (!canRequestVerification(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Sign in as a Gamer, Organizer, or Organization to request verification" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { gamerTag, realName, gameTitle, submittedProof } = body;
    const accountType =
      body.accountType === "organizer" || body.accountType === "organization"
        ? body.accountType
        : callerRole === "organizer" || callerRole === "organization"
        ? callerRole
        : "gamer";
    const organizationId =
      body.organizationId || signedSession?.organizationId || null;

    if (!gamerTag || !realName || !gameTitle || !submittedProof) {
      return NextResponse.json(
        { success: false, error: "Missing required verification fields" },
        { status: 400 }
      );
    }

    const request = await prisma.verificationRequest.create({
      data: {
        id: `ver-${Date.now()}`,
        gamerTag: String(gamerTag).trim(),
        realName: String(realName).trim(),
        gameTitle: String(gameTitle).trim(),
        accountType,
        organizationId,
        submittedProof: String(submittedProof).trim(),
        submittedDate: new Date().toISOString().split("T")[0],
        // Status is ALWAYS forced to pending server-side regardless of payload
        status: "pending",
      },
    });

    return NextResponse.json({ success: true, request, verification: request });
  } catch (error) {
    console.error("Failed to submit verification request:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/verifications - Approve or reject an athlete/organizer verification request (Admin only)
export async function PATCH(req: Request) {
  try {
    const callerRole = getServerRole(req);
    if (!canAccessAdmin(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Administrator role required to approve or reject verifications" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, status } = body;

    if (!id || !["approved", "rejected", "pending"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid verification id or status" },
        { status: 400 }
      );
    }

    const verification = await prisma.verificationRequest.update({
      where: { id },
      data: {
        status,
        reviewedAt: new Date(),
        reviewedBy: "ETHORA Root Admin",
      },
    });

    // If approved, mark matching GamerProfile or Organization as verified
    if (status === "approved") {
      if (
        verification.accountType === "organizer" ||
        verification.accountType === "organization" ||
        verification.organizationId
      ) {
        try {
          const matchedOrg = await prisma.organization.findFirst({
            where: {
              OR: [
                ...(verification.organizationId ? [{ id: verification.organizationId }] : []),
                { tag: verification.gamerTag },
                { name: verification.realName },
              ],
            },
          });
          if (matchedOrg) {
            await prisma.organization.update({
              where: { id: matchedOrg.id },
              data: { verified: true },
            });
            await prisma.tournament.updateMany({
              where: { organizerId: matchedOrg.id },
              data: { organizerVerified: true },
            });
          }
        } catch (err) {
          console.warn("Could not find matching Organization to mark verified:", err);
        }
      } else {
        try {
          const matched = await prisma.gamerProfile.findFirst({
            where: {
              OR: [
                { gamerTag: verification.gamerTag },
                { realName: verification.realName },
              ],
            },
          });
          if (matched) {
            await prisma.gamerProfile.update({
              where: { id: matched.id },
              data: { verified: true },
            });
            await unlockAchievementForGamer(matched.id, "verified_pro");
          }
        } catch (err) {
          console.warn("Could not find matching GamerProfile to mark verified:", err);
        }
      }
    }

    return NextResponse.json({ success: true, verification });
  } catch (error) {
    console.error("Failed to update verification request:", error);
    return NextResponse.json(
      { success: false, error: "Database update failed" },
      { status: 500 }
    );
  }
}
