import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ensureDbSeeded } from "@/lib/bootstrapDb";

export const dynamic = "force-dynamic";

export async function GET() {
  const isPostgres = Boolean(
    process.env.POSTGRES_PRISMA_URL ||
      process.env.POSTGRES_URL ||
      (process.env.DATABASE_URL &&
        (process.env.DATABASE_URL.startsWith("postgres://") ||
          process.env.DATABASE_URL.startsWith("postgresql://")))
  );

  try {
    await ensureDbSeeded();

    const [users, organizations, gamers, tournaments, verifications] =
      await Promise.all([
        prisma.user.count(),
        prisma.organization.count(),
        prisma.gamerProfile.count(),
        prisma.tournament.count(),
        prisma.verificationRequest.count(),
      ]);

    return NextResponse.json({
      ok: true,
      database: "connected",
      provider: isPostgres ? "postgresql" : "sqlite",
      counts: {
        users,
        organizations,
        gamers,
        tournaments,
        verifications,
      },
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        ok: false,
        database: "disconnected",
        provider: isPostgres ? "postgresql" : "sqlite",
        error: message,
      },
      { status: 500 }
    );
  }
}
