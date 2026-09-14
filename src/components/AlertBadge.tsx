import type { AlertLevel } from "@/generated/prisma/enums";
import { alertLabel } from "@/lib/labels";

const styleMap: Record<AlertLevel, string> = {
  GREEN: "bg-(--color-alert-green-bg) text-(--color-alert-green)",
  YELLOW: "bg-(--color-alert-yellow-bg) text-(--color-alert-yellow)",
  RED: "bg-(--color-alert-red-bg) text-(--color-alert-red)",
};

const dotMap: Record<AlertLevel, string> = {
  GREEN: "bg-(--color-alert-green)",
  YELLOW: "bg-(--color-alert-yellow)",
  RED: "bg-(--color-alert-red)",
};

export function AlertBadge({ level }: { level: AlertLevel }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-base font-bold ${styleMap[level]}`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${dotMap[level]}`} />
      {alertLabel[level]}
    </span>
  );
}

export function NoRecordBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-(--color-alert-gray-bg) text-(--color-alert-gray) px-4 py-1.5 text-base font-bold">
      <span className="h-2.5 w-2.5 rounded-full bg-(--color-alert-gray)" />
      未入力
    </span>
  );
}
