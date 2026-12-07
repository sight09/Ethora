"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  MapPin,
  ChevronRight,
  Users,
  Sparkles,
  CheckCircle2,
  Briefcase,
  Target,
  Calendar,
  UserPlus,
  X,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import type { Organization } from "@/data/mockData";

export default function OrganizationsPage() {
  const { organizations, gamers, teams, currentUser, requestToJoinTeam } = useEthora();

  const [filterMode, setFilterMode] = useState<"all" | "tryouts">("all");
  const [tryoutOrg, setTryoutOrg] = useState<Organization | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [tryoutMessage, setTryoutMessage] = useState<string>("");
  const [appliedTeamIds, setAppliedTeamIds] = useState<Record<string, boolean>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const freeAgents = gamers.filter((g) => g.lookingForSquad);
  const openTryoutCount = organizations.filter((o) => o.openTryouts).length;

  const visibleOrganizations =
    filterMode === "tryouts"
      ? organizations.filter((o) => o.openTryouts)
      : organizations;

  const getMatchingFreeAgentCount = (org: Organization) => {
    const titles = org.tryoutDetails?.titles || [];
    if (titles.length === 0) return 0;
    return freeAgents.filter((g) =>
      (g.connectedGames || []).some((cg) =>
        titles.some((t) => t.toLowerCase() === cg.gameName.toLowerCase())
      )
    ).length;
  };

  const openTryoutModal = (org: Organization) => {
    const orgTeamIds = org.tryoutDetails?.teamIds || [];
    const linkedTeams = teams.filter((t) => orgTeamIds.includes(t.id));
    setTryoutOrg(org);
    setSelectedTeamId(linkedTeams[0]?.id || "");
    setSelectedRole(org.tryoutDetails?.neededRoles[0] || "Flex");
    setTryoutMessage("");
    setFeedbackMsg(null);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tryoutOrg || !currentUser || !selectedTeamId) return;

    const pitch =
      tryoutMessage.trim() ||
      `Applying via ${tryoutOrg.name} Open Tryouts (${currentUser.ratingPoints} Elo, Trust ${currentUser.trustScore ?? 100}%).`;

    requestToJoinTeam(selectedTeamId, selectedRole || "Flex", pitch);
    setAppliedTeamIds((prev) => ({ ...prev, [selectedTeamId]: true }));
    setFeedbackMsg(
      `Tryout application sent! The ${tryoutOrg.name} squad captain can now review your request on the Teams hub.`
    );
  };

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. HERO */}
      <div className="relative rounded-2xl border border-[#232A42] bg-gradient-to-r from-[#0E111A] via-[#141826] to-[#0E111A] p-6 sm:p-8 overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Certified Esports Franchises &amp; Scouting Hub
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white font-mono tracking-tight">
              ORGANIZATIONS
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Verified Ethiopian esports clubs and tournament directorates powering competitive rosters,
              university scouting, and open team tryouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/gamers?lfs=true"
              className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>Scout {freeAgents.length} Free Agents (LFS)</span>
            </Link>
            <Link
              href="/teams"
              className="px-4 py-2.5 rounded-xl border border-[#232A42] bg-[#0A0D16] hover:border-violet-500/50 text-slate-200 text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4 text-violet-400" />
              <span>Recruiting Squads</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. OPEN TRYOUTS FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-[#232A42] bg-[#0E111A]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
              filterMode === "all"
                ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                : "bg-[#141826] text-slate-400 hover:text-white border border-[#232A42]"
            }`}
          >
            All Verified Orgs ({organizations.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("tryouts")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-1.5 ${
              filterMode === "tryouts"
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
                : "bg-[#141826] text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/30"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Tryouts Only ({openTryoutCount})</span>
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Verified organizations link tryouts directly to active team rosters in{" "}
          <Link href="/teams" className="text-violet-400 hover:text-violet-300 font-semibold">
            Teams
          </Link>
          .
        </p>
      </div>

      {/* 3. ORGS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleOrganizations.map((org) => {
          const matchingFreeAgents = getMatchingFreeAgentCount(org);
          const linkedTeams = teams.filter((t) =>
            (org.tryoutDetails?.teamIds || []).includes(t.id)
          );

          return (
            <div
              key={org.id}
              className="rounded-2xl border border-[#232A42] bg-[#0E111A] overflow-hidden hover:border-[#3A456B] transition shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="relative h-40 w-full overflow-hidden bg-slate-900">
                  <img
                    src={org.banner}
                    alt={org.name}
                    className="w-full h-full object-cover opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E111A] via-[#0E111A]/40 to-transparent" />
                  <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    {org.verified ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Organization
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        Pending Verification
                      </span>
                    )}

                    {org.openTryouts ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
                        Open Tryouts / Scouting
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800/80 text-slate-300 border border-slate-600/40">
                        Roster Locked
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-6 space-y-4 -mt-10 relative z-10">
                  <div className="flex items-center gap-4">
                    <img
                      src={org.logo}
                      alt={org.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-[#0E111A] shadow-xl shrink-0 bg-[#141826]"
                    />
                    <div>
                      <h3 className="text-xl font-bold text-white font-mono">{org.name}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-cyan-400" />
                        {org.headquarters} • Est. {org.foundedYear}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{org.bio}</p>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-center">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Tournaments Hosted
                      </span>
                      <span className="text-xl font-black text-violet-400 font-mono">
                        {org.hostedTournaments}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-center">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Championship Trophies
                      </span>
                      <span className="text-xl font-black text-amber-400 font-mono">
                        {org.trophiesWon}
                      </span>
                    </div>
                  </div>

                  {/* Sponsored Squads */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono block">
                      Sponsored Competitive Teams
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {org.sponsoredTeams.map((teamName) => (
                        <span
                          key={teamName}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#141826] text-slate-200 border border-[#232A42]"
                        >
                          {teamName}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Open Tryouts & Scouting Panel */}
                  {org.tryoutDetails && (
                    <div
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        org.openTryouts
                          ? "bg-cyan-950/15 border-cyan-500/30"
                          : "bg-[#141826]/70 border-[#232A42]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-1.5">
                          <Target className="w-3.5 h-3.5" />
                          {org.openTryouts ? "Active Tryout & Scouting Board" : "Scouting Status"}
                        </span>
                        {org.tryoutDetails.minRating && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0A0D16] text-amber-300 border border-amber-500/30">
                            Min {org.tryoutDetails.minRating}+ Elo
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          <strong className="text-slate-400">Titles:</strong>{" "}
                          {org.tryoutDetails.titles.join(", ")}
                        </span>
                        {org.tryoutDetails.deadline && (
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Calendar className="w-3 h-3 text-violet-400" />
                            Closes {org.tryoutDetails.deadline}
                          </span>
                        )}
                      </div>

                      {org.tryoutDetails.neededRoles.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {org.tryoutDetails.neededRoles.map((role) => (
                            <span
                              key={role}
                              className="px-2 py-0.5 rounded text-[11px] font-semibold bg-cyan-500/10 text-cyan-200 border border-cyan-500/25"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      )}

                      {org.tryoutDetails.perks && (
                        <p className="text-[11px] text-emerald-300/90 font-medium">
                          Perks: {org.tryoutDetails.perks}
                        </p>
                      )}

                      {org.openTryouts && (
                        <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            Matching LFS Talent Pool:{" "}
                            <strong className="text-emerald-300">{matchingFreeAgents} athletes</strong>
                          </span>
                          <Link
                            href="/gamers?lfs=true"
                            className="text-cyan-300 hover:text-cyan-200 font-semibold"
                          >
                            Browse Free Agents →
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 pt-0 flex flex-col sm:flex-row gap-2.5">
                {org.openTryouts && linkedTeams.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openTryoutModal(org)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-lg shadow-violet-600/20"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Apply for Tryout</span>
                  </button>
                )}

                <Link
                  href="/tournaments"
                  className="flex-1 py-2.5 px-4 rounded-xl border border-violet-500/40 bg-violet-600/10 hover:bg-violet-600 text-violet-300 hover:text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5"
                >
                  <span>View Competitions</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. TRYOUT APPLICATION MODAL */}
      {tryoutOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white font-mono flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-cyan-400" />
                  Open Tryout Application
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{tryoutOrg.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setTryoutOrg(null)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close tryout modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!currentUser ? (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-3">
                <p className="text-xs text-amber-200 leading-relaxed">
                  Sign in with an athlete profile to submit an official tryout request, or browse Free Agents
                  directly from Gamer Discovery.
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/signin"
                    className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold text-center uppercase"
                  >
                    Sign In as Gamer
                  </Link>
                  <Link
                    href="/gamers?lfs=true"
                    className="flex-1 py-2 rounded-lg border border-[#232A42] bg-[#141826] text-slate-200 text-xs font-bold text-center uppercase"
                  >
                    Scout LFS Pool
                  </Link>
                </div>
              </div>
            ) : feedbackMsg ? (
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-3">
                <div className="flex items-start gap-2 text-emerald-300 text-xs leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{feedbackMsg}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/teams"
                    className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold text-center uppercase"
                  >
                    View Teams Hub
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTryoutOrg(null)}
                    className="px-4 py-2 rounded-lg border border-[#232A42] bg-[#141826] text-slate-300 text-xs font-bold uppercase"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Select Organization Squad
                  </label>
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                    required
                  >
                    {teams
                      .filter((t) => (tryoutOrg.tryoutDetails?.teamIds || []).includes(t.id))
                      .map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name} ({team.gameName})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Target Role
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                  >
                    {(tryoutOrg.tryoutDetails?.neededRoles || ["Flex"]).map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Scouting Pitch &amp; Availability
                  </label>
                  <textarea
                    rows={3}
                    value={tryoutMessage}
                    onChange={(e) => setTryoutMessage(e.target.value)}
                    placeholder={`Share your rank, ETHORA ID (${currentUser.ethoraId}), university, or scrim availability...`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                  />
                </div>

                {appliedTeamIds[selectedTeamId] && (
                  <p className="text-[11px] text-emerald-300">
                    You already submitted a tryout request to this squad in this session.
                  </p>
                )}

                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTryoutOrg(null)}
                    className="px-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-slate-300 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 text-white font-bold text-xs uppercase"
                  >
                    Submit Tryout Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
