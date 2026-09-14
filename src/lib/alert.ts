import type { AlertLevel, ConditionLevel, MoodLevel } from "@/generated/prisma/enums";

// 体調・気分・相談の有無からアラート色を判定する
// 赤: 職員による確認・声かけが必要 / 黄: 少し注意 / 緑: 問題なし
export function calcAlertLevel(input: {
  condition: ConditionLevel;
  mood: MoodLevel;
  hasConsultation: boolean;
}): AlertLevel {
  const { condition, mood, hasConsultation } = input;

  if (hasConsultation || condition === "BAD" || mood === "VERY_DOWN") {
    return "RED";
  }
  if (condition === "SLIGHTLY_BAD" || mood === "SLIGHTLY_DOWN") {
    return "YELLOW";
  }
  return "GREEN";
}
