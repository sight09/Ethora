"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Trophy, Users, Calendar, ArrowRight, Gamepad2 } from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { ETHIOPIA_GEOGRAPHY } from "@/data/geography";
import { ETHIOPIA_SVG_REGIONS } from "@/data/ethiopiaMapPaths";
import { SUPPORTED_GAMES } from "@/data/games";
import { formatETB } from "@/lib/utils";

interface MapRegionMeta {
  id: string;
  svgId: keyof typeof ETHIOPIA_SVG_REGIONS;
  name: string;
  amharic: string;
  capital: string;
  labelPos: { x: number; y: number };
  isEnclave?: boolean;
  shortCode?: string;
}

const ACTIVE_MAP_REGIONS: MapRegionMeta[] = [
  {
    id: "reg-tigray",
    svgId: "ETTI",
    name: "Tigray",
    amharic: "ትግራይ",
    capital: "Mekelle",
    labelPos: { x: 386, y: 108 },
  },
  {
    id: "reg-amhara",
    svgId: "ETAM",
    name: "Amhara",
    amharic: "አማራ",
    capital: "Bahir Dar / Gondar",
    labelPos: { x: 356, y: 245 },
  },
  {
    id: "reg-oromia",
    svgId: "ETOR",
    name: "Oromia",
    amharic: "ኦሮሚያ",
    capital: "Adama / Finfinne",
    labelPos: { x: 486, y: 446 },
  },
  {
    id: "reg-somali",
    svgId: "ETSO",
    name: "Somali",
    amharic: "ሶማሌ",
    capital: "Jijiga",
    labelPos: { x: 705, y: 505 },
  },
  {
    id: "reg-sidama",
    svgId: "ETSI",
    name: "Sidama",
    amharic: "ሲዳማ",
    capital: "Hawassa",
    labelPos: { x: 382, y: 540 },
  },
  {
    id: "reg-aa",
    svgId: "ETAA",
    name: "Addis Ababa",
    amharic: "አዲስ አበባ",
    capital: "Addis Ababa",
    labelPos: { x: 396.7, y: 399.1 },
    isEnclave: true,
    shortCode: "AA",
  },
  {
    id: "reg-diredawa",
    svgId: "ETDD",
    name: "Dire Dawa",
    amharic: "ድሬ ዳዋ",
    capital: "Dire Dawa",
    labelPos: { x: 586, y: 344 },
    isEnclave: true,
    shortCode: "DD",
  },
  {
    id: "reg-harari",
    svgId: "ETHA",
    name: "Harari",
    amharic: "ሐረሪ",
    capital: "Harar",
    labelPos: { x: 616, y: 398 },
    isEnclave: true,
    shortCode: "HR",
  },
];

const CONTEXT_REGIONS: {
  svgId: keyof typeof ETHIOPIA_SVG_REGIONS;
  label: string;
  x: number;
  y: number;
}[] = [
  { svgId: "ETAF", label: "Afar", x: 515, y: 222 },
  { svgId: "ETBE", label: "Benishangul", x: 206, y: 315 },
  { svgId: "ETGA", label: "Gambela", x: 132, y: 478 },
  { svgId: "ETSN", label: "SNNPR", x: 278, y: 550 },
];

interface EthiopiaInteractiveMapProps {
  onSelectRegion?: (regionId: string) => void;
}

export function EthiopiaInteractiveMap({ onSelectRegion }: EthiopiaInteractiveMapProps) {
  const { gamers, tournaments } = useEthora();
  const [selectedRegionId, setSelectedRegionId] = useState<string>("reg-oromia");
  const [selectedGameId, setSelectedGameId] = useState<string>("all");

  const handleRegionPick = (regionId: string) => {
    setSelectedRegionId(regionId);
    if (onSelectRegion) {
      onSelectRegion(regionId);
    }
  };

  const regionSnapshots = useMemo(() => {
    const map: Record<
      string,
      {
        playerCount: number;
        topPlayer: (typeof gamers)[number] | null;
        topHub: string;
        events: typeof tournaments;
      }
    > = {};

    for (const regMeta of ACTIVE_MAP_REGIONS) {
      const regionGamers = gamers
        .filter((g) => {
          if (g.location?.regionId !== regMeta.id) return false;
          if (selectedGameId === "all") return true;
          return (g.connectedGames || []).some((cg) => cg.gameId === selectedGameId);
        })
        .sort((a, b) => (b.ratingPoints || 0) - (a.ratingPoints || 0));

      const geoObj = ETHIOPIA_GEOGRAPHY.find((r) => r.id === regMeta.id);
      const fallbackHub =
        geoObj?.zones[0]?.woredas[0]?.communities[0] || `${regMeta.capital} Gaming Hub`;

      const hubCounts = new Map<string, number>();
      for (const g of regionGamers) {
        const hub = g.location?.communityName?.trim();
        if (hub) hubCounts.set(hub, (hubCounts.get(hub) || 0) + 1);
      }
      let topHub = fallbackHub;
      let maxCount = 0;
      hubCounts.forEach((count, hub) => {
        if (count > maxCount) {
          maxCount = count;
          topHub = hub;
        }
      });

      const regionEvents = tournaments.filter((t) => {
        if (t.status === "completed") return false;
        const regMatches =
          t.location?.regionName?.toLowerCase() === regMeta.name.toLowerCase() ||
          (regMeta.id === "reg-oromia" &&
            t.location?.venueName?.toLowerCase().includes("adama"));
        if (!regMatches) return false;
        if (selectedGameId !== "all" && t.gameId !== selectedGameId) return false;
        return true;
      });

      map[regMeta.id] = {
        playerCount: regionGamers.length,
        topPlayer: regionGamers[0] || null,
        topHub,
        events: regionEvents,
      };
    }

    return map;
  }, [gamers, tournaments, selectedGameId]);

  const overallSnapshot = useMemo(() => {
    const filtered = gamers
      .filter((g) => {
        if (selectedGameId === "all") return true;
        return (g.connectedGames || []).some((cg) => cg.gameId === selectedGameId);
      })
      .sort((a, b) => (b.ratingPoints || 0) - (a.ratingPoints || 0));

    const hubCounts = new Map<string, number>();
    for (const g of filtered) {
      const hub = g.location?.communityName?.trim();
      if (hub) hubCounts.set(hub, (hubCounts.get(hub) || 0) + 1);
    }
    let topHub = "Addis Ababa Gaming Hub";
    let maxCount = 0;
    hubCounts.forEach((count, hub) => {
      if (count > maxCount) {
        maxCount = count;
        topHub = hub;
      }
    });

    const events = tournaments.filter((t) => {
      if (t.status === "completed") return false;
      if (selectedGameId !== "all" && t.gameId !== selectedGameId) return false;
      return true;
    });

    return {
      playerCount: filtered.length,
      topPlayer: filtered[0] || null,
      topHub,
      events,
    };
  }, [gamers, tournaments, selectedGameId]);

  const isOverallMode = selectedRegionId === "all";
  const activeMeta =
    ACTIVE_MAP_REGIONS.find((r) => r.id === selectedRegionId) || ACTIVE_MAP_REGIONS[2];
  const activeSnap = isOverallMode
    ? overallSnapshot
    : regionSnapshots[activeMeta.id] || {
        playerCount: 0,
        topPlayer: null,
        topHub: activeMeta.capital,
        events: [],
      };

  return (
    <section
      aria-label="Interactive Ethiopia esports map"
      className="rounded-2xl border border-[#232A42] bg-[#11131D] p-5 sm:p-7 space-y-6"
    >
      {/* Header + Game Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            <MapPin className="w-3.5 h-3.5" />
            <span>National Regional Map · Tap Any Region</span>
          </div>
          <h2 className="font-sans text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#F4F1FF]">
            Explore Ethiopia&apos;s Esports Regions
          </h2>
          <p className="text-xs sm:text-sm text-[#9E99B8]">
            Click a region such as Oromia, Addis Ababa, or Sidama to inspect active player counts,
            top cyber hubs, ranked leaders, and upcoming events — or click outside the regions in the
            map box to view the #1 overall winner across all regions.
          </p>
        </div>

        {/* Game Title Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedGameId("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
              selectedGameId === "all"
                ? "bg-[#7C3AED] border-[#7C3AED] text-white"
                : "bg-[#0B0D15] border-[#232A42] text-[#B8B3CC] hover:text-white"
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>All Games</span>
          </button>
          {SUPPORTED_GAMES.slice(0, 5).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGameId(g.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                selectedGameId === g.id
                  ? "bg-[#7C3AED] border-[#7C3AED] text-white"
                  : "bg-[#0B0D15] border-[#232A42] text-[#B8B3CC] hover:text-white"
              }`}
            >
              {g.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: True Cartographic Ethiopia Map Left + Live Region Inspector Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SVG Map + Accessible Pills */}
        <div className="lg:col-span-7 space-y-3">
          <div
            onClick={() => handleRegionPick("all")}
            title="Click outside any region to view the #1 overall winner across all regions"
            className="rounded-xl border border-[#232A42] bg-[#0B0D15] p-3 sm:p-4 cursor-pointer"
          >
            <svg
              viewBox="35 25 930 725"
              className="w-full h-auto max-h-[430px] outline-none focus:outline-none select-none"
              style={{ outline: "none" }}
              role="img"
              aria-label="Interactive regional map of Ethiopia"
            >
              {/* 1. Background Ethiopia Regions (Afar, Benishangul, Gambela, SNNPR) */}
              {CONTEXT_REGIONS.map((ctx) => {
                const geo = ETHIOPIA_SVG_REGIONS[ctx.svgId];
                if (!geo) return null;
                return (
                  <g key={ctx.svgId}>
                    <path
                      d={geo.d}
                      fill="#141827"
                      stroke="#2B324D"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <text
                      x={ctx.x}
                      y={ctx.y}
                      textAnchor="middle"
                      fill="#6D6987"
                      fontSize="16"
                      fontWeight="600"
                      className="pointer-events-none select-none"
                    >
                      {ctx.label}
                    </text>
                  </g>
                );
              })}

              {/* 2. Large Interactive ETHORA Regions */}
              {ACTIVE_MAP_REGIONS.filter((r) => !r.isEnclave).map((reg) => {
                const geo = ETHIOPIA_SVG_REGIONS[reg.svgId];
                if (!geo) return null;
                const isSelected = reg.id === selectedRegionId;
                const snap = regionSnapshots[reg.id];
                const hasPlayers = (snap?.playerCount || 0) > 0;

                return (
                  <g
                    key={reg.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRegionPick(reg.id);
                    }}
                    className="cursor-pointer outline-none focus:outline-none"
                    style={{ outline: "none" }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${reg.name} region`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleRegionPick(reg.id);
                      }
                    }}
                  >
                    <path
                      d={geo.d}
                      fill={
                        isSelected
                          ? "#4C1D95"
                          : hasPlayers
                          ? "#1C223B"
                          : "#15192B"
                      }
                      stroke={isSelected ? "#C4B5FD" : "#3E476E"}
                      strokeWidth={isSelected ? "2.6" : "1.5"}
                      strokeLinejoin="round"
                      style={{ outline: "none" }}
                      className="transition-colors duration-150 hover:fill-[#2D1B5E] outline-none focus:outline-none"
                    />
                    <text
                      x={reg.labelPos.x}
                      y={reg.labelPos.y}
                      textAnchor="middle"
                      fill={isSelected ? "#F4F1FF" : "#E2E8F0"}
                      fontSize={reg.id === "reg-sidama" ? "14" : "18"}
                      fontWeight="700"
                      className="pointer-events-none select-none"
                    >
                      {reg.name}
                    </text>
                    <text
                      x={reg.labelPos.x}
                      y={reg.labelPos.y + (reg.id === "reg-sidama" ? 16 : 20)}
                      textAnchor="middle"
                      fill={isSelected ? "#F5B82E" : "#9E99B8"}
                      fontSize={reg.id === "reg-sidama" ? "12" : "14"}
                      fontWeight="600"
                      className="pointer-events-none select-none"
                    >
                      {snap?.playerCount || 0} players
                    </text>
                  </g>
                );
              })}

              {/* 3. Chartered Cities / Small Enclaves (Addis Ababa, Dire Dawa, Harari) */}
              {ACTIVE_MAP_REGIONS.filter((r) => r.isEnclave).map((reg) => {
                const geo = ETHIOPIA_SVG_REGIONS[reg.svgId];
                if (!geo) return null;
                const isSelected = reg.id === selectedRegionId;
                const snap = regionSnapshots[reg.id];

                return (
                  <g
                    key={reg.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRegionPick(reg.id);
                    }}
                    className="cursor-pointer outline-none focus:outline-none"
                    style={{ outline: "none" }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${reg.name} region`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleRegionPick(reg.id);
                      }
                    }}
                  >
                    {/* True polygon */}
                    <path
                      d={geo.d}
                      fill={isSelected ? "#A855F7" : "#F5B82E"}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                      style={{ outline: "none" }}
                    />
                    {/* Easy-to-tap City Pin */}
                    <circle
                      cx={geo.cx}
                      cy={geo.cy}
                      r={reg.id === "reg-aa" ? 18 : 13}
                      fill={isSelected ? "#7C3AED" : "#1E2440"}
                      stroke={isSelected ? "#F5B82E" : "#C4B5FD"}
                      strokeWidth={isSelected ? "3" : "2"}
                      style={{ outline: "none" }}
                      className="transition-colors duration-150 hover:fill-[#6D28D9] outline-none"
                    />
                    <text
                      x={geo.cx}
                      y={geo.cy + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={reg.id === "reg-aa" ? "12" : "10"}
                      fontWeight="800"
                      className="pointer-events-none select-none"
                    >
                      {reg.shortCode}
                    </text>
                    {reg.id === "reg-aa" ? (
                      <text
                        x={geo.cx}
                        y={geo.cy + 33}
                        textAnchor="middle"
                        fill={isSelected ? "#F5B82E" : "#E2E8F0"}
                        fontSize="13"
                        fontWeight="700"
                        className="pointer-events-none select-none"
                      >
                        Addis Ababa ({snap?.playerCount || 0})
                      </text>
                    ) : (
                      <text
                        x={reg.labelPos.x}
                        y={reg.labelPos.y}
                        textAnchor="middle"
                        fill={isSelected ? "#F5B82E" : "#CBD5E1"}
                        fontSize="12"
                        fontWeight="700"
                        className="pointer-events-none select-none"
                      >
                        {reg.name} ({snap?.playerCount || 0})
                      </text>
                    )}
                    <title>
                      {reg.name} ({snap?.playerCount || 0} players)
                    </title>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Direct Region Pills (Great for Mobile & Accessibility) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleRegionPick("all")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                isOverallMode
                  ? "bg-[#F5B82E] border-[#F5B82E] text-[#0A0A12]"
                  : "bg-[#0B0D15] border-[#232A42] text-[#F5B82E] hover:border-[#F5B82E]/50"
              }`}
            >
              All Ethiopia ({overallSnapshot.playerCount})
            </button>
            {ACTIVE_MAP_REGIONS.map((reg) => {
              const isSelected = reg.id === selectedRegionId;
              const count = regionSnapshots[reg.id]?.playerCount || 0;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => handleRegionPick(reg.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    isSelected
                      ? "bg-[#7C3AED] border-[#7C3AED] text-white"
                      : "bg-[#0B0D15] border-[#232A42] text-[#B8B3CC] hover:text-white"
                  }`}
                >
                  {reg.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Region Details */}
        <div className="lg:col-span-5 rounded-xl border border-[#232A42] bg-[#0B0D15] p-5 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-[#1E2236] pb-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#9E99B8] block">
                {isOverallMode
                  ? "National Overall · ኢትዮጵያ"
                  : `Selected Region · ${activeMeta.amharic}`}
              </span>
              <h3 className="font-sans text-3xl font-bold uppercase text-[#F4F1FF]">
                {isOverallMode ? "All Ethiopia" : activeMeta.name}
              </h3>
              <span className="text-xs text-[#8E89A8]">
                {isOverallMode
                  ? "Combined Standings Across All Regions"
                  : `Hub Center: ${activeMeta.capital}`}
              </span>
            </div>
            <Link
              href="/rankings"
              className="px-3 py-1.5 rounded-lg border border-[#2A314C] bg-[#141724] hover:border-[#7C3AED] text-xs font-semibold text-[#C4B5FD] shrink-0"
            >
              Ladder →
            </Link>
          </div>

          {/* Live Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg border border-[#1E2236] bg-[#11131D]">
              <span className="text-[11px] text-[#8E89A8] flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#A855F7]" />
                Active Players
              </span>
              <span className="font-sans text-2xl font-bold text-[#F4F1FF] tabular-nums block mt-0.5">
                {activeSnap.playerCount}
              </span>
            </div>

            <div className="p-3 rounded-lg border border-[#1E2236] bg-[#11131D]">
              <span className="text-[11px] text-[#8E89A8] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Top Gaming Hub
              </span>
              <span className="text-xs font-semibold text-[#F4F1FF] block mt-1.5 truncate">
                {activeSnap.topHub}
              </span>
            </div>
          </div>

          {/* Top Player in Region OR Overall National Winner */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E89A8] flex items-center gap-1.5">
              {isOverallMode ? (
                <>
                  <Trophy className="w-3.5 h-3.5 text-[#F5B82E]" />
                  <span className="text-[#F5B82E]">#1 Overall Leader (All Regions)</span>
                </>
              ) : (
                "#1 Top Ranked Player"
              )}
            </span>
            {activeSnap.topPlayer ? (
              <Link
                href={`/profile/${activeSnap.topPlayer.id}`}
                className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                  isOverallMode
                    ? "border-[#F5B82E]/50 bg-gradient-to-r from-[#1A1625] to-[#11131D] hover:border-[#F5B82E]"
                    : "border-[#232A42] bg-[#11131D] hover:border-[#4B5582]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={activeSnap.topPlayer.avatar}
                    alt={activeSnap.topPlayer.gamerTag}
                    className="w-10 h-10 rounded-lg object-cover border border-[#2A314C] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-sm text-[#F4F1FF] block truncate">
                      {activeSnap.topPlayer.gamerTag}
                    </span>
                    <span className="text-[11px] text-[#8E89A8] block truncate">
                      {isOverallMode
                        ? `${activeSnap.topPlayer.location?.regionName || "Ethiopia"} · ${
                            activeSnap.topPlayer.location?.communityName || ""
                          }`
                        : activeSnap.topPlayer.location?.communityName ||
                          activeSnap.topPlayer.location?.woredaName}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-sm font-bold text-[#F5B82E] block">
                    {activeSnap.topPlayer.ratingPoints} PTS
                  </span>
                  <span className="text-[10px] text-emerald-300">
                    {activeSnap.topPlayer.stats?.winRate || 0}% WR
                  </span>
                </div>
              </Link>
            ) : (
              <div className="p-3 rounded-xl border border-[#1E2236] bg-[#11131D] text-xs text-[#8E89A8]">
                No ranked athletes recorded yet for this filter
                {isOverallMode ? " across Ethiopia." : ` in ${activeMeta.name}.`}
              </div>
            )}
          </div>

          {/* Upcoming Events in Region */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E89A8] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#A855F7]" />
              {isOverallMode
                ? `National Upcoming Events (${activeSnap.events.length})`
                : `Regional Events (${activeSnap.events.length})`}
            </span>

            {activeSnap.events.length > 0 ? (
              <div className="space-y-2">
                {activeSnap.events.slice(0, 2).map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/tournaments/${ev.id}`}
                    className="p-3 rounded-xl border border-[#232A42] bg-[#11131D] hover:border-[#4B5582] transition flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#F4F1FF] block truncate">
                        {ev.title}
                      </span>
                      <span className="text-[11px] text-[#8E89A8] block">
                        {ev.gameName} · {ev.dates?.startsAt} · {formatETB(ev.prizePoolETB)}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-[#1E2236] bg-[#11131D] flex items-center justify-between text-xs text-[#8E89A8]">
                <span>No region-locked events listed right now.</span>
                <Link href="/organizer/create" className="text-[#C4B5FD] hover:text-white font-semibold">
                  Host One →
                </Link>
              </div>
            )}
          </div>

          <div className="pt-1 flex items-center justify-between text-[11px] text-[#8E89A8]">
            <span className="inline-flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#F5B82E]" />
              Counts update live from database
            </span>
            <Link href="/gamers" className="text-[#C4B5FD] hover:text-white font-semibold">
              Browse Gamers →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
