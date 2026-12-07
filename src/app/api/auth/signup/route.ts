import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureDbSeeded } from "@/lib/bootstrapDb";
import { attachSessionCookies, hashPassword } from "@/lib/sessionAuth";
import { normalizeAvatarPath } from "@/lib/imageUpload";
import type { EthoraRole } from "@/lib/authRole";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureDbSeeded();

    const body = await req.json();
    const roleRaw = String(body.role || "gamer").toLowerCase();
    const role: EthoraRole =
      roleRaw === "organizer" || roleRaw === "organization" ? roleRaw : "gamer";

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const name = String(body.name || "").trim();
    const avatar = normalizeAvatarPath(body.avatar);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const todayStr = new Date().toISOString().split("T")[0];

    // =========================================================================
    // CASE 1: GAMER REGISTRATION (Unverified by default, real chosen location)
    // =========================================================================
    if (role === "gamer") {
      const gamerTag = String(body.tag || "").trim();
      if (!name || !gamerTag) {
        return NextResponse.json(
          { success: false, error: "Full name and Gamer Tag are required." },
          { status: 400 }
        );
      }

      const existingTag = await prisma.gamerProfile.findUnique({ where: { gamerTag } });
      if (existingTag) {
        return NextResponse.json(
          { success: false, error: `Gamer Tag "${gamerTag}" is already taken.` },
          { status: 409 }
        );
      }

      const regionId = String(body.regionId || "").trim();
      const regionName = String(body.regionName || "").trim();
      const zoneId = String(body.zoneId || "").trim();
      const zoneName = String(body.zoneName || "").trim();
      const woredaId = String(body.woredaId || "").trim();
      const woredaName = String(body.woredaName || "").trim();
      const communityName = String(body.communityName || "").trim();

      if (!regionId || !regionName || !zoneId || !zoneName) {
        return NextResponse.json(
          { success: false, error: "Please select your Ethiopian Region and Zone/City." },
          { status: 400 }
        );
      }

      const userId = `user-${Date.now()}`;
      const gamerId = `gamer-${Date.now()}`;
      const ethoraId = `ET-${Math.floor(1000 + Math.random() * 9000)}-${gamerTag
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 4) || "ETH"}`;

      const primaryGameId = String(body.primaryGameId || "").trim();
      const primaryGameName = String(body.primaryGameName || "").trim();
      const inGameName = String(body.inGameName || "").trim();
      const platform = (body.platform || "PC") as "PC" | "Mobile" | "Console";

      const connectedGames =
        primaryGameId && primaryGameName && inGameName
          ? [
              {
                gameId: primaryGameId,
                gameName: primaryGameName,
                inGameName,
                platform,
                platformId: `ID-${Math.floor(100000 + Math.random() * 900000)}`,
                rankTier: "Contender",
                points: 1000,
                verified: false,
                verifiedDate: "",
                stats: { winRate: "0%" },
              },
            ]
          : [];

      const achievements = [
        {
          id: `ach-init-${Date.now()}`,
          title: "Ethiopian Passport Issued",
          description: "Registered on ETHORA. Complete Admin verification to unlock Pro Competitor status.",
          icon: "ShieldCheck",
          tier: "bronze",
          category: "progression",
          unlockedAt: todayStr,
        },
      ];

      await prisma.user.create({
        data: {
          id: userId,
          email,
          passwordHash,
          tag: gamerTag,
          name,
          role: "gamer",
          avatar,
        },
      });

      const createdGamer = await prisma.gamerProfile.create({
        data: {
          id: gamerId,
          userId,
          gamerTag,
          realName: name,
          ethoraId,
          avatar,
          banner: "/images/ethora-stadium-banner.jpg",
          bio: `${gamerTag} competing from ${communityName || woredaName || regionName}. Pending verification.`,
          rankTier: "Contender",
          ratingPoints: 1000,
          regionId,
          regionName,
          zoneId,
          zoneName,
          woredaId: woredaId || zoneId,
          woredaName: woredaName || zoneName,
          communityName: communityName || `${zoneName} Gaming Hub`,
          universityId: body.universityId || null,
          universityName: body.universityName || null,
          lookingForSquad: Boolean(body.lookingForSquad),
          preferredRoles: JSON.stringify(body.preferredRoles || []),
          matchesPlayed: 0,
          matchesWon: 0,
          winRate: 0,
          trustScore: 100,
          fairPlayWarnings: 0,
          verified: false,
          connectedGames: JSON.stringify(connectedGames),
          matchHistory: JSON.stringify([]),
          achievements: JSON.stringify(achievements),
        },
      });

      const verificationProof = String(body.verificationProof || "").trim();
      let verificationRequest = null;
      if (verificationProof) {
        verificationRequest = await prisma.verificationRequest.create({
          data: {
            id: `ver-${Date.now()}`,
            gamerTag,
            realName: name,
            gameTitle: primaryGameName || "ETHORA Athlete Passport",
            accountType: "gamer",
            submittedProof: verificationProof,
            submittedDate: todayStr,
            status: "pending",
          },
        });
      }

      const totalGamers = await prisma.gamerProfile.count();
      const parsedGamer = {
        ...createdGamer,
        username: gamerTag.toLowerCase(),
        email,
        role: "gamer" as const,
        nationalRank: totalGamers,
        regionalRank: 1,
        communityRank: 1,
        location: {
          regionId: createdGamer.regionId,
          regionName: createdGamer.regionName,
          zoneId: createdGamer.zoneId,
          zoneName: createdGamer.zoneName,
          woredaId: createdGamer.woredaId,
          woredaName: createdGamer.woredaName,
          communityName: createdGamer.communityName || "",
        },
        stats: {
          tournamentsPlayed: 0,
          tournamentsWon: 0,
          matchesPlayed: 0,
          matchesWon: 0,
          winRate: 0,
          earningsETB: 0,
        },
        connectedGames,
        matchHistory: [],
        achievements,
        preferredRoles: body.preferredRoles || [],
      };

      const session = {
        userId,
        role: "gamer" as const,
        gamerId,
        name,
        tag: gamerTag,
        avatar,
        email,
        verified: false,
      };

      const res = NextResponse.json({
        success: true,
        session,
        gamer: parsedGamer,
        verificationRequest,
      });
      attachSessionCookies(res, session);
      return res;
    }

    // =========================================================================
    // CASE 2: ORGANIZER / ORGANIZATION REGISTRATION (Unverified until Admin approves)
    // =========================================================================
    const orgName = String(body.orgName || name || "").trim();
    const orgTagRaw = String(body.orgTag || body.tag || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const regionId = String(body.regionId || "").trim();
    const regionName = String(body.regionName || "").trim();
    const venueAddress = String(body.venueAddress || "").trim();
    const verificationProof = String(body.verificationProof || "").trim();

    if (!orgName || !orgTagRaw || !regionName || !venueAddress || !verificationProof) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Organizations/Organizers must provide Organization Name, Short Tag, Region, Venue Address, and Verification Proof.",
        },
        { status: 400 }
      );
    }

    const existingOrgTag = await prisma.organization.findUnique({ where: { tag: orgTagRaw } });
    if (existingOrgTag) {
      return NextResponse.json(
        { success: false, error: `Organization tag "${orgTagRaw}" is already registered.` },
        { status: 409 }
      );
    }

    const userId = `user-${Date.now()}`;
    const organizationId = `org-${Date.now()}`;
    const contactName = name || orgName;

    await prisma.user.create({
      data: {
        id: userId,
        email,
        passwordHash,
        tag: orgTagRaw,
        name: contactName,
        role,
        avatar,
      },
    });

    const createdOrg = await prisma.organization.create({
      data: {
        id: organizationId,
        userId,
        name: orgName,
        tag: orgTagRaw,
        logo: avatar,
        banner: "/images/ethora-stadium-banner.jpg",
        bio: String(body.bio || "").trim() || `${orgName} — Ethiopian esports organizer based in ${regionName}.`,
        headquarters: `${venueAddress}, ${regionName}`,
        regionId: regionId || "reg-aa",
        regionName,
        venueAddress,
        contactEmail: email,
        contactPhone: String(body.contactPhone || "").trim(),
        verificationProof,
        foundedYear: new Date().getFullYear(),
        verified: false,
        hostedTournaments: 0,
        trophiesWon: 0,
        openTryouts: false,
        sponsoredTeams: "[]",
      },
    });

    const verificationRequest = await prisma.verificationRequest.create({
      data: {
        id: `ver-${Date.now()}`,
        gamerTag: orgTagRaw,
        realName: orgName,
        gameTitle: role === "organization" ? "Esports Organization" : "Tournament Organizer",
        accountType: role,
        organizationId,
        submittedProof: `${verificationProof}${body.contactPhone ? ` • Contact: ${body.contactPhone}` : ""}`,
        submittedDate: todayStr,
        status: "pending",
      },
    });

    const parsedOrg = {
      id: createdOrg.id,
      name: createdOrg.name,
      tag: createdOrg.tag,
      logo: createdOrg.logo,
      banner: createdOrg.banner || "/images/ethora-stadium-banner.jpg",
      headquarters: createdOrg.headquarters,
      foundedYear: createdOrg.foundedYear,
      verified: false,
      bio: createdOrg.bio,
      sponsoredTeams: [],
      hostedTournaments: 0,
      trophiesWon: 0,
      openTryouts: false,
    };

    const session = {
      userId,
      role,
      organizationId,
      name: orgName,
      tag: orgTagRaw,
      avatar,
      email,
      verified: false,
    };

    const res = NextResponse.json({
      success: true,
      session,
      organization: parsedOrg,
      verificationRequest,
    });
    attachSessionCookies(res, session);
    return res;
  } catch (error) {
    console.error("Failed to complete registration:", error);
    return NextResponse.json(
      { success: false, error: "Registration failed due to a server error." },
      { status: 500 }
    );
  }
}
