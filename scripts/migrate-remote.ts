// Turso(本番DB)へ prisma/migrations の SQL を順番に適用する。
// prisma migrate deploy は libsql:// のURLに直接接続できないため、このスクリプトで代替する。
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL が設定されていません");
  process.exit(1);
}

const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
const migrationsDir = join(process.cwd(), "prisma", "migrations");

async function main() {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS _applied_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)"
  );
  const applied = new Set(
    (await db.execute("SELECT name FROM _applied_migrations")).rows.map((r) => String(r.name))
  );

  const names = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const name of names) {
    if (applied.has(name)) continue;
    const sql = readFileSync(join(migrationsDir, name, "migration.sql"), "utf8");
    await db.executeMultiple(sql);
    await db.execute({
      sql: "INSERT INTO _applied_migrations (name, applied_at) VALUES (?, ?)",
      args: [name, new Date().toISOString()],
    });
    console.log(`適用しました: ${name}`);
  }
  console.log("マイグレーション完了");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
