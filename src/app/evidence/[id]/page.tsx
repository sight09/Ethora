"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck2,
  Server,
  Terminal,
  ExternalLink,
} from "lucide-react";
import {
  getEvidenceForDispute,
  INITIAL_DISPUTES_SEED,
  type MockEvidenceTelemetry,
} from "@/data/mockEvidence";
import type { DisputeReport } from "@/data/mockData";

export default function DisputeEvidencePage() {
  const params = useParams<{ id: string }>();
  const disputeId = typeof params?.id === "string" ? params.id : "disp-1";

  const [dispute, setDispute] = useState<DisputeReport | null>(() => {
    const seeded = INITIAL_DISPUTES_SEED.find((d) => d.id === disputeId);
    return seeded
      ? ({
          ...seeded,
          status: seeded.status as "open" | "upheld" | "dismissed",
        } as DisputeReport)
      : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/disputes")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.success && Array.isArray(data.disputes)) {
          const match = data.disputes.find((d: DisputeReport) => d.id === disputeId);
          if (match) setDispute(match);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [disputeId]);

  const effectiveDispute: DisputeReport = dispute || {
    id: disputeId,
    tournamentId: "tourn-1",
    tournamentTitle: "ETHORA Pro Circuit Match",
    matchId: "m-qf-1",
    matchLabel: `Archived Match Case (${disputeId})`,
    reporterId: "gamer-viper",
    reporterTag: "Competitor",
    accusedTag: "Opponent",
    reason: "Fair Play Match Review",
    evidenceUrl: `/evidence/${disputeId}`,
    details: "Archived match telemetry and screenshot evidence packet for Fair Play Council verification.",
    status: "open",
  };

  const telemetry: MockEvidenceTelemetry = getEvidenceForDispute(effectiveDispute);

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141826] border border-[#232A42] hover:border-cyan-500/50 text-xs font-bold text-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          Back to Admin Fair Play Tribunal
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/tournaments/${effectiveDispute.tournamentId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-[#232A42] hover:border-slate-600 text-xs font-mono text-cyan-300 transition"
          >
            Tournament Bracket <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Case Header Card */}
      <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#232A42] pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-950/80 border border-rose-700/50 text-rose-300 text-[11px] font-mono font-bold">
                <ShieldAlert className="w-3.5 h-3.5" />
                CASE #{effectiveDispute.id.toUpperCase()}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-cyan-950/60 border border-cyan-700/40 text-cyan-300 text-[11px] font-mono">
                {telemetry.gameTitle}
              </span>
              {loading && (
                <span className="text-[11px] font-mono text-slate-500">Syncing live telemetry...</span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {telemetry.title}
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              {effectiveDispute.tournamentTitle} • {effectiveDispute.matchLabel}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {effectiveDispute.status === "open" ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold uppercase">
                <Clock className="w-3.5 h-3.5" /> Pending Council Ruling
              </span>
            ) : effectiveDispute.status === "upheld" ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono font-bold uppercase">
                <CheckCircle2 className="w-3.5 h-3.5" /> Upheld (-15 Trust)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono font-bold uppercase">
                <XCircle className="w-3.5 h-3.5" /> Dismissed
              </span>
            )}
          </div>
        </div>

        {/* Parties & Violation Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#141826] border border-[#232A42]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Reporting Competitor</div>
            <div className="text-sm font-bold text-emerald-400 mt-1">{effectiveDispute.reporterTag}</div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">ID: {effectiveDispute.reporterId}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#141826] border border-[#232A42]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Accused Competitor</div>
            <div className="text-sm font-bold text-rose-400 mt-1">{effectiveDispute.accusedTag}</div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">Reason: {effectiveDispute.reason}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#141826] border border-[#232A42]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Verification Source</div>
            <div className="text-xs font-bold text-white mt-1">{telemetry.captureSource}</div>
            <div className="text-[11px] font-mono text-cyan-400 mt-0.5 truncate">{telemetry.verificationHash}</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#141826] border border-[#232A42] space-y-1">
          <div className="text-[10px] font-mono uppercase text-slate-400">Incident Brief</div>
          <p className="text-sm text-slate-200 leading-relaxed">{telemetry.summary}</p>
        </div>
      </div>

      {/* Screenshot Capture + Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#232A42] bg-[#0E111A] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-cyan-400" />
              CAPTURED MATCH PROOF SCREENSHOT
            </h2>
            <span className="text-[11px] font-mono text-slate-400">{telemetry.capturedAt}</span>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#232A42] bg-[#080B12]">
            <img
              src={telemetry.screenshotUrl}
              alt={telemetry.title}
              className="w-full h-auto block"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-5 space-y-4">
          <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            TELEMETRY INDICATORS
          </h2>
          <div className="space-y-2.5">
            {telemetry.highlights.map((h) => (
              <div
                key={h.label}
                className={`p-3 rounded-xl border ${
                  h.severity === "critical"
                    ? "bg-rose-950/40 border-rose-700/40"
                    : h.severity === "warning"
                    ? "bg-amber-950/30 border-amber-700/40"
                    : "bg-[#141826] border-[#232A42]"
                }`}
              >
                <div className="text-[10px] uppercase font-mono text-slate-400">{h.label}</div>
                <div
                  className={`text-xs font-bold font-mono mt-0.5 ${
                    h.severity === "critical"
                      ? "text-rose-300"
                      : h.severity === "warning"
                      ? "text-amber-300"
                      : "text-white"
                  }`}
                >
                  {h.value}
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-[11px] font-mono text-slate-400">
            Relay Node: <span className="text-cyan-300">{telemetry.serverNode}</span>
          </div>
        </div>
      </div>

      {/* Audit Timeline Logs */}
      <div className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
        <h2 className="text-sm font-bold text-white font-mono flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          SERVER MATCH & ANTI-CHEAT AUDIT LOG
        </h2>
        <div className="space-y-2 font-mono text-xs">
          {telemetry.auditLogs.map((log, idx) => (
            <div
              key={`${log.timestamp}-${idx}`}
              className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3 rounded-xl bg-[#141826] border border-[#232A42]"
            >
              <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase w-fit shrink-0 ${
                  log.level === "alert"
                    ? "bg-rose-950 text-rose-300 border border-rose-700/50"
                    : log.level === "warn"
                    ? "bg-amber-950 text-amber-300 border border-amber-700/50"
                    : "bg-cyan-950 text-cyan-300 border border-cyan-700/50"
                }`}
              >
                {log.actor}
              </span>
              <span className="text-slate-200">{log.event}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
