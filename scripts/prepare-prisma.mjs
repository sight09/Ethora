import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const schemaContent = fs.readFileSync(schemaPath, "utf8");

// Detect Vercel Postgres / Neon / external PostgreSQL environment variables
const postgresEnvKey = process.env.POSTGRES_PRISMA_URL
  ? "POSTGRES_PRISMA_URL"
  : process.env.POSTGRES_URL
  ? "POSTGRES_URL"
  : process.env.DATABASE_URL &&
    (process.env.DATABASE_URL.startsWith("postgres://") ||
      process.env.DATABASE_URL.startsWith("postgresql://"))
  ? "DATABASE_URL"
  : null;

if (postgresEnvKey) {
  console.log(
    `[prepare-prisma] Postgres detected via ${postgresEnvKey}. Configuring Prisma for PostgreSQL...`
  );
  const updatedSchema = schemaContent.replace(
    /datasource\s+db\s*\{[\s\S]*?\}/,
    `datasource db {\n  provider = "postgresql"\n  url      = env("${postgresEnvKey}")\n}`
  );
  fs.writeFileSync(schemaPath, updatedSchema, "utf8");

  // Push schema to Vercel Postgres automatically during Vercel builds
  if (process.env.VERCEL || process.env.PRISMA_PUSH_ON_BUILD === "true") {
    try {
      console.log("[prepare-prisma] Pushing Prisma schema to PostgreSQL...");
      execSync("npx prisma db push --skip-generate --accept-data-loss", {
        stdio: "inherit",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[prepare-prisma] Warning: prisma db push failed during build:", msg);
    }
  }
} else {
  console.log(
    "[prepare-prisma] No Postgres URL detected. Using local SQLite (prisma/ethora.db)."
  );
}
