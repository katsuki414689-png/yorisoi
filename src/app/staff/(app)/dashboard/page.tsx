import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { jstStartOfDay, formatJstDate, formatJstTime } from "@/lib/date";
import { AlertBadge, NoRecordBadge } from "@/components/AlertBadge";
import { responseStatusLabel } from "@/lib/labels";
import type { AlertLevel } from "@/generated/prisma/enums";

const priority: Record<AlertLevel, number> = { RED: 0, YELLOW: 1, GREEN: 2 };

export default async function DashboardPage() {
  const todayStart = jstStartOfDay();

  const [records, allActiveClients] = await Promise.all([
    prisma.dailyRecord.findMany({
      where: { recordDate: todayStart },
      include: { client: true },
    }),
    prisma.client.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const recordedClientIds = new Set(records.map((r) => r.clientId));
  const notRecorded = allActiveClients.filter((c) => !recordedClientIds.has(c.id));

  const sorted = [...records].sort((a, b) => {
    if (priority[a.alertLevel] !== priority[b.alertLevel]) {
      return priority[a.alertLevel] - priority[b.alertLevel];
    }
    if (a.hasConsultation !== b.hasConsultation) {
      return a.hasConsultation ? -1 : 1;
    }
    return a.recordedAt.getTime() - b.recordedAt.getTime();
  });

  const counts = {
    red: records.filter((r) => r.alertLevel === "RED").length,
    yellow: records.filter((r) => r.alertLevel === "YELLOW").length,
    green: records.filter((r) => r.alertLevel === "GREEN").length,
    none: notRecorded.length,
  };

  return (
    <div>
      <div className="flex items-baseline justify-between mb-6 flex-wrap gap-2">
        <h1 className="text-2xl font-black">{formatJstDate(new Date())}</h1>
        <div className="flex gap-3 text-sm font-bold">
          <span className="text-(--color-alert-red)">要確認 {counts.red}</span>
          <span className="text-(--color-alert-yellow)">注意 {counts.yellow}</span>
          <span className="text-(--color-alert-green)">問題なし {counts.green}</span>
          <span className="text-(--color-alert-gray)">未入力 {counts.none}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {sorted.map((r) => (
          <Link
            key={r.id}
            href={`/staff/records/${r.id}`}
            className="block rounded-2xl border-2 border-(--color-border) bg-white p-4 hover:border-(--color-primary) transition-colors"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold">{r.client.name}</span>
                {r.hasConsultation && (
                  <span className="rounded-full bg-(--color-alert-red) text-white text-xs font-bold px-3 py-1">
                    相談あり
                  </span>
                )}
              </div>
              <AlertBadge level={r.alertLevel} />
            </div>
            <div className="mt-2 flex items-center justify-between text-sm text-(--color-text-soft)">
              <span>入力 {formatJstTime(r.recordedAt)}</span>
              <span className="font-bold">{responseStatusLabel[r.status]}</span>
            </div>
          </Link>
        ))}

        {notRecorded.length > 0 && (
          <>
            <h2 className="text-lg font-bold text-(--color-text-soft) mt-4">未入力の利用者</h2>
            {notRecorded.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border-2 border-dashed border-(--color-border) bg-white/60 p-4"
              >
                <span className="text-xl font-bold text-(--color-text-soft)">{c.name}</span>
                <NoRecordBadge />
              </div>
            ))}
          </>
        )}

        {sorted.length === 0 && notRecorded.length === 0 && (
          <p className="text-center text-(--color-text-soft) py-12">
            登録されている利用者がいません。「利用者管理」から追加してください。
          </p>
        )}
      </div>
    </div>
  );
}
