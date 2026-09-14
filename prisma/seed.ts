import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

// 本番では INITIAL_STAFF_PASSWORD を指定し、サンプル利用者は作らない
const productionPassword = process.env.INITIAL_STAFF_PASSWORD;

async function main() {
  const password = productionPassword ?? "password123";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.staff.upsert({
    where: { loginId: "staff01" },
    update: productionPassword ? { passwordHash } : {},
    create: {
      loginId: "staff01",
      passwordHash,
      name: "管理者",
    },
  });

  if (!productionPassword) {
    const sampleClients = ["佐藤 太郎", "鈴木 花子", "高橋 次郎", "田中 美咲"];
    for (let i = 0; i < sampleClients.length; i++) {
      const name = sampleClients[i];
      const existing = await prisma.client.findFirst({ where: { name } });
      if (!existing) {
        await prisma.client.create({ data: { name, sortOrder: i } });
      }
    }
  }

  console.log("シードデータを投入しました。");
  console.log(`職員ログイン: ID=staff01 / パスワード=${productionPassword ? "(指定した値)" : password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
