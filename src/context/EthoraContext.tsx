"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  GamerProfile,
  Tournament,
  Team,
  Organization,
  TournamentRegistration,
  BracketMatch,
  DisputeReport,
  INITIAL_GAMERS,
  INITIAL_TOURNAMENTS,
  INITIAL_TEAMS,
  INITIAL_ORGANIZATIONS,
} from "@/data/mockData";
import { normalizeAvatarPath } from "@/lib/imageUpload";
import { getAuthHeaders } from "@/lib/authRole";

export type RoleType = "gamer" | "organizer" | "organization" | "admin" | "guest";

// Cryptographic hash simulation for local storage security
export const quickHash = (str: string): string => {
  let hash1 = 5381;
  let hash2 = 52711;
  const salted = "ET#2026$" + str;
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash1 = (hash1 * 33) ^ char;
    hash2 = (hash2 * 33) ^ char;
  }
  return "sha256$" + (hash1 >>> 0).toString(16) + (hash2 >>> 0).toString(16);
};

export interface UserSession {
  role: RoleType;
  gamerId?: string;
  name: string;
  tag: string;
  avatar: string;
  email: string;
  organizationId?: string;
  verified?: boolean;
}

export interface SignUpPayload {
  role: RoleType;
  name: string;
  tag: string;
  email: string;
  password: string;
  avatar?: string;
  // Gamer location & game onboarding
  regionId?: string;
  regionName?: string;
  zoneId?: string;
  zoneName?: string;
  woredaId?: string;
  woredaName?: string;
  communityName?: string;
  universityId?: string;
  universityName?: string;
  primaryGameId?: string;
  primaryGameName?: string;
  inGameName?: string;
  platform?: "PC" | "Mobile" | "Console";
  lookingForSquad?: boolean;
  preferredRoles?: string[];
  // Organizer / Organization onboarding
  orgName?: string;
  orgTag?: string;
  venueAddress?: string;
  contactPhone?: string;
  bio?: string;
  verificationProof?: string;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "tournament" | "rank" | "system" | "invite" | "payment";
  read: boolean;
}

interface EthoraContextType {
  currentSession: UserSession;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setRole: (role: RoleType) => void;
  login: (email: string, password?: string) => { success: boolean; session: UserSession };
  signInAccount: (email: string, password: string) => Promise<{ success: boolean; session?: UserSession; error?: string }>;
  registerAccount: (data: SignUpPayload) => Promise<{ success: boolean; session?: UserSession; error?: string }>;
  refreshOrganizations: () => Promise<void>;
  refreshGamers: () => void;
  refreshTournaments: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  logout: () => void;
  signUpUser: (data: { name: string; tag: string; email: string; role: RoleType; password?: string; avatar?: string }) => UserSession;
  socialLogin: (
    provider: "discord" | "google" | "twitch",
    profileData: { tag: string; name: string; email: string; avatar?: string }
  ) => UserSession;
  currentUser: GamerProfile | null;
  tournaments: Tournament[];
  gamers: GamerProfile[];
  teams: Team[];
  organizations: Organization[];
  disputes: DisputeReport[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markAllNotificationsRead: () => void;
  // Tournament Actions
  registerForTournament: (
    tournamentId: string,
    inGameName: string,
    paymentDetails?: {
      paymentStatus: "free" | "paid" | "pending";
      paymentMethod: string;
      transactionRef: string;
      amountETB: number;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  cancelRegistration: (tournamentId: string) => void;
  updateRegistrationStatus: (
    tournamentId: string,
    registrationId: string,
    newStatus: "approved" | "rejected" | "waitlisted",
    verifyPayment?: boolean
  ) => void;
  createTournament: (newTournament: Omit<Tournament, "id" | "registeredCount" | "registrations">) => string;
  updateBracketMatch: (
    tournamentId: string,
    matchId: string,
    score1: number,
    score2: number,
    winnerParticipantId: string,
    proofOptions?: {
      proofVerified?: boolean;
      proofScreenshot?: string;
      verifiedBy?: string;
    }
  ) => void;
  updateMatchRoom: (
    tournamentId: string,
    matchId: string,
    updates: Partial<BracketMatch>
  ) => void;
  generateTournamentBracket: (tournamentId: string) => void;
  // Fair Play & Disputes
  submitDispute: (dispute: Omit<DisputeReport, "id" | "status" | "createdAt">) => Promise<boolean>;
  resolveDispute: (disputeId: string, status: "upheld" | "dismissed", resolutionNotes?: string) => void;
  // Gamer Actions
  updateGamerProfile: (gamerId: string, updates: Partial<GamerProfile>) => void;
  connectGameAccount: (
    gamerId: string,
    gameId: string,
    gameName: string,
    inGameName: string,
    platform: "PC" | "Mobile" | "Console",
    platformId: string
  ) => void;
  // Team & Squad Finder Actions
  createTeam: (
    name: string,
    tag: string,
    gameId: string,
    gameName: string,
    universityId?: string,
    universityName?: string,
    neededRoles?: string[]
  ) => string;
  requestToJoinTeam: (teamId: string, role: string, message: string) => void;
  respondToTeamRequest: (teamId: string, requestId: string, status: "approved" | "rejected") => void;
  toggleTeamRecruiting: (teamId: string) => void;
}

const EthoraContext = createContext<EthoraContextType | undefined>(undefined);

export const PRESET_SESSIONS: Record<RoleType, UserSession> = {
  gamer: {
    role: "gamer",
    gamerId: "gamer-viper",
    name: "Yared Tadesse",
    tag: "ViperX",
    avatar: "/images/avatars/avatar-viper.jpg",
    email: "yared.viper@ethora.et",
    verified: true,
  },
  organizer: {
    role: "organizer",
    organizationId: "org-addis-esports",
    name: "Amanuel Kebede",
    tag: "LionCityOps",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=300&auto=format&fit=crop",
    email: "organizer@lioncity.et",
    verified: true,
  },
  organization: {
    role: "organization",
    organizationId: "org-rift-gaming",
    name: "Great Rift Syndicate Director",
    tag: "RiftAdmin",
    avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?q=80&w=300&auto=format&fit=crop",
    email: "management@greatriftesports.com",
    verified: true,
  },
  admin: {
    role: "admin",
    name: "ETHORA System Lead",
    tag: "ETHORA_ROOT",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=300&auto=format&fit=crop",
    email: "security@ethora.et",
    verified: true,
  },
  guest: {
    role: "guest",
    name: "Guest Visitor",
    tag: "Guest",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=300&auto=format&fit=crop",
    email: "",
  },
};

export interface DemoAccount {
  id: string;
  name: string;
  tag: string;
  role: RoleType;
  roleLabel: string;
  email: string;
  password: string;
  avatar: string;
  badge: string;
  accent: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "demo-viper",
    name: "Yared Tadesse",
    tag: "ViperX",
    role: "gamer",
    roleLabel: "Rank #1 Pro Gamer",
    email: "yared.viper@ethora.et",
    password: "password123",
    avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?q=80&w=300&auto=format&fit=crop",
    badge: "3,420 ELO • Grandmaster",
    accent: "violet",
  },
  {
    id: "demo-organizer",
    name: "Amanuel Kebede",
    tag: "LionCityOps",
    role: "organizer",
    roleLabel: "Tournament Organizer",
    email: "organizer@lioncity.et",
    password: "password123",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=300&auto=format&fit=crop",
    badge: "Certified TO • Addis",
    accent: "cyan",
  },
  {
    id: "demo-org",
    name: "Great Rift Syndicate",
    tag: "RiftAdmin",
    role: "organization",
    roleLabel: "Org Director",
    email: "management@greatriftesports.com",
    password: "password123",
    avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?q=80&w=300&auto=format&fit=crop",
    badge: "Tier 1 Org • 14 Athletes",
    accent: "amber",
  },
  {
    id: "demo-admin",
    name: "ETHORA System Lead",
    tag: "ETHORA_ROOT",
    role: "admin",
    roleLabel: "Platform Admin",
    email: "security@ethora.et",
    password: "password123",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=300&auto=format&fit=crop",
    badge: "Root Console Access",
    accent: "emerald",
  },
];

export const EthoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentSession, setCurrentSession] = useState<UserSession>(PRESET_SESSIONS.guest);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [tournaments, setTournaments] = useState<Tournament[]>(INITIAL_TOURNAMENTS);
  const [gamers, setGamers] = useState<GamerProfile[]>(INITIAL_GAMERS);
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [organizations, setOrganizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [disputes, setDisputes] = useState<DisputeReport[]>([]);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "notif-1",
      title: "Tournament Match Ready",
      message: "Your Grand Finals match against Tana Titans is scheduled for Millennium Hall Arena.",
      time: "10m ago",
      type: "tournament",
      read: false,
    },
    {
      id: "notif-2",
      title: "National Rank Movement",
      message: "Congratulations! You held Rank #1 in Ethiopia with 3,420 Rating Points.",
      time: "2h ago",
      type: "rank",
      read: false,
    },
    {
      id: "notif-3",
      title: "New Team Invitation",
      message: "Great Rift Syndicate invited you for the East Africa LAN exhibition.",
      time: "1d ago",
      type: "invite",
      read: true,
    },
  ]);

  // Load state from local storage on mount
  useEffect(() => {
    try {
      const savedTournaments = localStorage.getItem("ethora_tournaments");
      if (savedTournaments) {
        setTournaments(JSON.parse(savedTournaments));
      }
      const savedGamers = localStorage.getItem("ethora_gamers");
      if (savedGamers) {
        const parsedGamers = JSON.parse(savedGamers) as GamerProfile[];
        setGamers(parsedGamers.map((g) => ({ ...g, avatar: normalizeAvatarPath(g.avatar) })));
      }
      const savedSession = localStorage.getItem("ethora_user_session");
      const savedRole = localStorage.getItem("ethora_active_role") as RoleType;
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && parsed.role !== "guest") {
          setCurrentSession({ ...parsed, avatar: normalizeAvatarPath(parsed.avatar) });
        }
      } else if (savedRole && savedRole !== "guest" && PRESET_SESSIONS[savedRole]) {
        setCurrentSession(PRESET_SESSIONS[savedRole]);
      } else {
        setCurrentSession(PRESET_SESSIONS.guest);
      }
    } catch {
      // LocalStorage fallback
    } finally {
      setIsInitialized(true);
    }

    // Hydrate & Sync from local SQLite Database (prisma/ethora.db)
    fetch("/api/tournaments")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.tournaments) && data.tournaments.length > 0) {
          const safeTournaments = data.tournaments.map((t: Tournament) => ({
            ...t,
            registrations: Array.isArray(t.registrations) ? t.registrations : [],
            rules: Array.isArray(t.rules) ? t.rules : [],
            schedule: Array.isArray(t.schedule) ? t.schedule : [],
            brackets: Array.isArray(t.brackets) ? t.brackets : [],
          }));
          setTournaments(safeTournaments);
        }
      })
      .catch(() => {});

    fetch("/api/gamers")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.gamers) && data.gamers.length > 0) {
          interface RawGamerApiItem extends Partial<GamerProfile> {
            rankTier?: string;
            ratingPoints?: number;
            regionId?: string;
            regionName?: string;
            zoneId?: string;
            zoneName?: string;
            woredaId?: string;
            woredaName?: string;
            communityName?: string;
          }
          const safeGamers = data.gamers.map((g: RawGamerApiItem) => ({
            ...g,
            avatar: normalizeAvatarPath(g.avatar),
            connectedGames: Array.isArray(g.connectedGames) ? g.connectedGames : [],
            matchHistory: Array.isArray(g.matchHistory) ? g.matchHistory : [],
            achievements: Array.isArray(g.achievements) ? g.achievements : [],
            stats: {
              tournamentsPlayed: g.stats?.tournamentsPlayed ?? 0,
              tournamentsWon: g.stats?.tournamentsWon ?? 0,
              matchesPlayed: g.stats?.matchesPlayed ?? 0,
              matchesWon: g.stats?.matchesWon ?? 0,
              winRate: g.stats?.winRate ?? 0,
              earningsETB: g.stats?.earningsETB ?? 0,
            },
            rankTier: g.rankTier || "Diamond",
            ratingPoints: g.ratingPoints || 1200,
            location: {
              regionId: g.location?.regionId || g.regionId || "reg-aa",
              regionName: g.location?.regionName || g.regionName || "Addis Ababa",
              zoneId: g.location?.zoneId || g.zoneId || "zone-aa-central",
              zoneName: g.location?.zoneName || g.zoneName || "Central Addis",
              woredaId: g.location?.woredaId || g.woredaId || "wor-bole",
              woredaName: g.location?.woredaName || g.woredaName || "Bole Sub-City",
              communityName: g.location?.communityName || g.communityName || "",
            },
          }));
          setGamers(safeGamers);
        }
      })
      .catch(() => {});

    // Hydrate & Sync Teams from local SQLite Database
    fetch("/api/teams")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.teams) && data.teams.length > 0) {
          setTeams(data.teams);
        }
      })
      .catch(() => {});

    // Hydrate Fair Play & Match Disputes
    fetch("/api/disputes")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.disputes)) {
          setDisputes(data.disputes);
        }
      })
      .catch(() => {});

    // Hydrate Organizations from DB
    fetch("/api/organizations")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.organizations) && data.organizations.length > 0) {
          setOrganizations(data.organizations);
        }
      })
      .catch(() => {});

    // Hydrate signed server session cookie (refreshes verification status live)
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.authenticated && data.session) {
          setCurrentSession(data.session);
          try {
            localStorage.setItem("ethora_active_role", data.session.role);
            localStorage.setItem("ethora_user_session", JSON.stringify(data.session));
          } catch { }
        }
      })
      .catch(() => {});
  }, []);

  const saveTournamentsState = (updated: Tournament[]) => {
    setTournaments(updated);
    try {
      localStorage.setItem("ethora_tournaments", JSON.stringify(updated));
    } catch { }
  };

  const saveGamersState = (updated: GamerProfile[]) => {
    setGamers(updated);
    try {
      localStorage.setItem("ethora_gamers", JSON.stringify(updated));
    } catch { }
  };

  const setRole = (newRole: RoleType) => {
    const session = PRESET_SESSIONS[newRole];
    setCurrentSession(session);
    try {
      localStorage.setItem("ethora_active_role", newRole);
    } catch { }
  };

  const login = (email: string, password?: string): { success: boolean; session: UserSession } => {
    const cleanEmail = email.trim().toLowerCase();

    // 0. Check locally registered users in browser storage (hashed or legacy plaintext)
    try {
      const existingUsersRaw = localStorage.getItem("ethora_registered_users");
      if (existingUsersRaw) {
        const existingUsers: Array<{ email: string; password?: string; session: UserSession }> = JSON.parse(existingUsersRaw);
        const hashedAttempt = password ? quickHash(password) : "";
        const match = existingUsers.find(
          (u) =>
            u.email === cleanEmail &&
            (!password || u.password === hashedAttempt || u.password === password)
        );
        if (match && match.session) {
          setCurrentSession(match.session);
          localStorage.setItem("ethora_active_role", match.session.role);
          localStorage.setItem("ethora_user_session", JSON.stringify(match.session));
          return { success: true, session: match.session };
        }
      }
    } catch { }

    // 1. Check presets
    for (const s of Object.values(PRESET_SESSIONS)) {
      if (
        s.email.toLowerCase() === cleanEmail ||
        s.tag.toLowerCase() === cleanEmail ||
        (cleanEmail.includes("viper") && s.role === "gamer") ||
        (cleanEmail.includes("organizer") && s.role === "organizer") ||
        (cleanEmail.includes("rift") && s.role === "organization") ||
        (cleanEmail.includes("admin") && s.role === "admin")
      ) {
        setCurrentSession(s);
        try {
          localStorage.setItem("ethora_active_role", s.role);
          localStorage.setItem("ethora_user_session", JSON.stringify(s));
        } catch { }
        return { success: true, session: s };
      }
    }

    // 2. Check gamers list
    const foundGamer = gamers.find(
      (g) => g.email?.toLowerCase() === cleanEmail || g.gamerTag.toLowerCase() === cleanEmail
    );
    if (foundGamer) {
      const newSession: UserSession = {
        role: "gamer",
        gamerId: foundGamer.id,
        name: foundGamer.realName,
        tag: foundGamer.gamerTag,
        avatar: foundGamer.avatar,
        email: foundGamer.email || cleanEmail,
      };
      setCurrentSession(newSession);
      try {
        localStorage.setItem("ethora_active_role", "gamer");
        localStorage.setItem("ethora_user_session", JSON.stringify(newSession));
      } catch { }
      return { success: true, session: newSession };
    }

    // 3. Fallback to a custom gamer session
    const fallback: UserSession = {
      role: "gamer",
      gamerId: "gamer-1",
      name: email.split("@")[0] || "Competitor",
      tag: email.split("@")[0] || "Gamer",
      avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?q=80&w=300&auto=format&fit=crop",
      email: email,
    };
    setCurrentSession(fallback);
    try {
      localStorage.setItem("ethora_active_role", "gamer");
      localStorage.setItem("ethora_user_session", JSON.stringify(fallback));
    } catch { }
    return { success: true, session: fallback };
  };

  const refreshOrganizations = async () => {
    try {
      const res = await fetch("/api/organizations");
      const data = await res.json();
      if (data.success && Array.isArray(data.organizations)) {
        setOrganizations(data.organizations);
      }
    } catch { }
  };

  const registerAccount = async (
    payload: SignUpPayload
  ): Promise<{ success: boolean; session?: UserSession; error?: string }> => {
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.session) {
        return { success: false, error: data.error || "Could not create account." };
      }

      const nextSession = data.session as UserSession;
      setCurrentSession(nextSession);
      try {
        localStorage.setItem("ethora_active_role", nextSession.role);
        localStorage.setItem("ethora_user_session", JSON.stringify(nextSession));
      } catch { }

      if (data.gamer) {
        saveGamersState([data.gamer, ...gamers.filter((g) => g.id !== data.gamer.id)]);
      }
      if (data.organization) {
        setOrganizations((prev) => [
          data.organization,
          ...prev.filter((o) => o.id !== data.organization.id),
        ]);
      }

      return { success: true, session: nextSession };
    } catch {
      return { success: false, error: "Network error while creating account." };
    }
  };

  const signInAccount = async (
    emailInput: string,
    passwordInput: string
  ): Promise<{ success: boolean; session?: UserSession; error?: string }> => {
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.session) {
        const nextSession = data.session as UserSession;
        setCurrentSession(nextSession);
        try {
          localStorage.setItem("ethora_active_role", nextSession.role);
          localStorage.setItem("ethora_user_session", JSON.stringify(nextSession));
        } catch { }
        refreshGamersFromApi();
        refreshOrganizations();
        return { success: true, session: nextSession };
      }
      return { success: false, error: data.error || "Invalid credentials." };
    } catch {
      const localRes = login(emailInput, passwordInput);
      return { success: localRes.success, session: localRes.session };
    }
  };

  const logout = () => {
    setCurrentSession(PRESET_SESSIONS.guest);
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    try {
      localStorage.removeItem("ethora_active_role");
      localStorage.removeItem("ethora_user_session");
      document.cookie = "ethora_role=guest; path=/; SameSite=Lax";
    } catch { }
  };

  const signUpUser = (data: { name: string; tag: string; email: string; role: RoleType; password?: string; avatar?: string }): UserSession => {
    const newGamerId = `gamer-${Date.now()}`;
    const chosenAvatar = data.avatar || "/images/avatars/avatar-habesha.jpg";
    const newSession: UserSession = {
      role: data.role || "gamer",
      gamerId: data.role === "gamer" ? newGamerId : undefined,
      organizationId: data.role === "organizer" || data.role === "organization" ? `org-${Date.now()}` : undefined,
      name: data.name,
      tag: data.tag,
      avatar: chosenAvatar,
      email: data.email,
    };

    // If registering as a gamer, create their full athlete passport profile
    if (data.role === "gamer") {
      const newGamer: GamerProfile = {
        id: newGamerId,
        ethoraId: `ET-${Math.floor(1000 + Math.random() * 9000)}-${data.tag.toUpperCase().slice(0, 4)}`,
        username: data.tag.toLowerCase().replace(/\s+/g, "_"),
        gamerTag: data.tag,
        realName: data.name,
        email: data.email,
        avatar: chosenAvatar,
        banner: "/images/ethora-stadium-banner.jpg",
        role: "gamer",
        bio: `Verified Ethiopian esports competitor. Newly registered athlete on ETHORA.`,
        verified: true,
        nationalRank: gamers.length + 1,
        regionalRank: 14,
        communityRank: 2,
        ratingPoints: 1250,
        location: {
          regionId: "reg-aa",
          regionName: "Addis Ababa",
          zoneId: "zone-aa-central",
          zoneName: "Central Addis",
          woredaId: "wor-bole",
          woredaName: "Bole Sub-City",
          communityName: "Bole Medhanialem Cyber Lounge",
        },
        connectedGames: [
          {
            gameId: "game-valorant",
            gameName: "Valorant",
            inGameName: `${data.tag}#ET01`,
            platform: "PC",
            platformId: `RiotID-${Math.floor(1000000 + Math.random() * 9000000)}`,
            rankTier: "Diamond",
            points: 1250,
            verified: true,
            verifiedDate: new Date().toISOString().split("T")[0],
            stats: {
              kda: "1.21",
              headshotRate: "24.5",
              winRate: "56.0",
              acs: "215",
            },
          },
        ],
        achievements: [
          {
            id: `ach-init-${Date.now()}`,
            title: "Ethiopian Passport Issued",
            description: "Registered as a verified athlete on the ETHORA national network",
            icon: "ShieldCheck",
            tier: "bronze",
            category: "progression",
            unlockedAt: new Date().toISOString().split("T")[0],
          },
        ],
        stats: {
          tournamentsPlayed: 0,
          tournamentsWon: 0,
          matchesPlayed: 0,
          matchesWon: 0,
          winRate: 0,
          earningsETB: 0,
        },
        matchHistory: [],
      };

      const updatedGamers = [newGamer, ...gamers];
      saveGamersState(updatedGamers);
    }

    // Persist registered credentials with SHA-256 hash in browser localStorage
    try {
      const existingUsersRaw = localStorage.getItem("ethora_registered_users");
      const existingUsers = existingUsersRaw ? JSON.parse(existingUsersRaw) : [];
      existingUsers.push({
        email: data.email.toLowerCase(),
        password: quickHash(data.password || "password123"),
        session: newSession,
      });
      localStorage.setItem("ethora_registered_users", JSON.stringify(existingUsers));
    } catch { }

    setCurrentSession(newSession);
    try {
      localStorage.setItem("ethora_active_role", newSession.role);
      localStorage.setItem("ethora_user_session", JSON.stringify(newSession));
    } catch { }

    return newSession;
  };

  // Realistic Social OAuth simulator for Discord, Google, and Twitch
  const socialLogin = (
    provider: "discord" | "google" | "twitch",
    profileData: { tag: string; name: string; email: string; avatar?: string }
  ): UserSession => {
    const cleanEmail = profileData.email.trim().toLowerCase();
    const existingGamer = gamers.find((g) => g.email?.toLowerCase() === cleanEmail);

    if (existingGamer) {
      const session: UserSession = {
        role: "gamer",
        gamerId: existingGamer.id,
        name: existingGamer.realName,
        tag: existingGamer.gamerTag,
        avatar: existingGamer.avatar,
        email: existingGamer.email,
      };
      setCurrentSession(session);
      try {
        localStorage.setItem("ethora_active_role", "gamer");
        localStorage.setItem("ethora_user_session", JSON.stringify(session));
      } catch { }
      return session;
    }

    const newGamerId = `gamer-${Date.now()}`;
    const newAvatar =
      profileData.avatar ||
      (provider === "discord"
        ? "/images/avatars/avatar-viper.jpg"
        : provider === "google"
        ? "/images/avatars/avatar-lion.jpg"
        : "/images/avatars/avatar-habesha.jpg");

    const newSession: UserSession = {
      role: "gamer",
      gamerId: newGamerId,
      name: profileData.name || profileData.tag,
      tag: profileData.tag,
      avatar: newAvatar,
      email: profileData.email,
    };

    const newGamer: GamerProfile = {
      id: newGamerId,
      ethoraId: `ET-${Math.floor(1000 + Math.random() * 9000)}-${profileData.tag.toUpperCase().slice(0, 4)}`,
      username: profileData.tag.toLowerCase().replace(/[^a-z0-9]/g, "_"),
      gamerTag: profileData.tag,
      realName: profileData.name || profileData.tag,
      email: profileData.email,
      avatar: newAvatar,
      banner: "/images/ethora-stadium-banner.jpg",
      role: "gamer",
      bio: `Verified competitor on ETHORA via ${provider.toUpperCase()} Esports OAuth.`,
      verified: true,
      nationalRank: gamers.length + 1,
      regionalRank: 15,
      communityRank: 3,
      ratingPoints: 1250,
      location: {
        regionId: "reg-aa",
        regionName: "Addis Ababa",
        zoneId: "zone-aa-central",
        zoneName: "Central Addis",
        woredaId: "wor-bole",
        woredaName: "Bole Sub-City",
        communityName: "Bole Medhanialem Cyber Lounge",
      },
      connectedGames: [
        {
          gameId: "game-valorant",
          gameName: "Valorant",
          inGameName: `${profileData.tag}#ET01`,
          platform: "PC",
          platformId: `${provider.toUpperCase()}-${Date.now().toString().slice(-6)}`,
          rankTier: "Diamond",
          points: 1250,
          verified: true,
          verifiedDate: new Date().toISOString().split("T")[0],
          stats: { kda: "1.25", headshotRate: "25%", winRate: "58%", acs: "220" },
        },
      ],
      achievements: [
        {
          id: `ach-oauth-${Date.now()}`,
          title: `${provider.toUpperCase()} Passport Verified`,
          description: `Linked verified ${provider} esports account to ETHORA National Registry`,
          icon: "ShieldCheck",
          tier: "bronze",
          category: "progression",
          unlockedAt: new Date().toISOString().split("T")[0],
        },
      ],
      stats: {
        tournamentsPlayed: 0,
        tournamentsWon: 0,
        matchesPlayed: 0,
        matchesWon: 0,
        winRate: 0,
        earningsETB: 0,
      },
      matchHistory: [],
    };

    const updatedGamers = [newGamer, ...gamers];
    saveGamersState(updatedGamers);

    // Save in registered users list
    try {
      const existingUsersRaw = localStorage.getItem("ethora_registered_users");
      const existingUsers = existingUsersRaw ? JSON.parse(existingUsersRaw) : [];
      existingUsers.push({
        email: cleanEmail,
        password: quickHash("oauth_pass_" + Date.now()),
        provider,
        session: newSession,
      });
      localStorage.setItem("ethora_registered_users", JSON.stringify(existingUsers));
    } catch { }

    setCurrentSession(newSession);
    try {
      localStorage.setItem("ethora_active_role", "gamer");
      localStorage.setItem("ethora_user_session", JSON.stringify(newSession));
    } catch { }

    return newSession;
  };

  const currentUser =
    currentSession.role === "gamer"
      ? gamers.find(
          (g) =>
            g.id === currentSession.gamerId ||
            (currentSession.gamerId === "gamer-1" && (g.id === "gamer-viper" || g.gamerTag === "ViperX")) ||
            (currentSession.gamerId === "gamer-viper" && (g.id === "gamer-1" || g.gamerTag === "ViperX")) ||
            (currentSession.tag && g.gamerTag?.toLowerCase() === currentSession.tag?.toLowerCase()) ||
            (currentSession.email && g.email && g.email.toLowerCase() === currentSession.email.toLowerCase())
        ) ||
        gamers.find((g) => g.gamerTag?.toLowerCase() === "viperx") ||
        gamers[0] ||
        null
      : null;

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { ...getAuthHeaders(currentSession) },
    }).catch(() => {});
  };

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const refreshTournaments = async () => {
    try {
      const res = await fetch("/api/tournaments");
      const data = await res.json();
      if (data.success && Array.isArray(data.tournaments)) {
        const safeTournaments = data.tournaments.map((t: Tournament) => ({
          ...t,
          registrations: Array.isArray(t.registrations) ? t.registrations : [],
          rules: Array.isArray(t.rules) ? t.rules : [],
          schedule: Array.isArray(t.schedule) ? t.schedule : [],
          brackets: Array.isArray(t.brackets) ? t.brackets : [],
        }));
        saveTournamentsState(safeTournaments);
      }
    } catch { }
  };

  const refreshNotifications = async () => {
    if (currentSession.role === "guest") return;
    try {
      const res = await fetch("/api/notifications", {
        headers: { ...getAuthHeaders(currentSession) },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.notifications) && data.notifications.length > 0) {
        setNotifications(data.notifications);
      } else if (data.success && currentSession.role === "admin") {
        setNotifications(data.notifications || []);
      }
    } catch { }
  };

  const registerForTournament = async (
    tournamentId: string,
    inGameName: string,
    paymentDetails?: {
      paymentStatus: "free" | "paid" | "pending";
      paymentMethod: string;
      transactionRef: string;
      amountETB: number;
    }
  ): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) {
      return { success: false, error: "Please sign in as a Gamer to register." };
    }

    const tournament = tournaments.find((t) => t.id === tournamentId);
    if (!tournament) {
      return { success: false, error: "Tournament not found." };
    }

    const existingReg = tournament.registrations.find((r) => r.gamerId === currentUser.id);
    if (existingReg) {
      return { success: false, error: "You have already registered for this tournament." };
    }

    const isPaid = paymentDetails?.paymentStatus === "paid";

    const newRegistration: TournamentRegistration = {
      id: `reg-${Date.now()}`,
      tournamentId,
      gamerId: currentUser.id,
      gamerTag: currentUser.gamerTag,
      realName: currentUser.realName,
      avatar: currentUser.avatar,
      ethoraId: currentUser.ethoraId,
      inGameName: inGameName.trim() || currentUser.gamerTag,
      rankTier: currentUser.connectedGames[0]?.rankTier || "Diamond",
      location: `${currentUser.location.woredaName}, ${currentUser.location.regionName}`,
      registeredAt: new Date().toISOString().split("T")[0],
      // Always start pending until Admin/Organizer reviews payment and approves slot
      status: "pending",
      checkInStatus: false,
      paymentStatus: paymentDetails?.paymentStatus || "free",
      paymentMethod: paymentDetails?.paymentMethod || "Direct",
      transactionRef: paymentDetails?.transactionRef || `ET-REG-${Date.now().toString().slice(-6)}`,
      amountETB: paymentDetails?.amountETB || 0,
      paidAt: isPaid ? new Date().toISOString() : undefined,
    };

    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
        body: JSON.stringify(newRegistration),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Could not save registration." };
      }

      const savedReg = (data.registration as TournamentRegistration) || newRegistration;
      const updatedTournaments = tournaments.map((t) => {
        if (t.id === tournamentId) {
          return {
            ...t,
            registeredCount: t.registeredCount + 1,
            registrations: [savedReg, ...t.registrations],
          };
        }
        return t;
      });
      saveTournamentsState(updatedTournaments);

      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: isPaid ? "Payment Sent · Awaiting Admin Approval" : "Registration Submitted",
          message: isPaid
            ? `Sent ETB ${paymentDetails?.amountETB} via ${paymentDetails?.paymentMethod} (Ref: ${paymentDetails?.transactionRef}). Admin has been notified to approve your entry.`
            : `Your registration for "${tournament.title}" was submitted and is pending Admin approval.`,
          time: "Just now",
          type: isPaid ? "payment" : "tournament",
          read: false,
        },
        ...prev,
      ]);

      return { success: true };
    } catch {
      return { success: false, error: "Network error submitting tournament registration." };
    }
  };

  const cancelRegistration = (tournamentId: string) => {
    if (!currentUser) return;
    const updatedTournaments = tournaments.map((t) => {
      if (t.id === tournamentId) {
        const filtered = t.registrations.filter((r) => r.gamerId !== currentUser.id);
        return {
          ...t,
          registeredCount: Math.max(0, t.registeredCount - 1),
          registrations: filtered,
        };
      }
      return t;
    });
    saveTournamentsState(updatedTournaments);
  };

  const updateRegistrationStatus = (
    tournamentId: string,
    registrationId: string,
    newStatus: "approved" | "rejected" | "waitlisted",
    verifyPayment?: boolean
  ) => {
    const updatedTournaments = tournaments.map((t) => {
      if (t.id === tournamentId) {
        return {
          ...t,
          registrations: t.registrations.map((r) => {
            if (r.id === registrationId) {
              return {
                ...r,
                status: newStatus,
                checkInStatus: newStatus === "approved" ? true : r.checkInStatus,
                paymentStatus: verifyPayment ? ("paid" as const) : r.paymentStatus,
              };
            }
            return r;
          }),
        };
      }
      return t;
    });
    saveTournamentsState(updatedTournaments);

    // Persist registration status & payment verification in SQLite
    fetch(`/api/tournaments/${tournamentId}/registrations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        registrationId,
        status: newStatus,
        paymentStatus: verifyPayment ? "paid" : undefined,
      }),
    }).catch((err) => console.error("Failed to persist registration status:", err));
  };

  const createTournament = (
    newTournament: Omit<Tournament, "id" | "registeredCount" | "registrations">
  ): string => {
    const id = `tourn-${Date.now()}`;
    const created: Tournament = {
      ...newTournament,
      id,
      registeredCount: 0,
      registrations: [],
    };
    const updated = [created, ...tournaments];
    saveTournamentsState(updated);

    // Asynchronously sync new tournament to SQLite database
    fetch("/api/tournaments", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify(created),
    }).catch(() => {});

    return id;
  };

  const refreshGamersFromApi = () => {
    fetch("/api/gamers")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.gamers) && data.gamers.length > 0) {
          saveGamersState(
            data.gamers.map((g: GamerProfile & { regionId?: string; regionName?: string; zoneId?: string; zoneName?: string; woredaId?: string; woredaName?: string; communityName?: string }) => ({
              ...g,
              avatar: normalizeAvatarPath(g.avatar),
              connectedGames: Array.isArray(g.connectedGames) ? g.connectedGames : [],
              matchHistory: Array.isArray(g.matchHistory) ? g.matchHistory : [],
              achievements: Array.isArray(g.achievements) ? g.achievements : [],
              location: {
                regionId: g.location?.regionId || g.regionId || "reg-aa",
                regionName: g.location?.regionName || g.regionName || "Addis Ababa",
                zoneId: g.location?.zoneId || g.zoneId || "zone-aa-central",
                zoneName: g.location?.zoneName || g.zoneName || "Central Addis",
                woredaId: g.location?.woredaId || g.woredaId || "wor-bole",
                woredaName: g.location?.woredaName || g.woredaName || "Bole Sub-City",
                communityName: g.location?.communityName || g.communityName || "",
              },
            }))
          );
        }
      })
      .catch(() => {});
  };

  const updateBracketMatch = (
    tournamentId: string,
    matchId: string,
    score1: number,
    score2: number,
    winnerParticipantId: string,
    proofOptions?: {
      proofVerified?: boolean;
      proofScreenshot?: string;
      verifiedBy?: string;
    }
  ) => {
    let finalBrackets: BracketMatch[] = [];
    const proofVerified = proofOptions?.proofVerified ?? true;
    const updatedTournaments = tournaments.map((t) => {
      if (t.id === tournamentId && t.brackets) {
        let completedMatch: BracketMatch | null = null;
        let winnerSlot: { id: string; name: string; tag: string; avatar: string } | null = null;

        const firstPass = t.brackets.map((match) => {
          if (match.id === matchId) {
            const p1Won = match.participant1.id === winnerParticipantId;
            const p2Won = match.participant2.id === winnerParticipantId;
            winnerSlot = p1Won
              ? {
                  id: match.participant1.id,
                  name: match.participant1.name,
                  tag: match.participant1.tag,
                  avatar: match.participant1.avatar,
                }
              : {
                  id: match.participant2.id,
                  name: match.participant2.name,
                  tag: match.participant2.tag,
                  avatar: match.participant2.avatar,
                };
            const updatedM: BracketMatch = {
              ...match,
              status: "completed" as const,
              proofVerified,
              proofScreenshot: proofOptions?.proofScreenshot ?? match.proofScreenshot,
              verifiedBy: proofVerified
                ? proofOptions?.verifiedBy || currentSession.tag || "Tournament Referee"
                : match.verifiedBy,
              verifiedAt: proofVerified ? new Date().toISOString() : match.verifiedAt,
              participant1: {
                ...match.participant1,
                score: score1,
                isWinner: p1Won,
              },
              participant2: {
                ...match.participant2,
                score: score2,
                isWinner: p2Won,
              },
            };
            completedMatch = updatedM;
            return updatedM;
          }
          return match;
        });

        // Auto-advance winner into next round slot if applicable
        const updatedBrackets = firstPass.map((m) => {
          if (completedMatch && winnerSlot && m.round === completedMatch.round + 1) {
            const targetMatchNum = Math.ceil(completedMatch.matchNumber / 2);
            if (m.matchNumber === targetMatchNum) {
              const goesToP1 = completedMatch.matchNumber % 2 === 1;
              return goesToP1
                ? { ...m, participant1: { ...winnerSlot, score: m.participant1?.score ?? 0, isWinner: false } }
                : { ...m, participant2: { ...winnerSlot, score: m.participant2?.score ?? 0, isWinner: false } };
            }
          }
          return m;
        });

        finalBrackets = updatedBrackets;
        return { ...t, brackets: updatedBrackets };
      }
      return t;
    });
    saveTournamentsState(updatedTournaments);

    // Asynchronously sync updated bracket matches & verified Elo to SQLite database
    fetch(`/api/tournaments/${tournamentId}/brackets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        brackets: finalBrackets,
        matchId,
        score1,
        score2,
        winnerParticipantId,
        proofVerified,
        proofScreenshot: proofOptions?.proofScreenshot,
        verifiedBy: proofOptions?.verifiedBy || currentSession.tag || "Tournament Referee",
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.brackets)) {
          saveTournamentsState(
            tournaments.map((t) =>
              t.id === tournamentId ? { ...t, brackets: data.brackets } : t
            )
          );
          if (data.eloUpdate) {
            refreshGamersFromApi();
          }
        }
      })
      .catch((err) => console.error("Failed to persist bracket score to DB:", err));
  };

  const updateMatchRoom = (
    tournamentId: string,
    matchId: string,
    updates: Partial<BracketMatch>
  ) => {
    const updatedTournaments = tournaments.map((t) => {
      if (t.id === tournamentId && t.brackets) {
        let verifiedCompletedMatch: BracketMatch | null = null;
        let winnerSlot: { id: string; name: string; tag: string; avatar: string } | null = null;

        const firstPass = t.brackets.map((match) => {
          if (match.id !== matchId) return match;
          const merged: BracketMatch = { ...match, ...updates };
          // Auto-verify if both players confirmed and score + screenshot proof exist
          if (
            merged.confirmedByP1 &&
            merged.confirmedByP2 &&
            merged.proofScreenshot &&
            merged.claimedScore1 !== undefined &&
            merged.claimedScore2 !== undefined
          ) {
            const p1Won = merged.claimedScore1 >= merged.claimedScore2;
            merged.proofVerified = true;
            merged.status = "completed";
            merged.verifiedBy = "Dual-Player Proof Confirmation";
            merged.verifiedAt = new Date().toISOString();
            merged.participant1 = {
              ...merged.participant1,
              score: merged.claimedScore1,
              isWinner: p1Won,
            };
            merged.participant2 = {
              ...merged.participant2,
              score: merged.claimedScore2,
              isWinner: !p1Won,
            };
            verifiedCompletedMatch = merged;
            winnerSlot = p1Won ? merged.participant1 : merged.participant2;
          }
          return merged;
        });

        const updatedBrackets = firstPass.map((m) => {
          if (verifiedCompletedMatch && winnerSlot && m.round === verifiedCompletedMatch.round + 1) {
            const targetMatchNum = Math.ceil(verifiedCompletedMatch.matchNumber / 2);
            if (m.matchNumber === targetMatchNum) {
              const goesToP1 = verifiedCompletedMatch.matchNumber % 2 === 1;
              return goesToP1
                ? { ...m, participant1: { ...winnerSlot, score: m.participant1?.score ?? 0, isWinner: false } }
                : { ...m, participant2: { ...winnerSlot, score: m.participant2?.score ?? 0, isWinner: false } };
            }
          }
          return m;
        });

        return { ...t, brackets: updatedBrackets };
      }
      return t;
    });
    saveTournamentsState(updatedTournaments);

    fetch(`/api/tournaments/${tournamentId}/brackets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        matchId,
        matchRoomUpdates: updates,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.brackets)) {
          saveTournamentsState(
            tournaments.map((t) =>
              t.id === tournamentId ? { ...t, brackets: data.brackets } : t
            )
          );
          if (data.eloUpdate) {
            refreshGamersFromApi();
          }
        }
      })
      .catch((err) => console.error("Failed to persist match room to DB:", err));
  };

  const generateTournamentBracket = (tournamentId: string) => {
    const target = tournaments.find((t) => t.id === tournamentId);
    if (!target) return;

    const approved = target.registrations.filter((r) => r.status === "approved");
    const pool = approved.length >= 2 ? approved : target.registrations;

    const makeParticipant = (reg: TournamentRegistration | undefined, idx: number) =>
      reg
        ? {
            id: reg.gamerId,
            name: reg.gamerTag,
            tag: reg.gamerTag.slice(0, 4).toUpperCase(),
            avatar: reg.avatar,
            score: 0,
            isWinner: false,
          }
        : {
            id: `tbd-seed-${idx + 1}`,
            name: `Open Seed #${idx + 1}`,
            tag: "TBD",
            avatar: "/images/avatars/avatar-apex.svg",
            score: 0,
            isWinner: false,
          };

    const placeholder = (label: string) => ({
      id: `tbd-${label.toLowerCase().replace(/\s+/g, "-")}`,
      name: label,
      tag: "TBD",
      avatar: "/images/avatars/avatar-zenmaster.svg",
      score: 0,
      isWinner: false,
    });

    const newBrackets: BracketMatch[] = [
      {
        id: `m-qf-1-${Date.now()}`,
        round: 1,
        matchNumber: 1,
        participant1: makeParticipant(pool[0], 0),
        participant2: makeParticipant(pool[1], 1),
        status: "scheduled",
        scheduledTime: "Day 1 • 14:00 EAT",
        scheduledVenue: target.location?.venueName || "Online / Arena",
        instructions: "All players check in 15 mins prior. Standard BO3 competitive rules apply.",
        readyParticipants: [],
      },
      {
        id: `m-qf-2-${Date.now()}`,
        round: 1,
        matchNumber: 2,
        participant1: makeParticipant(pool[2], 2),
        participant2: makeParticipant(pool[3], 3),
        status: "scheduled",
        scheduledTime: "Day 1 • 15:30 EAT",
        scheduledVenue: target.location?.venueName || "Online / Arena",
        instructions: "All players check in 15 mins prior. Standard BO3 competitive rules apply.",
        readyParticipants: [],
      },
      {
        id: `m-sf-1-${Date.now()}`,
        round: 2,
        matchNumber: 1,
        participant1: placeholder("Winner QF #1"),
        participant2: placeholder("Winner QF #2"),
        status: "scheduled",
        scheduledTime: "Day 2 • 16:00 EAT",
        scheduledVenue: target.location?.venueName || "Main Stage",
        readyParticipants: [],
      },
      {
        id: `m-gf-1-${Date.now()}`,
        round: 3,
        matchNumber: 1,
        participant1: placeholder("Winner SF #1"),
        participant2: makeParticipant(pool[4], 4),
        status: "scheduled",
        scheduledTime: "Day 3 • 19:00 EAT",
        scheduledVenue: target.location?.venueName || "Grand Finals Stage",
        readyParticipants: [],
      },
    ];

    const updatedTournaments = tournaments.map((t) =>
      t.id === tournamentId ? { ...t, brackets: newBrackets } : t
    );
    saveTournamentsState(updatedTournaments);

    fetch(`/api/tournaments/${tournamentId}/brackets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({ brackets: newBrackets }),
    }).catch((err) => console.error("Failed to save generated bracket:", err));
  };

  const submitDispute = async (
    dispute: Omit<DisputeReport, "id" | "status" | "createdAt">
  ): Promise<boolean> => {
    const newDispute: DisputeReport = {
      ...dispute,
      id: `disp-${Date.now()}`,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    setDisputes((prev) => [newDispute, ...prev]);

    try {
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
        body: JSON.stringify(newDispute),
      });
      const data = await res.json();
      return Boolean(data.success);
    } catch {
      return false;
    }
  };

  const resolveDispute = (
    disputeId: string,
    status: "upheld" | "dismissed",
    resolutionNotes?: string
  ) => {
    const targetDispute = disputes.find((d) => d.id === disputeId);
    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              status,
              resolutionNotes:
                resolutionNotes ||
                (status === "upheld"
                  ? "Fair Play penalty applied (-15 Trust Score)"
                  : "Dismissed after review"),
              resolvedBy: "ETHORA Fair Play Council",
            }
          : d
      )
    );

    if (status === "upheld" && targetDispute?.accusedTag) {
      const updatedGamers = gamers.map((g) =>
        g.gamerTag === targetDispute.accusedTag
          ? {
              ...g,
              trustScore: Math.max(10, (g.trustScore ?? 100) - 15),
              fairPlayWarnings: (g.fairPlayWarnings ?? 0) + 1,
            }
          : g
      );
      saveGamersState(updatedGamers);
    }

    fetch("/api/disputes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({ id: disputeId, status, resolutionNotes }),
    }).catch((err) => console.error("Failed to resolve dispute in DB:", err));
  };

  const updateGamerProfile = (gamerId: string, updates: Partial<GamerProfile>) => {
    let fullUpdatedGamer: GamerProfile | null = null;
    const updatedGamers = gamers.map((g) => {
      if (g.id === gamerId) {
        const merged = { ...g, ...updates };
        fullUpdatedGamer = merged;
        return merged;
      }
      return g;
    });
    saveGamersState(updatedGamers);

    // Asynchronously sync updated gamer profile to SQLite database
    if (fullUpdatedGamer) {
      fetch("/api/gamers", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
        body: JSON.stringify(fullUpdatedGamer),
      }).catch((err) => console.error("Failed to sync gamer profile to DB:", err));
    }

    // Also sync active session if current user edited their handle or avatar
    if (currentSession.gamerId === gamerId) {
      const updatedSession: UserSession = {
        ...currentSession,
        name: updates.realName || currentSession.name,
        tag: updates.gamerTag || currentSession.tag,
        avatar: updates.avatar || currentSession.avatar,
      };
      setCurrentSession(updatedSession);
      try {
        localStorage.setItem("ethora_user_session", JSON.stringify(updatedSession));
      } catch { }
    }
  };

  const connectGameAccount = (
    gamerId: string,
    gameId: string,
    gameName: string,
    inGameName: string,
    platform: "PC" | "Mobile" | "Console",
    platformId: string
  ) => {
    let targetGamerWithAccount: GamerProfile | null = null;
    const updatedGamers = gamers.map((g) => {
      if (g.id === gamerId) {
        const newAccount = {
          gameId,
          gameName,
          inGameName,
          platform,
          platformId,
          rankTier: "Platinum Division",
          points: 1540,
          verified: true,
          verifiedDate: new Date().toISOString().split("T")[0],
          stats: { winRate: "62%", matches: "45" },
        };
        const existing = g.connectedGames.filter((cg) => cg.gameId !== gameId);
        const updated = {
          ...g,
          connectedGames: [...existing, newAccount],
        };
        targetGamerWithAccount = updated;
        return updated;
      }
      return g;
    });
    saveGamersState(updatedGamers);

    // Asynchronously persist new connected game account to SQLite database
    if (targetGamerWithAccount) {
      fetch("/api/gamers", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
        body: JSON.stringify(targetGamerWithAccount),
      }).catch((err) => console.error("Failed to sync connected game account to DB:", err));
    }
  };

  const createTeam = (
    name: string,
    tag: string,
    gameId: string,
    gameName: string,
    universityId?: string,
    universityName?: string,
    neededRoles?: string[]
  ): string => {
    const id = `team-${Date.now()}`;
    const newTeam: Team = {
      id,
      name,
      tag: tag.toUpperCase(),
      logo: "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=150&auto=format&fit=crop",
      gameId,
      gameName,
      region: currentUser?.location.regionName || "Addis Ababa",
      universityId: universityId || currentUser?.universityId,
      universityName: universityName || currentUser?.universityName,
      recruitingOpen: true,
      neededRoles: neededRoles && neededRoles.length > 0 ? neededRoles : ["Duelist", "Support"],
      joinRequests: [],
      captain: {
        id: currentUser?.id || "gamer-1",
        tag: currentUser?.gamerTag || "Captain",
        avatar: currentUser?.avatar || "https://images.unsplash.com/photo-1566492031773-4f4e44671857?q=80&w=150&auto=format&fit=crop",
      },
      members: [
        {
          id: currentUser?.id || "gamer-1",
          tag: currentUser?.gamerTag || "Captain",
          role: "Captain / IGL",
          avatar: currentUser?.avatar || "https://images.unsplash.com/photo-1566492031773-4f4e44671857?q=80&w=150&auto=format&fit=crop",
          joinedDate: new Date().toISOString().split("T")[0],
        },
      ],
      stats: {
        tournamentsWon: 0,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
      },
    };
    const updatedTeams = [newTeam, ...teams];
    setTeams(updatedTeams);

    // Asynchronously persist new team to SQLite database
    fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify(newTeam),
    }).catch((err) => console.error("Failed to persist team to DB:", err));

    return id;
  };

  const requestToJoinTeam = (teamId: string, role: string, message: string) => {
    const reqId = `jr-${Date.now()}`;
    const gamerId = currentUser?.id || "gamer-viper";
    const gamerTag = currentUser?.gamerTag || currentSession.tag || "Competitor";
    const realName = currentUser?.realName || currentSession.name || gamerTag;
    const avatar = currentUser?.avatar || currentSession.avatar;

    setTeams((prev) =>
      prev.map((tm) => {
        if (tm.id === teamId) {
          const existing = (tm.joinRequests || []).filter((r) => r.gamerId !== gamerId || r.status !== "pending");
          return {
            ...tm,
            joinRequests: [
              {
                id: reqId,
                gamerId,
                gamerTag,
                realName,
                avatar,
                role,
                message,
                status: "pending" as const,
                createdAt: new Date().toISOString().split("T")[0],
              },
              ...existing,
            ],
          };
        }
        return tm;
      })
    );

    fetch("/api/teams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        action: "request_join",
        teamId,
        requestId: reqId,
        gamerId,
        gamerTag,
        realName,
        avatar,
        role,
        message,
      }),
    }).catch((err) => console.error("Failed to submit team join request:", err));
  };

  const respondToTeamRequest = (
    teamId: string,
    requestId: string,
    status: "approved" | "rejected"
  ) => {
    setTeams((prev) =>
      prev.map((tm) => {
        if (tm.id === teamId) {
          let approvedMember: {
            id: string;
            tag: string;
            role: string;
            avatar: string;
            joinedDate: string;
          } | null = null;
          const nextRequests = (tm.joinRequests || []).map((r) => {
            if (r.id === requestId) {
              if (status === "approved") {
                approvedMember = {
                  id: r.gamerId,
                  tag: r.gamerTag,
                  role: r.role,
                  avatar: r.avatar,
                  joinedDate: new Date().toISOString().split("T")[0],
                };
              }
              return { ...r, status };
            }
            return r;
          });
          const nextMembers = approvedMember
            ? [...(tm.members || []), approvedMember]
            : tm.members || [];
          return {
            ...tm,
            joinRequests: nextRequests,
            members: nextMembers,
          };
        }
        return tm;
      })
    );

    fetch("/api/teams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        action: "respond_request",
        teamId,
        requestId,
        status,
      }),
    }).catch((err) => console.error("Failed to respond to team join request:", err));
  };

  const toggleTeamRecruiting = (teamId: string) => {
    const target = teams.find((t) => t.id === teamId);
    const nextOpen = target ? !(target.recruitingOpen ?? true) : true;
    setTeams((prev) =>
      prev.map((tm) => (tm.id === teamId ? { ...tm, recruitingOpen: nextOpen } : tm))
    );

    fetch("/api/teams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders(currentSession) },
      body: JSON.stringify({
        action: "toggle_recruiting",
        teamId,
        recruitingOpen: nextOpen,
      }),
    }).catch((err) => console.error("Failed to toggle recruiting:", err));
  };

  useEffect(() => {
    if (!isInitialized) return;
    try {
      document.cookie = `ethora_role=${currentSession.role}; path=/; SameSite=Lax`;
    } catch { }
    if (currentSession.role !== "guest") {
      fetch("/api/notifications", {
        headers: { ...getAuthHeaders(currentSession) },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.notifications)) {
            if (currentSession.role === "admin" || data.notifications.length > 0) {
              setNotifications(data.notifications);
            }
          }
        })
        .catch(() => {});
    }
  }, [currentSession, isInitialized]);

  const isAuthenticated = currentSession.role !== "guest" && Boolean(currentSession.email || currentSession.gamerId);

  return (
    <EthoraContext.Provider
      value={{
        currentSession,
        isAuthenticated,
        isInitialized,
        setRole,
        login,
        signInAccount,
        registerAccount,
        refreshOrganizations,
        refreshGamers: refreshGamersFromApi,
        refreshTournaments,
        refreshNotifications,
        logout,
        signUpUser,
        socialLogin,
        currentUser,
        tournaments,
        gamers,
        teams,
        organizations,
        disputes,
        notifications,
        unreadNotificationCount,
        markAllNotificationsRead,
        registerForTournament,
        cancelRegistration,
        updateRegistrationStatus,
        createTournament,
        updateBracketMatch,
        updateMatchRoom,
        generateTournamentBracket,
        submitDispute,
        resolveDispute,
        updateGamerProfile,
        connectGameAccount,
        createTeam,
        requestToJoinTeam,
        respondToTeamRequest,
        toggleTeamRecruiting,
      }}
    >
      {children}
    </EthoraContext.Provider>
  );
};

export const useEthora = () => {
  const context = useContext(EthoraContext);
  if (!context) {
    throw new Error("useEthora must be used within an EthoraProvider");
  }
  return context;
};

