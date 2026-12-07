"use client";

import React, { useEffect, useState } from "react";
import { Download, Copy, Check, X, Share2, Smartphone, Monitor } from "lucide-react";
import type { BracketMatch, GamerProfile, Tournament } from "@/data/mockData";
import {
  generateMatchShareCard,
  generatePlayerShareCard,
  type ShareCardFormat,
} from "@/lib/shareCardGenerator";

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  mode: "player" | "match";
  profile?: GamerProfile;
  match?: BracketMatch;
  tournament?: Tournament;
}

export function ShareCardModal({
  open,
  onClose,
  mode,
  profile,
  match,
  tournament,
}: ShareCardModalProps) {
  const [format, setFormat] = useState<ShareCardFormat>("story");
  const [dataUrl, setDataUrl] = useState<string>("");
  const [generating, setGenerating] = useState<boolean>(false);
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setGenerating(true);

    const run = async () => {
      try {
        const url =
          mode === "player" && profile
            ? await generatePlayerShareCard(profile, format)
            : mode === "match" && match && tournament
            ? await generateMatchShareCard(match, tournament, format)
            : "";
        if (active) setDataUrl(url);
      } finally {
        if (active) setGenerating(false);
      }
    };
    run();

    return () => {
      active = false;
    };
  }, [open, mode, profile, match, tournament, format]);

  if (!open) return null;

  const fileName =
    mode === "player" && profile
      ? `ethora-${profile.gamerTag.toLowerCase()}-${format}.png`
      : `ethora-match-${match?.matchNumber || "recap"}-${format}.png`;

  const shareCaption =
    mode === "player" && profile
      ? `${profile.gamerTag} (#${profile.nationalRank} Ethiopia · ${profile.ratingPoints} Elo · ${profile.stats?.winRate ?? 0}% WR) on ETHORA! @ethora_ranker_bot`
      : match && tournament
      ? `${match.participant1.name} ${match.participant1.score ?? 0} - ${match.participant2.score ?? 0} ${match.participant2.name} | ${tournament.title} (${match.proofVerified ? "Verified" : "Match Recap"}) @ethora_ranker_bot`
      : "Compete on ETHORA @ethora_ranker_bot";

  const handleCopyCaption = () => {
    navigator.clipboard?.writeText(shareCaption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="max-w-lg w-full rounded-2xl border border-[#232A42] bg-[#0E111A] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#232A42] pb-3">
          <div>
            <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
              <Share2 className="w-4 h-4 text-violet-400" />
              {mode === "player" ? "Shareable Athlete Card" : "Shareable Match Recap"}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Sized for Telegram, TikTok, and Instagram Stories
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Close share card modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setFormat("story")}
            className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
              format === "story"
                ? "bg-violet-600 border-violet-500 text-white"
                : "bg-[#141826] border-[#232A42] text-slate-300 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Story (9:16)</span>
          </button>
          <button
            type="button"
            onClick={() => setFormat("landscape")}
            className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
              format === "landscape"
                ? "bg-violet-600 border-violet-500 text-white"
                : "bg-[#141826] border-[#232A42] text-slate-300 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Feed Card (16:9)</span>
          </button>
        </div>

        {/* Rendered PNG Preview */}
        <div className="rounded-xl border border-[#232A42] bg-[#08090F] p-3 flex items-center justify-center min-h-[240px]">
          {generating ? (
            <span className="text-xs text-slate-400 font-mono">Rendering PNG card...</span>
          ) : dataUrl ? (
            <img
              src={dataUrl}
              alt="Generated ETHORA share card preview"
              className="max-h-[400px] w-auto rounded-lg object-contain border border-white/10"
            />
          ) : (
            <span className="text-xs text-rose-400">Unable to render card preview.</span>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          {dataUrl && (
            <a
              href={dataUrl}
              download={fileName}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleCopyCaption}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#232A42] bg-[#141826] hover:border-violet-500/50 text-slate-200 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            {copiedCaption ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copiedCaption ? "Caption Copied!" : "Copy Story Caption"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
