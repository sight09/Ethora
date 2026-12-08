"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Bell,
  CreditCard,
  Eye,
  X,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { getAuthHeaders } from "@/lib/authRole";
import { SUPPORTED_GAMES } from "@/data/games";
import { getEvidenceForDispute } from "@/data/mockEvidence";
import type { DisputeReport } from "@/data/mockData";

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
    notifications,
    markAllNotificationsRead,
    updateRegistrationStatus,
    resolveDispute,
    currentSession,
    refreshOrganizations,
    refreshGamers,
    refreshTournaments,
    refreshNotifications,
  } = useEthora();

  const [activeTab, setActiveTab] = useState<"overview" | "payments" | "verifications" | "disputes" | "audit">("payments");
  const [entryFilter, setEntryFilter] = useState<"pending" | "all" | "approved" | "rejected">("pending");
  const [previewDispute, setPreviewDispute] = useState<DisputeReport | null>(null);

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

  // Fetch live verification queue, tournaments, and admin notifications from DB
  useEffect(() => {
    fetch("/api/admin/verifications")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.queue) && data.queue.length > 0) {
          setVerificationQueue(data.queue);
        }
      })
      .catch(() => {});
    refreshTournaments();
    refreshNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allEntries = tournaments.flatMap((t) =>
    (t.registrations || []).map((r) => ({
      ...r,
      tournamentTitle: t.title,
      tournamentGame: t.gameName,
      entryFeeETB: t.entryFeeETB,
    }))
  );
  const pendingEntries = allEntries.filter((e) => e.status === "pending");
  const visibleEntries = allEntries.filter((e) =>
    entryFilter === "all" ? true : e.status === entryFilter
  );
  const unreadPaymentAlerts = notifications.filter(
    (n) => !n.read && (n.type === "payment" || n.type === "tournament")
  );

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

      {/* 2. ADMIN PAYMENT & NOTIFICATION ALERTS */}
      {(unreadPaymentAlerts.length > 0 || pendingEntries.length > 0) && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-200">
                  Admin Payment &amp; Entry Alerts ({pendingEntries.length} pending approval)
                </h2>
                <p className="text-xs text-slate-300">
                  Review Telebirr &amp; Chapa payments below and approve gamers to enter tournaments.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {unreadPaymentAlerts.length > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/30 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/10"
                >
                  Mark Alerts Read
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab("payments")}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Review Entries ({pendingEntries.length})
              </button>
            </div>
          </div>

          {unreadPaymentAlerts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {unreadPaymentAlerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="p-2.5 rounded-xl bg-[#0E111A] border border-emerald-500/25 text-xs flex items-start justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-white block">{alert.title}</span>
                    <span className="text-[11px] text-slate-300">{alert.message}</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono shrink-0">{alert.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. ADMIN METRICS */}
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
            { id: "payments", label: `Payments & Entries (${pendingEntries.length})` },
            { id: "verifications", label: `Verifications (${(verificationQueue || []).filter(v => v.status === "pending").length})` },
            { id: "disputes", label: `Fair Play Disputes (${(disputes || []).filter(d => d.status === "open").length})` },
            { id: "overview", label: "System Health & Games" },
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

      {/* 3.5 PAYMENTS & TOURNAMENT ENTRIES APPROVAL TAB */}
      {activeTab === "payments" && (
        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                TELEBIRR &amp; CHAPA ENTRY APPROVAL QUEUE
              </h3>
              <p className="text-xs text-slate-400">
                Verify Telebirr, Chapa, and CBE Birr transaction receipts and approve gamers to enter competitions.
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(["pending", "all", "approved", "rejected"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setEntryFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase transition ${
                    entryFilter === f
                      ? "bg-emerald-600 text-white"
                      : "bg-[#141826] text-slate-400 hover:text-white border border-[#232A42]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {visibleEntries.length === 0 ? (
            <div className="p-8 rounded-xl border border-[#232A42] bg-[#141826] text-center text-xs text-slate-400">
              No {entryFilter === "all" ? "" : entryFilter} tournament entry payments right now.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl border border-[#232A42] bg-[#141826] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white font-mono">{entry.gamerTag}</span>
                      <span className="text-xs text-slate-400">({entry.realName} • IGN: {entry.inGameName})</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-violet-950 text-violet-300 border border-violet-700/40">
                        {entry.tournamentTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold ${
                          entry.paymentStatus === "paid"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-300 border border-slate-700"
                        }`}
                      >
                        {entry.paymentMethod || "Free Entry"} · {entry.amountETB ? `ETB ${entry.amountETB}` : "0 ETB"}
                      </span>
                      {entry.transactionRef && (
                        <span className="font-mono text-cyan-300 text-[11px]">
                          Ref: {entry.transactionRef}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Submitted: {entry.registeredAt}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {entry.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            updateRegistrationStatus(entry.tournamentId, entry.id, "approved", true);
                            markAllNotificationsRead();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify Payment &amp; Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateRegistrationStatus(entry.tournamentId, entry.id, "rejected")
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold transition flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase font-mono ${
                          entry.status === "approved"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {entry.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
                      <button
                        type="button"
                        onClick={() => setPreviewDispute(d)}
                        className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-mono font-bold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect Evidence
                      </button>
                      <Link
                        href={
                          d.evidenceUrl && !d.evidenceUrl.includes("ethora.et/evidence")
                            ? d.evidenceUrl
                            : `/evidence/${d.id}`
                        }
                        target={
                          d.evidenceUrl &&
                          d.evidenceUrl.startsWith("http") &&
                          !d.evidenceUrl.includes("ethora.et/evidence")
                            ? "_blank"
                            : undefined
                        }
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:underline font-mono"
                      >
                        Full Evidence Dossier →
                      </Link>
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

      {/* Quick Evidence Inspection Modal */}
      {previewDispute && (() => {
        const dossier = getEvidenceForDispute(previewDispute);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-3xl rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-[#232A42] pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase text-cyan-400">
                    Case #{previewDispute.id.toUpperCase()} • {dossier.captureSource}
                  </span>
                  <h4 className="text-lg font-black text-white mt-0.5">{dossier.title}</h4>
                  <p className="text-xs text-slate-400 font-mono">
                    {previewDispute.reporterTag} vs {previewDispute.accusedTag} • {previewDispute.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDispute(null)}
                  className="p-2 rounded-lg bg-[#141826] border border-[#232A42] text-slate-400 hover:text-white"
                  aria-label="Close evidence preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#232A42] bg-[#080B12]">
                <img src={dossier.screenshotUrl} alt={dossier.title} className="w-full h-auto block" />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{dossier.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {dossier.highlights.map((h) => (
                  <div key={h.label} className="p-2.5 rounded-xl bg-[#141826] border border-[#232A42]">
                    <div className="text-[10px] font-mono text-slate-400 uppercase">{h.label}</div>
                    <div className="text-xs font-bold font-mono text-white mt-0.5">{h.value}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#232A42]">
                <Link
                  href={`/evidence/${previewDispute.id}`}
                  className="text-xs font-mono font-bold text-cyan-400 hover:underline"
                >
                  Open Full Telemetry Dossier →
                </Link>
                <div className="flex items-center gap-2">
                  {previewDispute.status === "open" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          resolveDispute(previewDispute.id, "upheld", "Dispute upheld; -15 Fair Play Trust applied");
                          setPreviewDispute(null);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition"
                      >
                        Uphold (-15 Trust)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resolveDispute(previewDispute.id, "dismissed", "Insufficient evidence; dismissed");
                          setPreviewDispute(null);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                      >
                        Dismiss
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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

