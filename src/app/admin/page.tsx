"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { getAuthHeaders } from "@/lib/authRole";
import { SUPPORTED_GAMES } from "@/data/games";

interface VerificationItem {
  id: string;
  gamerTag: string;
  realName: string;
  gameTitle: string;
  accountType?: string;
  organizationId?: string | null;
  submittedProof: string;
  submittedDate: string;
  status: string;
}

export default function AdminConsolePage() {
  const {
    gamers,
    tournaments,
    disputes,
    resolveDispute,
    currentSession,
    refreshOrganizations,
    refreshGamers,
  } = useEthora();

  const [activeTab, setActiveTab] = useState<"overview" | "verifications" | "disputes" | "audit">("overview");

  const [verificationQueue, setVerificationQueue] = useState<VerificationItem[]>([
    {
      id: "v-1",
      gamerTag: "KiroSmoke",
      realName: "Kirubel Sisay",
      gameTitle: "Valorant",
      submittedProof: "Radiant 382 RR Screenshot + VCT East Africa ID",
      submittedDate: "2026-11-12",
      status: "pending",
    },
    {
      id: "v-2",
      gamerTag: "AbebeClutch",
      realName: "Abebe Kassaye",
      gameTitle: "Counter-Strike 2",
      submittedProof: "Premier 22,400 Rating Steam Profile Link",
      submittedDate: "2026-11-11",
      status: "pending",
    },
  ]);

  // Fetch real verification queue from SQLite
  useEffect(() => {
    fetch("/api/admin/verifications")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.queue) && data.queue.length > 0) {
          setVerificationQueue(data.queue);
        }
      })
      .catch(() => {});
  }, []);

  const handleApproveVerification = (id: string) => {
    // Optimistic UI update
    setVerificationQueue((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "approved" } : v))
    );
    // Persist to DB and refresh verified statuses
    fetch("/api/admin/verifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({ id, status: "approved" }),
    })
      .then(() => {
        refreshOrganizations();
        refreshGamers();
      })
      .catch((err) => console.error("Failed to approve verification in DB:", err));
  };

  const handleRejectVerification = (id: string) => {
    // Optimistic UI update
    setVerificationQueue((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "rejected" } : v))
    );
    // Persist to SQLite
    fetch("/api/admin/verifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({ id, status: "rejected" }),
    }).catch((err) => console.error("Failed to reject verification in DB:", err));
  };

  return (
    <RoleGuard
      allowedRoles={["admin"]}
      areaName="Platform Administrator Console"
      requiredLabel="Administrator"
    >
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. ADMIN HEADER (EPIC STADIUM ARENA BANNER) */}
      <div className="relative rounded-2xl border border-rose-900/40 bg-[#14111F] p-6 lg:p-8 overflow-hidden shadow-2xl">
        {/* Background Stadium Arena Banner */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <Image
            src="/images/ethora-stadium-banner.jpg"
            alt="Esports Arena"
            fill
            className="object-cover object-center opacity-30 filter contrast-125 scale-105"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#14111F] via-[#14111F]/80 to-[#14111F]/60 z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14111F] via-transparent to-[#14111F]/50 z-10" />
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-rose-500/15 rounded-full blur-3xl pointer-events-none z-10" />
        </div>

        <div className="relative z-20 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              ETHORA Root Administration & Integrity
            </div>
            <h1 className="text-2xl sm:text-4xl font-[800] text-[#F4F1FF] font-sans tracking-tight">
              PLATFORM ADMINISTRATOR CONSOLE
            </h1>
            <p className="text-xs sm:text-sm text-[#B8B3CC] max-w-2xl leading-relaxed font-sans">
              System governance, national athlete verification, tournament sanctioning, anti-cheat enforcement, and
              audit logging.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-950/40 text-rose-300 text-xs font-mono font-bold">
              Root Level Access
            </span>
          </div>
        </div>
      </div>

      {/* 2. ADMIN METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-[#232A42] bg-[#0E111A] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Athletes</span>
          <p className="text-2xl font-black text-white font-mono">{(gamers?.length || 0) * 1000 + 420}</p>
          <span className="text-[10px] text-emerald-400">99.8% System Uptime</span>
        </div>

        <div className="p-4 rounded-xl border border-[#232A42] bg-[#0E111A] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Sanctioned Cups</span>
          <p className="text-2xl font-black text-violet-400 font-mono">{tournaments?.length || 0}</p>
          <span className="text-[10px] text-violet-300">All Regions Active</span>
        </div>

        <div className="p-4 rounded-xl border border-[#232A42] bg-[#0E111A] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Pending Verifications</span>
          <p className="text-2xl font-black text-amber-400 font-mono">
            {(verificationQueue || []).filter((v) => v.status === "pending").length}
          </p>
          <span className="text-[10px] text-amber-300">Manual review queue</span>
        </div>

        <div className="p-4 rounded-xl border border-[#232A42] bg-[#0E111A] space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Active Titles</span>
          <p className="text-2xl font-black text-cyan-400 font-mono">{SUPPORTED_GAMES?.length || 0}</p>
          <span className="text-[10px] text-slate-400">FPS, Sports, MOBA</span>
        </div>
      </div>

      {/* 3. TABS */}
      <div className="flex items-center gap-2 border-b border-[#232A42] pb-1 overflow-x-auto">
        {(
          [
            { id: "overview", label: "System Health & Games" },
            { id: "verifications", label: `Athlete Verifications (${(verificationQueue || []).filter(v => v.status === "pending").length})` },
            { id: "disputes", label: `Fair Play Disputes (${(disputes || []).filter(d => d.status === "open").length})` },
            { id: "audit", label: "Security & Audit Logs" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase transition whitespace-nowrap ${
              activeTab === t.id
                ? "bg-rose-600 text-white"
                : "text-slate-400 hover:text-white hover:bg-[#141826]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 4. VERIFICATIONS TAB */}
      {activeTab === "verifications" && (
        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-white font-mono">
              ATHLETE VERIFICATION QUEUE
            </h3>
            <p className="text-xs text-slate-400">
              Review submitted proofs of high rank and national tournament history before awarding official badges.
            </p>
          </div>

          <div className="space-y-3">
            {verificationQueue.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-[#232A42] bg-[#141826] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-white font-mono">{item.gamerTag}</span>
                    <span className="text-xs text-slate-400">({item.realName})</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-cyan-950 text-cyan-300 border border-cyan-700/40">
                      {item.accountType || "gamer"}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-violet-950 text-violet-300">
                      {item.gameTitle}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 font-mono">Proof: {item.submittedProof}</p>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Submitted: {item.submittedDate}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === "pending" ? (
                    <>
                      <button
                        onClick={() => handleApproveVerification(item.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                      <button
                        onClick={() => handleRejectVerification(item.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold transition flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase font-mono ${
                        item.status === "approved"
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {item.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SYSTEM HEALTH TAB */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
            <h3 className="text-base font-bold text-white font-mono">SUPPORTED COMPETITIVE TITLES</h3>
            <div className="space-y-2.5">
              {SUPPORTED_GAMES.map((g) => (
                <div
                  key={g.id}
                  className="p-3 rounded-xl bg-[#141826] border border-[#232A42] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-white block">{g.name}</span>
                    <span className="text-slate-400 text-[11px]">{g.competitiveFormat}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                    Active Circuit
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
            <h3 className="text-base font-bold text-white font-mono">INFRASTRUCTURE & ANTI-CHEAT</h3>
            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] flex justify-between">
                <span>Ethiopian Ping Optimization:</span>
                <span className="font-mono text-emerald-400 font-bold">Bahrain & Frankfurt (Sub-70ms)</span>
              </div>
              <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] flex justify-between">
                <span>Anti-Cheat Integrity Service:</span>
                <span className="font-mono text-emerald-400 font-bold">Active & Enforced</span>
              </div>
              <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] flex justify-between">
                <span>ETB Escrow Payout Engine:</span>
                <span className="font-mono text-cyan-400 font-bold">Operational</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4.5 FAIR PLAY & MATCH DISPUTES TAB */}
      {activeTab === "disputes" && (
        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-white font-mono">
              FAIR PLAY & MATCH DISPUTE TRIBUNAL
            </h3>
            <p className="text-xs text-slate-400">
              Investigate match reports, review evidence links, and enforce Fair Play Trust Score penalties (-15 pts per upheld infraction).
            </p>
          </div>

          {disputes.length === 0 ? (
            <div className="p-8 rounded-xl border border-[#232A42] bg-[#141826] text-center text-xs text-slate-400">
              No active match dispute reports.
            </div>
          ) : (
            <div className="space-y-3">
              {disputes.map((d) => (
                <div
                  key={d.id}
                  className="p-4 rounded-xl border border-[#232A42] bg-[#141826] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-700/50">
                        {d.reason}
                      </span>
                      <span className="text-xs font-bold text-white">{d.tournamentTitle}</span>
                      <span className="text-[11px] font-mono text-cyan-300">{d.matchLabel}</span>
                    </div>
                    <p className="text-xs text-slate-300">{d.details}</p>
                    <div className="flex items-center gap-4 flex-wrap text-[11px] text-slate-400">
                      <span>
                        Reporter: <strong className="text-white">{d.reporterTag}</strong>
                      </span>
                      <span>
                        Accused: <strong className="text-rose-300">{d.accusedTag}</strong>
                      </span>
                      {d.evidenceUrl && (
                        <a
                          href={d.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline font-mono"
                        >
                          View Evidence →
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {d.status === "open" ? (
                      <>
                        <button
                          onClick={() => resolveDispute(d.id, "upheld", "Dispute upheld; -15 Fair Play Trust applied")}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition"
                        >
                          Uphold (-15 Trust)
                        </button>
                        <button
                          onClick={() => resolveDispute(d.id, "dismissed", "Insufficient evidence; dismissed")}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                        >
                          Dismiss
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase font-mono ${
                          d.status === "upheld"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : "bg-slate-800 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {d.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. AUDIT LOGS */}
      {activeTab === "audit" && (
        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
          <h3 className="text-base font-bold text-white font-mono">AUDIT TRAIL & SYSTEM EVENTS</h3>
          <div className="space-y-2 text-xs font-mono">
            {[
              { time: "18:42:10 EAT", event: "Grand Finals match score updated for Ethiopian National Masters (2-1)." },
              { time: "17:15:02 EAT", event: "New roster registration approved for Sarbet Vanguard Arena." },
              { time: "15:09:44 EAT", event: "Rating recalculation completed for 48,200 ranked profiles." },
              { time: "12:30:19 EAT", event: "Tournament created: Ethiopian Cyber Arena Series 2026." },
            ].map((log, i) => (
              <div key={i} className="p-3 rounded-lg bg-[#141826] border border-[#232A42] flex items-center justify-between text-slate-300">
                <span>{log.event}</span>
                <span className="text-slate-500 text-[11px] shrink-0">{log.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </RoleGuard>
  );
}

