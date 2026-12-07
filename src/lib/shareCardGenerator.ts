import type { BracketMatch, GamerProfile, Tournament } from "@/data/mockData";
import { getRankTier } from "@/lib/utils";

export type ShareCardFormat = "story" | "landscape";

function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawEthiopiaStripe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const third = w / 3;
  ctx.fillStyle = "#22C55E";
  ctx.fillRect(x, y, third, h);
  ctx.fillStyle = "#F5B82E";
  ctx.fillRect(x + third, y, third, h);
  ctx.fillStyle = "#EF4444";
  ctx.fillRect(x + third * 2, y, third, h);
}

function drawCroppedAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  radius: number,
  borderColor: string,
  fallbackLetter: string
) {
  ctx.save();
  roundRect(ctx, x, y, size, size, radius);
  ctx.clip();
  if (img) {
    const ratio = Math.max(size / img.width, size / img.height);
    const dw = img.width * ratio;
    const dh = img.height * ratio;
    ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "#1E1B3A";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#F4F1FF";
    ctx.font = `700 ${Math.round(size * 0.42)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackLetter.toUpperCase(), x + size / 2, y + size / 2);
  }
  ctx.restore();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, size, size, radius);
  ctx.stroke();
}

export async function generatePlayerShareCard(
  profile: GamerProfile,
  format: ShareCardFormat = "story"
): Promise<string> {
  const isStory = format === "story";
  const W = isStory ? 1080 : 1200;
  const H = isStory ? 1920 : 675;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const avatarImg = await loadImageSafe(profile.avatar);
  const rank = getRankTier(profile.ratingPoints || 1200);

  // Clean Matte Background
  ctx.fillStyle = "#0A0A12";
  ctx.fillRect(0, 0, W, H);

  // Subtle Grid Texture
  ctx.strokeStyle = "rgba(168, 85, 247, 0.06)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Outer Card Frame
  const pad = isStory ? 64 : 44;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  ctx.fillStyle = "#11131D";
  roundRect(ctx, pad, pad, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = "#272E4A";
  ctx.lineWidth = 3;
  roundRect(ctx, pad, pad, cardW, cardH, 32);
  ctx.stroke();

  // Top Ethiopian Stripe Bar inside card
  drawEthiopiaStripe(ctx, pad + 36, pad + 32, 110, 6);

  // Header Branding
  ctx.fillStyle = "#F4F1FF";
  ctx.font = `800 ${isStory ? 34 : 26}px sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("ETHORA ATHLETE PASSPORT", pad + 36, pad + (isStory ? 92 : 74));

  ctx.fillStyle = "#C4B5FD";
  ctx.font = `600 ${isStory ? 24 : 20}px monospace`;
  ctx.textAlign = "right";
  ctx.fillText(profile.ethoraId, W - pad - 36, pad + (isStory ? 90 : 72));

  if (isStory) {
    // Story Vertical Layout (1080 x 1920)
    const avSize = 320;
    const avX = (W - avSize) / 2;
    const avY = pad + 170;
    drawCroppedAvatar(ctx, avatarImg, avX, avY, avSize, 42, "#A855F7", profile.gamerTag[0] || "E");

    ctx.textAlign = "center";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 72px sans-serif";
    ctx.fillText(profile.gamerTag.toUpperCase(), W / 2, avY + avSize + 92);

    ctx.fillStyle = "#9E99B8";
    ctx.font = "500 30px sans-serif";
    const locLabel = `${profile.location?.communityName || profile.location?.woredaName} · ${profile.location?.regionName || "Ethiopia"}`;
    ctx.fillText(locLabel, W / 2, avY + avSize + 146);

    if (profile.universityName) {
      ctx.fillStyle = "#FCD34D";
      ctx.font = "600 26px sans-serif";
      ctx.fillText(profile.universityName, W / 2, avY + avSize + 194);
    }

    // 2x2 Stat Grid
    const gridY = avY + avSize + 250;
    const boxW = (cardW - 104) / 2;
    const boxH = 210;
    const stats = [
      { label: "NATIONAL RANK", value: `#${profile.nationalRank}`, color: "#F5B82E" },
      { label: "ETHORA RATING", value: `${profile.ratingPoints} PTS`, color: "#C4B5FD" },
      { label: "WIN RATE", value: `${profile.stats?.winRate ?? 0}%`, color: "#22C55E" },
      { label: "FAIR PLAY TRUST", value: `${profile.trustScore ?? 100}%`, color: "#38BDF8" },
    ];

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = pad + 36 + col * (boxW + 32);
      const by = gridY + row * (boxH + 28);
      ctx.fillStyle = "#0B0D15";
      roundRect(ctx, bx, by, boxW, boxH, 24);
      ctx.fill();
      ctx.strokeStyle = "#232A42";
      ctx.lineWidth = 2;
      roundRect(ctx, bx, by, boxW, boxH, 24);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#8E89A8";
      ctx.font = "700 22px sans-serif";
      ctx.fillText(st.label, bx + 28, by + 54);

      ctx.fillStyle = st.color;
      ctx.font = "800 58px sans-serif";
      ctx.fillText(st.value, bx + 28, by + 136);
    });

    // Connected Game Ratings Strip
    const gameBoxY = gridY + 485;
    ctx.fillStyle = "#0B0D15";
    roundRect(ctx, pad + 36, gameBoxY, cardW - 72, 230, 24);
    ctx.fill();
    ctx.strokeStyle = "#232A42";
    roundRect(ctx, pad + 36, gameBoxY, cardW - 72, 230, 24);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8E89A8";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(`VERIFIED TIER: ${rank.tier.toUpperCase()}`, pad + 68, gameBoxY + 52);

    const games = (profile.connectedGames || []).slice(0, 2);
    if (games.length === 0) {
      ctx.fillStyle = "#F4F1FF";
      ctx.font = "600 32px sans-serif";
      ctx.fillText("ETHORA Verified Competitor", pad + 68, gameBoxY + 135);
    } else {
      games.forEach((g, idx) => {
        ctx.fillStyle = "#F4F1FF";
        ctx.font = "700 32px sans-serif";
        ctx.fillText(`${g.gameName}  (${g.inGameName})`, pad + 68, gameBoxY + 114 + idx * 60);
        ctx.textAlign = "right";
        ctx.fillStyle = "#F5B82E";
        ctx.font = "700 30px monospace";
        ctx.fillText(`${g.points} MMR`, W - pad - 68, gameBoxY + 114 + idx * 60);
        ctx.textAlign = "left";
      });
    }

    // Footer CTA
    ctx.textAlign = "center";
    ctx.fillStyle = "#8E89A8";
    ctx.font = "600 26px sans-serif";
    ctx.fillText("ethora.et  ·  Telegram @ethora_ranker_bot", W / 2, H - pad - 48);
  } else {
    // Landscape Layout (1200 x 675)
    const avSize = 210;
    const avX = pad + 40;
    const avY = pad + 115;
    drawCroppedAvatar(ctx, avatarImg, avX, avY, avSize, 28, "#A855F7", profile.gamerTag[0] || "E");

    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 54px sans-serif";
    ctx.fillText(profile.gamerTag.toUpperCase(), avX + avSize + 36, avY + 58);

    ctx.fillStyle = "#B8B3CC";
    ctx.font = "500 24px sans-serif";
    ctx.fillText(
      `${profile.location?.communityName || profile.location?.woredaName} · ${profile.location?.regionName}`,
      avX + avSize + 36,
      avY + 104
    );

    ctx.fillStyle = "#22C55E";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(
      `✓ ${rank.tier} · ${profile.trustScore ?? 100}% Fair Play Trust`,
      avX + avSize + 36,
      avY + 148
    );

    // 4 Horizontal Stat Boxes
    const boxY = pad + 368;
    const boxW = (cardW - 80 - 60) / 4;
    const boxH = 148;
    const stats = [
      { label: "RANK", value: `#${profile.nationalRank}`, color: "#F5B82E" },
      { label: "RATING", value: `${profile.ratingPoints}`, color: "#C4B5FD" },
      { label: "WIN RATE", value: `${profile.stats?.winRate ?? 0}%`, color: "#22C55E" },
      { label: "TRUST", value: `${profile.trustScore ?? 100}%`, color: "#38BDF8" },
    ];
    stats.forEach((st, idx) => {
      const bx = pad + 40 + idx * (boxW + 20);
      ctx.fillStyle = "#0B0D15";
      roundRect(ctx, bx, boxY, boxW, boxH, 18);
      ctx.fill();
      ctx.strokeStyle = "#232A42";
      ctx.lineWidth = 2;
      roundRect(ctx, bx, boxY, boxW, boxH, 18);
      ctx.stroke();

      ctx.fillStyle = "#8E89A8";
      ctx.font = "700 16px sans-serif";
      ctx.fillText(st.label, bx + 20, boxY + 42);
      ctx.fillStyle = st.color;
      ctx.font = "800 42px sans-serif";
      ctx.fillText(st.value, bx + 20, boxY + 108);
    });

    ctx.fillStyle = "#8E89A8";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("ETHORA Ethiopia Esports Network  ·  @ethora_ranker_bot", pad + 40, H - pad - 28);
  }

  return canvas.toDataURL("image/png");
}

export async function generateMatchShareCard(
  match: BracketMatch,
  tournament: Tournament,
  format: ShareCardFormat = "story"
): Promise<string> {
  const isStory = format === "story";
  const W = isStory ? 1080 : 1200;
  const H = isStory ? 1920 : 675;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const [p1Img, p2Img] = await Promise.all([
    loadImageSafe(match.participant1.avatar),
    loadImageSafe(match.participant2.avatar),
  ]);

  ctx.fillStyle = "#0A0A12";
  ctx.fillRect(0, 0, W, H);

  const pad = isStory ? 64 : 44;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  ctx.fillStyle = "#11131D";
  roundRect(ctx, pad, pad, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = "#272E4A";
  ctx.lineWidth = 3;
  roundRect(ctx, pad, pad, cardW, cardH, 32);
  ctx.stroke();

  drawEthiopiaStripe(ctx, pad + 36, pad + 32, 110, 6);

  ctx.textAlign = "left";
  ctx.fillStyle = "#C4B5FD";
  ctx.font = `700 ${isStory ? 26 : 20}px sans-serif`;
  ctx.fillText(
    `${tournament.gameName.toUpperCase()}  ·  MATCH #${match.matchNumber}`,
    pad + 36,
    pad + (isStory ? 92 : 76)
  );

  // Verification Badge Top Right
  ctx.textAlign = "right";
  ctx.fillStyle = match.proofVerified ? "#22C55E" : "#F5B82E";
  ctx.font = `800 ${isStory ? 24 : 20}px sans-serif`;
  ctx.fillText(
    match.proofVerified ? "✓ VERIFIED RESULT" : "PROVISIONAL SCORE",
    W - pad - 36,
    pad + (isStory ? 92 : 76)
  );

  const s1 = match.participant1.score ?? 0;
  const s2 = match.participant2.score ?? 0;

  if (isStory) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(tournament.title.slice(0, 34), W / 2, pad + 188);

    ctx.fillStyle = "#8E89A8";
    ctx.font = "500 26px sans-serif";
    ctx.fillText(
      `${tournament.location?.regionName || "Ethiopia"} · ${match.scheduledTime}`,
      W / 2,
      pad + 236
    );

    // Player 1 Box
    const pBoxW = cardW - 96;
    const pBoxX = pad + 48;
    const p1Y = pad + 330;
    ctx.fillStyle = match.participant1.isWinner ? "#0E241C" : "#0B0D15";
    roundRect(ctx, pBoxX, p1Y, pBoxW, 330, 26);
    ctx.fill();
    ctx.strokeStyle = match.participant1.isWinner ? "#22C55E" : "#232A42";
    roundRect(ctx, pBoxX, p1Y, pBoxW, 330, 26);
    ctx.stroke();

    drawCroppedAvatar(ctx, p1Img, pBoxX + 36, p1Y + 75, 180, 24, "#A855F7", match.participant1.name[0] || "1");
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(match.participant1.name.slice(0, 20), pBoxX + 244, p1Y + 150);
    ctx.fillStyle = match.participant1.isWinner ? "#22C55E" : "#8E89A8";
    ctx.font = "700 26px sans-serif";
    ctx.fillText(match.participant1.isWinner ? "MATCH WINNER" : "CHALLENGER", pBoxX + 244, p1Y + 196);
    ctx.textAlign = "right";
    ctx.fillStyle = "#F5B82E";
    ctx.font = "800 96px sans-serif";
    ctx.fillText(String(s1), pBoxX + pBoxW - 44, p1Y + 198);

    // VS Divider
    ctx.textAlign = "center";
    ctx.fillStyle = "#8E89A8";
    ctx.font = "800 42px sans-serif";
    ctx.fillText("VS", W / 2, p1Y + 402);

    // Player 2 Box
    const p2Y = p1Y + 455;
    ctx.fillStyle = match.participant2.isWinner ? "#0E241C" : "#0B0D15";
    roundRect(ctx, pBoxX, p2Y, pBoxW, 330, 26);
    ctx.fill();
    ctx.strokeStyle = match.participant2.isWinner ? "#22C55E" : "#232A42";
    roundRect(ctx, pBoxX, p2Y, pBoxW, 330, 26);
    ctx.stroke();

    drawCroppedAvatar(ctx, p2Img, pBoxX + 36, p2Y + 75, 180, 24, "#A855F7", match.participant2.name[0] || "2");
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(match.participant2.name.slice(0, 20), pBoxX + 244, p2Y + 150);
    ctx.fillStyle = match.participant2.isWinner ? "#22C55E" : "#8E89A8";
    ctx.font = "700 26px sans-serif";
    ctx.fillText(match.participant2.isWinner ? "MATCH WINNER" : "CHALLENGER", pBoxX + 244, p2Y + 196);
    ctx.textAlign = "right";
    ctx.fillStyle = "#F5B82E";
    ctx.font = "800 96px sans-serif";
    ctx.fillText(String(s2), pBoxX + pBoxW - 44, p2Y + 198);

    // Proof & Elo Footer Card
    const infoY = p2Y + 390;
    ctx.fillStyle = "#0B0D15";
    roundRect(ctx, pBoxX, infoY, pBoxW, 175, 22);
    ctx.fill();
    ctx.strokeStyle = "#232A42";
    roundRect(ctx, pBoxX, infoY, pBoxW, 175, 22);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = match.proofVerified ? "#22C55E" : "#F5B82E";
    ctx.font = "700 28px sans-serif";
    ctx.fillText(
      match.proofVerified
        ? `Proof Verified${match.eloDeltaApplied ? ` · +${match.eloDeltaApplied} Elo Awarded` : ""}`
        : "Awaiting Both-Player Confirmation / Referee Proof",
      W / 2,
      infoY + 78
    );
    ctx.fillStyle = "#9E99B8";
    ctx.font = "500 24px sans-serif";
    ctx.fillText("ETHORA Competitive Integrity · @ethora_ranker_bot", W / 2, infoY + 128);
  } else {
    // Landscape Match Recap Card (1200 x 675)
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 34px sans-serif";
    ctx.fillText(tournament.title.slice(0, 48), pad + 36, pad + 130);

    const midY = pad + 185;
    const halfW = (cardW - 190) / 2;

    // Left P1
    ctx.fillStyle = match.participant1.isWinner ? "#0E241C" : "#0B0D15";
    roundRect(ctx, pad + 36, midY, halfW, 270, 22);
    ctx.fill();
    ctx.strokeStyle = match.participant1.isWinner ? "#22C55E" : "#232A42";
    roundRect(ctx, pad + 36, midY, halfW, 270, 22);
    ctx.stroke();
    drawCroppedAvatar(ctx, p1Img, pad + 60, midY + 55, 110, 18, "#A855F7", match.participant1.name[0] || "1");
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 28px sans-serif";
    ctx.fillText(match.participant1.name.slice(0, 16), pad + 190, midY + 104);
    ctx.fillStyle = "#F5B82E";
    ctx.font = "800 68px sans-serif";
    ctx.fillText(String(s1), pad + 190, midY + 196);

    // Center VS
    ctx.textAlign = "center";
    ctx.fillStyle = "#8E89A8";
    ctx.font = "800 32px sans-serif";
    ctx.fillText("VS", W / 2, midY + 148);

    // Right P2
    const p2X = W - pad - 36 - halfW;
    ctx.fillStyle = match.participant2.isWinner ? "#0E241C" : "#0B0D15";
    roundRect(ctx, p2X, midY, halfW, 270, 22);
    ctx.fill();
    ctx.strokeStyle = match.participant2.isWinner ? "#22C55E" : "#232A42";
    roundRect(ctx, p2X, midY, halfW, 270, 22);
    ctx.stroke();
    drawCroppedAvatar(ctx, p2Img, p2X + 24, midY + 55, 110, 18, "#A855F7", match.participant2.name[0] || "2");
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4F1FF";
    ctx.font = "800 28px sans-serif";
    ctx.fillText(match.participant2.name.slice(0, 16), p2X + 154, midY + 104);
    ctx.fillStyle = "#F5B82E";
    ctx.font = "800 68px sans-serif";
    ctx.fillText(String(s2), p2X + 154, midY + 196);

    ctx.fillStyle = "#9E99B8";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      `Verified on ETHORA (${tournament.location?.regionName || "Ethiopia"})  ·  @ethora_ranker_bot`,
      pad + 36,
      H - pad - 32
    );
  }

  return canvas.toDataURL("image/png");
}
