"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Clock, XCircle, Send, CheckCircle2 } from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { getAuthHeaders } from "@/lib/authRole";

interface VerificationRecord {
  id: string;
  gamerTag: string;
  realName: string;
  gameTitle: string;
  submittedProof: string;
  submittedDate: string;
  status: "pending" | "approved" | "rejected";
}

interface VerificationRequestCardProps {
  accountType: "gamer" | "organizer" | "organization";
  defaultSubjectTitle?: string;
}

export function VerificationRequestCard({
  accountType,
  defaultSubjectTitle,
}: VerificationRequestCardProps) {
  const { currentSession, currentUser } = useEthora();
  const [gameOrCategory, setGameOrCategory] = useState(
    defaultSubjectTitle ||
      (accountType === "gamer"
        ? currentUser?.connectedGames?.[0]?.gameName || "Valorant"
        : accountType === "organization"
        ? "Esports Organization"
        : "Tournament Organizer")
  );
  const [proofText, setProofText] = useState("");
  const [existingReq, setExistingReq] = useState<VerificationRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const subjectTag = currentUser?.gamerTag || currentSession.tag;
  const subjectName = currentUser?.realName || currentSession.name;

  useEffect(() => {
    if (!subjectTag) return;
    fetch(`/api/admin/verifications?tag=${encodeURIComponent(subjectTag)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.queue) && data.queue.length > 0) {
          setExistingReq(data.queue[0]);
        }
      })
      .catch(() => {});
  }, [subjectTag]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofText.trim()) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/verifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(currentSession),
        },
        body: JSON.stringify({
          gamerTag: subjectTag,
          realName: subjectName,
          gameTitle: gameOrCategory,
          accountType,
          organizationId: currentSession.organizationId,
          submittedProof: proofText.trim(),
        }),
      });
      const data = await res.json();
      if (data.success && data.verification) {
        setExistingReq(data.verification);
        setProofText("");
        setFeedback("Verification request submitted! An ETHORA Administrator will review it in /admin.");
      } else {
        setFeedback(data.error || "Could not submit verification request.");
      }
    } catch {
      setFeedback("Network error while submitting verification request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="verify"
      className="rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4 shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Official ETHORA Verification Request
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {accountType === "gamer"
              ? "Request Verified Athlete status from Platform Admins by providing rank or ID proof."
              : "Request Verified Organizer / Organization status from Platform Admins before hosting paid cups."}
          </p>
        </div>

        {existingReq && (
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase inline-flex items-center gap-1.5 border ${
              existingReq.status === "approved"
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : existingReq.status === "rejected"
                ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                : "bg-amber-500/15 text-amber-300 border-amber-500/30"
            }`}
          >
            {existingReq.status === "approved" ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : existingReq.status === "rejected" ? (
              <XCircle className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>Admin Review: {existingReq.status}</span>
          </span>
        )}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium">
          {feedback}
        </div>
      )}

      {existingReq && existingReq.status === "pending" ? (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-amber-200 space-y-1">
          <p className="font-bold">Request Pending Administrator Review</p>
          <p className="text-slate-300">
            Submitted on {existingReq.submittedDate} ({existingReq.gameTitle}):{" "}
            <span className="text-white">{existingReq.submittedProof}</span>
          </p>
          <p className="text-[11px] text-slate-400">
            Only ETHORA Administrators can approve or reject verification requests.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                {accountType === "gamer" ? "Primary Game / Category" : "Account Type"}
              </label>
              <input
                type="text"
                required
                value={gameOrCategory}
                onChange={(e) => setGameOrCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#232A42] bg-[#141826] text-xs text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                Verification Proof (In-Game ID, Screenshot Link, or Hub Registration)
              </label>
              <input
                type="text"
                required
                value={proofText}
                onChange={(e) => setProofText(e.target.value)}
                placeholder={
                  accountType === "gamer"
                    ? "e.g. Valorant Tracker URL + National Student ID / Cafe confirmation"
                    : "e.g. Addis Wolves LAN Hub Registration + Telegram @ethora_ranker_bot host handle"
                }
                className="w-full px-3 py-2 rounded-xl border border-[#232A42] bg-[#141826] text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Submitting..." : "Submit Verification Request"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
