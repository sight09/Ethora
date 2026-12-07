import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureDbSeeded } from "@/lib/bootstrapDb";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDbSeeded();

    const rows = await prisma.organization.findMany({
      orderBy: [{ verified: "desc" }, { createdAt: "desc" }],
    });

    const organizations = rows.map((o) => ({
      id: o.id,
      name: o.name,
      tag: o.tag,
      logo: o.logo,
      banner: o.banner || "/images/ethora-stadium-banner.jpg",
      headquarters: o.headquarters,
      regionName: o.regionName,
      venueAddress: o.venueAddress,
      contactEmail: o.contactEmail,
      contactPhone: o.contactPhone,
      foundedYear: o.foundedYear,
      verified: o.verified,
      bio: o.bio,
      sponsoredTeams: JSON.parse(o.sponsoredTeams || "[]"),
      hostedTournaments: o.hostedTournaments,
      trophiesWon: o.trophiesWon,
      openTryouts: o.openTryouts,
      tryoutDetails: o.tryoutDetails ? JSON.parse(o.tryoutDetails) : undefined,
    }));

    return NextResponse.json({ success: true, organizations });
  } catch (error) {
    console.error("Failed to fetch organizations:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}
