import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerCallerId, getServerRole } from "@/lib/sessionAuth";

export const dynamic = "force-dynamic";

function formatRelativeTime(ts: Date): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// GET /api/notifications - Fetch role-scoped notifications from DB
export async function GET(req: Request) {
  try {
    const role = getServerRole(req);
    if (role === "guest") {
      return NextResponse.json({ success: true, notifications: [] });
    }

    const callerId = getServerCallerId(req);
    const targetIds =
      role === "admin"
        ? ["admin", "all"]
        : role === "organizer" || role === "organization"
        ? [callerId, "organizer", "all"].filter(Boolean)
        : [callerId, "gamer", "all"].filter(Boolean);

    const rows = await prisma.notification.findMany({
      where: {
        userId: { in: targetIds },
      },
      orderBy: {
        timestamp: "desc",
      },
      take: 30,
    });

    const notifications = rows.map((n) => ({
      id: n.id,
      userId: n.userId,
      title: n.title,
      message: n.message,
      type: n.type as "tournament" | "rank" | "system" | "invite" | "payment",
      read: n.read,
      time: formatRelativeTime(n.timestamp),
      timestamp: n.timestamp.toISOString(),
    }));

    return NextResponse.json({ success: true, notifications });
  } catch (error) {
    console.error("Failed to fetch notifications:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}

// PATCH /api/notifications - Mark caller's notifications as read
export async function PATCH(req: Request) {
  try {
    const role = getServerRole(req);
    if (role === "guest") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const callerId = getServerCallerId(req);
    const targetIds =
      role === "admin"
        ? ["admin", "all"]
        : role === "organizer" || role === "organization"
        ? [callerId, "organizer", "all"].filter(Boolean)
        : [callerId, "gamer", "all"].filter(Boolean);

    await prisma.notification.updateMany({
      where: {
        userId: { in: targetIds },
        read: false,
      },
      data: {
        read: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to mark notifications read:", error);
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 }
    );
  }
}
