export interface EloResult {
  deltaWinner: number;
  deltaLoser: number;
  expectedWinnerPct: number;
  kFactor: number;
  winnerReason: string;
  loserReason: string;
}

/**
 * Standard transparent ETHORA Elo rating calculation.
 * Only referee-verified or two-player-confirmed matches apply this update.
 */
export function calculateEloDelta(
  winnerRating: number,
  loserRating: number,
  options?: {
    isGroupStage?: boolean;
    opponentTag?: string;
    winnerTag?: string;
  }
): EloResult {
  const kFactor = options?.isGroupStage ? 24 : 40;
  const expectedWinner = 1 / (1 + Math.pow(10, (loserRating - winnerRating) / 400));
  const expectedWinnerPct = Math.round(expectedWinner * 100);

  // Ensure a minimum +12 / -10 swing for competitive tournament wins
  const rawWinnerDelta = Math.round(kFactor * (1 - expectedWinner));
  const deltaWinner = Math.max(12, rawWinnerDelta);
  const deltaLoser = -Math.max(10, Math.round(kFactor * expectedWinner));

  const loserLabel = options?.opponentTag || `${loserRating} Elo opponent`;
  const winnerLabel = options?.winnerTag || `${winnerRating} Elo opponent`;

  const winnerReason =
    loserRating > winnerRating
      ? `Beating higher-rated ${loserLabel} (${loserRating} vs ${winnerRating} Elo) in Verified Match`
      : options?.isGroupStage
      ? `Winning a verified group match vs ${loserLabel}`
      : `Winning a verified bracket match vs ${loserLabel} (${expectedWinnerPct}% pre-match expected)`;

  const loserReason =
    winnerRating < loserRating
      ? `Losing to lower-rated ${winnerLabel} (${winnerRating} vs ${loserRating} Elo)`
      : options?.isGroupStage
      ? `Losing a verified group match vs ${winnerLabel}`
      : `Losing a verified bracket match vs ${winnerLabel}`;

  return {
    deltaWinner,
    deltaLoser,
    expectedWinnerPct,
    kFactor,
    winnerReason,
    loserReason,
  };
}

export interface MatchExplanationInput {
  tournamentName: string;
  gameName: string;
  opponentName: string;
  result: "win" | "loss";
  ratingChange: number;
  verified?: boolean;
  explanation?: string;
}

export function buildMatchEloExplanation(match: MatchExplanationInput): {
  verified: boolean;
  signedDelta: string;
  reasonText: string;
} {
  const isVerified = match.verified !== false;
  if (!isVerified) {
    return {
      verified: false,
      signedDelta: "0 Elo",
      reasonText: "Pending match proof confirmation — unverified results do not affect rank",
    };
  }

  const absVal = Math.abs(match.ratingChange || 0);
  const signedDelta =
    match.ratingChange > 0 ? `+${match.ratingChange}` : `${match.ratingChange}`;

  if (match.explanation) {
    return {
      verified: true,
      signedDelta,
      reasonText: match.explanation,
    };
  }

  const isGroup =
    match.tournamentName.toLowerCase().includes("group") ||
    match.tournamentName.toLowerCase().includes("weekly") ||
    match.tournamentName.toLowerCase().includes("qualifier");

  if (match.result === "win") {
    if (absVal >= 35) {
      return {
        verified: true,
        signedDelta,
        reasonText: `for beating higher-rated opponent ${match.opponentName} in ${match.tournamentName}`,
      };
    }
    return {
      verified: true,
      signedDelta,
      reasonText: isGroup
        ? `for winning a verified group/qualifier match vs ${match.opponentName}`
        : `for winning a verified bracket match vs ${match.opponentName}`,
    };
  }

  if (absVal >= 20) {
    return {
      verified: true,
      signedDelta,
      reasonText: `for losing to lower-seeded opponent ${match.opponentName}`,
    };
  }

  return {
    verified: true,
    signedDelta,
    reasonText: isGroup
      ? `for losing a group match vs ${match.opponentName}`
      : `for losing a verified bracket match vs ${match.opponentName}`,
  };
}
