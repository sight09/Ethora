"use client";

import React, { useState } from "react";
import { ShieldCheck, TrendingUp, TrendingDown, Info, Gamepad2 } from "lucide-react";
import type { GamerProfile } from "@/data/mockData";
import { buildMatchEloExplanation } from "@/lib/elo";

interface RatingBreakdownCardProps {
  profile: GamerProfile;
}

export function RatingBreakdownCard({ profile }: RatingBreakdownCardProps) {
  const [selectedGame, setSelectedGame] = useState<string>("all");

  const games = profile.connectedGames || [];
  const allMatches = profile.matchHistory || [];

  const filteredMatches =
    selectedGame === "all"
      ? allMatches
      : allMatches.filter(
          (m) => m.gameName.toLowerCase() === selectedGame.toLowerCase()
        );

  const netDelta = filteredMatches.reduce(
    (sum, m) => sum + (m.verified === false ? 0 : m.ratingChange || 0),
    0
  );

  return (
    <div className="rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white font-mono flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            WHY DID MY RANK CHANGE? (TRANSPARENT ELO)
          </h2>
          <p className="text-xs text-[#9E99B8] mt-0.5">
            Every rating shift comes strictly from verified tournament matches with proof confirmation.
          </p>
        </div>

        <div
          className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold shrink-0 ${
            netDelta >= 0
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          Recent Net: {netDelta >= 0 ? `+${netDelta}` : netDelta} Elo
        </div>
      </div>

      {/* Per-Game Rating Pills */}
      {games.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D7896] flex items-center gap-1.5">
            <Gamepad2 className="w-3.5 h-3.5 text-violet-400" />
            Rating Per Game Title
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedGame("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                selectedGame === "all"
                  ? "bg-violet-600 border-violet-500 text-white"
                  : "bg-[#0A0A12] border-[#232A42] text-slate-300 hover:text-white"
              }`}
            >
              All Titles ({profile.ratingPoints} PTS)
            </button>
            {games.map((g) => (
              <button
                key={g.gameId}
                type="button"
                onClick={() => setSelectedGame(g.gameName)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  selectedGame.toLowerCase() === g.gameName.toLowerCase()
                    ? "bg-violet-600 border-violet-500 text-white"
                    : "bg-[#0A0A12] border-[#232A42] text-slate-300 hover:text-white"
                }`}
              >
                {g.gameName}: <span className="font-mono text-amber-300">{g.points} MMR</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Formula Info Strip */}
      <div className="p-3 rounded-xl border border-[#232A42] bg-[#0A0A12] flex items-start gap-2.5 text-[11px] text-[#B8B3CC]">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          <strong className="text-white">How ETHORA Elo Works:</strong> Beating a higher-rated
          opponent earns more points (up to +48); losing a group match to a higher seed deducts fewer
          points. <strong className="text-emerald-300">Unverified results count 0 Elo.</strong>
        </span>
      </div>

      {/* Transparent Ledger */}
      <div className="space-y-2.5">
        {filteredMatches.length === 0 ? (
          <div className="p-4 rounded-xl border border-[#232A42] bg-[#0A0A12] text-xs text-[#7D7896]">
            No verified matches recorded yet for this title. Compete in an open tournament to build
            your transparent rating history.
          </div>
        ) : (
          filteredMatches.map((m) => {
            const info = buildMatchEloExplanation(m);
            const isPositive = m.ratingChange > 0;
            return (
              <div
                key={m.id}
                className="p-3.5 rounded-xl border border-[#232A42] bg-[#141826] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`px-2.5 py-1 rounded-lg font-mono text-xs font-black shrink-0 inline-flex items-center gap-1 ${
                      !info.verified
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        : isPositive
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {info.signedDelta}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        {info.signedDelta} Elo {info.reasonText}
                      </span>
                      {info.verified ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold inline-flex items-center gap-0.5">
                          <ShieldCheck className="w-2.5 h-2.5" /> Verified
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-bold">
                          Pending Proof
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {m.gameName} · {m.tournamentName} · Score {m.score} · {m.date}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
