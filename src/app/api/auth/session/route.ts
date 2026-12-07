import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSignedSessionFromRequest } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const signed = getSignedSessionFromRequest(req);
  if (!signed) {
    return NextResponse.json({ success: true, authenticated: false, session: null });
  }

  let verified = Boolean(signed.verified);
  if (signed.role === "gamer" && signed.gamerId) {
    const gamer = await prisma.gamerProfile.findUnique({
      where: { id: signed.gamerId },
      select: { verified: true },
    });
    if (gamer) verified = gamer.verified;
  } else if ((signed.role === "organizer" || signed.role === "organization") && signed.organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: signed.organizationId },
      select: { verified: true },
    });
    if (org) verified = org.verified;
  } else if (signed.role === "admin") {
    verified = true;
  }

  return NextResponse.json({
    success: true,
    authenticated: true,
    session: { ...signed, verified },
  });
}
