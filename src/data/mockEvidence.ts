export const INITIAL_DISPUTES_SEED = [
  {
    id: "disp-1",
    tournamentId: "tourn-1",
    tournamentTitle: "Ethiopian Valorant Masters 2026",
    matchId: "m-qf-2",
    matchLabel: "Quarterfinal #2 (HabeshaPro vs BoleStriker)",
    reporterId: "gamer-habeshapro",
    reporterTag: "HabeshaPro",
    accusedTag: "BoleStriker",
    reason: "Late Check-In & Unauthorized Substitute",
    evidenceUrl: "/evidence/disp-1",
    details:
      "Opponent joined lobby 18 minutes past scheduled 14:00 EAT start with an unregistered fifth player (AddisSmurf#991).",
    status: "open",
  },
  {
    id: "disp-2",
    tournamentId: "tourn-3",
    tournamentTitle: "Addis EA FC 24 Clash",
    matchId: "m-sf-1",
    matchLabel: "Semifinal #1 (MekelleWolf vs DireGhost)",
    reporterId: "gamer-mekellewolf",
    reporterTag: "MekelleWolf",
    accusedTag: "DireGhost",
    reason: "Score Reporting Mismatch",
    evidenceUrl: "/evidence/disp-2",
    details:
      "Match ended 3-1 in full time (90'+2'); opponent claimed a 2-2 disconnect replay despite stable server telemetry.",
    status: "open",
  },
  {
    id: "disp-3",
    tournamentId: "tournament-adama-tekken",
    tournamentTitle: "Adama Tekken 8 Open Championship",
    matchId: "m-qf-1",
    matchLabel: "Round 2 • Match #4 (AdamaKing vs RiftShadow)",
    reporterId: "gamer-viper",
    reporterTag: "AdamaKing",
    accusedTag: "RiftShadow",
    reason: "Rule Violation / Bug Abuse",
    evidenceUrl: "/evidence/disp-3",
    details:
      "Replay frame inspector flagged 14 consecutive 1-frame EWGF sequences with 0.00ms timing variance (prohibited macro script).",
    status: "open",
  },
  {
    id: "disp-4",
    tournamentId: "tourn-2",
    tournamentTitle: "Ethiopia PUBG Mobile Cup",
    matchId: "m-erangel-3",
    matchLabel: "Grand Finals • Erangel Match #3 (HawassaSniper vs SidamaPhantom)",
    reporterId: "gamer-viper",
    reporterTag: "HawassaSniper",
    accusedTag: "SidamaPhantom",
    reason: "Unauthorized Substitute / Smurf",
    evidenceUrl: "/evidence/disp-4",
    details:
      "Mobile-only touchscreen room flagged external USB mouse/keyboard HID bridge driver during final circle kills.",
    status: "open",
  },
];

export interface MockEvidenceTelemetry {
  id: string;
  title: string;
  gameTitle: string;
  serverNode: string;
  capturedAt: string;
  captureSource: string;
  verificationHash: string;
  screenshotUrl: string;
  summary: string;
  highlights: { label: string; value: string; severity?: "normal" | "warning" | "critical" }[];
  auditLogs: { timestamp: string; actor: string; event: string; level: "info" | "warn" | "alert" }[];
}

export const MOCK_EVIDENCE_DOSSIERS: Record<string, MockEvidenceTelemetry> = {
  "disp-1": {
    id: "disp-1",
    title: "Valorant Custom Lobby Roster & Check-In Audit",
    gameTitle: "Valorant",
    serverNode: "riot-bahrain-eth-relay-04",
    capturedAt: "2026-11-12 14:18:22 EAT",
    captureSource: "ETHORA Lobby Telemetry + Reporter Screenshot",
    verificationHash: "sha256:9f84b2c1a7d9e3f01188a5d2e4c77b0192fe83d0",
    screenshotUrl: "/images/evidence/lobby-screenshot-qf2.svg",
    summary:
      "Match lobby QF-2 recorded official check-in closure at 14:00 EAT. Team BoleStriker entered ready state at 14:18:14 EAT (+18m 14s delay) with unregistered Riot ID 'AddisSmurf#991' replacing verified roster member.",
    highlights: [
      { label: "Scheduled Start", value: "14:00:00 EAT", severity: "normal" },
      { label: "Actual Lobby Join", value: "14:18:14 EAT (+18m)", severity: "critical" },
      { label: "Unregistered Slot #5", value: "AddisSmurf#991", severity: "critical" },
      { label: "Verified Sub Slot", value: "None Registered", severity: "warning" },
    ],
    auditLogs: [
      { timestamp: "13:55:02", actor: "ETHORA_BOT", event: "Lobby QF-2 opened; HabeshaPro 5/5 verified players connected.", level: "info" },
      { timestamp: "14:00:00", actor: "SCHEDULER", event: "Official check-in grace countdown started (10m limit).", level: "warn" },
      { timestamp: "14:10:01", actor: "ETHORA_BOT", event: "BoleStriker missed 10-minute grace window (4/5 present).", level: "alert" },
      { timestamp: "14:18:14", actor: "RIOT_API", event: "5th slot filled by unverified Riot ID 'AddisSmurf#991'.", level: "alert" },
      { timestamp: "14:19:05", actor: "HabeshaPro", event: "Dispute filed with lobby roster capture.", level: "info" },
    ],
  },
  "disp-2": {
    id: "disp-2",
    title: "EA FC 24 Full-Time Scoreboard & Disconnect Check",
    gameTitle: "EA FC 24",
    serverNode: "ea-psn-addis-match-19",
    capturedAt: "2026-11-11 19:44:09 EAT",
    captureSource: "PSN Match Capture + ETHORA Score Webhook",
    verificationHash: "sha256:4c2e190a7b8d33f1e56a889c0d112b349a7f6e20",
    screenshotUrl: "/images/evidence/eafc-postmatch-3-1.svg",
    summary:
      "Post-match screen captured at 90'+2' confirms MekelleWolf 3 - 1 DireGhost with full 90-minute match duration and zero packet-drop events recorded on server node.",
    highlights: [
      { label: "Verified Full-Time Score", value: "MekelleWolf 3 - 1 DireGhost", severity: "normal" },
      { label: "Match Duration", value: "90'+2' (Completed)", severity: "normal" },
      { label: "Claimed Disconnect", value: "0 Dropped Packets", severity: "critical" },
      { label: "Reporter Screenshot", value: "Verified EXIF Metadata", severity: "normal" },
    ],
    auditLogs: [
      { timestamp: "19:28:11", actor: "MATCH_SRV", event: "Semifinal #1 kicked off (Ping: 42ms / 46ms).", level: "info" },
      { timestamp: "19:36:40", actor: "EA_FEED", event: "Score update: MekelleWolf 2 - 1 DireGhost (HT).", level: "info" },
      { timestamp: "19:43:51", actor: "EA_FEED", event: "Goal 87' MekelleWolf -> 3 - 1. Connection stable.", level: "info" },
      { timestamp: "19:44:09", actor: "DireGhost", event: "Manual claim submitted: '2-2 disconnect replay'.", level: "alert" },
      { timestamp: "19:44:45", actor: "MekelleWolf", event: "Uploaded full-time scoreboard capture (3-1).", level: "info" },
    ],
  },
  "disp-3": {
    id: "disp-3",
    title: "Tekken 8 Frame & Input Macro Telemetry Capture",
    gameTitle: "Tekken 8",
    serverNode: "bn-adama-lan-node-02",
    capturedAt: "2026-11-12 16:08:50 EAT",
    captureSource: "Input Overlay Recorder + Replay File #TK8-442",
    verificationHash: "sha256:7d1a6f92e4b0c812d3f4a5678b9c0e1123456789",
    screenshotUrl: "/images/evidence/tekken-macro-audit.svg",
    summary:
      "Frame-by-frame input history on Round 3 shows 14 consecutive Electric Wind God Fist inputs with identical 16.67ms frame spacing, flagging hardware turbo/macro script usage.",
    highlights: [
      { label: "Repeated Input Interval", value: "16.67ms exact (14x)", severity: "critical" },
      { label: "Human Variance", value: "0.00ms deviation", severity: "critical" },
      { label: "Replay File ID", value: "TK8-ADAMA-R2-M4", severity: "normal" },
      { label: "Controller Signature", value: "HID Macro Intercept", severity: "warning" },
    ],
    auditLogs: [
      { timestamp: "16:04:12", actor: "REPLAY_SYS", event: "Match started: AdamaKing vs RiftShadow (Best of 3).", level: "info" },
      { timestamp: "16:07:31", actor: "INPUT_AUDIT", event: "Anomalous 1-frame neutral+df+2 loop detected x8.", level: "warn" },
      { timestamp: "16:08:19", actor: "INPUT_AUDIT", event: "Zero variance input sequence repeated 14 times.", level: "alert" },
      { timestamp: "16:08:50", actor: "AdamaKing", event: "Exported replay frame log and filed Fair Play ticket.", level: "info" },
    ],
  },
  "disp-4": {
    id: "disp-4",
    title: "PUBG Mobile Device Integrity & Emulator Check",
    gameTitle: "PUBG Mobile",
    serverNode: "pubgm-ea-room-8821",
    capturedAt: "2026-11-10 21:15:33 EAT",
    captureSource: "Mobile Room Inspector + Spectator Kill-Feed",
    verificationHash: "sha256:b3e8d41f90c2a775e1d8c4b6a2f90e8d7c6b5a43",
    screenshotUrl: "/images/evidence/pubg-emulator-scan.svg",
    summary:
      "Mobile-only championship lobby flagged hardware mouse/keyboard DPI polling signatures during final circle engagement (Erangel Match #3).",
    highlights: [
      { label: "Tournament Rule", value: "Touchscreen Mobile Only", severity: "normal" },
      { label: "Detected Input Driver", value: "USB HID Mouse/KB Bridge", severity: "critical" },
      { label: "Headshot Ratio (Match 3)", value: "84.6% (11/13 kills)", severity: "warning" },
      { label: "Room Observer Note", value: "Instant 180° flick snap", severity: "warning" },
    ],
    auditLogs: [
      { timestamp: "20:52:00", actor: "ROOM_HOST", event: "Erangel Match #3 launched (Mobile-only lock enabled).", level: "info" },
      { timestamp: "21:11:44", actor: "ANTI_CHEAT", event: "High-frequency pointer delta reported on Device #41.", level: "warn" },
      { timestamp: "21:14:20", actor: "SPECTATOR", event: "Clipped 4 rapid flick eliminations in Pochinki.", level: "alert" },
      { timestamp: "21:15:33", actor: "HawassaSniper", event: "Submitted match kill-feed & device scan evidence.", level: "info" },
    ],
  },
};

export interface FallbackDisputeInput {
  id: string;
  tournamentTitle?: string;
  matchLabel?: string;
  reporterTag?: string;
  accusedTag?: string;
  reason?: string;
  details?: string;
  evidenceUrl?: string | null;
  createdAt?: string;
}

export function getEvidenceForDispute(dispute: FallbackDisputeInput): MockEvidenceTelemetry {
  if (MOCK_EVIDENCE_DOSSIERS[dispute.id]) {
    return MOCK_EVIDENCE_DOSSIERS[dispute.id];
  }

  const normalizedReason = (dispute.reason || "").toLowerCase();
  const isScore = normalizedReason.includes("score");
  const isLate = normalizedReason.includes("late") || normalizedReason.includes("sub");
  const isRule = normalizedReason.includes("rule") || normalizedReason.includes("bug") || normalizedReason.includes("macro");

  const screenshotUrl = isScore
    ? "/images/evidence/eafc-postmatch-3-1.svg"
    : isLate
    ? "/images/evidence/lobby-screenshot-qf2.svg"
    : isRule
    ? "/images/evidence/tekken-macro-audit.svg"
    : "/images/evidence/pubg-emulator-scan.svg";

  return {
    id: dispute.id,
    title: `${dispute.tournamentTitle || "Sanctioned Match"} — Evidence Packet`,
    gameTitle: dispute.tournamentTitle || "ETHORA Pro Circuit",
    serverNode: "ethora-addis-tribunal-01",
    capturedAt: dispute.createdAt
      ? new Date(dispute.createdAt).toLocaleString("en-US", { hour12: false })
      : "2026-11-12 18:00:00 EAT",
    captureSource: "ETHORA Fair Play Archive + Competitor Upload",
    verificationHash: `sha256:ethora-${dispute.id.replace(/[^a-z0-9]/gi, "").toLowerCase()}9921a7`,
    screenshotUrl,
    summary:
      dispute.details ||
      `Submitted Fair Play report by ${dispute.reporterTag || "Reporter"} against ${
        dispute.accusedTag || "Accused"
      } for ${dispute.reason || "Match Conduct Review"}.`,
    highlights: [
      { label: "Reporter", value: dispute.reporterTag || "Competitor", severity: "normal" },
      { label: "Accused", value: dispute.accusedTag || "Opponent", severity: "warning" },
      { label: "Violation Category", value: dispute.reason || "Match Dispute", severity: "critical" },
      { label: "Match Bracket", value: dispute.matchLabel || "Official Match", severity: "normal" },
    ],
    auditLogs: [
      {
        timestamp: "T-00:05",
        actor: "MATCH_SRV",
        event: `Match checkpoint recorded for ${dispute.matchLabel || "bracket fixture"}.`,
        level: "info",
      },
      {
        timestamp: "T+00:01",
        actor: dispute.reporterTag || "Reporter",
        event: `Dispute ticket submitted: ${dispute.reason || "Fair Play Review"}.`,
        level: "alert",
      },
      {
        timestamp: "T+00:02",
        actor: "ETHORA_COUNCIL",
        event: "Evidence packet archived for administrator verification.",
        level: "info",
      },
    ],
  };
}
