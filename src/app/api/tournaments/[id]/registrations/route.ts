import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { canManageTournaments } from "@/lib/authRole";
import { getServerRole } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

// PATCH /api/tournaments/[id]/registrations - Approve, waitlist, reject, or verify payment for a tournament entry
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const callerRole = getServerRole(req);
    if (!canManageTournaments(callerRole)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Organizer, Organization, or Admin role required to review registrations" },
        { status: 403 }
      );
    }

    const tournamentId = params.id;
    const body = await req.json();
    const { registrationId, status, paymentStatus, checkInStatus } = body;

    if (!registrationId) {
      return NextResponse.json(
        { success: false, error: "Missing registrationId" },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (status && ["approved", "pending", "rejected", "waitlisted"].includes(status)) {
      updateData.status = status;
    }
    if (paymentStatus && ["free", "paid", "pending"].includes(paymentStatus)) {
      updateData.paymentStatus = paymentStatus;
      if (paymentStatus === "paid") {
        updateData.paidAt = new Date().toISOString();
      }
    }
    if (typeof checkInStatus === "boolean") {
      updateData.checkInStatus = checkInStatus;
    } else if (status === "approved") {
      updateData.checkInStatus = true;
    }

    const existing = await prisma.tournamentRegistration.findFirst({
      where: { id: registrationId, tournamentId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Registration not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.tournamentRegistration.update({
      where: { id: registrationId },
      data: updateData,
    });

    return NextResponse.json({ success: true, registration: updated });
  } catch (error) {
    console.error("Failed to update registration status in SQLite:", error);
    return NextResponse.json(
      { success: false, error: "Database update failed" },
      { status: 500 }
    );
  }
}

