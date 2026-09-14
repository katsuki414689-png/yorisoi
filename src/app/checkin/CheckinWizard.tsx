"use client";

import { useState, useTransition } from "react";
import {
  BreakfastStatus,
  ConditionLevel,
  MedicationStatus,
  MoodLevel,
} from "@/generated/prisma/enums";
import {
  breakfastOptions,
  conditionOptions,
  medicationOptions,
  moodOptions,
} from "@/lib/labels";
import { submitDailyRecord } from "./actions";

type Client = { id: string; name: string };

const STEP = {
  NAME: 0,
  CONDITION: 1,
  MOOD: 2,
  BREAKFAST: 3,
  MEDICATION: 4,
  SLEEP: 5,
  TEMPERATURE: 6,
  CONSULTATION: 7,
  CONSULTATION_TEXT: 8,
  CONFIRM: 9,
  DONE: 10,
} as const;

const sleepOptions = [
  { label: "4時間未満", value: 3.5 },
  { label: "4〜5時間", value: 4.5 },
  { label: "5〜6時間", value: 5.5 },
  { label: "6〜7時間", value: 6.5 },
  { label: "7〜8時間", value: 7.5 },
  { label: "8時間以上", value: 8.5 },
];

function ProgressBar({ step, total }: { step: number; total: number }) {
  const pct = Math.min(100, Math.round((step / (total - 1)) * 100));
  return (
    <div className="w-full h-2 rounded-full bg-(--color-border) overflow-hidden mb-8">
      <div
        className="h-full bg-(--color-primary) transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function QuestionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl font-bold text-center mb-8 leading-relaxed">{children}</h2>
  );
}

function OptionButton({
  label,
  emoji,
  onClick,
  tone,
}: {
  label: string;
  emoji?: string;
  onClick: () => void;
  tone?: "good" | "warn" | "bad" | "neutral";
}) {
  const toneClass = {
    good: "hover:border-(--color-alert-green) hover:bg-(--color-alert-green-bg)",
    warn: "hover:border-(--color-alert-yellow) hover:bg-(--color-alert-yellow-bg)",
    bad: "hover:border-(--color-alert-red) hover:bg-(--color-alert-red-bg)",
    neutral: "hover:border-(--color-primary) hover:bg-(--color-primary-soft)",
  }[tone ?? "neutral"];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-4 rounded-2xl border-2 border-(--color-border) bg-white px-6 py-5 text-xl font-bold text-left transition-colors active:scale-[0.99] ${toneClass}`}
    >
      {emoji && <span className="text-3xl">{emoji}</span>}
      <span>{label}</span>
    </button>
  );
}

const conditionTone = {
  VERY_GOOD: "good",
  GOOD: "good",
  NORMAL: "neutral",
  SLIGHTLY_BAD: "warn",
  BAD: "bad",
} as const;

const moodTone = {
  VERY_GOOD: "good",
  GOOD: "good",
  NORMAL: "neutral",
  SLIGHTLY_DOWN: "warn",
  VERY_DOWN: "bad",
} as const;

export function CheckinWizard({ clients }: { clients: Client[] }) {
  const [step, setStep] = useState<number>(STEP.NAME);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [clientId, setClientId] = useState<string | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [condition, setCondition] = useState<ConditionLevel | null>(null);
  const [mood, setMood] = useState<MoodLevel | null>(null);
  const [breakfast, setBreakfast] = useState<BreakfastStatus | null>(null);
  const [medication, setMedication] = useState<MedicationStatus | null>(null);
  const [sleepHours, setSleepHours] = useState<number | null>(null);
  const [temperature, setTemperature] = useState<number | null>(36.5);
  const [tempSkipped, setTempSkipped] = useState(false);
  const [hasConsultation, setHasConsultation] = useState<boolean | null>(null);
  const [consultationText, setConsultationText] = useState("");

  const totalSteps = hasConsultation ? 11 : 10;

  function advanceDelayed(next: number) {
    setTimeout(() => setStep(next), 200);
  }

  function handleSubmit() {
    if (!clientId || !condition || !mood || !breakfast || !medication || hasConsultation === null) {
      setError("入力に不足があります。最初からやり直してください。");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await submitDailyRecord({
        clientId,
        condition,
        mood,
        breakfast,
        medication,
        sleepHours: sleepHours ?? undefined,
        temperature: tempSkipped ? undefined : temperature ?? undefined,
        hasConsultation,
        consultationText: hasConsultation ? consultationText : undefined,
      });
      if (result.ok) {
        setStep(STEP.DONE);
      } else {
        setError(result.error);
      }
    });
  }

  if (step === STEP.DONE) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 py-12">
        <div className="text-6xl">✅</div>
        <h2 className="text-2xl font-bold">送信しました</h2>
        <p className="text-(--color-text-soft)">
          {clientName} さん、今日の記録をありがとうございました。
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-2xl bg-(--color-primary) text-white px-8 py-4 text-lg font-bold"
        >
          トップへ戻る
        </button>
      </div>
    );
  }

  return (
    <div>
      <ProgressBar step={step} total={totalSteps} />

      {step === STEP.NAME && (
        <div>
          <QuestionTitle>あなたのお名前を選んでください</QuestionTitle>
          <div className="grid grid-cols-2 gap-3">
            {clients.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setClientId(c.id);
                  setClientName(c.name);
                  advanceDelayed(STEP.CONDITION);
                }}
                className="rounded-2xl border-2 border-(--color-border) bg-white px-4 py-6 text-xl font-bold hover:border-(--color-primary) hover:bg-(--color-primary-soft) active:scale-[0.98] transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>
          {clients.length === 0 && (
            <p className="text-center text-(--color-text-soft)">
              利用者が登録されていません。職員にお問い合わせください。
            </p>
          )}
        </div>
      )}

      {step === STEP.CONDITION && (
        <div>
          <QuestionTitle>
            {clientName} さん
            <br />
            今日の体調はいかがですか？
          </QuestionTitle>
          <div className="flex flex-col gap-3">
            {conditionOptions.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                emoji={o.emoji}
                tone={conditionTone[o.value]}
                onClick={() => {
                  setCondition(o.value);
                  advanceDelayed(STEP.MOOD);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {step === STEP.MOOD && (
        <div>
          <QuestionTitle>今日の気分はいかがですか？</QuestionTitle>
          <div className="flex flex-col gap-3">
            {moodOptions.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                emoji={o.emoji}
                tone={moodTone[o.value]}
                onClick={() => {
                  setMood(o.value);
                  advanceDelayed(STEP.BREAKFAST);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {step === STEP.BREAKFAST && (
        <div>
          <QuestionTitle>朝食は食べましたか？</QuestionTitle>
          <div className="flex flex-col gap-3">
            {breakfastOptions.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                onClick={() => {
                  setBreakfast(o.value);
                  advanceDelayed(STEP.MEDICATION);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {step === STEP.MEDICATION && (
        <div>
          <QuestionTitle>お薬は飲みましたか？</QuestionTitle>
          <div className="flex flex-col gap-3">
            {medicationOptions.map((o) => (
              <OptionButton
                key={o.value}
                label={o.label}
                onClick={() => {
                  setMedication(o.value);
                  advanceDelayed(STEP.SLEEP);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {step === STEP.SLEEP && (
        <div>
          <QuestionTitle>昨夜の睡眠時間は？</QuestionTitle>
          <div className="flex flex-col gap-3">
            {sleepOptions.map((o) => (
              <OptionButton
                key={o.label}
                label={o.label}
                onClick={() => {
                  setSleepHours(o.value);
                  advanceDelayed(STEP.TEMPERATURE);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {step === STEP.TEMPERATURE && (
        <div>
          <QuestionTitle>体温を入力してください</QuestionTitle>
          <div className="flex items-center justify-center gap-6 mb-8">
            <button
              type="button"
              onClick={() => {
                setTempSkipped(false);
                setTemperature((t) => Math.round(((t ?? 36.5) - 0.1) * 10) / 10);
              }}
              className="h-16 w-16 rounded-full bg-white border-2 border-(--color-border) text-3xl font-bold"
              aria-label="下げる"
            >
              −
            </button>
            <div className="text-5xl font-black tabular-nums w-40 text-center">
              {tempSkipped ? "--.-" : temperature?.toFixed(1)}
              <span className="text-2xl align-top">℃</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setTempSkipped(false);
                setTemperature((t) => Math.round(((t ?? 36.5) + 0.1) * 10) / 10);
              }}
              className="h-16 w-16 rounded-full bg-white border-2 border-(--color-border) text-3xl font-bold"
              aria-label="上げる"
            >
              ＋
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => advanceDelayed(STEP.CONSULTATION)}
              className="rounded-2xl bg-(--color-primary) text-white px-6 py-5 text-xl font-bold"
            >
              次へ
            </button>
            <button
              type="button"
              onClick={() => {
                setTempSkipped(true);
                advanceDelayed(STEP.CONSULTATION);
              }}
              className="text-(--color-text-soft) underline text-base"
            >
              測定していない
            </button>
          </div>
        </div>
      )}

      {step === STEP.CONSULTATION && (
        <div>
          <QuestionTitle>
            職員に相談したいことは
            <br />
            ありますか？
          </QuestionTitle>
          <div className="flex flex-col gap-3">
            <OptionButton
              label="ない"
              onClick={() => {
                setHasConsultation(false);
                advanceDelayed(STEP.CONFIRM);
              }}
            />
            <OptionButton
              label="ある"
              tone="warn"
              onClick={() => {
                setHasConsultation(true);
                advanceDelayed(STEP.CONSULTATION_TEXT);
              }}
            />
          </div>
        </div>
      )}

      {step === STEP.CONSULTATION_TEXT && (
        <div>
          <QuestionTitle>相談したい内容を教えてください</QuestionTitle>
          <textarea
            value={consultationText}
            onChange={(e) => setConsultationText(e.target.value)}
            rows={5}
            placeholder="簡単で構いません（例：眠れない日が続いている、など）"
            className="w-full rounded-2xl border-2 border-(--color-border) bg-white px-4 py-3 text-lg mb-6"
          />
          <button
            type="button"
            onClick={() => setStep(STEP.CONFIRM)}
            className="w-full rounded-2xl bg-(--color-primary) text-white px-6 py-5 text-xl font-bold"
          >
            次へ
          </button>
        </div>
      )}

      {step === STEP.CONFIRM && (
        <div>
          <QuestionTitle>この内容で送信しますか？</QuestionTitle>
          <div className="rounded-2xl border-2 border-(--color-border) bg-white p-6 mb-6 space-y-2 text-lg">
            <Row label="お名前" value={clientName} />
            <Row
              label="体調"
              value={conditionOptions.find((o) => o.value === condition)?.label ?? ""}
            />
            <Row label="気分" value={moodOptions.find((o) => o.value === mood)?.label ?? ""} />
            <Row
              label="朝食"
              value={breakfastOptions.find((o) => o.value === breakfast)?.label ?? ""}
            />
            <Row
              label="服薬"
              value={medicationOptions.find((o) => o.value === medication)?.label ?? ""}
            />
            <Row label="睡眠時間" value={sleepHours ? `約${sleepHours}時間` : "未回答"} />
            <Row label="体温" value={tempSkipped ? "未測定" : `${temperature?.toFixed(1)}℃`} />
            <Row label="相談" value={hasConsultation ? "ある" : "ない"} />
            {hasConsultation && (
              <Row label="相談内容" value={consultationText || "(未記入)"} />
            )}
          </div>
          {error && (
            <p className="text-(--color-alert-red) text-center mb-4 font-bold">{error}</p>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={handleSubmit}
            className="w-full rounded-2xl bg-(--color-primary) text-white px-6 py-5 text-xl font-bold disabled:opacity-50"
          >
            {isPending ? "送信中..." : "送信する"}
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-(--color-border) pb-2 last:border-0">
      <span className="text-(--color-text-soft)">{label}</span>
      <span className="font-bold text-right">{value}</span>
    </div>
  );
}
