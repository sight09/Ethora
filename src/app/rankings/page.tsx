"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Trophy,
  ShieldCheck,
  Search,
  MapPin,
  ChevronRight,
  ArrowUpDown,
  Crown,
  GraduationCap,
  Flag,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { ETHIOPIA_GEOGRAPHY, ETHIOPIAN_UNIVERSITIES } from "@/data/geography";
import { SUPPORTED_GAMES } from "@/data/games";
import { getRankTier } from "@/lib/utils";
import { EthiopiaInteractiveMap } from "@/components/ethiopia/EthiopiaInteractiveMap";
import { RoadToNationals } from "@/components/ethiopia/RoadToNationals";

export default function RankingsPage() {
  const { gamers } = useEthora();

  const [leagueMode, setLeagueMode] = useState<"national" | "university">("national");
  const [showEthiopiaMap, setShowEthiopiaMap] = useState(false);
  const [showRoadToNationals, setShowRoadToNationals] = useState(false);
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>("all");
  const [selectedGameId, setSelectedGameId] = useState<string>("all");
  const [selectedRegionId, setSelectedRegionId] = useState<string>("all");
  const [selectedZoneId, setSelectedZoneId] = useState<string>("all");
  const [selectedWoredaId, setSelectedWoredaId] = useState<string>("all");
  const [selectedHub, setSelectedHub] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"points" | "winRate">("points");

  const activeRegionObj = ETHIOPIA_GEOGRAPHY.find((r) => r.id === selectedRegionId);

  const zoneMap = new Map<
    string,
    { id: string; name: string; woredas: { id: string; name: string; communities: string[] }[] }
  >();
  const baseZones = activeRegionObj
    ? activeRegionObj.zones
    : ETHIOPIA_GEOGRAPHY.flatMap((r) => r.zones);
  for (const z of baseZones) {
    zoneMap.set(z.id, { id: z.id, name: z.name, woredas: [...z.woredas] });
  }
  for (const gamer of gamers) {
    const loc = gamer.location;
    if (!loc?.zoneId) continue;
    if (selectedRegionId !== "all" && loc.regionId !== selectedRegionId) continue;
    if (!zoneMap.has(loc.zoneId)) {
      zoneMap.set(loc.zoneId, {
        id: loc.zoneId,
        name: loc.zoneName || loc.zoneId,
        woredas: [],
      });
    }
  }
  const availableZones = Array.from(zoneMap.values());
  const activeZoneObj = availableZones.find((z) => z.id === selectedZoneId);

  const woredaMap = new Map<string, { id: string; name: string; communities: string[] }>();
  const baseWoredas = activeZoneObj
    ? activeZoneObj.woredas
    : availableZones.flatMap((z) => z.woredas);
  for (const w of baseWoredas) {
    woredaMap.set(w.id, { id: w.id, name: w.name, communities: [...w.communities] });
  }
  for (const gamer of gamers) {
    const loc = gamer.location;
    if (!loc?.woredaId) continue;
    if (selectedRegionId !== "all" && loc.regionId !== selectedRegionId) continue;
    if (selectedZoneId !== "all" && loc.zoneId !== selectedZoneId) continue;
    if (!woredaMap.has(loc.woredaId)) {
      woredaMap.set(loc.woredaId, {
        id: loc.woredaId,
        name: loc.woredaName || loc.woredaId,
        communities: [],
      });
    }
  }
  const availableWoredas = Array.from(woredaMap.values());
  const activeWoredaObj = availableWoredas.find((w) => w.id === selectedWoredaId);

  const hubSet = new Set<string>();
  const baseHubs = activeWoredaObj
    ? activeWoredaObj.communities
    : availableWoredas.flatMap((w) => w.communities);
  for (const hub of baseHubs) {
    if (hub.trim()) hubSet.add(hub.trim());
  }
  for (const gamer of gamers) {
    const loc = gamer.location;
    const hubName = loc?.communityName?.trim();
    if (!hubName) continue;
    if (selectedRegionId !== "all" && loc.regionId !== selectedRegionId) continue;
    if (selectedZoneId !== "all" && loc.zoneId !== selectedZoneId) continue;
    if (selectedWoredaId !== "all" && loc.woredaId !== selectedWoredaId) continue;
    hubSet.add(hubName);
  }
  const availableHubs = Array.from(hubSet);

  const hasActiveGeoFilters =
    selectedRegionId !== "all" ||
    selectedZoneId !== "all" ||
    selectedWoredaId !== "all" ||
    selectedHub !== "all";

  // Filter gamers
  const filteredGamers = gamers
    .filter((gamer) => {
      if (!gamer) return false;
      if (leagueMode === "university") {
        if (!gamer.universityId && !gamer.universityName) return false;
        if (selectedUniversityId !== "all" && gamer.universityId !== selectedUniversityId) {
          return false;
        }
      }
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTag = (gamer.gamerTag || "").toLowerCase().includes(q);
        const matchesReal = (gamer.realName || "").toLowerCase().includes(q);
        const matchesId = (gamer.ethoraId || "").toLowerCase().includes(q);
        const matchesLoc =
          (gamer.location?.regionName || "").toLowerCase().includes(q) ||
          (gamer.location?.zoneName || "").toLowerCase().includes(q) ||
          (gamer.location?.woredaName || "").toLowerCase().includes(q) ||
          (gamer.location?.communityName || "").toLowerCase().includes(q) ||
          (gamer.universityName || "").toLowerCase().includes(q);
        if (!matchesTag && !matchesReal && !matchesId && !matchesLoc) return false;
      }

      // Cascading Ethiopian Geography Filters
      if (selectedRegionId !== "all" && gamer.location?.regionId !== selectedRegionId) {
        return false;
      }
      if (selectedZoneId !== "all" && gamer.location?.zoneId !== selectedZoneId) {
        return false;
      }
      if (selectedWoredaId !== "all" && gamer.location?.woredaId !== selectedWoredaId) {
        return false;
      }
      if (selectedHub !== "all" && gamer.location?.communityName !== selectedHub) {
        return false;
      }

      // Game filter
      if (selectedGameId !== "all") {
        const playsGame = (gamer.connectedGames || []).some((cg) => cg.gameId === selectedGameId);
        if (!playsGame) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === "winRate") {
        return (b.stats?.winRate || 0) - (a.stats?.winRate || 0);
      }
      return (b.ratingPoints || 0) - (a.ratingPoints || 0);
    });

  // Aggregated Inter-University Standings
  const universityStandings = ETHIOPIAN_UNIVERSITIES.map((uni) => {
    const members = gamers.filter((g) => g.universityId === uni.id);
    const totalPoints = members.reduce((sum, m) => sum + (m.ratingPoints || 0), 0);
    const avgWinRate =
      members.length > 0
        ? Math.round(members.reduce((sum, m) => sum + (m.stats?.winRate || 0), 0) / members.length)
        : 0;
    return {
      ...uni,
      athleteCount: members.length,
      totalPoints,
      avgWinRate,
    };
  })
    .filter((u) => u.athleteCount > 0)
    .sort((a, b) => b.totalPoints - a.totalPoints);

  // Top 3 Podium
  const top1 = filteredGamers[0];
  const top2 = filteredGamers[1];
  const top3 = filteredGamers[2];

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-2.5 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
      {/* 1. HEADER */}
      <div className="relative rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-4 sm:p-6 md:p-8 overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5 sm:space-y-2">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-[#F5B82E]/40 bg-[#F5B82E]/10 text-[#F5B82E] text-[10px] sm:text-xs font-[600] uppercase tracking-wider">
              <Trophy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Official Ethiopian National Circuit
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-[44px] font-[800] text-[#F4F1FF] tracking-tight uppercase leading-tight sm:leading-none">
              NATIONAL LEADERBOARDS
            </h1>
            <p className="text-xs sm:text-sm md:text-[16px] font-[400] text-[#B8B3CC] max-w-2xl leading-relaxed">
              Transparent, verified competitive rankings across all Ethiopian regions, zones, and local gaming hubs.
              Points are calculated through sanctioned tournament results and official match records.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="p-3 sm:p-4 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-right">
              <span className="text-[10px] sm:text-[12px] font-[600] uppercase tracking-[0.2em] text-[#7D7896] block">
                Active Ranked Athletes
              </span>
              <span className="text-lg sm:text-2xl font-[700] text-[#F4F1FF] tabular-nums">48,200+</span>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5 LEAGUE MODE SWITCHER: NATIONAL REGIONAL VS INTER-UNIVERSITY */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeagueMode("national")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition ${
              leagueMode === "national"
                ? "bg-[#A855F7] text-white shadow-glow-violet"
                : "bg-[#0A0A12] text-[#B8B3CC] hover:text-white border border-[rgba(168,85,247,0.2)]"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>National &amp; Regional Circuit</span>
          </button>
          <button
            type="button"
            onClick={() => setLeagueMode("university")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition ${
              leagueMode === "university"
                ? "bg-amber-500 text-[#0A0A12] shadow-glow-gold"
                : "bg-[#0A0A12] text-[#B8B3CC] hover:text-white border border-[rgba(168,85,247,0.2)]"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>University Esports League</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEthiopiaMap((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border transition ${
              showEthiopiaMap
                ? "bg-emerald-600 border-emerald-500 text-white"
                : "bg-[#0A0A12] text-[#B8B3CC] hover:text-white border-[rgba(168,85,247,0.2)]"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Ethiopia Map</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRoadToNationals((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border transition ${
              showRoadToNationals
                ? "bg-violet-600 border-violet-500 text-white"
                : "bg-[#0A0A12] text-[#B8B3CC] hover:text-white border-[rgba(168,85,247,0.2)]"
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Road to Nationals</span>
          </button>

          {leagueMode === "university" && (
            <div className="sm:w-64">
              <select
                value={selectedUniversityId}
                onChange={(e) => setSelectedUniversityId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-amber-500/40 bg-[#0A0A12] text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="all">All Ethiopian Universities ({universityStandings.length})</option>
                {ETHIOPIAN_UNIVERSITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName} — {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {showEthiopiaMap && (
        <EthiopiaInteractiveMap
          onSelectRegion={(regionId) => {
            setLeagueMode("national");
            setSelectedRegionId(regionId);
            setSelectedZoneId("all");
            setSelectedWoredaId("all");
            setSelectedHub("all");
          }}
        />
      )}

      {showRoadToNationals && <RoadToNationals />}

      {/* INTER-UNIVERSITY TEAM STANDINGS BOARD (Shown in University Mode) */}
      {leagueMode === "university" && universityStandings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-[#14111F] p-4 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-amber-300 font-mono flex items-center gap-2">
                <GraduationCap className="w-4 h-4" />
                ETHIOPIAN INTER-UNIVERSITY STANDINGS
              </h2>
              <p className="text-xs text-[#B8B3CC]">
                Combined varsity Elo score across sanctioned campus representatives (AAU, ASTU, Mekelle, Hawassa, Jimma, BDU)
              </p>
            </div>
            <Link
              href="/tournaments"
              className="text-xs font-bold text-amber-300 hover:text-amber-200 underline"
            >
              View Campus Cups →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {universityStandings.map((uni, idx) => (
              <button
                key={uni.id}
                type="button"
                onClick={() =>
                  setSelectedUniversityId(selectedUniversityId === uni.id ? "all" : uni.id)
                }
                className={`text-left p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                  selectedUniversityId === uni.id
                    ? "border-amber-400 bg-amber-500/15"
                    : "border-[rgba(168,85,247,0.2)] bg-[#0A0A12] hover:border-amber-500/50"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">
                      #{idx + 1} {uni.shortName}
                    </span>
                    <span className="text-xs font-bold text-white truncate">{uni.name}</span>
                  </div>
                  <span className="text-[11px] text-[#7D7896] block mt-1">
                    {uni.city} • {uni.athleteCount} Ranked Varsity Players • {uni.avgWinRate}% Avg WR
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-black font-mono text-amber-400 block">
                    {uni.totalPoints.toLocaleString()}
                  </span>
                  <span className="text-[9px] uppercase text-[#7D7896]">Campus PTS</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. TOP 3 PODIUM - 3 COLUMNS ACROSS MOBILE & DESKTOP */}
      {filteredGamers.length >= 3 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-6 items-end max-w-4xl mx-auto pt-4 px-0.5 sm:px-0">
          {/* #2 Silver (Left) */}
          <div className="rounded-xl sm:rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-2.5 xs:p-3 sm:p-5 md:p-6 text-center flex flex-col items-center hover:border-slate-400 transition relative">
            <div className="relative mb-2 sm:mb-3">
              <img
                src={top2.avatar}
                alt={top2.gamerTag}
                className="w-12 h-12 xs:w-14 xs:h-14 sm:w-18 sm:h-18 md:w-20 md:h-20 rounded-xl sm:rounded-2xl object-cover border-2 border-slate-300"
              />
              <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-slate-300 text-slate-950 font-[700] text-[11px] sm:text-[14px] flex items-center justify-center shadow">
                #2
              </span>
            </div>
            <Link
              href={`/profile/${top2.id}`}
              className="text-xs xs:text-sm sm:text-lg md:text-[24px] font-[700] text-[#F4F1FF] hover:text-[#A855F7] transition truncate w-full"
            >
              {top2.gamerTag}
            </Link>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#7D7896] mt-0.5 truncate w-full hidden xs:block">
              {top2.realName}
            </p>
            <div className="mt-1.5 sm:mt-3 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] xs:text-xs sm:text-[16px] font-[700] tabular-nums bg-slate-800 text-[#F4F1FF] whitespace-nowrap">
              {top2.ratingPoints} PTS
            </div>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#7D7896] mt-1 sm:mt-2 truncate w-full hidden sm:block">
              {top2.location.regionName}
            </p>
          </div>

          {/* #1 Gold - Elevated Champion (Center) */}
          <div className="rounded-xl sm:rounded-2xl border-2 border-[#F5B82E]/80 bg-gradient-to-b from-[#1E1730] to-[#14111F] p-3 xs:p-4 sm:p-6 md:p-8 text-center flex flex-col items-center shadow-[0_0_30px_rgba(245,184,46,0.25)] relative -translate-y-2 sm:-translate-y-4">
            <div className="absolute -top-2.5 sm:-top-3 px-2 sm:px-4 py-0.5 rounded-full bg-[#F5B82E] text-[#0A0A12] text-[9px] sm:text-[11px] font-[700] uppercase tracking-wider flex items-center gap-1 shadow whitespace-nowrap">
              <Crown className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
              <span>APEX LEADER</span>
            </div>
            <div className="relative mb-2 sm:mb-4 mt-1 sm:mt-2">
              <img
                src={top1.avatar}
                alt={top1.gamerTag}
                className="w-14 h-14 xs:w-18 xs:h-18 sm:w-22 sm:h-22 md:w-24 md:h-24 rounded-xl sm:rounded-2xl object-cover border-2 sm:border-4 border-[#F5B82E] shadow-2xl"
              />
              <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#F5B82E] text-[#0A0A12] font-[700] text-[12px] sm:text-[14px] flex items-center justify-center shadow-lg">
                #1
              </span>
            </div>
            <Link
              href={`/profile/${top1.id}`}
              className="text-xs xs:text-base sm:text-xl md:text-[24px] font-[700] text-[#F4F1FF] hover:text-[#F5B82E] transition truncate w-full"
            >
              {top1.gamerTag}
            </Link>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#B8B3CC] mt-0.5 truncate w-full hidden xs:block">
              {top1.realName}
            </p>
            <div className="mt-1.5 sm:mt-3 px-2 sm:px-4 py-0.5 sm:py-1.5 rounded-full text-[11px] xs:text-xs sm:text-[16px] font-[700] tabular-nums bg-[#F5B82E]/20 text-[#F5B82E] border border-[#F5B82E]/40 whitespace-nowrap">
              {top1.ratingPoints} PTS
            </div>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#7D7896] mt-1 sm:mt-2 truncate w-full hidden sm:block">
              {top1.location.communityName || top1.location.regionName}
            </p>
          </div>

          {/* #3 Bronze (Right) */}
          <div className="rounded-xl sm:rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-2.5 xs:p-3 sm:p-5 md:p-6 text-center flex flex-col items-center hover:border-[#F97316] transition relative">
            <div className="relative mb-2 sm:mb-3">
              <img
                src={top3.avatar}
                alt={top3.gamerTag}
                className="w-12 h-12 xs:w-14 xs:h-14 sm:w-18 sm:h-18 md:w-20 md:h-20 rounded-xl sm:rounded-2xl object-cover border-2 border-[#F97316]"
              />
              <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-[#F97316] text-[#0A0A12] font-[700] text-[11px] sm:text-[14px] flex items-center justify-center shadow">
                #3
              </span>
            </div>
            <Link
              href={`/profile/${top3.id}`}
              className="text-xs xs:text-sm sm:text-lg md:text-[24px] font-[700] text-[#F4F1FF] hover:text-[#F97316] transition truncate w-full"
            >
              {top3.gamerTag}
            </Link>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#7D7896] mt-0.5 truncate w-full hidden xs:block">
              {top3.realName}
            </p>
            <div className="mt-1.5 sm:mt-3 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] xs:text-xs sm:text-[16px] font-[700] tabular-nums bg-[#F97316]/20 text-[#F97316] border border-[#F97316]/40 whitespace-nowrap">
              {top3.ratingPoints} PTS
            </div>
            <p className="text-[10px] sm:text-[13px] font-[400] text-[#7D7896] mt-1 sm:mt-2 truncate w-full hidden sm:block">
              {top3.location.regionName}
            </p>
          </div>
        </div>
      )}

      {/* 3. FILTER & SEARCH CONTROLS */}
      <div className="rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-4 items-center">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Gamer Tag, Real Name, ETHORA ID, or City..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Game Title Filter */}
          <div className="md:col-span-3">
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

          {/* Region Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedRegionId}
              onChange={(e) => {
                setSelectedRegionId(e.target.value);
                setSelectedZoneId("all");
                setSelectedWoredaId("all");
                setSelectedHub("all");
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-sm text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">National (All Regions)</option>
              {ETHIOPIA_GEOGRAPHY.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="md:col-span-1">
            <button
              onClick={() => setSortBy(sortBy === "points" ? "winRate" : "points")}
              className="w-full px-3 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] hover:bg-[#1C2237] text-slate-300 text-xs font-bold uppercase flex items-center justify-center gap-1 transition"
              title="Toggle Rating vs Win Rate"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-violet-400" />
              <span className="hidden xl:inline">{sortBy === "points" ? "PTS" : "WR%"}</span>
            </button>
          </div>
        </div>

        {/* Cascading Ethiopian Regional League Drill-Down (Zone -> Woreda -> Cyber Lounge Hub) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-1 border-t border-[rgba(168,85,247,0.15)]">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#7D7896] block mb-1">
              Zone / City Division
            </label>
            <select
              value={selectedZoneId}
              onChange={(e) => {
                setSelectedZoneId(e.target.value);
                setSelectedWoredaId("all");
                setSelectedHub("all");
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#232A42] bg-[#0A0A12] text-xs text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">
                {selectedRegionId === "all" ? "All Zones / Cities" : "All Zones in Region"}
              </option>
              {availableZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#7D7896] block mb-1">
              Woreda / Sub-City Ladder
            </label>
            <select
              value={selectedWoredaId}
              onChange={(e) => {
                setSelectedWoredaId(e.target.value);
                setSelectedHub("all");
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#232A42] bg-[#0A0A12] text-xs text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">
                {selectedZoneId === "all" ? "All Woredas / Sub-Cities" : "All Woredas in Zone"}
              </option>
              {availableWoredas.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#7D7896] block">
                Gaming Hub / Cyber Arena
              </label>
              {hasActiveGeoFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegionId("all");
                    setSelectedZoneId("all");
                    setSelectedWoredaId("all");
                    setSelectedHub("all");
                  }}
                  className="text-[10px] font-semibold text-violet-400 hover:text-violet-300 transition"
                >
                  Reset Location
                </button>
              )}
            </div>
            <select
              value={selectedHub}
              onChange={(e) => setSelectedHub(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#232A42] bg-[#0A0A12] text-xs text-white focus:outline-none focus:border-violet-500"
            >
              <option value="all">
                {selectedWoredaId === "all" ? "All Gaming Hubs / Arenas" : "All Hubs in Woreda"}
              </option>
              {availableHubs.map((hub) => (
                <option key={hub} value={hub}>
                  {hub}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4. LEADERBOARD TABLE */}
      <div className="rounded-2xl border border-[rgba(168,85,247,0.25)] bg-[#14111F] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans">
            <thead className="bg-[#0A0A12] border-b border-[rgba(168,85,247,0.25)] text-[12px] font-[600] text-[#7D7896] uppercase tracking-[0.05em]">
              <tr>
                <th className="py-3.5 px-4 sm:px-6 w-16 text-center">Rank</th>
                <th className="py-3.5 px-4">Athlete / Gamer Tag</th>
                <th className="py-3.5 px-4">Primary Title</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4 text-center">Win Rate</th>
                <th className="py-3.5 px-4 text-right">Rating Points</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[rgba(168,85,247,0.15)] text-[#B8B3CC]">
              {filteredGamers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-6 text-center text-[#7D7896] text-sm">
                    <p className="mb-3">No athletes found for the selected location or title filters.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGameId("all");
                        setSelectedRegionId("all");
                        setSelectedZoneId("all");
                        setSelectedWoredaId("all");
                        setSelectedHub("all");
                        setSelectedUniversityId("all");
                        setSearchQuery("");
                      }}
                      className="px-4 py-2 rounded-xl border border-violet-500/40 bg-violet-500/10 text-violet-300 text-xs font-semibold hover:bg-violet-500/20 transition"
                    >
                      Clear All Filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredGamers.map((gamer, idx) => {
                  const rankNum = idx + 1;
                  const rankTier = getRankTier(gamer.ratingPoints || 1200);
                  const primaryGame = (gamer.connectedGames || [])[0];

                  return (
                    <tr
                      key={gamer.id}
                      className="hover:bg-[rgba(168,85,247,0.06)] transition-colors group"
                    >
                      {/* Rank Number with movement indicator */}
                      <td className="py-4 px-4 sm:px-6 text-center font-sans">
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-[700] text-[14px] tabular-nums ${
                              rankNum === 1
                                ? "bg-[#F5B82E] text-[#0A0A12] shadow-glow-gold"
                                : rankNum === 2
                                ? "bg-slate-300 text-slate-950"
                                : rankNum === 3
                                ? "bg-[#F97316] text-[#0A0A12]"
                                : "bg-[#0A0A12] text-[#B8B3CC] border border-[rgba(168,85,247,0.25)]"
                            }`}
                          >
                            {rankNum}
                          </span>
                        </div>
                      </td>

                      {/* Athlete Info */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={gamer.avatar}
                            alt={gamer.gamerTag}
                            className="w-10 h-10 rounded-xl object-cover border border-[rgba(168,85,247,0.25)] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/profile/${gamer.id}`}
                                className="font-[600] text-[15px] text-[#F4F1FF] group-hover:text-[#A855F7] transition truncate"
                              >
                                {gamer.gamerTag}
                              </Link>
                              {gamer.verified && (
                                <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                              )}
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                {gamer.trustScore ?? 100}%
                              </span>
                            </div>
                            <span className="text-[13px] font-[400] text-[#7D7896] truncate block">
                              {gamer.realName} • <span className="tabular-nums text-[#7D7896]">{gamer.ethoraId}</span>
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Primary Title */}
                      <td className="py-4 px-4">
                        {primaryGame ? (
                          <div>
                            <span className="font-[600] text-[#F4F1FF] text-[14px] block">
                              {primaryGame.gameName}
                            </span>
                            <span className="text-[12px] font-[500] text-[#A855F7]">
                              {primaryGame.rankTier}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#7D7896] text-[13px]">Multi-title</span>
                        )}
                      </td>

                      {/* Location */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 text-[13px] font-[400] text-[#B8B3CC]">
                          <MapPin className="w-3 h-3 text-[#A855F7] shrink-0" />
                          <span className="truncate max-w-[160px]">
                            {gamer.location?.communityName || gamer.location?.woredaName || gamer.location?.regionName || "Ethiopia"}
                          </span>
                        </div>
                        <span className="text-[13px] font-[400] text-[#7D7896] block">
                          {gamer.location?.regionName || "National"}
                        </span>
                      </td>

                      {/* Win Rate */}
                      <td className="py-4 px-4 text-center font-sans">
                        <span className="font-[600] text-[#22C55E] text-[15px] tabular-nums">{gamer.stats?.winRate || 0}%</span>
                        <span className="text-[12px] font-[400] text-[#7D7896] block tabular-nums">
                          {gamer.stats?.matchesWon || 0}W - {Math.max(0, (gamer.stats?.matchesPlayed || 0) - (gamer.stats?.matchesWon || 0))}L
                        </span>
                      </td>

                      {/* Rating Points */}
                      <td className="py-4 px-4 text-right font-sans">
                        <span className="text-[18px] font-[700] text-[#A855F7] tabular-nums block">
                          {gamer.ratingPoints || 0}
                        </span>
                        <span className="text-[12px] font-[500] text-[#7D7896] capitalize">
                          {rankTier.tier}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-4 px-4 text-center">
                        <Link
                          href={`/profile/${gamer.id}`}
                          className="px-3 py-1.5 rounded-lg border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] hover:bg-[#A855F7] hover:text-[#F4F1FF] text-[#B8B3CC] text-[13px] font-[600] uppercase transition inline-flex items-center gap-1"
                        >
                          <span>Profile</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

