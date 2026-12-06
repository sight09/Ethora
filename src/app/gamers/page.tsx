"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  MapPin,
  ShieldCheck,
  ChevronRight,
  GraduationCap,
  UserPlus,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { SUPPORTED_GAMES } from "@/data/games";
import { ETHIOPIA_GEOGRAPHY, ETHIOPIAN_UNIVERSITIES } from "@/data/geography";
import { getRankTier } from "@/lib/utils";

export default function GamersDirectoryPage() {
  const { gamers, currentUser, updateGamerProfile } = useEthora();

  const [search, setSearch] = useState("");
  const [selectedGameId, setSelectedGameId] = useState("all");
  const [selectedRegionId, setSelectedRegionId] = useState("all");
  const [selectedUniversityId, setSelectedUniversityId] = useState("all");
  const [onlyLookingForSquad, setOnlyLookingForSquad] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("lfs") === "true") {
      setOnlyLookingForSquad(true);
    }
    const gameParam = params.get("game");
    if (gameParam) {
      setSelectedGameId(gameParam);
    }
  }, []);

  const filteredGamers = gamers.filter((g) => {
    if (onlyLookingForSquad && !g.lookingForSquad) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matches =
        g.gamerTag.toLowerCase().includes(q) ||
        g.realName.toLowerCase().includes(q) ||
        g.ethoraId.toLowerCase().includes(q) ||
        (g.universityName || "").toLowerCase().includes(q);
      if (!matches) return false;
    }

    if (selectedRegionId !== "all" && g.location.regionId !== selectedRegionId) {
      return false;
    }

    if (selectedUniversityId !== "all" && g.universityId !== selectedUniversityId) {
      return false;
    }

    if (selectedGameId !== "all") {
      const plays = g.connectedGames.some((cg) => cg.gameId === selectedGameId);
      if (!plays) return false;
    }

    return true;
  });

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* 1. HERO */}
      <div className="relative rounded-2xl border border-[#232A42] bg-gradient-to-r from-[#0E111A] via-[#141826] to-[#0E111A] p-8 overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs font-semibold">
              <Users className="w-3.5 h-3.5" />
              Verified Athlete Talent Pool &amp; Squad Finder
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white font-mono tracking-tight">
              GAMER DISCOVERY
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Scout Ethiopia&apos;s premier esports athletes, discover campus representatives, and recruit Free Agents
              currently Looking for Squad (LFS).
            </p>
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={() =>
                updateGamerProfile(currentUser.id, {
                  lookingForSquad: !currentUser.lookingForSquad,
                })
              }
              className={`px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider border transition flex items-center gap-2 shrink-0 ${
                currentUser.lookingForSquad
                  ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30"
                  : "bg-[#141826] border-[#232A42] text-slate-300 hover:border-violet-500 hover:text-white"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {currentUser.lookingForSquad ? "✓ Listed as Looking for Squad" : "Mark Me: Looking for Squad"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 2. FILTER CONTROLS */}
      <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tag, name, ETHORA ID, or campus..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">All Esports Titles</option>
              {SUPPORTED_GAMES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={selectedRegionId}
              onChange={(e) => setSelectedRegionId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">All Regions</option>
              {ETHIOPIA_GEOGRAPHY.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedUniversityId}
              onChange={(e) => setSelectedUniversityId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">All Universities / Campuses</option>
              {ETHIOPIAN_UNIVERSITIES.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.shortName} — {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#232A42]">
          <button
            type="button"
            onClick={() => setOnlyLookingForSquad(!onlyLookingForSquad)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-2 ${
              onlyLookingForSquad
                ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-300"
                : "bg-[#141826] border-[#232A42] text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Free Agents Only (Looking for Squad)</span>
          </button>
          <span className="text-xs font-mono text-slate-400">
            Showing <strong className="text-white">{filteredGamers.length}</strong> verified athletes
          </span>
        </div>
      </div>

      {/* 3. GAMER CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGamers.map((gamer) => {
          const rankTier = getRankTier(gamer.ratingPoints);
          const primaryGame = gamer.connectedGames[0];

          return (
            <div
              key={gamer.id}
              className="group rounded-2xl border border-[#232A42] bg-[#0E111A] p-5 space-y-4 hover:border-violet-500/50 hover:shadow-2xl transition duration-300 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <img
                      src={gamer.avatar}
                      alt={gamer.gamerTag}
                      className="w-14 h-14 rounded-xl object-cover border border-[#232A42]"
                    />
                    {gamer.verified && (
                      <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-emerald-500 text-white shadow">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/profile/${gamer.id}`}
                        className="font-bold text-white text-base font-mono hover:text-violet-300 transition truncate"
                      >
                        {gamer.gamerTag}
                      </Link>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{gamer.realName}</p>
                    <span className="text-[10px] font-mono text-cyan-300 truncate block">
                      {gamer.ethoraId}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-amber-400 font-mono block">
                      #{gamer.nationalRank}
                    </span>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">
                      National
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Primary Title:</span>
                    <span className="font-bold text-white font-mono">
                      {primaryGame ? primaryGame.gameName : "Multi-title"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Rating Points:</span>
                    <span className="font-bold text-violet-400 font-mono">
                      {gamer.ratingPoints} ({rankTier.tier})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Win Rate:</span>
                    <span className="font-bold text-emerald-400 font-mono">
                      {gamer.stats.winRate}% ({gamer.stats.matchesWon}W)
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">
                      {gamer.location.communityName || gamer.location.woredaName},{" "}
                      {gamer.location.regionName}
                    </span>
                  </div>
                  {gamer.universityName && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                      <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{gamer.universityName}</span>
                    </div>
                  )}
                  {gamer.lookingForSquad && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        ● Looking for Squad
                      </span>
                      {(gamer.preferredRoles || []).slice(0, 2).map((role) => (
                        <span
                          key={role}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#141826] text-slate-300 border border-[#232A42]"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#232A42]">
                <Link
                  href={`/profile/${gamer.id}`}
                  className="w-full py-2 rounded-xl border border-violet-500/40 bg-violet-600/10 hover:bg-violet-600 text-violet-300 hover:text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5"
                >
                  <span>Scout Profile</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

