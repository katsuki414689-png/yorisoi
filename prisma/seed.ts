import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  await prisma.staff.upsert({
    where: { loginId: "staff01" },
    update: {},
    create: {
      loginId: "staff01",
      passwordHash,
      name: "山田 職員",
    },
  });

  const sampleClients = ["佐藤 太郎", "鈴木 花子", "高橋 次郎", "田中 美咲"];
  for (let i = 0; i < sampleClients.length; i++) {
    const name = sampleClients[i];
    const existing = await prisma.client.findFirst({ where: { name } });
    if (!existing) {
      await prisma.client.create({ data: { name, sortOrder: i } });
    }
  }

  console.log("シードデータを投入しました。");
  console.log("職員ログイン: ID=staff01 / パスワード=password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
