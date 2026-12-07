"use client";

import React, { useState } from "react";
import {
  Layers,
  Plus,
  MapPin,
  UserPlus,
  GraduationCap,
  CheckCircle2,
  XCircle,
  Search,
  Users,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { SUPPORTED_GAMES } from "@/data/games";
import { ETHIOPIAN_UNIVERSITIES } from "@/data/geography";
import { Team } from "@/data/mockData";
import { canCompeteAsGamer, canManageTournaments } from "@/lib/authRole";

export default function TeamsPage() {
  const {
    teams,
    currentUser,
    currentSession,
    createTeam,
    requestToJoinTeam,
    respondToTeamRequest,
    toggleTeamRecruiting,
  } = useEthora();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [gameId, setGameId] = useState("game-valorant");
  const [universityId, setUniversityId] = useState("");
  const [neededRolesText, setNeededRolesText] = useState("Duelist, Controller");

  const [onlyRecruiting, setOnlyRecruiting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [joinTargetTeam, setJoinTargetTeam] = useState<Team | null>(null);
  const [joinRole, setJoinRole] = useState("Duelist");
  const [joinMessage, setJoinMessage] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const game = SUPPORTED_GAMES.find((g) => g.id === gameId);
    if (!game) return;
    const uni = ETHIOPIAN_UNIVERSITIES.find((u) => u.id === universityId);
    const roles = neededRolesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    createTeam(teamName, teamTag, game.id, game.name, uni?.id, uni?.name, roles);
    setCreateModalOpen(false);
    setTeamName("");
    setTeamTag("");
    setStatusNotice(`Team "${teamName}" created and saved to SQLite!`);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinTargetTeam) return;
    requestToJoinTeam(joinTargetTeam.id, joinRole, joinMessage);
    setStatusNotice(`Recruitment request sent to ${joinTargetTeam.name} [${joinTargetTeam.tag}]!`);
    setJoinTargetTeam(null);
    setJoinMessage("");
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const filteredTeams = teams.filter((team) => {
    if (onlyRecruiting && !(team.recruitingOpen ?? true)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        team.name.toLowerCase().includes(q) ||
        team.tag.toLowerCase().includes(q) ||
        team.gameName.toLowerCase().includes(q) ||
        team.region.toLowerCase().includes(q) ||
        (team.universityName || "").toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. HERO */}
      <div className="relative rounded-2xl border border-[#232A42] bg-gradient-to-r from-[#0E111A] via-[#141826] to-[#0E111A] p-6 sm:p-8 overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" />
              Ethiopian Squad Finder &amp; Competitive Rosters
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white font-mono tracking-tight">
              TEAMS &amp; SQUAD FINDER
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Find recruiting Ethiopian esports teams, apply for open roster roles, manage campus university squads,
              and prepare for national tournaments.
            </p>
          </div>

          {currentSession.role !== "guest" ? (
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-6 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs uppercase tracking-wider shadow-glow-violet transition flex items-center gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Team</span>
            </button>
          ) : null}
        </div>
      </div>

      {statusNotice && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* 1.5 SQUAD FINDER FILTER BAR */}
      <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams by name, tag, game, region, or university..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#232A42] bg-[#141826] text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyRecruiting(!onlyRecruiting)}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-2 shrink-0 ${
            onlyRecruiting
              ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-300"
              : "bg-[#141826] border-[#232A42] text-slate-300 hover:text-white"
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Recruiting Open Only</span>
        </button>
      </div>

      {/* 2. TEAMS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTeams.map((team) => {
          const isCaptainOrAdmin =
            Boolean(currentUser?.id && currentUser.id === team.captain?.id) ||
            canManageTournaments(currentSession.role);
          const pendingRequests = (team.joinRequests || []).filter((r) => r.status === "pending");
          const alreadyMember = (team.members || []).some(
            (m) => m.id === currentUser?.id || m.tag === currentUser?.gamerTag
          );
          const alreadyRequested = pendingRequests.some(
            (r) => r.gamerId === currentUser?.id
          );

          return (
            <div
              key={team.id}
              className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5 hover:border-[#3A456B] transition shadow-xl flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={team.logo}
                      alt={team.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#232A42] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xl font-black text-white font-mono truncate">{team.name}</h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-violet-950 text-violet-300 border border-violet-700">
                          [{team.tag}]
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{team.gameName} Division</p>
                      <div className="flex items-center gap-3 flex-wrap mt-1">
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-cyan-400" />
                          {team.region}
                        </span>
                        {team.universityName && (
                          <span className="text-[11px] text-amber-300 flex items-center gap-1">
                            <GraduationCap className="w-3 h-3" />
                            {team.universityName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-black text-amber-400 font-mono block">
                      {team.stats?.tournamentsWon ?? 0} Trophies
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono block">
                      {team.stats?.winRate ?? 0}% Win Rate
                    </span>
                    <span
                      className={`mt-1 inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        team.recruitingOpen ?? true
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {team.recruitingOpen ?? true ? "● Recruiting" : "Roster Locked"}
                    </span>
                  </div>
                </div>

                {/* Needed Roles */}
                {(team.recruitingOpen ?? true) && (team.neededRoles || []).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Seeking Roles:</span>
                    {(team.neededRoles || []).map((role) => (
                      <span
                        key={role}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/40 text-emerald-300 border border-emerald-700/40"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                )}

                {/* Roster Members */}
                <div className="space-y-2 pt-2 border-t border-[#232A42]">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block font-mono">
                    Active Starting Roster ({(team.members || []).length} Athletes)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(team.members || []).map((member, idx) => (
                      <div
                        key={member.id || idx}
                        className="p-2 rounded-lg bg-[#141826] border border-[#232A42] flex items-center gap-2"
                      >
                        <img
                          src={member.avatar || "/images/avatars/avatar-viper.svg"}
                          alt={member.tag}
                          className="w-7 h-7 rounded-md object-cover"
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white font-mono truncate block">
                            {member.tag}
                          </span>
                          <span className="text-[9px] text-slate-400 truncate block">{member.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pending Recruitment Applications (Visible to Captain/Organizer/Admin) */}
                {isCaptainOrAdmin && pendingRequests.length > 0 && (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-950/15 space-y-2">
                    <span className="text-[10px] font-bold uppercase text-amber-300 font-mono flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Incoming Tryout Requests ({pendingRequests.length})
                    </span>
                    {pendingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-2.5 rounded-lg bg-[#0E111A] border border-[#232A42] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-white">{req.gamerTag}</span>{" "}
                          <span className="text-[10px] font-mono text-violet-300">({req.role})</span>
                          <p className="text-[11px] text-slate-400 truncate">{req.message}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => respondToTeamRequest(team.id, req.id, "approved")}
                            className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white transition"
                            title="Approve & Add to Roster"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => respondToTeamRequest(team.id, req.id, "rejected")}
                            className="p-1.5 rounded bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white transition"
                            title="Decline Request"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="pt-3 border-t border-[#232A42] flex items-center justify-between gap-2">
                {isCaptainOrAdmin && (
                  <button
                    type="button"
                    onClick={() => toggleTeamRecruiting(team.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#232A42] bg-[#141826] hover:bg-[#1C2237] text-[11px] font-semibold text-slate-300 transition"
                  >
                    {team.recruitingOpen ?? true ? "Close Recruiting" : "Open Recruiting"}
                  </button>
                )}

                {(team.recruitingOpen ?? true) && !alreadyMember && canCompeteAsGamer(currentSession.role) && (
                  <button
                    type="button"
                    disabled={alreadyRequested}
                    onClick={() => {
                      setJoinTargetTeam(team);
                      setJoinRole((team.neededRoles || [])[0] || "Flex");
                    }}
                    className={`ml-auto px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-1.5 transition ${
                      alreadyRequested
                        ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                        : "bg-violet-600/20 hover:bg-violet-600 text-violet-300 hover:text-white border border-violet-500/40"
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{alreadyRequested ? "Application Pending" : "Request to Join"}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE TEAM MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-mono flex items-center gap-2">
                <Layers className="w-5 h-5 text-violet-400" />
                Register Esports Team Roster
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Team Name</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. AAU 4-Kilo Phoenix"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Tag (2-4 Letters)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={teamTag}
                    onChange={(e) => setTeamTag(e.target.value)}
                    placeholder="e.g. AAU"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Esports Title</label>
                  <select
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                  >
                    {SUPPORTED_GAMES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  University Campus (Optional)
                </label>
                <select
                  value={universityId}
                  onChange={(e) => setUniversityId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                >
                  <option value="">Independent Regional Squad</option>
                  {ETHIOPIAN_UNIVERSITIES.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.shortName} — {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Recruiting Roles (Comma-Separated)
                </label>
                <input
                  type="text"
                  value={neededRolesText}
                  onChange={(e) => setNeededRolesText(e.target.value)}
                  placeholder="e.g. Duelist, Controller, Sniper"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs uppercase"
                >
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REQUEST TO JOIN SQUAD MODAL */}
      {joinTargetTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-mono flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                Apply to {joinTargetTeam.name} [{joinTargetTeam.tag}]
              </h3>
              <button
                onClick={() => setJoinTargetTeam(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Role Applying For
                </label>
                <input
                  type="text"
                  required
                  value={joinRole}
                  onChange={(e) => setJoinRole(e.target.value)}
                  placeholder="e.g. Entry Fragger / Controller"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Tryout Pitch / Rank Details
                </label>
                <textarea
                  required
                  rows={3}
                  value={joinMessage}
                  onChange={(e) => setJoinMessage(e.target.value)}
                  placeholder="Share your main agents/heroes, rank tier, and availability for scrims..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-white text-sm"
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setJoinTargetTeam(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase"
                >
                  Submit Tryout Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
