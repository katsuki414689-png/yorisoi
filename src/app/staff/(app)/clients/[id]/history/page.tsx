import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  jstStartOfDay,
  jstDateKey,
  addDaysToKey,
  jstStartOfDayFromKey,
  formatJstDateShort,
} from "@/lib/date";
import {
  breakfastLabel,
  conditionLabel,
  conditionScore,
  medicationLabel,
  moodLabel,
  moodScore,
} from "@/lib/labels";
import { AlertBadge } from "@/components/AlertBadge";
import { HistoryCharts } from "./HistoryCharts";

const RANGE_OPTIONS = [
  { key: "7", label: "直近7日間", days: 7 },
  { key: "30", label: "直近1か月", days: 30 },
  { key: "90", label: "直近3か月", days: 90 },
] as const;

export default async function ClientHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { id } = await params;
  const { range } = await searchParams;

  const selected = RANGE_OPTIONS.find((r) => r.key === range) ?? RANGE_OPTIONS[0];

  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();

  const todayStart = jstStartOfDay();
  const fromKey = addDaysToKey(jstDateKey(todayStart), -(selected.days - 1));
  const fromDate = jstStartOfDayFromKey(fromKey);

  const records = await prisma.dailyRecord.findMany({
    where: { clientId: id, recordDate: { gte: fromDate } },
    orderBy: { recordDate: "asc" },
  });

  const chartData = records.map((r) => ({
    date: formatJstDateShort(r.recordDate),
    体温: r.temperature ?? null,
    睡眠時間: r.sleepHours ?? null,
    体調: conditionScore[r.condition],
    気分: moodScore[r.mood],
  }));

  const consultationCount = records.filter((r) => r.hasConsultation).length;
  const redCount = records.filter((r) => r.alertLevel === "RED").length;

  return (
    <div className="max-w-3xl mx-auto">
      <Link href="/staff/clients" className="text-(--color-text-soft) text-sm mb-4 inline-block">
        ← 利用者管理へ戻る
      </Link>
      <h1 className="text-2xl font-black mb-1">{client.name} さんの記録</h1>
      <p className="text-(--color-text-soft) mb-6">
        {selected.label} ・ 記録数 {records.length}件 ・ 相談あり {consultationCount}件 ・ 要確認{" "}
        {redCount}件
      </p>

      <div className="flex gap-2 mb-6">
        {RANGE_OPTIONS.map((r) => (
          <Link
            key={r.key}
            href={`/staff/clients/${id}/history?range=${r.key}`}
            className={`rounded-full px-4 py-2 text-sm font-bold border-2 ${
              r.key === selected.key
                ? "bg-(--color-primary) text-white border-(--color-primary)"
                : "bg-white border-(--color-border) text-(--color-text-soft)"
            }`}
          >
            {r.label}
          </Link>
        ))}
      </div>

      {records.length === 0 ? (
        <p className="text-center text-(--color-text-soft) py-12">
          この期間の記録はまだありません。
        </p>
      ) : (
        <>
          <HistoryCharts data={chartData} />

          <div className="mt-8 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-(--color-text-soft) border-b border-(--color-border)">
                  <th className="py-2 pr-3">日付</th>
                  <th className="py-2 pr-3">状態</th>
                  <th className="py-2 pr-3">体調</th>
                  <th className="py-2 pr-3">気分</th>
                  <th className="py-2 pr-3">体温</th>
                  <th className="py-2 pr-3">睡眠</th>
                  <th className="py-2 pr-3">朝食</th>
                  <th className="py-2 pr-3">服薬</th>
                  <th className="py-2 pr-3">相談</th>
                </tr>
              </thead>
              <tbody>
                {[...records].reverse().map((r) => (
                  <tr key={r.id} className="border-b border-(--color-border)">
                    <td className="py-2 pr-3">
                      <Link href={`/staff/records/${r.id}`} className="font-bold underline">
                        {formatJstDateShort(r.recordDate)}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">
                      <AlertBadge level={r.alertLevel} />
                    </td>
                    <td className="py-2 pr-3">{conditionLabel[r.condition]}</td>
                    <td className="py-2 pr-3">{moodLabel[r.mood]}</td>
                    <td className="py-2 pr-3">
                      {r.temperature != null ? `${r.temperature.toFixed(1)}℃` : "-"}
                    </td>
                    <td className="py-2 pr-3">{r.sleepHours != null ? `${r.sleepHours}h` : "-"}</td>
                    <td className="py-2 pr-3">{breakfastLabel[r.breakfast]}</td>
                    <td className="py-2 pr-3">{medicationLabel[r.medication]}</td>
                    <td className="py-2 pr-3">{r.hasConsultation ? "あり" : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
