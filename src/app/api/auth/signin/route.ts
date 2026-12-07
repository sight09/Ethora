import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureDbSeeded } from "@/lib/bootstrapDb";
import { attachSessionCookies, verifyPassword } from "@/lib/sessionAuth";
import { normalizeAvatarPath } from "@/lib/imageUpload";
import type { EthoraRole } from "@/lib/authRole";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureDbSeeded();

    const body = await req.json();
    const identifier = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: "Email/Tag and password are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { tag: { equals: body.email?.trim() || "" } },
        ],
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found for that email or tag." },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { success: false, error: "Incorrect password." },
        { status: 401 }
      );
    }

    const role = (user.role || "gamer") as EthoraRole;
    let gamerId: string | undefined;
    let organizationId: string | undefined;
    let verified = false;

    if (role === "gamer") {
      const gamer = await prisma.gamerProfile.findFirst({
        where: {
          OR: [{ userId: user.id }, { gamerTag: user.tag }],
        },
      });
      gamerId = gamer?.id;
      verified = gamer?.verified ?? false;
    } else if (role === "organizer" || role === "organization") {
      const org = await prisma.organization.findFirst({
        where: {
          OR: [{ userId: user.id }, { tag: user.tag }, { contactEmail: user.email }],
        },
      });
      organizationId = org?.id;
      verified = org?.verified ?? false;
    } else if (role === "admin") {
      verified = true;
    }

    const session = {
      userId: user.id,
      role,
      gamerId,
      organizationId,
      name: user.name,
      tag: user.tag,
      avatar: normalizeAvatarPath(user.avatar || undefined),
      email: user.email,
      verified,
    };

    const res = NextResponse.json({ success: true, session });
    attachSessionCookies(res, session);
    return res;
  } catch (error) {
    console.error("Sign in failed:", error);
    return NextResponse.json(
      { success: false, error: "Authentication service error." },
      { status: 500 }
    );
  }
}
