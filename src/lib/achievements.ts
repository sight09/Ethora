import prisma from "@/lib/prisma";

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: "bronze" | "silver" | "gold" | "apex";
  category: "tournament" | "skill" | "community" | "progression";
  unlockedAt: string;
}

export const ACHIEVEMENT_CATALOG: Record<string, Omit<AchievementBadge, "unlockedAt">> = {
  first_tournament: {
    id: "ach-first-tournament",
    title: "Circuit Contender",
    description: "Entered your first official tournament on the ETHORA network.",
    icon: "Swords",
    tier: "bronze",
    category: "tournament",
  },
  squad_founder: {
    id: "ach-squad-founder",
    title: "Squad Founder",
    description: "Founded an official competitive team roster in Ethiopia.",
    icon: "Layers",
    tier: "silver",
    category: "community",
  },
  verified_pro: {
    id: "ach-verified-pro",
    title: "Verified Ethiopian Pro",
    description: "Credentials and rank verified by ETHORA Root Administration.",
    icon: "ShieldCheck",
    tier: "gold",
    category: "progression",
  },
  campus_competitor: {
    id: "ach-campus-competitor",
    title: "University Esports Pioneer",
    description: "Represented an Ethiopian university campus in the ETHORA circuit.",
    icon: "Award",
    tier: "gold",
    category: "community",
  },
};

export async function unlockAchievementForGamer(
  gamerId: string,
  catalogKey: keyof typeof ACHIEVEMENT_CATALOG
): Promise<AchievementBadge | null> {
  const badgeTemplate = ACHIEVEMENT_CATALOG[catalogKey];
  if (!badgeTemplate) return null;

  try {
    const gamer = await prisma.gamerProfile.findUnique({ where: { id: gamerId } });
    if (!gamer) return null;

    let current: AchievementBadge[] = [];
    try {
      const parsed = JSON.parse(gamer.achievements || "[]");
      if (Array.isArray(parsed)) current = parsed;
    } catch {
      current = [];
    }

    if (current.some((a) => a.id === badgeTemplate.id)) {
      return null; // Already unlocked
    }

    const unlocked: AchievementBadge = {
      ...badgeTemplate,
      unlockedAt: new Date().toISOString().split("T")[0],
    };

    await prisma.gamerProfile.update({
      where: { id: gamerId },
      data: {
        achievements: JSON.stringify([unlocked, ...current]),
      },
    });

    return unlocked;
  } catch (err) {
    console.warn("Achievement unlock skipped:", err);
    return null;
  }
}
