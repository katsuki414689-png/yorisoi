import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AlertBadge } from "@/components/AlertBadge";
import {
  breakfastLabel,
  conditionEmoji,
  conditionLabel,
  medicationLabel,
  moodEmoji,
  moodLabel,
} from "@/lib/labels";
import { formatJstDate, formatJstDateTime } from "@/lib/date";
import { ResponseForm } from "./ResponseForm";

export default async function RecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const record = await prisma.dailyRecord.findUnique({
    where: { id },
    include: { client: true, respondedBy: true },
  });

  if (!record) notFound();

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/staff/dashboard" className="text-(--color-text-soft) text-sm mb-4 inline-block">
        ← 今日の一覧へ戻る
      </Link>

      <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <h1 className="text-3xl font-black">{record.client.name} さん</h1>
        <AlertBadge level={record.alertLevel} />
      </div>
      <p className="text-(--color-text-soft) mb-6">
        {formatJstDate(record.recordDate)}(入力: {formatJstDateTime(record.recordedAt)})
      </p>

      {record.hasConsultation && (
        <div className="rounded-2xl border-2 border-(--color-alert-red) bg-(--color-alert-red-bg) p-4 mb-6">
          <p className="font-bold text-(--color-alert-red) mb-1">相談したいこと</p>
          <p className="whitespace-pre-wrap">{record.consultationText || "(内容の記入なし)"}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 mb-8">
        <InfoCard
          label="体調"
          value={`${conditionEmoji[record.condition]} ${conditionLabel[record.condition]}`}
        />
        <InfoCard label="気分" value={`${moodEmoji[record.mood]} ${moodLabel[record.mood]}`} />
        <InfoCard
          label="体温"
          value={record.temperature != null ? `${record.temperature.toFixed(1)}℃` : "未測定"}
        />
        <InfoCard
          label="睡眠時間"
          value={record.sleepHours != null ? `約${record.sleepHours}時間` : "未回答"}
        />
        <InfoCard label="朝食" value={breakfastLabel[record.breakfast]} />
        <InfoCard label="服薬" value={medicationLabel[record.medication]} />
      </div>

      {record.respondedBy && record.respondedAt && (
        <p className="text-sm text-(--color-text-soft) mb-2">
          最終対応: {record.respondedBy.name}({formatJstDateTime(record.respondedAt)})
        </p>
      )}

      <div className="rounded-2xl border-2 border-(--color-border) bg-white p-5">
        <h2 className="text-lg font-bold mb-4">職員の対応記録</h2>
        <ResponseForm
          recordId={record.id}
          currentStatus={record.status}
          currentNote={record.responseNote}
        />
      </div>

      <Link
        href={`/staff/clients/${record.clientId}/history`}
        className="inline-block mt-6 text-(--color-primary-dark) font-bold underline"
      >
        {record.client.name} さんの過去の記録を見る →
      </Link>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3">
      <p className="text-xs font-bold text-(--color-text-soft) mb-1">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}
