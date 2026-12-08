"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Building2,
  ArrowRight,
  Download,
  Sparkles,
  Swords,
  Radio,
  FileCheck,
  CreditCard,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Tournament } from "@/data/mockData";
import { formatETB } from "@/lib/utils";
import { useEthora } from "@/context/EthoraContext";
import { getAuthHeaders } from "@/lib/authRole";

export interface EthiopianCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournament: Tournament;
  gamerTag: string;
  initialInGameName?: string;
  onConfirmRegistration: (paymentDetails: {
    paymentStatus: "free" | "paid";
    paymentMethod: string;
    transactionRef: string;
    amountETB: number;
    inGameName: string;
  }) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string } | void;
}

export const EthiopianCheckoutModal: React.FC<EthiopianCheckoutModalProps> = ({
  isOpen,
  onClose,
  tournament,
  gamerTag,
  initialInGameName = "",
  onConfirmRegistration,
}) => {
  const { currentSession } = useEthora();
  const isFree = tournament.entryFeeETB === 0;

  // Checkout Steps: 1: Info, 2: Payment (if entry fee > 0), 3: Digital Receipt (Pending Admin Approval)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [inGameName, setInGameName] = useState(initialInGameName || gamerTag);
  const [paymentProvider, setPaymentProvider] = useState<"telebirr" | "chapa" | "cbe">("telebirr");
  const [phoneNumber, setPhoneNumber] = useState("0911234567");
  const [payerEmail, setPayerEmail] = useState(currentSession.email || "player@ethora.et");
  const [pin, setPin] = useState("");
  const [isProcessingUSSD, setIsProcessingUSSD] = useState(false);
  const [ussdPromptVisible, setUssdPromptVisible] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const [isSubmittingEntry, setIsSubmittingEntry] = useState(false);
  const [providerLabel, setProviderLabel] = useState<string>("");
  const [txRef, setTxRef] = useState<string>("");
  const [assignedSeed] = useState<number>(tournament.registeredCount + 1);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setInGameName(initialInGameName || gamerTag || "");
      setPayerEmail(currentSession.email || "player@ethora.et");
      setPin("");
      setIsProcessingUSSD(false);
      setUssdPromptVisible(false);
      setPaymentError(null);
      setStep1Error(null);
      setFinalizeError(null);
      setIsSubmittingEntry(false);
      setProviderLabel("");
      setTxRef("");
    }
  }, [isOpen, initialInGameName, gamerTag, currentSession.email]);

  if (!isOpen) return null;

  const callMockGateway = async (provider: "telebirr" | "chapa" | "cbe") => {
    setPaymentError(null);
    setIsProcessingUSSD(true);

    try {
      const res = await fetch("/api/payments/mock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(currentSession),
        },
        body: JSON.stringify({
          provider,
          tournamentId: tournament.id,
          amountETB: tournament.entryFeeETB,
          gamerTag,
          phoneNumber,
          payerEmail,
        }),
      });
      const data = await res.json();
      setIsProcessingUSSD(false);

      if (!res.ok || !data.success) {
        setPaymentError(data.error || "Payment authorization failed.");
        return;
      }

      setTxRef(data.transactionRef);
      setProviderLabel(data.providerLabel);
      setUssdPromptVisible(false);
      setStep(3);
    } catch {
      setIsProcessingUSSD(false);
      setPaymentError("Network error contacting mock payment API.");
    }
  };

  // Trigger USSD prompt (Telebirr/CBE) OR direct Chapa Sandbox API payment
  const handleRequestUSSD = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    if (paymentProvider === "chapa") {
      await callMockGateway("chapa");
      return;
    }
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    if (cleanPhone.length < 9) {
      setPaymentError("Please enter a valid Ethiopian mobile number (at least 9 digits, e.g. 0911234567).");
      return;
    }
    setIsProcessingUSSD(true);

    setTimeout(() => {
      setIsProcessingUSSD(false);
      setUssdPromptVisible(true);
    }, 350);
  };

  // Complete USSD PIN authorization via /api/payments/mock
  const handleAuthorizePayment = async () => {
    await callMockGateway(paymentProvider);
  };

  // Final confirmation to save into tournament registrations & notify Admin
  const handleFinalizeEntry = async () => {
    setFinalizeError(null);
    setIsSubmittingEntry(true);
    try {
      const result = await onConfirmRegistration({
        paymentStatus: isFree ? "free" : "paid",
        paymentMethod: isFree
          ? "Sponsored / Free"
          : providerLabel ||
            (paymentProvider === "chapa"
              ? "Chapa Sandbox (Mock API)"
              : paymentProvider === "telebirr"
              ? "Telebirr (Mock API)"
              : "CBE Birr (Mock API)"),
        transactionRef: txRef || `ET-TX-${Math.floor(100000 + Math.random() * 900000)}`,
        amountETB: tournament.entryFeeETB,
        inGameName: inGameName.trim() || gamerTag,
      });
      setIsSubmittingEntry(false);

      if (result && typeof result === "object" && !result.success) {
        setFinalizeError(result.error || "Could not record your tournament registration.");
        return;
      }
      onClose();
    } catch {
      setIsSubmittingEntry(false);
      setFinalizeError("Network error while submitting tournament registration.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg rounded-3xl border border-purple-500/30 bg-[#0E101B] shadow-2xl overflow-hidden flex flex-col font-sans">
        
        {/* Top Header Bar */}
        <div className="px-5 py-4 border-b border-[#232A42] bg-[#141628] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              {step === 3 ? <FileCheck className="w-4 h-4 text-emerald-400" /> : <Swords className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                {step === 3 ? "Sanctioned Entry Pass" : "Tournament Registration & Checkout"}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tournament.title} • {tournament.gameName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg border border-purple-500/20 bg-purple-950/20 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Pills */}
        <div className="px-5 pt-3 pb-1 flex items-center gap-2 border-b border-[#1f243a] bg-[#0c0d17]">
          <div
            className={`flex-1 py-1 rounded-full text-center text-[10px] font-bold font-mono tracking-wider transition ${
              step >= 1 ? "bg-purple-600 text-white" : "bg-[#181a29] text-slate-500"
            }`}
          >
            1. Roster Info
          </div>
          <div
            className={`flex-1 py-1 rounded-full text-center text-[10px] font-bold font-mono tracking-wider transition ${
              step >= 2 ? "bg-purple-600 text-white" : "bg-[#181a29] text-slate-500"
            }`}
          >
            2. {isFree ? "Free Entry" : "Telebirr / Chapa"}
          </div>
          <div
            className={`flex-1 py-1 rounded-full text-center text-[10px] font-bold font-mono tracking-wider transition ${
              step === 3 ? "bg-emerald-600 text-white" : "bg-[#181a29] text-slate-500"
            }`}
          >
            3. Entry Pass
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto max-h-[75vh]">
          {/* ======================================================== */}
          {/* STEP 1: ROSTER & IN-GAME TAG CONFIRMATION                */}
          {/* ======================================================== */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-purple-500/20 bg-[#141829]/60 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Gamer Profile Handle:</span>
                  <span className="font-bold text-white font-mono">{gamerTag}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Tournament Format:</span>
                  <span className="font-bold text-cyan-400">{tournament.format}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Prize Pool:</span>
                  <span className="font-bold text-amber-400 font-mono">{formatETB(tournament.prizePoolETB)}</span>
                </div>
                <div className="pt-2 border-t border-purple-500/20 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Registration Entry Fee:</span>
                  <span className="text-sm font-black text-purple-300 font-mono">
                    {isFree ? "FREE ENTRY (0 ETB)" : formatETB(tournament.entryFeeETB)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Confirm In-Game Name (IGN) / Roster Tag
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={inGameName}
                    onChange={(e) => setInGameName(e.target.value)}
                    placeholder="e.g. ViperX#ET01"
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-500/30 bg-[#161a2e] text-white text-sm font-mono focus:outline-none focus:border-purple-400"
                  />
                  <div className="absolute right-3 top-2.5 text-xs text-purple-400 font-mono font-bold">
                    VERIFIED
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  This identifier will be broadcast on tournament bracket streams and match lobbies.
                </p>
              </div>

              {step1Error && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{step1Error}</span>
                </div>
              )}

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep1Error(null);
                    if (!inGameName.trim()) {
                      setStep1Error("Please enter your In-Game Name (IGN) before continuing.");
                      return;
                    }
                    if (isFree) {
                      setStep(3);
                      setTxRef(`ET-FREE-${Math.floor(100000 + Math.random() * 900000)}`);
                    } else {
                      setStep(2);
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 transition"
                >
                  <span>{isFree ? "Confirm Free Registration" : "Proceed to Ethiopian Checkout"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 2: ETHIOPIAN TELEBIRR, CHAPA & CBE BIRR MOCK GATEWAY */}
          {/* ======================================================== */}
          {step === 2 && paymentError && (
            <div className="mb-4 p-3 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{paymentError}</span>
            </div>
          )}

          {step === 2 && !ussdPromptVisible && (
            <form onSubmit={handleRequestUSSD} className="space-y-4">

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Select Ethiopian Payment Method (Free Mock API)
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* Telebirr */}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentProvider("telebirr");
                      setPaymentError(null);
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition ${
                      paymentProvider === "telebirr"
                        ? "border-[#22D3EE] bg-[#0c2438] text-white shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                        : "border-[#232A42] bg-[#141628] text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold font-mono">telebirr</span>
                    <span className="text-[10px] text-cyan-300">Ethio Telecom</span>
                  </button>

                  {/* Chapa */}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentProvider("chapa");
                      setPaymentError(null);
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition ${
                      paymentProvider === "chapa"
                        ? "border-emerald-400 bg-[#0b261d] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                        : "border-[#232A42] bg-[#141628] text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold font-mono">Chapa</span>
                    <span className="text-[10px] text-emerald-300">Sandbox API</span>
                  </button>

                  {/* CBE Birr */}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentProvider("cbe");
                      setPaymentError(null);
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition ${
                      paymentProvider === "cbe"
                        ? "border-amber-400 bg-[#281e0c] text-white shadow-[0_0_15px_rgba(251,191,36,0.3)]"
                        : "border-[#232A42] bg-[#141628] text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold font-mono">CBE Birr</span>
                    <span className="text-[10px] text-amber-300">Commercial Bank</span>
                  </button>
                </div>
              </div>

              {/* Amount Display */}
              <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">Total Due</span>
                  <span className="text-sm font-black text-white font-mono">
                    {formatETB(tournament.entryFeeETB)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Recipient</span>
                  <span className="text-xs font-bold text-purple-300">ETHORA Escrow (Admin Verified)</span>
                </div>
              </div>

              {/* Provider-Specific Input */}
              {paymentProvider === "chapa" ? (
                <div className="space-y-2.5 p-3 rounded-xl border border-emerald-500/30 bg-[#081a15]">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                      Chapa Payer Email / Receipt Contact
                    </label>
                    <input
                      type="email"
                      required
                      value={payerEmail}
                      onChange={(e) => setPayerEmail(e.target.value)}
                      placeholder="player@ethora.et"
                      className="w-full px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-[#0B1117] text-white text-xs font-mono focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <p className="text-[10px] text-emerald-200/80">
                    Chapa Sandbox simulates instant checkout (Telebirr, CBE, Awash, Cards) and notifies ETHORA Admin to approve your tournament slot.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    {paymentProvider === "telebirr" ? "Telebirr Mobile Number" : "CBE Birr Account Phone"}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-xs text-slate-400 font-mono font-bold">
                      +251
                    </span>
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="0911234567"
                      className="w-full pl-16 pr-4 py-2.5 rounded-xl border border-purple-500/30 bg-[#161a2e] text-white text-sm font-mono focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Dispatches a simulated USSD PIN prompt and notifies ETHORA Admin once paid.
                  </p>
                </div>
              )}

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] text-slate-300 text-xs font-bold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isProcessingUSSD}
                  className={`flex-1 py-3 rounded-xl disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition ${
                    paymentProvider === "chapa"
                      ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30"
                      : "bg-purple-600 hover:bg-purple-500 shadow-purple-600/30"
                  }`}
                >
                  {isProcessingUSSD ? (
                    <span className="flex items-center gap-1.5">
                      <Radio className="w-4 h-4 animate-spin text-white" />
                      {paymentProvider === "chapa" ? "Authorizing via Chapa Mock..." : "Sending USSD Push..."}
                    </span>
                  ) : paymentProvider === "chapa" ? (
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4" />
                      Pay {formatETB(tournament.entryFeeETB)} with Chapa
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      Send USSD PIN Prompt
                    </span>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ======================================================== */}
          {/* STEP 2 (POPUP): INTERACTIVE USSD / PIN SIMULATOR DIALOG  */}
          {/* ======================================================== */}
          {step === 2 && ussdPromptVisible && (
            <div className="p-4 rounded-2xl border-2 border-cyan-400/50 bg-[#091522] space-y-4 animate-scale-up">
              <div className="flex items-center justify-between border-b border-cyan-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                  <span className="text-xs font-bold font-mono text-cyan-300 uppercase tracking-wider">
                    {paymentProvider === "telebirr" ? "Telebirr USSD Push Notification" : "CBE Birr USSD Prompt"}
                  </span>
                </div>
                <span className="text-[11px] text-cyan-400 font-mono">Session #882</span>
              </div>

              <div className="bg-[#050B12] rounded-xl p-3 border border-cyan-500/20 text-xs text-slate-300 space-y-1.5">
                <p className="font-mono text-white">
                  You are authorizing payment of <strong className="text-cyan-400">{formatETB(tournament.entryFeeETB)}</strong> to <span className="text-purple-300 font-semibold">ETHORA ESPORTS NETWORK</span>.
                </p>
                <p className="text-[11px] text-slate-400">
                  Roster: <strong>{inGameName}</strong> • Phone: <strong>+251 {phoneNumber}</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-cyan-300 mb-1.5">
                  Enter 4-Digit Security PIN
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    maxLength={4}
                    autoFocus
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-32 tracking-[0.5em] text-center px-4 py-2 rounded-xl border border-cyan-500/40 bg-[#060D17] text-cyan-300 font-black text-lg focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-[11px] text-slate-400">
                    (Enter any 4-digit PIN for simulation e.g. 1234)
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setUssdPromptVisible(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-700 bg-black/40 text-slate-300 text-xs font-bold hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAuthorizePayment}
                  disabled={pin.length < 4 || isProcessingUSSD}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-black font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                >
                  {isProcessingUSSD ? (
                    <span className="flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 animate-spin" /> Verifying...
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" /> Confirm &amp; Authorize
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 3: SANCTIONED DIGITAL PASS & STAMPED RECEIPT        */}
          {/* ======================================================== */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Official Stamped Pass Card */}
              <div className="relative rounded-3xl border-2 border-purple-500/40 bg-gradient-to-br from-[#120E24] via-[#0D0B1B] to-[#18112E] p-5 shadow-2xl overflow-hidden">
                {/* Background Stamped Watermark */}
                <div className="absolute right-4 top-4 opacity-10 pointer-events-none text-right">
                  <div className="text-6xl font-black font-mono">ETHORA</div>
                  <div className="text-xs uppercase tracking-[0.3em]">OFFICIAL SANCTION</div>
                </div>

                {/* Stamped Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider mb-3">
                  {isFree ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  <span>{isFree ? "ENTRY SUBMITTED • PENDING ADMIN" : "PAYMENT SENT • AWAITING ADMIN APPROVAL"}</span>
                </div>

                <h4 className="text-lg font-black text-white font-mono uppercase tracking-wide">
                  {tournament.title}
                </h4>
                <p className="text-xs text-purple-300 font-semibold mt-0.5">
                  {isFree
                    ? "Registration Request Submitted for Approval"
                    : `Paid via ${providerLabel || "Telebirr / Chapa"} — Admin Notified`}
                </p>

                <div className="my-3.5 grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-black/40 border border-purple-500/20 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Competitor Tag</span>
                    <span className="font-bold text-white font-mono">{gamerTag} ({inGameName})</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Allocated Bracket Seed</span>
                    <span className="font-black text-amber-400 font-mono">SEED #{assignedSeed}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Official Receipt TX</span>
                    <span className="font-bold text-cyan-400 font-mono">{txRef}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Amount Paid</span>
                    <span className="font-bold text-emerald-400 font-mono">
                      {isFree ? "0 ETB (Free Entry)" : formatETB(tournament.entryFeeETB)}
                    </span>
                  </div>
                </div>

                {/* Ethiopian Flag / Venue Accent */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-purple-500/20">
                  <span>Venue: {tournament.location?.venueName || "Addis Ababa"} ({tournament.venueType || "Online"})</span>
                  <span className="font-mono text-purple-300 font-bold">ETHIOPIA ESPORTS NETWORK</span>
                </div>
              </div>

              {finalizeError && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{finalizeError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => alert(`Digital Receipt ${txRef} saved to local clipboard / downloads!`)}
                  className="flex-1 py-2.5 rounded-xl border border-purple-500/30 bg-[#161a2e] hover:bg-[#1f2440] text-slate-200 text-xs font-bold font-mono flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5 text-purple-400" />
                  <span>Download Pass (.PDF)</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmittingEntry}
                  onClick={handleFinalizeEntry}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isSubmittingEntry ? "Submitting..." : "Submit & Notify Admin"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
