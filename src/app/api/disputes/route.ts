import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { canAccessAdmin } from "@/lib/authRole";
import { getServerRole } from "@/lib/sessionAuth";
import { ensureDbSeeded } from "@/lib/bootstrapDb";

export const dynamic = "force-dynamic";

function normalizeEvidenceUrl(id: string, rawUrl?: string | null): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed || trimmed.includes("ethora.et/evidence")) {
    return `/evidence/${id}`;
  }
  return trimmed;
}

// GET /api/disputes - Fetch Fair Play & Match Dispute reports
export async function GET(req: Request) {
  try {
    await ensureDbSeeded();
    const { searchParams } = new URL(req.url);
    const tournamentId = searchParams.get("tournamentId");

    const rawDisputes = await prisma.disputeReport.findMany({
      where: tournamentId ? { tournamentId } : undefined,
      orderBy: { createdAt: "desc" },
    });

    const disputes = rawDisputes.map((d) => ({
      ...d,
      evidenceUrl: normalizeEvidenceUrl(d.id, d.evidenceUrl),
    }));

    return NextResponse.json({ success: true, disputes });
  } catch (error) {
    console.error("Failed to fetch disputes:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// POST /api/disputes - Submit a new Fair Play or Match Dispute report
export async function POST(req: Request) {
  try {
    await ensureDbSeeded();
    const callerRole = getServerRole(req);
    if (callerRole === "guest") {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Sign in to submit a Fair Play dispute" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      tournamentId,
      tournamentTitle,
      matchId,
      matchLabel,
      reporterId,
      reporterTag,
      accusedTag,
      reason,
      evidenceUrl,
      details,
    } = body;

    if (!tournamentId || !matchId || !reporterTag || !accusedTag || !reason) {
      return NextResponse.json(
        { success: false, error: "Missing required dispute fields" },
        { status: 400 }
      );
    }

    const disputeId = body.id || `disp-${Date.now()}`;
    const created = await prisma.disputeReport.create({
      data: {
        id: disputeId,
        tournamentId,
        tournamentTitle: tournamentTitle || "Sanctioned Tournament",
        matchId,
        matchLabel: matchLabel || matchId,
        reporterId: reporterId || "gamer-viper",
        reporterTag,
        accusedTag,
        reason,
        evidenceUrl: normalizeEvidenceUrl(disputeId, evidenceUrl),
        details: details || "",
        status: "open",
      },
    });

    return NextResponse.json({ success: true, dispute: created });
  } catch (error) {
    console.error("Failed to create dispute report:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// PATCH /api/disputes - Admin resolves a dispute (upheld / dismissed) and updates accused trustScore
export async function PATCH(req: Request) {
  try {
    const callerRole = getServerRole(req);
    if (!canAccessAdmin(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Administrator role required to resolve Fair Play disputes" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, status, resolutionNotes, trustPenalty = 15 } = body;

    if (!id || !["open", "upheld", "dismissed"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid dispute id or status" },
        { status: 400 }
      );
    }

    const updated = await prisma.disputeReport.update({
      where: { id },
      data: {
        status,
        resolutionNotes: resolutionNotes || (status === "upheld" ? "Penalty enforced by Fair Play Council" : "Dismissed after review"),
        resolvedBy: "ETHORA Fair Play Council",
      },
    });

    let updatedGamerTrustScore: number | null = null;
    if (status === "upheld" && updated.accusedTag) {
      const accused = await prisma.gamerProfile.findFirst({
        where: { gamerTag: updated.accusedTag },
      });
      if (accused) {
        const nextTrust = Math.max(10, (accused.trustScore ?? 100) - Number(trustPenalty));
        const updatedProfile = await prisma.gamerProfile.update({
          where: { id: accused.id },
          data: {
            trustScore: nextTrust,
            fairPlayWarnings: (accused.fairPlayWarnings ?? 0) + 1,
          },
        });
        updatedGamerTrustScore = updatedProfile.trustScore;
      }
    }

    return NextResponse.json({
      success: true,
      dispute: updated,
      accusedNewTrustScore: updatedGamerTrustScore,
    });
  } catch (error) {
    console.error("Failed to resolve dispute report:", error);
    return NextResponse.json(
      { success: false, error: "Database update failed" },
      { status: 500 }
    );
  }
}

