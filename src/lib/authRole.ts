export type EthoraRole = "gamer" | "organizer" | "organization" | "admin" | "guest";

export const VALID_ROLES: EthoraRole[] = [
  "gamer",
  "organizer",
  "organization",
  "admin",
  "guest",
];

export function canAccessAdmin(role: EthoraRole): boolean {
  return role === "admin";
}

export function canManageTournaments(role: EthoraRole): boolean {
  return role === "organizer" || role === "organization" || role === "admin";
}

export function canCompeteAsGamer(role: EthoraRole): boolean {
  return role === "gamer";
}

export function canRequestVerification(role: EthoraRole): boolean {
  return role === "gamer" || role === "organizer" || role === "organization";
}

export function getDefaultHomeForRole(role: EthoraRole): string {
  if (role === "admin") return "/admin";
  if (role === "organizer" || role === "organization") return "/organizer";
  if (role === "gamer") return "/dashboard";
  return "/auth/signin";
}

export function getAuthHeaders(session: {
  role: EthoraRole;
  tag?: string;
  gamerId?: string;
  organizationId?: string;
}): Record<string, string> {
  return {
    "x-ethora-role": session.role,
    "x-ethora-tag": session.tag || "",
    "x-ethora-id": session.gamerId || session.organizationId || "",
  };
}

export function getRequestRole(req: Request): EthoraRole {
  const headerRole = req.headers.get("x-ethora-role")?.toLowerCase().trim();
  if (headerRole && VALID_ROLES.includes(headerRole as EthoraRole)) {
    return headerRole as EthoraRole;
  }

  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(/(?:^|;\s*)ethora_role=([^;]+)/);
  const cookieRole = match ? decodeURIComponent(match[1]).toLowerCase().trim() : "";
  if (cookieRole && VALID_ROLES.includes(cookieRole as EthoraRole)) {
    return cookieRole as EthoraRole;
  }

  return "guest";
}
