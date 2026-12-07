"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Trophy, ArrowRight, CheckCircle2, Flag, Target } from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import type { GamerProfile } from "@/data/mockData";

interface HubPreset {
  id: string;
  hubName: string;
  regionId: string;
  regionName: string;
  zoneName: string;
  regionalTarget: string;
  weeklySchedule: string;
}

const FEATURED_HUBS: HubPreset[] = [
  {
    id: "hub-adama",
    hubName: "Adama Cyber Grid",
    regionId: "reg-oromia",
    regionName: "Oromia",
    zoneName: "East Shewa (Adama)",
    regionalTarget: "Oromia Regional",
    weeklySchedule: "Fridays · 6:00 PM EAT",
  },
  {
    id: "hub-bole",
    hubName: "Addis Wolves Gaming Lounge",
    regionId: "reg-aa",
    regionName: "Addis Ababa",
    zoneName: "Central Addis",
    regionalTarget: "Addis Ababa Regional",
    weeklySchedule: "Saturdays · 4:00 PM EAT",
  },
  {
    id: "hub-hawassa",
    hubName: "Hawassa Cyber Arena",
    regionId: "reg-sidama",
    regionName: "Sidama",
    zoneName: "Hawassa City",
    regionalTarget: "Sidama Regional",
    weeklySchedule: "Sundays · 3:00 PM EAT",
  },
];

interface LadderQualification {
  hubWins: number;
  hubTargetWins: number;
  winsNeededForRegional: number;
  zoneRank: number;
  zoneTotal: number;
  regionRank: number;
  regionTotal: number;
  nationalQualified: boolean;
  progressPct: number;
  statusMessage: string;
  stageReached: 1 | 2 | 3 | 4;
}

function computeQualification(gamer: GamerProfile, allGamers: GamerProfile[]): LadderQualification {
  const sortedNational = [...allGamers].sort(
    (a, b) => (b.ratingPoints || 0) - (a.ratingPoints || 0)
  );
  const nationalIdx = sortedNational.findIndex((g) => g.id === gamer.id);
  const nationalRank = nationalIdx >= 0 ? nationalIdx + 1 : sortedNational.length;

  const regionPeers = sortedNational.filter(
    (g) => g.location?.regionId === gamer.location?.regionId
  );
  const regionRank = Math.max(1, regionPeers.findIndex((g) => g.id === gamer.id) + 1);

  const zonePeers = sortedNational.filter(
    (g) => g.location?.zoneId === gamer.location?.zoneId
  );
  const zoneRank = Math.max(1, zonePeers.findIndex((g) => g.id === gamer.id) + 1);

  const regionalLabel = `${gamer.location?.regionName || "Regional"} Regional`;

  // Derive deterministic qualifying progress from rating & regional rank so all 12 athletes have distinct, realistic standings
  const pts = gamer.ratingPoints || 1200;
  const hubTargetWins = 4;

  if (nationalRank <= 4) {
    return {
      hubWins: 4,
      hubTargetWins,
      winsNeededForRegional: 0,
      zoneRank,
      zoneTotal: Math.max(1, zonePeers.length),
      regionRank,
      regionTotal: Math.max(1, regionPeers.length),
      nationalQualified: true,
      progressPct: 100,
      statusMessage: `Qualified for ETHORA National Finals (#${nationalRank} National Seed)`,
      stageReached: 4,
    };
  }

  if (regionRank <= 1 && pts >= 2000) {
    return {
      hubWins: 4,
      hubTargetWins,
      winsNeededForRegional: 0,
      zoneRank,
      zoneTotal: Math.max(1, zonePeers.length),
      regionRank,
      regionTotal: Math.max(1, regionPeers.length),
      nationalQualified: false,
      progressPct: 78,
      statusMessage: `1 bracket series win to lock National Finals spot from ${regionalLabel}`,
      stageReached: 3,
    };
  }

  // Lower-ranked / developing hub climbers need 1-3 wins to qualify for Regional Finals
  const winsNeeded = pts >= 1850 ? 1 : pts >= 1500 ? 2 : 3;
  const hubWins = Math.max(1, hubTargetWins - winsNeeded);
  const progressPct = Math.round((hubWins / hubTargetWins) * 55 + (zoneRank === 1 ? 15 : 5));

  return {
    hubWins,
    hubTargetWins,
    winsNeededForRegional: winsNeeded,
    zoneRank,
    zoneTotal: Math.max(1, zonePeers.length),
    regionRank,
    regionTotal: Math.max(1, regionPeers.length),
    nationalQualified: false,
    progressPct: Math.min(72, progressPct),
    statusMessage: `${winsNeeded} ${winsNeeded === 1 ? "win" : "wins"} to qualify for the ${regionalLabel}`,
    stageReached: zoneRank === 1 ? 2 : 1,
  };
}

export function RoadToNationals() {
  const { gamers } = useEthora();
  const [selectedHubId, setSelectedHubId] = useState<string>("all");

  const visiblePlayers = useMemo(() => {
    const sorted = [...gamers].sort((a, b) => (b.ratingPoints || 0) - (a.ratingPoints || 0));
    if (selectedHubId === "all") return sorted.slice(0, 12);
    const hub = FEATURED_HUBS.find((h) => h.id === selectedHubId);
    if (!hub) return sorted.slice(0, 12);
    const exactHub = sorted.filter(
      (g) =>
        g.location?.communityName?.toLowerCase() === hub.hubName.toLowerCase() ||
        g.location?.regionId === hub.regionId
    );
    return exactHub.length > 0 ? exactHub : sorted.slice(0, 12);
  }, [gamers, selectedHubId]);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");

  const activePlayer = useMemo(() => {
    if (visiblePlayers.length === 0) return null;
    const matched = visiblePlayers.find((p) => p.id === selectedPlayerId);
    if (matched) return matched;
    // Default to a mid-tier climber when viewing All so the qualifying chain shows active progress, or #1 for specific hub
    return visiblePlayers.find((p) => p.id === "gamer-zenmaster") || visiblePlayers[0];
  }, [visiblePlayers, selectedPlayerId]);

  const qual = useMemo(
    () => (activePlayer ? computeQualification(activePlayer, gamers) : null),
    [activePlayer, gamers]
  );

  const stages = activePlayer && qual
    ? [
        {
          step: 1,
          label: "Cyber-Cafe Weekly",
          venue: activePlayer.location?.communityName || "Local Cyber Lounge",
          metric: `${qual.hubWins}/${qual.hubTargetWins} Weekly Wins`,
          pct: Math.min(100, Math.round((qual.hubWins / qual.hubTargetWins) * 100)),
          done: qual.stageReached > 1,
          active: qual.stageReached === 1,
        },
        {
          step: 2,
          label: "Zone / City Division",
          venue: activePlayer.location?.zoneName || "City Zone",
          metric: `Zone Seed #${qual.zoneRank} of ${qual.zoneTotal}`,
          pct: qual.stageReached >= 3 ? 100 : qual.stageReached === 2 ? 70 : 30,
          done: qual.stageReached > 2,
          active: qual.stageReached === 2,
        },
        {
          step: 3,
          label: `${activePlayer.location?.regionName || "Regional"} Finals`,
          venue: `${activePlayer.location?.regionName || "Regional"} Qualifiers`,
          metric:
            qual.winsNeededForRegional === 0
              ? `Regional Seed #${qual.regionRank}`
              : `${qual.winsNeededForRegional} wins needed`,
          pct: qual.stageReached >= 4 ? 100 : qual.stageReached === 3 ? 75 : 20,
          done: qual.stageReached > 3,
          active: qual.stageReached === 3,
        },
        {
          step: 4,
          label: "National Finals",
          venue: "Millennium Hall · Addis Ababa",
          metric: qual.nationalQualified ? "Locked In (Top 4 ET)" : "Top 2 per Region Advance",
          pct: qual.nationalQualified ? 100 : 10,
          done: qual.nationalQualified,
          active: qual.stageReached === 4,
        },
      ]
    : [];

  return (
    <section
      aria-label="Road to Nationals hub ladders"
      className="rounded-2xl border border-[#232A42] bg-[#11131D] p-5 sm:p-7 space-y-6"
    >
      {/* Header + 3 Hub Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            <Flag className="w-3.5 h-3.5" />
            <span>Road to Nationals · Hub Ladders</span>
          </div>
          <h2 className="font-sans text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#F4F1FF]">
            From Local Cyber Lounge to National Finals
          </h2>
          <p className="text-xs sm:text-sm text-[#9E99B8] max-w-2xl">
            Every weekly cafe match feeds into Zone, Regional, and National qualification. Select a hub
            or athlete below to inspect their live qualifying path.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedHubId("all");
              setSelectedPlayerId("");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              selectedHubId === "all"
                ? "bg-[#7C3AED] border-[#7C3AED] text-white"
                : "bg-[#0B0D15] border-[#232A42] text-[#B8B3CC] hover:text-white"
            }`}
          >
            All Athletes ({Math.min(12, gamers.length)})
          </button>
          {FEATURED_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              onClick={() => {
                setSelectedHubId(hub.id);
                setSelectedPlayerId("");
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                selectedHubId === hub.id
                  ? "bg-[#7C3AED] border-[#7C3AED] text-white"
                  : "bg-[#0B0D15] border-[#232A42] text-[#B8B3CC] hover:text-white"
              }`}
            >
              {hub.hubName.split(" ")[0]} ({hub.regionName})
            </button>
          ))}
        </div>
      </div>

      {/* 3 Cyber Hub Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {FEATURED_HUBS.map((hub) => {
          const hubPlayers = gamers.filter(
            (g) => g.location?.communityName?.toLowerCase() === hub.hubName.toLowerCase()
          );
          const isSelected = selectedHubId === hub.id;
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => {
                setSelectedHubId(isSelected ? "all" : hub.id);
                setSelectedPlayerId("");
              }}
              className={`text-left p-3.5 rounded-xl border transition space-y-1.5 ${
                isSelected
                  ? "border-[#A855F7] bg-[#181B2C]"
                  : "border-[#232A42] bg-[#0B0D15] hover:border-[#3A4366]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#F4F1FF] truncate flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                  {hub.hubName}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#141724] text-[#C4B5FD] shrink-0">
                  {hub.regionName}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#8E89A8]">
                <span>Feeds into: {hub.regionalTarget}</span>
                <span>{hubPlayers.length} tracked</span>
              </div>
              <div className="text-[11px] text-emerald-300/90">{hub.weeklySchedule}</div>
            </button>
          );
        })}
      </div>

      {/* Active Athlete Qualifying Chain */}
      {activePlayer && qual && (
        <div className="rounded-xl border border-[#232A42] bg-[#0B0D15] p-4 sm:p-5 space-y-5">
          {/* Player Switcher Strip + Status Callout */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1E2236]">
            <div className="flex items-center gap-3">
              <img
                src={activePlayer.avatar}
                alt={activePlayer.gamerTag}
                className="w-12 h-12 rounded-xl object-cover border border-[#2A314C]"
              />
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/profile/${activePlayer.id}`}
                    className="font-sans text-xl font-bold uppercase text-[#F4F1FF] hover:text-[#C4B5FD] transition"
                  >
                    {activePlayer.gamerTag}
                  </Link>
                  <span className="text-xs font-mono text-[#F5B82E]">{activePlayer.ratingPoints} PTS</span>
                </div>
                <p className="text-xs text-[#9E99B8]">
                  {activePlayer.location?.communityName || activePlayer.location?.woredaName} ·{" "}
                  {activePlayer.location?.regionName}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="px-3.5 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs font-semibold flex items-center gap-2">
                <Target className="w-4 h-4 text-[#F5B82E] shrink-0" />
                <span>{qual.statusMessage}</span>
              </div>

              <select
                value={activePlayer.id}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                aria-label="Select athlete to inspect Road to Nationals progress"
                className="px-3 py-2 rounded-lg border border-[#232A42] bg-[#11131D] text-xs text-white focus:outline-none focus:border-[#A855F7]"
              >
                {visiblePlayers.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    #{idx + 1} {p.gamerTag} ({p.location?.regionName}) — {p.ratingPoints} PTS
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4-Stage Visual Path with Progress Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {stages.map((st) => (
              <div
                key={st.step}
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  st.done
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : st.active
                    ? "border-[#A855F7] bg-[#16192A]"
                    : "border-[#1E2236] bg-[#11131D]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-bold uppercase text-[#8E89A8]">
                    Stage 0{st.step}
                  </span>
                  {st.done ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Cleared
                    </span>
                  ) : st.active ? (
                    <span className="text-[#C4B5FD] font-semibold">Active Tier</span>
                  ) : (
                    <span className="text-[#6E6987]">Next</span>
                  )}
                </div>

                <div>
                  <h3 className="font-sans text-lg font-bold uppercase text-[#F4F1FF]">
                    {st.label}
                  </h3>
                  <p className="text-xs text-[#9E99B8] truncate">{st.venue}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#D8D4EB] font-medium">{st.metric}</span>
                    <span className="font-mono text-[#8E89A8]">{st.pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#1C2033] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        st.done
                          ? "bg-emerald-500"
                          : st.active
                          ? "bg-[#A855F7]"
                          : "bg-[#3B4263]"
                      }`}
                      style={{ width: `${st.pct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#9E99B8]">
            <span>
              Overall Qualification Progress:{" "}
              <strong className="text-[#F4F1FF] font-mono">{qual.progressPct}%</strong> toward
              National Finals
            </span>
            <Link
              href="/tournaments"
              className="font-semibold text-[#C4B5FD] hover:text-white inline-flex items-center gap-1"
            >
              <Trophy className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>Enter Next Hub Qualifier</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
