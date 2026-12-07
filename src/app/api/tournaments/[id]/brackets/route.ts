import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { calculateEloDelta } from "@/lib/elo";

export const dynamic = "force-dynamic";

interface MatchParticipant {
  id: string;
  name?: string;
  tag?: string;
  score?: number;
  isWinner?: boolean;
  avatar?: string;
}

interface BracketItem {
  id: string;
  round?: number;
  matchNumber?: number;
  status?: string;
  participant1?: MatchParticipant;
  participant2?: MatchParticipant;
  roomCode?: string;
  roomPassword?: string;
  instructions?: string;
  readyParticipants?: string[];
  claimedScore1?: number;
  claimedScore2?: number;
  claimedByTag?: string;
  proofScreenshot?: string;
  confirmedByP1?: boolean;
  confirmedByP2?: boolean;
  proofVerified?: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  eloApplied?: boolean;
  eloDeltaApplied?: number;
  [key: string]: unknown;
}

interface ConnectedGameEntry {
  gameId?: string;
  gameName?: string;
  points?: number;
  [key: string]: unknown;
}

// GET /api/tournaments/[id]/brackets - Fetch live tournament bracket matches
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id: params.id },
      select: { id: true, brackets: true },
    });

    if (!tournament) {
      return NextResponse.json(
        { success: false, error: "Tournament not found" },
        { status: 404 }
      );
    }

    const brackets = JSON.parse(tournament.brackets || "[]");
    return NextResponse.json({ success: true, brackets });
  } catch (error) {
    console.error("Failed to fetch tournament brackets:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// PATCH /api/tournaments/[id]/brackets - Update tournament bracket tree, match proof, and verified Elo rankings
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const tournamentId = params.id;
    const body = await req.json();

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      return NextResponse.json(
        { success: false, error: "Tournament not found" },
        { status: 404 }
      );
    }

    const previousBrackets: BracketItem[] = JSON.parse(tournament.brackets || "[]");
    let finalBrackets: BracketItem[] = [];

    // Option A: Full bracket array provided directly
    if (Array.isArray(body.brackets)) {
      finalBrackets = body.brackets as BracketItem[];
    }
    // Option B: Match Room or Score update payload
    else if (body.matchId) {
      finalBrackets = previousBrackets.map((m) => {
        if (m.id === body.matchId) {
          if (body.matchRoomUpdates) {
            return {
              ...m,
              ...body.matchRoomUpdates,
            };
          }
          const p1Won = m.participant1?.id === body.winnerParticipantId;
          const p2Won = m.participant2?.id === body.winnerParticipantId;
          const proofVerified = Boolean(body.proofVerified ?? m.proofVerified);
          return {
            ...m,
            status: "completed",
            proofVerified,
            proofScreenshot: body.proofScreenshot ?? m.proofScreenshot,
            verifiedBy: proofVerified
              ? body.verifiedBy || m.verifiedBy || tournament.organizerName
              : m.verifiedBy,
            verifiedAt: proofVerified
              ? body.verifiedAt || m.verifiedAt || new Date().toISOString()
              : m.verifiedAt,
            participant1: {
              ...m.participant1,
              id: m.participant1?.id || "",
              score: Number(body.score1 ?? m.participant1?.score ?? 0),
              isWinner: p1Won,
            },
            participant2: {
              ...m.participant2,
              id: m.participant2?.id || "",
              score: Number(body.score2 ?? m.participant2?.score ?? 0),
              isWinner: p2Won,
            },
          };
        }
        return m;
      });
    } else {
      return NextResponse.json(
        { success: false, error: "Missing brackets or matchId in payload" },
        { status: 400 }
      );
    }

    // Only apply Elo ranking updates for matches that are completed + proofVerified AND have not yet had Elo applied
    let eloUpdateSummary: { matchId: string; deltaWinner: number; deltaLoser: number } | null = null;
    const todayStr = new Date().toISOString().slice(0, 10);

    for (let i = 0; i < finalBrackets.length; i++) {
      const m = finalBrackets[i];
      const prev = previousBrackets.find((p) => p.id === m.id);

      const isVerifiedCompletion =
        m.status === "completed" &&
        Boolean(m.proofVerified) &&
        !prev?.eloApplied &&
        !m.eloApplied &&
        m.participant1?.id &&
        m.participant2?.id &&
        !m.participant1.id.startsWith("tbd-") &&
        !m.participant2.id.startsWith("tbd-");

      if (!isVerifiedCompletion) continue;

      const p1Won = Boolean(m.participant1?.isWinner);
      const p2Won = Boolean(m.participant2?.isWinner);
      if (!p1Won && !p2Won) continue;

      const winnerPart = p1Won ? m.participant1! : m.participant2!;
      const loserPart = p1Won ? m.participant2! : m.participant1!;

      const [winnerProfile, loserProfile] = await Promise.all([
        prisma.gamerProfile.findUnique({ where: { id: winnerPart.id } }),
        prisma.gamerProfile.findUnique({ where: { id: loserPart.id } }),
      ]);

      const winnerRating = winnerProfile?.ratingPoints ?? 1400;
      const loserRating = loserProfile?.ratingPoints ?? 1400;
      const elo = calculateEloDelta(winnerRating, loserRating, {
        isGroupStage: (m.round || 1) === 1 && tournament.format === "Group Stage",
        opponentTag: loserProfile?.gamerTag || loserPart.name || loserPart.tag,
        winnerTag: winnerProfile?.gamerTag || winnerPart.name || winnerPart.tag,
      });

      const scoreDisplay = `${m.participant1?.score ?? 0} - ${m.participant2?.score ?? 0}`;

      if (winnerProfile) {
        const nextPlayed = (winnerProfile.matchesPlayed || 0) + 1;
        const nextWon = (winnerProfile.matchesWon || 0) + 1;
        const nextWr = Number(((nextWon / nextPlayed) * 100).toFixed(1));
        const hist = JSON.parse(winnerProfile.matchHistory || "[]");
        const games: ConnectedGameEntry[] = JSON.parse(winnerProfile.connectedGames || "[]");
        const updatedGames = games.map((cg) =>
          cg.gameId === tournament.gameId || cg.gameName === tournament.gameName
            ? { ...cg, points: (cg.points || 1200) + elo.deltaWinner }
            : cg
        );

        await prisma.gamerProfile.update({
          where: { id: winnerProfile.id },
          data: {
            ratingPoints: winnerProfile.ratingPoints + elo.deltaWinner,
            matchesPlayed: nextPlayed,
            matchesWon: nextWon,
            winRate: nextWr,
            connectedGames: JSON.stringify(updatedGames),
            matchHistory: JSON.stringify([
              {
                id: `mh-${m.id}-w-${Date.now()}`,
                tournamentName: tournament.title,
                gameName: tournament.gameName,
                date: todayStr,
                opponentName: loserProfile?.gamerTag || loserPart.name || "Opponent",
                opponentAvatar: loserProfile?.avatar || loserPart.avatar || "/images/avatars/avatar-apex.svg",
                score: scoreDisplay,
                result: "win",
                ratingChange: elo.deltaWinner,
                verified: true,
                explanation: elo.winnerReason,
              },
              ...hist,
            ]),
          },
        });
      }

      if (loserProfile) {
        const nextPlayed = (loserProfile.matchesPlayed || 0) + 1;
        const nextWon = loserProfile.matchesWon || 0;
        const nextWr = Number(((nextWon / nextPlayed) * 100).toFixed(1));
        const hist = JSON.parse(loserProfile.matchHistory || "[]");
        const games: ConnectedGameEntry[] = JSON.parse(loserProfile.connectedGames || "[]");
        const updatedGames = games.map((cg) =>
          cg.gameId === tournament.gameId || cg.gameName === tournament.gameName
            ? { ...cg, points: Math.max(400, (cg.points || 1200) + elo.deltaLoser) }
            : cg
        );

        await prisma.gamerProfile.update({
          where: { id: loserProfile.id },
          data: {
            ratingPoints: Math.max(400, loserProfile.ratingPoints + elo.deltaLoser),
            matchesPlayed: nextPlayed,
            winRate: nextWr,
            connectedGames: JSON.stringify(updatedGames),
            matchHistory: JSON.stringify([
              {
                id: `mh-${m.id}-l-${Date.now()}`,
                tournamentName: tournament.title,
                gameName: tournament.gameName,
                date: todayStr,
                opponentName: winnerProfile?.gamerTag || winnerPart.name || "Opponent",
                opponentAvatar: winnerProfile?.avatar || winnerPart.avatar || "/images/avatars/avatar-viper.jpg",
                score: scoreDisplay,
                result: "loss",
                ratingChange: elo.deltaLoser,
                verified: true,
                explanation: elo.loserReason,
              },
              ...hist,
            ]),
          },
        });
      }

      finalBrackets[i] = {
        ...m,
        eloApplied: true,
        eloDeltaApplied: elo.deltaWinner,
      };
      eloUpdateSummary = {
        matchId: m.id,
        deltaWinner: elo.deltaWinner,
        deltaLoser: elo.deltaLoser,
      };
    }

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        brackets: JSON.stringify(finalBrackets),
      },
    });

    return NextResponse.json({
      success: true,
      tournamentId: updated.id,
      brackets: finalBrackets,
      eloUpdate: eloUpdateSummary,
    });
  } catch (error) {
    console.error("Failed to update tournament brackets:", error);
    return NextResponse.json(
      { success: false, error: "Database update failed" },
      { status: 500 }
    );
  }
}
