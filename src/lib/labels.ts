import type {
  AlertLevel,
  BreakfastStatus,
  ConditionLevel,
  MedicationStatus,
  MoodLevel,
  ResponseStatus,
} from "@/generated/prisma/enums";

export const conditionOptions: { value: ConditionLevel; label: string; emoji: string }[] = [
  { value: "VERY_GOOD", label: "とても良い", emoji: "😄" },
  { value: "GOOD", label: "良い", emoji: "🙂" },
  { value: "NORMAL", label: "普通", emoji: "😐" },
  { value: "SLIGHTLY_BAD", label: "少し悪い", emoji: "😕" },
  { value: "BAD", label: "悪い", emoji: "😣" },
];

export const moodOptions: { value: MoodLevel; label: string; emoji: string }[] = [
  { value: "VERY_GOOD", label: "とても良い", emoji: "😄" },
  { value: "GOOD", label: "良い", emoji: "🙂" },
  { value: "NORMAL", label: "普通", emoji: "😐" },
  { value: "SLIGHTLY_DOWN", label: "少し落ち込んでいる", emoji: "😔" },
  { value: "VERY_DOWN", label: "かなりつらい", emoji: "😢" },
];

export const breakfastOptions: { value: BreakfastStatus; label: string }[] = [
  { value: "EATEN", label: "食べた" },
  { value: "NOT_EATEN", label: "食べていない" },
];

export const medicationOptions: { value: MedicationStatus; label: string }[] = [
  { value: "TAKEN", label: "飲んだ" },
  { value: "NOT_TAKEN", label: "飲んでいない" },
  { value: "NONE", label: "服薬なし" },
];

export const responseStatusOptions: { value: ResponseStatus; label: string }[] = [
  { value: "UNCONFIRMED", label: "未確認" },
  { value: "SPOKEN_TO", label: "声かけ済み" },
  { value: "INTERVIEWED", label: "面談済み" },
  { value: "OBSERVING", label: "経過観察" },
  { value: "OTHER", label: "その他" },
];

function toLabelMap<T extends string>(options: { value: T; label: string }[]) {
  return Object.fromEntries(options.map((o) => [o.value, o.label])) as Record<T, string>;
}

export const conditionLabel = toLabelMap(conditionOptions);
export const moodLabel = toLabelMap(moodOptions);
export const breakfastLabel = toLabelMap(breakfastOptions);
export const medicationLabel = toLabelMap(medicationOptions);
export const responseStatusLabel = toLabelMap(responseStatusOptions);

export const conditionEmoji = Object.fromEntries(
  conditionOptions.map((o) => [o.value, o.emoji])
) as Record<ConditionLevel, string>;
export const moodEmoji = Object.fromEntries(
  moodOptions.map((o) => [o.value, o.emoji])
) as Record<MoodLevel, string>;

export const alertLabel: Record<AlertLevel, string> = {
  GREEN: "問題なし",
  YELLOW: "少し注意",
  RED: "要確認",
};

// 5段階を数値スコアに変換(グラフ・傾向表示用。数値が大きいほど良い状態)
export const conditionScore: Record<ConditionLevel, number> = {
  VERY_GOOD: 5,
  GOOD: 4,
  NORMAL: 3,
  SLIGHTLY_BAD: 2,
  BAD: 1,
};

export const moodScore: Record<MoodLevel, number> = {
  VERY_GOOD: 5,
  GOOD: 4,
  NORMAL: 3,
  SLIGHTLY_DOWN: 2,
  VERY_DOWN: 1,
};
