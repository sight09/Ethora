import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { unlockAchievementForGamer } from "@/lib/achievements";
import { canCompeteAsGamer, canManageTournaments } from "@/lib/authRole";
import { getServerCallerId, getServerRole } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

// GET /api/teams - List all competitive teams from SQLite
export async function GET() {
  try {
    const teams = await prisma.team.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    const parsed = teams.map((tm) => ({
      ...tm,
      gameId: tm.gameId || "game-valorant",
      gameName: tm.gameName || "Valorant",
      region: tm.regionName || "Addis Ababa",
      universityId: tm.universityId || undefined,
      universityName: tm.universityName || undefined,
      recruitingOpen: tm.recruitingOpen ?? true,
      neededRoles: JSON.parse(tm.neededRoles || "[]"),
      joinRequests: JSON.parse(tm.joinRequests || "[]"),
      captain: {
        id: tm.captainId,
        tag: tm.captainTag,
        avatar: "/images/avatars/avatar-lion.svg",
      },
      members: JSON.parse(tm.members || "[]"),
      stats: JSON.parse(tm.stats || "{}"),
    }));

    return NextResponse.json({ success: true, teams: parsed });
  } catch (error) {
    console.error("Failed to fetch teams from SQLite:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// POST /api/teams - Create a new team in SQLite
export async function POST(req: Request) {
  try {
    const callerRole = getServerRole(req);
    if (callerRole === "guest") {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Sign in to create a team" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const id = body.id || `team-${Date.now()}`;
    const cleanTag = (body.tag || body.name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const captainId = body.captain?.id || body.captainId || "gamer-viper";

    const created = await prisma.team.create({
      data: {
        id,
        name: body.name,
        tag: cleanTag,
        logo: body.logo || "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=150&auto=format&fit=crop",
        banner: body.banner || "/images/ethora-stadium-banner.jpg",
        gameId: body.gameId || "game-valorant",
        gameName: body.gameName || "Valorant",
        captainId,
        captainTag: body.captain?.tag || body.captainTag || "ViperX",
        regionId: body.regionId || "reg-aa",
        regionName: body.region || body.regionName || "Addis Ababa",
        universityId: body.universityId || null,
        universityName: body.universityName || null,
        recruitingOpen: body.recruitingOpen ?? true,
        neededRoles: typeof body.neededRoles === "string" ? body.neededRoles : JSON.stringify(body.neededRoles || ["Duelist", "Controller"]),
        joinRequests: JSON.stringify(body.joinRequests || []),
        members: typeof body.members === "string" ? body.members : JSON.stringify(body.members || [
          {
            id: captainId,
            tag: body.captain?.tag || "ViperX",
            role: "Captain / IGL",
            avatar: body.captain?.avatar || "/images/avatars/avatar-viper.svg",
          },
        ]),
        stats: typeof body.stats === "string" ? body.stats : JSON.stringify(body.stats || {
          tournamentsWon: 0,
          matchesPlayed: 0,
          wins: 0,
          losses: 0,
          winRate: 0,
        }),
        verified: true,
      },
    });

    await unlockAchievementForGamer(captainId, "squad_founder");

    return NextResponse.json({ success: true, team: created });
  } catch (error) {
    console.error("Failed to create team in SQLite:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create team in database" },
      { status: 500 }
    );
  }
}

interface TeamJoinReq {
  id: string;
  gamerId: string;
  gamerTag: string;
  realName: string;
  avatar: string;
  role: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface TeamMemberItem {
  id?: string;
  gamerId?: string;
  tag: string;
  role: string;
  avatar?: string;
  joinedDate?: string;
}

// PATCH /api/teams - Handle Squad Finder join requests, captain approvals, or recruiting toggles
export async function PATCH(req: Request) {
  try {
    const callerRole = getServerRole(req);
    if (callerRole === "guest") {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Sign in to modify team rosters" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { teamId, action } = body;

    if (!teamId) {
      return NextResponse.json({ success: false, error: "Missing teamId" }, { status: 400 });
    }

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) {
      return NextResponse.json({ success: false, error: "Team not found" }, { status: 404 });
    }

    const currentRequests: TeamJoinReq[] = JSON.parse(team.joinRequests || "[]");
    const currentMembers: TeamMemberItem[] = JSON.parse(team.members || "[]");

    if (action === "request_join") {
      if (!canCompeteAsGamer(callerRole)) {
        return NextResponse.json(
          { success: false, error: "Forbidden: Only competing Gamers can apply to join a team" },
          { status: 403 }
        );
      }
      const reqItem: TeamJoinReq = {
        id: body.requestId || `jr-${Date.now()}`,
        gamerId: body.gamerId,
        gamerTag: body.gamerTag,
        realName: body.realName || body.gamerTag,
        avatar: body.avatar || "/images/avatars/avatar-viper.svg",
        role: body.role || "Flex",
        message: body.message || "Looking to join your competitive roster!",
        status: "pending",
        createdAt: new Date().toISOString().split("T")[0],
      };
      const filtered = currentRequests.filter((r) => r.gamerId !== body.gamerId || r.status !== "pending");
      const updated = await prisma.team.update({
        where: { id: teamId },
        data: { joinRequests: JSON.stringify([reqItem, ...filtered]) },
      });
      return NextResponse.json({ success: true, team: updated });
    }

    if (action === "respond_request") {
      const callerId = getServerCallerId(req);
      const isCaptainOrManager = callerId === team.captainId || canManageTournaments(callerRole);
      if (!isCaptainOrManager) {
        return NextResponse.json(
          { success: false, error: "Forbidden: Only the team captain or tournament manager can respond to applications" },
          { status: 403 }
        );
      }
      const { requestId, status } = body;
      let approvedApplicant: TeamJoinReq | null = null;
      const nextRequests = currentRequests.map((r) => {
        if (r.id === requestId) {
          if (status === "approved") approvedApplicant = r;
          return { ...r, status };
        }
        return r;
      });

      const nextMembers = [...currentMembers];
      if (approvedApplicant) {
        const applicant = approvedApplicant as TeamJoinReq;
        const alreadyIn = nextMembers.some(
          (m) => m.id === applicant.gamerId || m.gamerId === applicant.gamerId
        );
        if (!alreadyIn) {
          nextMembers.push({
            id: applicant.gamerId,
            gamerId: applicant.gamerId,
            tag: applicant.gamerTag,
            role: applicant.role,
            avatar: applicant.avatar,
            joinedDate: new Date().toISOString().split("T")[0],
          });
        }
      }

      const updated = await prisma.team.update({
        where: { id: teamId },
        data: {
          joinRequests: JSON.stringify(nextRequests),
          members: JSON.stringify(nextMembers),
        },
      });
      return NextResponse.json({ success: true, team: updated });
    }

    if (action === "toggle_recruiting") {
      const callerId = getServerCallerId(req);
      const isCaptainOrManager = callerId === team.captainId || canManageTournaments(callerRole);
      if (!isCaptainOrManager) {
        return NextResponse.json(
          { success: false, error: "Forbidden: Only the team captain or tournament manager can change recruiting settings" },
          { status: 403 }
        );
      }
      const updated = await prisma.team.update({
        where: { id: teamId },
        data: {
          recruitingOpen: typeof body.recruitingOpen === "boolean" ? body.recruitingOpen : !team.recruitingOpen,
          neededRoles: body.neededRoles ? JSON.stringify(body.neededRoles) : team.neededRoles,
        },
      });
      return NextResponse.json({ success: true, team: updated });
    }

    return NextResponse.json({ success: false, error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    console.error("Failed to update team recruitment:", error);
    return NextResponse.json({ success: false, error: "Database update failed" }, { status: 500 });
  }
}
