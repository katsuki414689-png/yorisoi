const JST_TZ = "Asia/Tokyo";

// JSTでの「YYYY-MM-DD」を取得
export function jstDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: JST_TZ }).format(date);
}

// JSTの「その日の0時」を表す絶対時刻(Date)を取得
export function jstStartOfDay(date: Date = new Date()): Date {
  return new Date(`${jstDateKey(date)}T00:00:00+09:00`);
}

export function jstStartOfDayFromKey(key: string): Date {
  return new Date(`${key}T00:00:00+09:00`);
}

export function addDaysToKey(key: string, days: number): string {
  const d = jstStartOfDayFromKey(key);
  d.setUTCDate(d.getUTCDate() + days);
  return jstDateKey(d);
}

export function formatJstDate(date: Date): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: JST_TZ,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatJstDateShort(date: Date): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: JST_TZ,
    month: "numeric",
    day: "numeric",
  }).format(date);
}

export function formatJstTime(date: Date): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: JST_TZ,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatJstDateTime(date: Date): string {
  return `${formatJstDate(date)} ${formatJstTime(date)}`;
}
