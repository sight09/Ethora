"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Swords,
  Trophy,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  FileText,
  UserCheck,
  Copy,
  Check,
  KeyRound,
  Flag,
  Radio,
  ShieldCheck,
  Upload,
  Share2,
} from "lucide-react";
import { useEthora } from "@/context/EthoraContext";
import { formatETB } from "@/lib/utils";
import { BracketMatch } from "@/data/mockData";
import { EthiopianCheckoutModal } from "@/components/tournament/EthiopianCheckoutModal";
import { compressAndEncodeImage } from "@/lib/imageUpload";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { canCompeteAsGamer, canManageTournaments } from "@/lib/authRole";

export default function TournamentDetailPage() {
  const params = useParams();
  const tournamentId = params?.id as string;
  const {
    tournaments,
    currentUser,
    currentSession,
    registerForTournament,
    cancelRegistration,
    updateBracketMatch,
    updateMatchRoom,
    generateTournamentBracket,
    submitDispute,
  } = useEthora();

  const [activeTab, setActiveTab] = useState<"overview" | "bracket" | "teams" | "rules">("bracket");
  const [inGameName, setInGameName] = useState("");
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [activeMatch, setActiveMatch] = useState<BracketMatch | null>(null);
  const [score1, setScore1] = useState(2);
  const [score2, setScore2] = useState(1);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [roomPassInput, setRoomPassInput] = useState("");
  const [instructionsInput, setInstructionsInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [disputeMode, setDisputeMode] = useState(false);
  const [disputeReason, setDisputeReason] = useState("Score Reporting Mismatch");
  const [disputeEvidence, setDisputeEvidence] = useState("");
  const [disputeDetails, setDisputeDetails] = useState("");
  const [disputeSubmitted, setDisputeSubmitted] = useState(false);
  const [roomFeedback, setRoomFeedback] = useState<string | null>(null);
  const [proofScreenshotInput, setProofScreenshotInput] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [verifyResultOnLock, setVerifyResultOnLock] = useState(true);
  const [shareMatchTarget, setShareMatchTarget] = useState<BracketMatch | null>(null);

  const tournament = tournaments.find((t) => t.id === tournamentId) || tournaments[0];

  const userRegistration = currentUser
    ? tournament.registrations.find((r) => r.gamerId === currentUser.id)
    : null;

  const isOrganizer = canManageTournaments(currentSession.role);
  const canCompete = canCompeteAsGamer(currentSession.role);

  const openMatchRoom = (m: BracketMatch) => {
    setActiveMatch(m);
    setScore1(m.participant1.score ?? 0);
    setScore2(m.participant2.score ?? 0);
    setRoomCodeInput(m.roomCode || `ETH-${m.matchNumber}0${m.round}`);
    setRoomPassInput(m.roomPassword || "ETHORA26");
    setInstructionsInput(
      m.instructions || "Check in 15 minutes before scheduled start. Capture post-match scoreboard screenshot."
    );
    setDisputeMode(false);
    setDisputeSubmitted(false);
    setRoomFeedback(null);
    setProofScreenshotInput(m.proofScreenshot || "");
    setVerifyResultOnLock(m.proofVerified ?? true);
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    const winnerId =
      score1 >= score2
        ? activeMatch.participant1.id
        : activeMatch.participant2.id;
    updateBracketMatch(
      tournament.id,
      activeMatch.id,
      Number(score1),
      Number(score2),
      winnerId,
      {
        proofVerified: verifyResultOnLock,
        proofScreenshot: proofScreenshotInput.trim() || undefined,
        verifiedBy: currentSession.tag || tournament.organizer.name,
      }
    );
    setActiveMatch(null);
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeMatch) return;
    try {
      setUploadingProof(true);
      const compressed = await compressAndEncodeImage(file, {
        maxWidth: 900,
        maxHeight: 700,
        quality: 0.78,
      });
      setProofScreenshotInput(compressed);
      updateMatchRoom(tournament.id, activeMatch.id, {
        proofScreenshot: compressed,
      });
      setActiveMatch({ ...activeMatch, proofScreenshot: compressed });
      setRoomFeedback("Match proof screenshot uploaded and attached.");
    } catch {
      setRoomFeedback("Could not read screenshot file. Try pasting an image URL instead.");
    } finally {
      setUploadingProof(false);
    }
  };

  const handleConfirmMatchProof = (slot: 1 | 2) => {
    if (!activeMatch) return;
    const updates: Partial<BracketMatch> = {
      claimedScore1: Number(score1),
      claimedScore2: Number(score2),
      claimedByTag: activeMatch.claimedByTag || currentUser?.gamerTag || currentSession.tag || "Player",
      proofScreenshot: proofScreenshotInput.trim() || activeMatch.proofScreenshot,
      ...(slot === 1 ? { confirmedByP1: true } : { confirmedByP2: true }),
    };

    const nextMatch: BracketMatch = { ...activeMatch, ...updates };
    const bothConfirmed = Boolean(nextMatch.confirmedByP1 && nextMatch.confirmedByP2 && nextMatch.proofScreenshot);
    updateMatchRoom(tournament.id, activeMatch.id, updates);

    if (bothConfirmed) {
      const p1Won = Number(score1) >= Number(score2);
      setActiveMatch({
        ...nextMatch,
        proofVerified: true,
        status: "completed",
        participant1: { ...nextMatch.participant1, score: Number(score1), isWinner: p1Won },
        participant2: { ...nextMatch.participant2, score: Number(score2), isWinner: !p1Won },
      });
      setRoomFeedback("Both players confirmed score & proof — Match is now VERIFIED and counted toward rankings!");
    } else {
      setActiveMatch(nextMatch);
      setRoomFeedback(
        `Player ${slot} confirmation saved.${!nextMatch.proofScreenshot ? " Upload a match screenshot to complete proof verification." : " Waiting for opponent confirmation or referee lock."}`
      );
    }
  };

  const handleClaimScore = () => {
    if (!activeMatch) return;
    const claimedBy = currentUser?.gamerTag || currentSession.tag || "Team Captain";
    updateMatchRoom(tournament.id, activeMatch.id, {
      claimedScore1: Number(score1),
      claimedScore2: Number(score2),
      claimedByTag: claimedBy,
      status: activeMatch.status === "scheduled" ? "in_progress" : activeMatch.status,
    });
    setActiveMatch({
      ...activeMatch,
      claimedScore1: Number(score1),
      claimedScore2: Number(score2),
      claimedByTag: claimedBy,
    });
    setRoomFeedback(`Score claim (${score1}-${score2}) recorded by ${claimedBy}. Awaiting organizer lock.`);
  };

  const handleReadyCheckIn = () => {
    if (!activeMatch) return;
    const myId = currentUser?.id || currentSession.tag || "participant";
    const currentReady = activeMatch.readyParticipants || [];
    const nextReady = currentReady.includes(myId)
      ? currentReady
      : [...currentReady, myId];
    updateMatchRoom(tournament.id, activeMatch.id, {
      readyParticipants: nextReady,
      status: activeMatch.status === "scheduled" ? "in_progress" : activeMatch.status,
    });
    setActiveMatch({
      ...activeMatch,
      readyParticipants: nextReady,
      status: activeMatch.status === "scheduled" ? "in_progress" : activeMatch.status,
    });
    setRoomFeedback("You are checked in and marked READY for this match.");
  };

  const handleSaveRoomCredentials = () => {
    if (!activeMatch) return;
    updateMatchRoom(tournament.id, activeMatch.id, {
      roomCode: roomCodeInput,
      roomPassword: roomPassInput,
      instructions: instructionsInput,
      status: activeMatch.status === "scheduled" ? "in_progress" : activeMatch.status,
    });
    setActiveMatch({
      ...activeMatch,
      roomCode: roomCodeInput,
      roomPassword: roomPassInput,
      instructions: instructionsInput,
      status: activeMatch.status === "scheduled" ? "in_progress" : activeMatch.status,
    });
    setRoomFeedback("Lobby credentials & match instructions saved to live Match Room.");
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    const myTag = currentUser?.gamerTag || currentSession.tag || "Competitor";
    const opponentTag =
      activeMatch.participant1.name === myTag
        ? activeMatch.participant2.name
        : activeMatch.participant1.name;

    await submitDispute({
      tournamentId: tournament.id,
      tournamentTitle: tournament.title,
      matchId: activeMatch.id,
      matchLabel: `Round ${activeMatch.round} • Match #${activeMatch.matchNumber} (${activeMatch.participant1.name} vs ${activeMatch.participant2.name})`,
      reporterId: currentUser?.id || "gamer-viper",
      reporterTag: myTag,
      accusedTag: opponentTag,
      reason: disputeReason,
      evidenceUrl: disputeEvidence,
      details: disputeDetails,
    });
    setDisputeSubmitted(true);
    setDisputeMode(false);
    setDisputeDetails("");
    setDisputeEvidence("");
    setRoomFeedback("Dispute submitted to ETHORA Fair Play Council (/admin).");
  };

  // Group bracket matches by round
  const round1Matches = tournament.brackets?.filter((m) => m.round === 1) || [];
  const round2Matches = tournament.brackets?.filter((m) => m.round === 2) || [];
  const round3Matches = tournament.brackets?.filter((m) => m.round === 3) || [];

  return (
    <div className="flex-1 w-full pb-16">
      {/* 1. TOURNAMENT HERO BANNER */}
      <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-slate-900 border-b border-[#232A42]">
        <img
          src={tournament.bannerUrl}
          alt={tournament.title}
          className="w-full h-full object-cover opacity-60 filter contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090E] via-[#08090E]/60 to-transparent" />

        <div className="absolute top-4 left-4 sm:top-6 sm:left-6">
          <Link
            href="/tournaments"
            className="px-3.5 py-2 rounded-xl bg-black/60 hover:bg-black/90 text-white text-xs font-bold border border-white/20 backdrop-blur-md flex items-center gap-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Tournaments</span>
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 relative z-10 space-y-8">
        {/* 2. TOURNAMENT HEADER CARD */}
        <div className="rounded-2xl border border-[#232A42] bg-[#0E111A]/95 p-6 sm:p-8 backdrop-blur-xl shadow-2xl flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider bg-violet-950 text-violet-300 border border-violet-600/40 font-mono">
                {tournament.gameName}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                {tournament.format}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {tournament.venueType}
              </span>
              {tournament.leagueCategory === "university" && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  🎓 University Esports League
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white font-mono leading-tight">
              {tournament.title}
            </h1>

            <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap pt-1">
              <span className="flex items-center gap-1.5 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                {tournament.location.venueName} • {tournament.location.regionName}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Starts: {tournament.dates.startsAt}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-500" />
                Organizer: <strong className="text-white">{tournament.organizer.name}</strong>
              </span>
            </div>
          </div>

          {/* Prize Pool and Registration Callout */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 shrink-0">
            <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-center sm:text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                Total Prize Pool
              </span>
              <span className="text-2xl sm:text-3xl font-black text-amber-400 font-mono">
                {formatETB(tournament.prizePoolETB)}
              </span>
              <span className="text-[10px] text-amber-200/70 font-mono block">≈ ${tournament.prizePoolUSD} USD</span>
            </div>

            {/* Registration Action */}
            {userRegistration ? (
              <div
                className={`p-3.5 rounded-xl border text-center space-y-1 ${
                  userRegistration.status === "approved"
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : userRegistration.status === "rejected"
                    ? "border-rose-500/40 bg-rose-500/10"
                    : "border-amber-500/40 bg-amber-500/10"
                }`}
              >
                <div
                  className={`flex items-center justify-center gap-1.5 text-xs font-bold uppercase font-mono ${
                    userRegistration.status === "approved"
                      ? "text-emerald-400"
                      : userRegistration.status === "rejected"
                      ? "text-rose-400"
                      : "text-amber-300"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {userRegistration.status === "pending" && userRegistration.paymentStatus === "paid"
                      ? "Payment Sent · Pending Admin"
                      : `Application: ${userRegistration.status}`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">IGN: {userRegistration.inGameName}</p>
                {userRegistration.transactionRef && (
                  <p className="text-[10px] text-cyan-300 font-mono">
                    {userRegistration.paymentMethod} • {userRegistration.transactionRef}
                  </p>
                )}
                {userRegistration.status === "pending" && (
                  <button
                    onClick={() => cancelRegistration(tournament.id)}
                    className="text-[10px] text-rose-400 hover:text-rose-300 underline pt-1"
                  >
                    Cancel Registration
                  </button>
                )}
              </div>
            ) : tournament.status === "completed" ? (
              <div className="px-5 py-3 rounded-xl border border-[#232A42] bg-[#141826] text-slate-400 text-xs font-bold uppercase text-center">
                Tournament Concluded
              </div>
            ) : isOrganizer ? (
              <div className="px-5 py-3 rounded-xl border border-amber-500/30 bg-amber-950/20 text-amber-300 text-xs font-bold uppercase text-center">
                {currentSession.role === "admin" ? "Admin Oversight View" : "Organizer Management View"}
              </div>
            ) : canCompete ? (
              <button
                onClick={() => {
                  setInGameName(
                    currentUser?.connectedGames?.[0]?.inGameName ||
                      currentUser?.gamerTag ||
                      currentSession.tag ||
                      ""
                  );
                  setRegisterModalOpen(true);
                }}
                className="px-6 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider shadow-glow-violet transition flex items-center justify-center gap-2"
              >
                <Swords className="w-4 h-4" />
                <span>Register Roster / Enter</span>
              </button>
            ) : (
              <Link
                href="/auth/signin"
                className="px-6 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider shadow-glow-violet transition flex items-center justify-center gap-2"
              >
                <Swords className="w-4 h-4" />
                <span>Sign In as Gamer to Register</span>
              </Link>
            )}
          </div>
        </div>

        {/* 2.5 LIVE TOURNAMENT BROADCAST EMBED + TELEGRAM WATCH PARTY */}
        {tournament.streamUrl && (
          <div className="rounded-2xl border border-rose-500/30 bg-[#0E111A] p-4 sm:p-5 space-y-4 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold uppercase flex items-center gap-1.5 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  LIVE BROADCAST
                </span>
                <h3 className="text-sm font-bold text-white font-mono">
                  {tournament.title} — Official Stage Feed
                </h3>
              </div>

              <a
                href="https://t.me/ethora_ranker_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-[#2CA5E0]/20 hover:bg-[#2CA5E0]/30 border border-[#2CA5E0]/40 text-[#38BDF8] text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto"
              >
                <span>Join Live Watch Party on Telegram (@ethora_ranker_bot)</span>
              </a>
            </div>

            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#232A42] bg-black">
              <iframe
                src={tournament.streamUrl}
                title={`${tournament.title} Live Broadcast`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {/* 3. NAVIGATION TABS */}
        <div className="flex items-center gap-2 border-b border-[#232A42] pb-1 overflow-x-auto">
          {(
            [
              { id: "bracket", label: "Interactive Brackets", icon: Swords },
              { id: "overview", label: "Competition Overview", icon: Trophy },
              { id: "teams", label: `Participants (${tournament.registeredCount})`, icon: Users },
              { id: "rules", label: "Official Rules & Schedule", icon: FileText },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition whitespace-nowrap ${isActive
                  ? "bg-violet-600 text-white shadow-glow-violet"
                  : "text-slate-400 hover:text-white hover:bg-[#141826]"
                  }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT: INTERACTIVE BRACKETS & LIVE MATCH CENTER */}
        {activeTab === "bracket" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#232A42] bg-[#0E111A]">
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                  LIVE MATCH CENTER & CHAMPIONSHIP BRACKET
                </h3>
                <p className="text-xs text-slate-400">
                  Click any match card to open its Match Room: view lobby codes, check in, claim scores, or report disputes.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {isOrganizer && (
                  <>
                    <button
                      type="button"
                      onClick={() => generateTournamentBracket(tournament.id)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Auto-Seed Bracket
                    </button>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-600/20 text-violet-300 border border-violet-500/30 flex items-center gap-1.5">
                      Organizer Controls Active
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Bracket Visualizer (3 Rounds) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 overflow-x-auto pb-4">
              {/* Round 1: Quarterfinals */}
              <div className="space-y-4">
                <div className="p-2.5 rounded-lg bg-[#141826] border border-[#232A42] text-center font-mono font-bold text-xs uppercase text-slate-300">
                  Round 1 • Quarterfinals (BO3)
                </div>

                <div className="space-y-4">
                  {round1Matches.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => openMatchRoom(m)}
                      className="rounded-xl border border-[#232A42] bg-[#0E111A] p-3.5 space-y-2 transition shadow-lg cursor-pointer hover:border-violet-500 group"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pb-1.5 border-b border-[#232A42]">
                        <span className="flex items-center gap-1.5">
                          Match #{m.matchNumber}
                          {m.proofVerified && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold inline-flex items-center gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" /> Verified
                            </span>
                          )}
                          <span className="text-violet-400 opacity-0 group-hover:opacity-100 transition">• Open Room →</span>
                        </span>
                        <span className={`font-mono font-bold ${m.status === "in_progress" ? "text-emerald-400" : "text-cyan-300"}`}>
                          {m.status === "in_progress" ? "● LIVE" : m.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Participant 1 */}
                      <div
                        className={`flex items-center justify-between p-2 rounded-lg ${m.participant1.isWinner
                          ? "bg-emerald-950/30 border border-emerald-500/40 text-white font-bold"
                          : "bg-[#141826] text-slate-300"
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={m.participant1.avatar}
                            alt=""
                            className="w-6 h-6 rounded-md object-cover"
                          />
                          <span className="text-xs truncate">{m.participant1.name}</span>
                        </div>
                        <span className="font-mono text-xs font-black">{m.participant1.score ?? 0}</span>
                      </div>

                      {/* Participant 2 */}
                      <div
                        className={`flex items-center justify-between p-2 rounded-lg ${m.participant2.isWinner
                          ? "bg-emerald-950/30 border border-emerald-500/40 text-white font-bold"
                          : "bg-[#141826] text-slate-300"
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={m.participant2.avatar}
                            alt=""
                            className="w-6 h-6 rounded-md object-cover"
                          />
                          <span className="text-xs truncate">{m.participant2.name}</span>
                        </div>
                        <span className="font-mono text-xs font-black">{m.participant2.score ?? 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Round 2: Semifinals */}
              <div className="space-y-4">
                <div className="p-2.5 rounded-lg bg-violet-950/40 border border-violet-700/40 text-center font-mono font-bold text-xs uppercase text-violet-300">
                  Round 2 • Semifinals (BO3)
                </div>

                <div className="space-y-4 pt-8">
                  {round2Matches.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => openMatchRoom(m)}
                      className="rounded-xl border border-[#232A42] bg-[#0E111A] p-3.5 space-y-2 transition shadow-lg cursor-pointer hover:border-violet-500 group"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pb-1.5 border-b border-[#232A42]">
                        <span className="flex items-center gap-1.5">
                          Match #{m.matchNumber}
                          {m.proofVerified && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold inline-flex items-center gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" /> Verified
                            </span>
                          )}
                          <span className="text-violet-400 opacity-0 group-hover:opacity-100 transition">• Open Room →</span>
                        </span>
                        <span className={`font-mono font-bold ${m.status === "in_progress" ? "text-emerald-400" : "text-cyan-300"}`}>
                          {m.status === "in_progress" ? "● LIVE" : m.status.toUpperCase()}
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-between p-2 rounded-lg ${m.participant1.isWinner
                          ? "bg-emerald-950/30 border border-emerald-500/40 text-white font-bold"
                          : "bg-[#141826] text-slate-300"
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={m.participant1.avatar}
                            alt=""
                            className="w-6 h-6 rounded-md object-cover"
                          />
                          <span className="text-xs truncate">{m.participant1.name}</span>
                        </div>
                        <span className="font-mono text-xs font-black">{m.participant1.score ?? 0}</span>
                      </div>

                      <div
                        className={`flex items-center justify-between p-2 rounded-lg ${m.participant2.isWinner
                          ? "bg-emerald-950/30 border border-emerald-500/40 text-white font-bold"
                          : "bg-[#141826] text-slate-300"
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={m.participant2.avatar}
                            alt=""
                            className="w-6 h-6 rounded-md object-cover"
                          />
                          <span className="text-xs truncate">{m.participant2.name}</span>
                        </div>
                        <span className="font-mono text-xs font-black">{m.participant2.score ?? 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Round 3: Grand Finals */}
              <div className="space-y-4">
                <div className="p-2.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-center font-mono font-bold text-xs uppercase text-amber-300">
                  Grand Finals • Millennium Hall Arena (BO5)
                </div>

                <div className="space-y-4 pt-16">
                  {round3Matches.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => openMatchRoom(m)}
                      className="rounded-2xl border-2 border-amber-500/60 bg-[#0E111A] p-5 space-y-3 shadow-glow-gold transition cursor-pointer hover:border-amber-400 group"
                    >
                      <div className="flex items-center justify-between text-[11px] pb-2 border-b border-[#232A42]">
                        <span className="font-bold text-amber-400 flex items-center gap-1.5">
                          <Trophy className="w-3.5 h-3.5" />
                          CHAMPIONSHIP MATCH
                          {m.proofVerified && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold inline-flex items-center gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" /> Verified
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-xs text-emerald-400 font-bold">
                          {m.status === "in_progress" ? "● LIVE" : m.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#141826]">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={m.participant1.avatar}
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                          <span className="text-sm font-bold text-white">{m.participant1.name}</span>
                        </div>
                        <span className="font-mono text-base font-black text-white">
                          {m.participant1.score ?? 0}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-xl bg-[#141826]">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={m.participant2.avatar}
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                          <span className="text-sm font-bold text-white">{m.participant2.name}</span>
                        </div>
                        <span className="font-mono text-base font-black text-white">
                          {m.participant2.score ?? 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: PARTICIPATING TEAMS */}
        {activeTab === "teams" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white font-mono">
                  REGISTERED ROSTERS & APPLICANTS ({tournament.registrations.length})
                </h3>
                <p className="text-xs text-slate-400">Verified participant list with regional representation</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tournament.registrations.map((reg) => (
                <div
                  key={reg.id}
                  className="p-4 rounded-xl border border-[#232A42] bg-[#0E111A] flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={reg.avatar}
                      alt={reg.gamerTag}
                      className="w-12 h-12 rounded-xl object-cover border border-[#232A42]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white font-mono truncate">
                          {reg.gamerTag}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{reg.ethoraId}</span>
                      </div>
                      <span className="text-xs text-slate-400 block truncate">
                        IGN: <strong className="text-violet-300">{reg.inGameName}</strong>
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">{reg.location}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase inline-block ${reg.status === "approved"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : reg.status === "pending"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-slate-800 text-slate-400"
                        }`}
                    >
                      {reg.status}
                    </span>
                    {reg.paymentStatus === "paid" && (
                      <span className="text-[10px] text-cyan-300 font-mono font-bold block">
                        ✓ {reg.paymentMethod?.split(" ")[0] || "PAID"}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 font-mono block">
                      {reg.rankTier}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB CONTENT: RULES & SCHEDULE */}
        {activeTab === "rules" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
              <h3 className="text-base font-bold text-white font-mono">OFFICIAL TOURNAMENT RULES</h3>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc pl-5">
                {tournament.rules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
              <h3 className="text-base font-bold text-white font-mono">BROADCAST & MATCH SCHEDULE</h3>
              <div className="space-y-3">
                {tournament.schedule.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-xs">
                    <span className="font-bold text-white block">{item.phase}</span>
                    <span className="text-violet-400 font-mono block">{item.time}</span>
                    <span className="text-slate-400 text-[11px]">{item.format}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-4">
              <h3 className="text-base font-bold text-white font-mono">ABOUT THIS COMPETITION</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{tournament.description}</p>
            </div>
            <div className="lg:col-span-4 rounded-2xl border border-[#232A42] bg-[#0E111A] p-6 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-white font-mono uppercase">COMPETITION SPECS</h3>
              <div className="space-y-2 text-slate-300">
                <div className="flex justify-between py-1.5 border-b border-[#232A42]">
                  <span className="text-slate-400">Entry Fee</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {tournament.entryFeeETB === 0 ? "FREE ENTRY" : `${tournament.entryFeeETB} ETB`}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#232A42]">
                  <span className="text-slate-400">Venue Address</span>
                  <span className="text-white text-right">{tournament.location.address}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#232A42]">
                  <span className="text-slate-400">Registration Closes</span>
                  <span className="font-mono text-amber-300">{tournament.dates.registrationDeadline}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ETHIOPIAN TELEBIRR, CHAPA & CBE BIRR CHECKOUT & DIGITAL ENTRY PASS MODAL */}
      <EthiopianCheckoutModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        tournament={tournament}
        gamerTag={currentUser?.gamerTag || currentSession.tag || "Competitor"}
        initialInGameName={inGameName}
        onConfirmRegistration={(paymentDetails) =>
          registerForTournament(tournament.id, paymentDetails.inGameName, {
            paymentStatus: paymentDetails.paymentStatus,
            paymentMethod: paymentDetails.paymentMethod,
            transactionRef: paymentDetails.transactionRef,
            amountETB: paymentDetails.amountETB,
          })
        }
      />

      {/* LIVE MATCH ROOM & DISPUTE REPORTING MODAL */}
      {activeMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="max-w-xl w-full rounded-2xl border border-[rgba(168,85,247,0.35)] bg-[#0E111A] p-5 sm:p-6 space-y-5 shadow-2xl my-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#232A42] pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-violet-950 text-violet-300 border border-violet-700">
                    Round {activeMatch.round} • Match #{activeMatch.matchNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${activeMatch.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : activeMatch.status === "in_progress"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        : "bg-slate-800 text-slate-300"
                      }`}
                  >
                    {activeMatch.status === "in_progress" ? "● LIVE MATCH ROOM" : activeMatch.status.toUpperCase()}
                  </span>
                  {activeMatch.proofVerified ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Verified Result
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/10 text-amber-300 border border-amber-500/30">
                      Proof Pending
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white font-mono mt-1.5">
                  {activeMatch.participant1.name} vs {activeMatch.participant2.name}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeMatch.scheduledTime} • {activeMatch.scheduledVenue || tournament.location.venueName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShareMatchTarget(activeMatch)}
                  className="px-2.5 py-1.5 rounded-lg border border-violet-500/30 bg-violet-600/15 hover:bg-violet-600/30 text-violet-200 text-[11px] font-bold flex items-center gap-1 transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Card</span>
                </button>
                <button
                  onClick={() => setActiveMatch(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#141826]"
                >
                  ✕
                </button>
              </div>
            </div>

            {roomFeedback && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{roomFeedback}</span>
              </div>
            )}

            {/* Matchups & Ready-Up Status */}
            <div className="grid grid-cols-2 gap-3">
              {[activeMatch.participant1, activeMatch.participant2].map((p, idx) => {
                const isReady = (activeMatch.readyParticipants || []).includes(p.id);
                return (
                  <div
                    key={p.id || idx}
                    className={`p-3 rounded-xl border ${p.isWinner
                      ? "border-emerald-500/50 bg-emerald-950/20"
                      : "border-[#232A42] bg-[#141826]"
                      } flex items-center gap-2.5`}
                  >
                    <img src={p.avatar} alt={p.name} className="w-9 h-9 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-white truncate block">{p.name}</span>
                      <span className={`text-[10px] font-mono ${isReady ? "text-emerald-400" : "text-slate-400"}`}>
                        {p.isWinner ? "🏆 WINNER" : isReady ? "✓ CHECKED IN" : "Awaiting Check-In"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ready Check-In & Lobby Room Credentials */}
            <div className="rounded-xl border border-[#232A42] bg-[#0A0A12] p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold uppercase text-cyan-300 font-mono flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Official Lobby & Match Instructions
                </span>
                {canCompete && (
                  <button
                    type="button"
                    onClick={handleReadyCheckIn}
                    className="px-3 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Check In / Ready Up
                  </button>
                )}
              </div>

              {isOrganizer ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">Lobby / Room Code</label>
                      <input
                        type="text"
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141826] border border-[#232A42] text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase text-slate-400 block mb-1">Password</label>
                      <input
                        type="text"
                        value={roomPassInput}
                        onChange={(e) => setRoomPassInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141826] border border-[#232A42] text-xs font-mono text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 block mb-1">Match Rules / Server Instructions</label>
                    <input
                      type="text"
                      value={instructionsInput}
                      onChange={(e) => setInstructionsInput(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#141826] border border-[#232A42] text-xs text-slate-200"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveRoomCredentials}
                    className="w-full py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold transition"
                  >
                    Publish Room Code & Set Match LIVE
                  </button>
                </div>
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#141826] border border-[#232A42]">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Lobby Code / Pass</span>
                      <span className="font-mono font-bold text-white">
                        {activeMatch.roomCode || roomCodeInput} / {activeMatch.roomPassword || roomPassInput}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeMatch.roomCode || roomCodeInput);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="px-2.5 py-1 rounded bg-[#0E111A] border border-[#232A42] text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1"
                    >
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedCode ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {activeMatch.instructions || instructionsInput}
                  </p>
                </div>
              )}
            </div>

            {/* Claimed Score Alert if any */}
            {activeMatch.claimedByTag && (
              <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs">
                Latest Claim by <strong>{activeMatch.claimedByTag}</strong>: Score{" "}
                <strong className="font-mono">
                  {activeMatch.claimedScore1} - {activeMatch.claimedScore2}
                </strong>
              </div>
            )}

            {/* Verified Match Proof Section */}
            <div className="rounded-xl border border-[#232A42] bg-[#0A0A12] p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold uppercase text-emerald-300 font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Match Proof (Counts Toward Rankings)
                </span>
                <span className="text-[10px] text-slate-400">
                  Both confirm + screenshot OR Referee lock
                </span>
              </div>

              {/* Screenshot Proof Upload & URL */}
              {(canCompete || isOrganizer) && (
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <label className="cursor-pointer px-3 py-2 rounded-lg border border-violet-500/40 bg-violet-950/30 hover:bg-violet-900/40 text-violet-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingProof ? "Uploading..." : "Upload Screenshot"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={proofScreenshotInput.startsWith("data:") ? "Uploaded screenshot attached ✓" : proofScreenshotInput}
                    onChange={(e) => setProofScreenshotInput(e.target.value)}
                    placeholder="Or paste post-match scoreboard image URL..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#141826] border border-[#232A42] text-xs text-white"
                  />
                </div>
              )}

              {(proofScreenshotInput || activeMatch.proofScreenshot) && (
                <div className="rounded-lg overflow-hidden border border-[#232A42] bg-[#141826] max-h-40 flex items-center justify-center">
                  <img
                    src={proofScreenshotInput || activeMatch.proofScreenshot}
                    alt="Match proof screenshot"
                    className="max-h-40 w-auto object-contain"
                  />
                </div>
              )}

              {/* Dual Player Confirmation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canCompete && !isOrganizer}
                  onClick={() => handleConfirmMatchProof(1)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition flex items-center justify-between ${activeMatch.confirmedByP1
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-[#232A42] bg-[#141826] text-slate-300 hover:border-emerald-500/40"
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  <span className="truncate">{activeMatch.participant1.name}</span>
                  <span>{activeMatch.confirmedByP1 ? "Confirmed ✓" : "Confirm Result"}</span>
                </button>
                <button
                  type="button"
                  disabled={!canCompete && !isOrganizer}
                  onClick={() => handleConfirmMatchProof(2)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition flex items-center justify-between ${activeMatch.confirmedByP2
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-[#232A42] bg-[#141826] text-slate-300 hover:border-emerald-500/40"
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  <span className="truncate">{activeMatch.participant2.name}</span>
                  <span>{activeMatch.confirmedByP2 ? "Confirmed ✓" : "Confirm Result"}</span>
                </button>
              </div>
            </div>

            {/* Score Reporting OR Dispute Form */}
            {!disputeMode ? (
              <form onSubmit={handleSaveScore} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-center space-y-2">
                    <span className="text-xs font-bold text-white truncate block">
                      {activeMatch.participant1.name}
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="99"
                      value={score1}
                      onChange={(e) => setScore1(Number(e.target.value))}
                      className="w-16 mx-auto text-center py-2 rounded-lg bg-[#0E111A] border border-[#232A42] text-xl font-bold font-mono text-white"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-[#141826] border border-[#232A42] text-center space-y-2">
                    <span className="text-xs font-bold text-white truncate block">
                      {activeMatch.participant2.name}
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="99"
                      value={score2}
                      onChange={(e) => setScore2(Number(e.target.value))}
                      className="w-16 mx-auto text-center py-2 rounded-lg bg-[#0E111A] border border-[#232A42] text-xl font-bold font-mono text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {currentSession.role !== "guest" && (
                    <button
                      type="button"
                      onClick={() => setDisputeMode(true)}
                      disabled={disputeSubmitted}
                      className="px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      {disputeSubmitted ? "Dispute Filed" : "Report / Dispute Match"}
                    </button>
                  )}

                  <div className="flex items-center gap-2 ml-auto">
                    {canCompete && (
                      <button
                        type="button"
                        onClick={handleClaimScore}
                        className="px-3.5 py-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-bold transition"
                      >
                        Claim Result
                      </button>
                    )}
                    {isOrganizer && (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[11px] text-emerald-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={verifyResultOnLock}
                            onChange={(e) => setVerifyResultOnLock(e.target.checked)}
                            className="rounded border-[#232A42] bg-[#141826] text-emerald-500"
                          />
                          <span>Verify &amp; Count Elo</span>
                        </label>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs uppercase transition"
                        >
                          {verifyResultOnLock ? "Verify, Lock & Advance" : "Save Provisional"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitDispute} className="space-y-3 p-4 rounded-xl border border-rose-500/30 bg-rose-950/15">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-rose-300 font-mono flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    Submit Fair Play Dispute Report
                  </span>
                  <button
                    type="button"
                    onClick={() => setDisputeMode(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Back
                  </button>
                </div>

                <div>
                  <label className="text-[10px] uppercase text-slate-300 block mb-1">Violation / Dispute Reason</label>
                  <select
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0E111A] border border-[#232A42] text-xs text-white"
                  >
                    <option value="Score Reporting Mismatch">Score Reporting Mismatch</option>
                    <option value="Late Check-In / No-Show">Late Check-In / No-Show</option>
                    <option value="Unauthorized Substitute / Smurf">Unauthorized Substitute / Smurf</option>
                    <option value="Rule Violation / Bug Abuse">Rule Violation / Bug Abuse</option>
                    <option value="Unsportsmanlike Conduct">Unsportsmanlike Conduct</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] uppercase text-slate-300">Evidence Screenshot / Telemetry Packet</label>
                    <button
                      type="button"
                      onClick={() => setDisputeEvidence("/evidence/disp-1")}
                      className="text-[10px] font-mono text-cyan-400 hover:underline"
                    >
                      Attach Sample Match Proof
                    </button>
                  </div>
                  <input
                    type="text"
                    value={disputeEvidence}
                    onChange={(e) => setDisputeEvidence(e.target.value)}
                    placeholder="Leave blank to auto-generate ETHORA evidence packet (or paste URL)"
                    className="w-full px-3 py-2 rounded-lg bg-[#0E111A] border border-[#232A42] text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-slate-300 block mb-1">Incident Details</label>
                  <textarea
                    required
                    rows={2}
                    value={disputeDetails}
                    onChange={(e) => setDisputeDetails(e.target.value)}
                    placeholder="Describe what happened cleanly for the ETHORA Fair Play Council..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0E111A] border border-[#232A42] text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase transition"
                >
                  Submit Evidence to Admin Council
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Shareable Match Card Modal */}
      <ShareCardModal
        open={Boolean(shareMatchTarget)}
        onClose={() => setShareMatchTarget(null)}
        mode="match"
        match={shareMatchTarget || undefined}
        tournament={tournament}
      />
    </div>
  );
}

