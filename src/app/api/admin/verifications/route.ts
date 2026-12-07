import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { unlockAchievementForGamer } from "@/lib/achievements";
import { canAccessAdmin, canRequestVerification, getRequestRole } from "@/lib/authRole";

export const dynamic = "force-dynamic";

// GET /api/admin/verifications - Fetch athlete/organizer verification queue items
export async function GET(req: Request) {
  try {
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
    const callerRole = getRequestRole(req);
    if (!canRequestVerification(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Sign in as a Gamer, Organizer, or Organization to request verification" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { gamerTag, realName, gameTitle, submittedProof } = body;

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
        submittedProof: String(submittedProof).trim(),
        submittedDate: new Date().toISOString().split("T")[0],
        // Status is ALWAYS forced to pending server-side regardless of payload
        status: "pending",
      },
    });

    return NextResponse.json({ success: true, request });
  } catch (error) {
    console.error("Failed to submit verification request:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/verifications - Approve or reject an athlete verification request (Admin only)
export async function PATCH(req: Request) {
  try {
    const callerRole = getRequestRole(req);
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

    // If approved, automatically mark the athlete as verified in their GamerProfile & unlock badge
    if (status === "approved") {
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

    return NextResponse.json({ success: true, verification });
  } catch (error) {
    console.error("Failed to update verification request:", error);
    return NextResponse.json(
      { success: false, error: "Database update failed" },
      { status: 500 }
    );
  }
}
