import prisma from "@/lib/prisma";
import {
  INITIAL_GAMERS,
  INITIAL_ORGANIZATIONS,
  INITIAL_TEAMS,
  INITIAL_TOURNAMENTS,
} from "@/data/mockData";
import { INITIAL_DISPUTES_SEED } from "@/data/mockEvidence";

let bootstrapPromise: Promise<void> | null = null;

/**
 * Idempotently populates an empty database (e.g., fresh Vercel Postgres on cold start)
 * and ensures Organizations table has initial records even on already-seeded SQLite DBs.
 */
export async function ensureDbSeeded(): Promise<void> {
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    try {
      const [userCount, orgCount, gamerCount, tournCount] = await Promise.all([
        prisma.user.count(),
        prisma.organization.count(),
        prisma.gamerProfile.count(),
        prisma.tournament.count(),
      ]);

      // 1. Ensure Demo Users exist on fresh DB
      if (userCount === 0) {
        const demoUsers = [
          {
            id: "user-viper",
            email: "yared.viper@ethora.et",
            passwordHash: "h_92a7e4b1",
            tag: "ViperX",
            name: "Yared Tadesse",
            role: "gamer",
            avatar: "/images/avatars/avatar-viper.jpg",
          },
          {
            id: "user-lioncity",
            email: "organizer@lioncity.et",
            passwordHash: "h_92a7e4b1",
            tag: "LionCityOps",
            name: "Amanuel Kebede",
            role: "organizer",
            avatar: "/images/avatars/avatar-lion.jpg",
          },
          {
            id: "user-riftadmin",
            email: "management@greatriftesports.com",
            passwordHash: "h_92a7e4b1",
            tag: "RiftAdmin",
            name: "Great Rift Syndicate Director",
            role: "organization",
            avatar: "/images/avatars/avatar-rift.jpg",
          },
          {
            id: "user-root",
            email: "security@ethora.et",
            passwordHash: "h_92a7e4b1",
            tag: "ETHORA_ROOT",
            name: "ETHORA System Lead",
            role: "admin",
            avatar: "/images/avatars/avatar-habesha.jpg",
          },
        ];

        for (const u of demoUsers) {
          await prisma.user.upsert({
            where: { email: u.email },
            update: {},
            create: u,
          });
        }
      }

      // 2. Ensure Organizations exist in DB
      if (orgCount === 0) {
        for (const org of INITIAL_ORGANIZATIONS) {
          await prisma.organization.upsert({
            where: { id: org.id },
            update: {},
            create: {
              id: org.id,
              name: org.name,
              tag: org.tag,
              logo: org.logo,
              banner: org.banner,
              bio: org.bio,
              headquarters: org.headquarters,
              regionId: "reg-aa",
              regionName: org.headquarters.includes("Mekelle")
                ? "Tigray"
                : org.headquarters.includes("Dire Dawa")
                ? "Dire Dawa"
                : "Addis Ababa",
              venueAddress: org.headquarters,
              contactEmail:
                org.id === "org-addis-esports"
                  ? "organizer@lioncity.et"
                  : org.id === "org-rift-gaming"
                  ? "management@greatriftesports.com"
                  : `${org.tag.toLowerCase()}@ethora.et`,
              foundedYear: org.foundedYear,
              verified: org.verified,
              hostedTournaments: org.hostedTournaments,
              trophiesWon: org.trophiesWon,
              openTryouts: Boolean(org.openTryouts),
              sponsoredTeams: JSON.stringify(org.sponsoredTeams || []),
              tryoutDetails: org.tryoutDetails
                ? JSON.stringify(org.tryoutDetails)
                : null,
            },
          });
        }
      }

      // 3. Ensure Gamers exist on fresh DB
      if (gamerCount === 0) {
        for (const g of INITIAL_GAMERS) {
          await prisma.gamerProfile.upsert({
            where: { id: g.id },
            update: {},
            create: {
              id: g.id,
              gamerTag: g.gamerTag,
              realName: g.realName,
              ethoraId: g.ethoraId,
              avatar: g.avatar,
              banner: g.banner || "/images/ethora-stadium-banner.jpg",
              bio: g.bio || "",
              rankTier: "Diamond",
              ratingPoints: g.ratingPoints,
              regionId: g.location.regionId,
              regionName: g.location.regionName,
              zoneId: g.location.zoneId,
              zoneName: g.location.zoneName,
              woredaId: g.location.woredaId,
              woredaName: g.location.woredaName,
              communityName: g.location.communityName,
              universityId: g.universityId || null,
              universityName: g.universityName || null,
              lookingForSquad: Boolean(g.lookingForSquad),
              preferredRoles: JSON.stringify(g.preferredRoles || []),
              matchesPlayed: g.stats.matchesPlayed,
              matchesWon: g.stats.matchesWon,
              winRate: g.stats.winRate,
              trustScore: g.trustScore ?? 100,
              fairPlayWarnings: g.fairPlayWarnings ?? 0,
              verified: g.verified,
              connectedGames: JSON.stringify(g.connectedGames || []),
              matchHistory: JSON.stringify(g.matchHistory || []),
              achievements: JSON.stringify(g.achievements || []),
            },
          });
        }
      }

      // 4. Ensure Tournaments & Teams exist on fresh DB
      if (tournCount === 0) {
        for (const t of INITIAL_TOURNAMENTS) {
          await prisma.tournament.upsert({
            where: { id: t.id },
            update: {},
            create: {
              id: t.id,
              slug: t.slug,
              title: t.title,
              description: t.description,
              gameId: t.gameId,
              gameName: t.gameName,
              bannerUrl: t.bannerUrl,
              organizerId: t.organizer?.id || "org-addis-esports",
              organizerTag: t.organizer?.tag || "LCE",
              organizerName: t.organizer?.name || "Lion City Esports",
              organizerLogo: t.organizer?.logo || "/images/avatars/avatar-lion.jpg",
              organizerVerified: t.organizer?.verified ?? true,
              prizePoolETB: t.prizePoolETB,
              prizePoolUSD: t.prizePoolUSD,
              format: t.format,
              status: t.status,
              leagueCategory: t.leagueCategory || "open",
              universityId: t.universityId || null,
              streamUrl: t.streamUrl || null,
              registrationDeadline: t.dates.registrationDeadline,
              startsAt: t.dates.startsAt,
              endsAt: t.dates.endsAt,
              venueType: t.venueType,
              regionName: t.location.regionName,
              venueName: t.location.venueName,
              address: t.location.address,
              entryFeeETB: t.entryFeeETB,
              maxParticipants: t.maxParticipants,
              registeredCount: t.registeredCount,
              rules: JSON.stringify(t.rules || []),
              schedule: JSON.stringify(t.schedule || []),
              brackets: JSON.stringify(t.brackets || []),
            },
          });
        }

        for (const tm of INITIAL_TEAMS) {
          await prisma.team.upsert({
            where: { id: tm.id },
            update: {},
            create: {
              id: tm.id,
              name: tm.name,
              tag: tm.tag,
              logo: tm.logo,
              gameId: tm.gameId || "game-valorant",
              gameName: tm.gameName || "Valorant",
              captainId: tm.captain.id,
              captainTag: tm.captain.tag,
              regionId: "reg-aa",
              regionName: tm.region || "Addis Ababa",
              recruitingOpen: tm.recruitingOpen ?? true,
              neededRoles: JSON.stringify(tm.neededRoles || []),
              joinRequests: JSON.stringify(tm.joinRequests || []),
              members: JSON.stringify(tm.members || []),
              stats: JSON.stringify(tm.stats || {}),
              verified: true,
            },
          });
        }
      }

      // 5. Ensure Fair Play Disputes exist and normalize legacy dead ethora.et links
      for (const d of INITIAL_DISPUTES_SEED) {
        const existing = await prisma.disputeReport.findUnique({ where: { id: d.id } });
        if (!existing) {
          await prisma.disputeReport.create({ data: d });
        } else if (existing.evidenceUrl && existing.evidenceUrl.includes("ethora.et/evidence")) {
          await prisma.disputeReport.update({
            where: { id: d.id },
            data: { evidenceUrl: `/evidence/${d.id}` },
          });
        }
      }
    } catch (err) {
      console.warn("[bootstrapDb] Non-fatal auto-seed check issue:", err);
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}
