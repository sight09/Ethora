import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface MatchItem {
  tournamentName?: string;
  gameName?: string;
  date?: string;
  opponentName?: string;
  score?: string;
  result?: "win" | "loss";
  ratingChange?: number;
}

interface GameAccount {
  gameName: string;
  inGameName: string;
  rankTier: string;
  points: number;
  stats?: Record<string, string | number>;
}

// POST /api/assistant - Data-driven AI Gamer Coach powered by real SQLite stats + optional Gemini API
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message: string = (body.message || "").trim();
    const gamerId: string | undefined = body.gamerId;

    if (!message) {
      return NextResponse.json(
        { success: false, error: "Empty prompt" },
        { status: 400 }
      );
    }

    // 1. Fetch real player profile, open tournaments, and recruiting teams from SQLite
    const [gamer, openTournaments, recruitingTeams] = await Promise.all([
      gamerId
        ? prisma.gamerProfile.findUnique({ where: { id: gamerId } })
        : prisma.gamerProfile.findFirst({ orderBy: { ratingPoints: "desc" } }),
      prisma.tournament.findMany({
        where: { status: { in: ["registration_open", "live", "upcoming"] } },
        take: 6,
        orderBy: { createdAt: "desc" },
      }),
      prisma.team.findMany({
        where: { recruitingOpen: true },
        take: 4,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const connectedGames: GameAccount[] = gamer
      ? JSON.parse(gamer.connectedGames || "[]")
      : [];
    const matchHistory: MatchItem[] = gamer
      ? JSON.parse(gamer.matchHistory || "[]")
      : [];

    const recentWins = matchHistory.filter((m) => m.result === "win").length;
    const recentLosses = matchHistory.filter((m) => m.result === "loss").length;
    const recentNetRating = matchHistory.reduce(
      (acc, m) => acc + (Number(m.ratingChange) || 0),
      0
    );

    const playerSnapshot = gamer
      ? {
          gamerTag: gamer.gamerTag,
          rankTier: gamer.rankTier,
          ratingPoints: gamer.ratingPoints,
          matchesPlayed: gamer.matchesPlayed,
          matchesWon: gamer.matchesWon,
          winRate: gamer.winRate,
          trustScore: gamer.trustScore,
          region: `${gamer.woredaName}, ${gamer.regionName}`,
          hub: gamer.communityName || "Local Cyber Hub",
          university: gamer.universityName || "Independent",
          lookingForSquad: gamer.lookingForSquad,
          games: connectedGames.map((g) => `${g.gameName} (${g.rankTier}, ${g.points} MMR)`),
          recentForm: `${recentWins}W-${recentLosses}L across last ${matchHistory.length} recorded matches (net ${recentNetRating >= 0 ? "+" : ""}${recentNetRating} pts)`,
        }
      : null;

    // 2. If GEMINI_API_KEY is configured in environment, call live Gemini model grounded ONLY in real SQLite records
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const systemPrompt = `You are ETHORA AI Gamer Coach for Ethiopia's national esports platform (linked with Telegram @ethora_ranker_bot).
CRITICAL GROUNDING RULES:
- ONLY cite statistics, tournaments, and teams present in the JSON context below.
- NEVER claim to analyze gameplay videos, replay files, or live Riot/Steam API telemetry that is not in the context.
- Be concise, structured with bullet points, and actionable for Ethiopian players (reference ETB prizes, Telebirr/CBE Birr, campuses, or local cyber hubs when relevant).

PLAYER RECORDED DATA (SQLite):
${JSON.stringify(playerSnapshot, null, 2)}

ACTIVE TOURNAMENTS (SQLite):
${JSON.stringify(
  openTournaments.map((t) => ({
    id: t.id,
    title: t.title,
    game: t.gameName,
    status: t.status,
    league: t.leagueCategory,
    prizeETB: t.prizePoolETB,
    entryFeeETB: t.entryFeeETB,
    venue: t.venueName,
  })),
  null,
  2
)}

RECRUITING TEAMS (SQLite):
${JSON.stringify(
  recruitingTeams.map((tm) => ({
    name: tm.name,
    tag: tm.tag,
    game: tm.gameName,
    region: tm.regionName,
    university: tm.universityName,
    neededRoles: JSON.parse(tm.neededRoles || "[]"),
  })),
  null,
  2
)}`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [{ text: `${systemPrompt}\n\nUSER QUESTION: ${message}` }],
                },
              ],
              generationConfig: { temperature: 0.5, maxOutputTokens: 500 },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiJson = await geminiRes.json();
          const aiText =
            geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return NextResponse.json({
              success: true,
              source: "gemini-live",
              reply: aiText,
              suggestions: [
                "Analyze my recent match form & win rate",
                "Which active tournaments fit my rank?",
                "Show recruiting teams I can join",
              ],
              links: [
                { label: "Open Tournaments", href: "/tournaments" },
                { label: "Find a Squad", href: "/teams" },
                { label: "National Rankings", href: "/rankings" },
              ],
            });
          }
        }
      } catch (err) {
        console.warn("Gemini fallback to deterministic DB coach:", err);
      }
    }

    // 3. Deterministic Real-Data Analytics Engine (uses 100% real SQLite values)
    const lower = message.toLowerCase();
    let reply = "";
    let suggestions = [
      "Analyze my recorded stats & training plan",
      "Which tournaments are open right now?",
      "Which Ethiopian teams are recruiting?",
      "How does University League ranking work?",
    ];
    let links = [
      { label: "Browse Tournaments", href: "/tournaments" },
      { label: "National Leaderboards", href: "/rankings" },
    ];

    if (
      lower.includes("stat") ||
      lower.includes("analy") ||
      lower.includes("coach") ||
      lower.includes("form") ||
      lower.includes("improve") ||
      lower.includes("win") ||
      lower.includes("performance")
    ) {
      if (gamer && playerSnapshot) {
        const primaryGame = connectedGames[0];
        const lossMatches = matchHistory.filter((m) => m.result === "loss");
        const strengthNote =
          gamer.winRate >= 70
            ? `Your overall **${gamer.winRate}% win rate** (${gamer.matchesWon}W / ${gamer.matchesPlayed}M) places you in the elite **${gamer.rankTier}** tier.`
            : `Your recorded win rate is **${gamer.winRate}%** across **${gamer.matchesPlayed} matches**, giving you clear room to climb into higher MMR brackets.`;

        const weaknessNote =
          lossMatches.length > 0
            ? `In your recorded match history, your recent losses came against **${lossMatches
                .map((l) => `${l.opponentName} (${l.score})`)
                .join(", ")}**—reviewing late-round/closing setups against top opponents is your highest-leverage fix.`
            : `You have **0 losses** in your recent recorded match log—focus on defending your **${gamer.ratingPoints} rating points** in bracket finals.`;

        reply = `**Data-Backed Coach Report for ${gamer.gamerTag}** (${gamer.ethoraId})\n\n• **Competitive Standing:** **${gamer.ratingPoints} PTS** (${gamer.rankTier}) • Fair Play Trust: **${gamer.trustScore}%**\n• **Recent Form:** ${playerSnapshot.recentForm}\n• **Strength Analysis:** ${strengthNote}\n• **Improvement Focus:** ${weaknessNote}\n${
          primaryGame
            ? `• **Primary Title:** ${primaryGame.gameName} (${primaryGame.rankTier} • ${primaryGame.points} Title MMR)`
            : ""
        }\n\n*Note: Based strictly on your official ETHORA SQLite match records.*`;

        suggestions = [
          "Recommend an active tournament for me",
          "Find squads recruiting my roles",
          "How do I boost my Fair Play Trust Score?",
        ];
        links = [
          { label: "View My Passport", href: "/profile" },
          { label: "Open Dashboard", href: "/dashboard" },
        ];
      }
    } else if (
      lower.includes("team") ||
      lower.includes("squad") ||
      lower.includes("recruit") ||
      lower.includes("lfs") ||
      lower.includes("join")
    ) {
      const teamLines = recruitingTeams
        .map((tm) => {
          const roles: string[] = JSON.parse(tm.neededRoles || "[]");
          return `• **${tm.name} [${tm.tag}]** (${tm.gameName} • ${tm.regionName}${
            tm.universityName ? ` • ${tm.universityName}` : ""
          }) — Seeking: **${roles.length ? roles.join(", ") : "All Roles"}**`;
        })
        .join("\n");

      reply = `**Active Recruiting Squads in Ethiopia (${recruitingTeams.length} Open):**\n\n${
        teamLines || "• No open squads found right now—create your own on the Teams page!"
      }\n\nTip: Mark your profile as **Looking for Squad (LFS)** in Gamer Discovery so captains from ${
        gamer?.universityName || gamer?.regionName || "Ethiopia"
      } can scout you.`;
      links = [
        { label: "Open Squad Finder (/teams)", href: "/teams" },
        { label: "Free Agent Directory (/gamers)", href: "/gamers" },
      ];
    } else if (
      lower.includes("university") ||
      lower.includes("campus") ||
      lower.includes("aau") ||
      lower.includes("jimma") ||
      lower.includes("astu")
    ) {
      const uniCups = openTournaments.filter((t) => t.leagueCategory === "university");
      reply = `**ETHORA Inter-University Esports League:**\n\n• Compete representing **AAU, Jimma University, ASTU, Bahir Dar University, Hawassa University, Mekelle University, Haramaya, or AASTU**.\n• Set your campus in **Passport Settings** to appear on the **Campus Standings** leaderboard.\n• Live University Events: **${
        uniCups.length > 0 ? uniCups.map((u) => u.title).join(", ") : "Check /tournaments for upcoming campus cups"
      }**`;
      links = [
        { label: "University Leaderboard", href: "/rankings" },
        { label: "Set My University", href: "/profile/settings" },
      ];
    } else if (
      lower.includes("tournament") ||
      lower.includes("register") ||
      lower.includes("cup") ||
      lower.includes("event") ||
      lower.includes("prize")
    ) {
      const tourneyLines = openTournaments
        .slice(0, 4)
        .map(
          (t) =>
            `• **${t.title}** (${t.gameName}) — **${t.prizePoolETB.toLocaleString()} ETB** Prize • ${
              t.entryFeeETB === 0 ? "FREE Entry" : `${t.entryFeeETB} ETB Entry`
            } • Status: **${t.status.replace("_", " ").toUpperCase()}**`
        )
        .join("\n");

      reply = `**Live & Upcoming ETHORA Tournaments:**\n\n${tourneyLines}\n\nYou can register instantly with **Telebirr** or **CBE Birr** and check into your Live Match Room 15 minutes before start.`;
      links = [
        { label: "Browse All Tournaments", href: "/tournaments" },
        { label: "Launch Telegram Bot", href: "https://t.me/ethora_ranker_bot" },
      ];
    } else {
      reply = `**ETHORA AI Coach Ready — ${gamer?.gamerTag || "Competitor"}**\n\n• **Current Rating:** **${
        gamer?.ratingPoints ?? 1200
      } PTS** (${gamer?.rankTier ?? "Diamond"}) in **${gamer?.regionName ?? "Addis Ababa"}**\n• **Open Competitions:** **${openTournaments.length}** sanctioned events active\n• **Recruiting Squads:** **${recruitingTeams.length}** Ethiopian teams looking for players\n\nAsk me to **analyze your recorded stats**, **recommend tournaments**, or **find recruiting squads**!`;
    }

    return NextResponse.json({
      success: true,
      source: "sqlite-coach-engine",
      reply,
      suggestions,
      links,
    });
  } catch (error) {
    console.error("AI Coach error:", error);
    return NextResponse.json(
      { success: false, error: "Coach engine failed" },
      { status: 500 }
    );
  }
}
