"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = {
  date: string;
  体温: number | null;
  睡眠時間: number | null;
  体調: number;
  気分: number;
};

const scoreTicks = [1, 2, 3, 4, 5];
const scoreLabels: Record<number, string> = {
  5: "とても良い",
  4: "良い",
  3: "普通",
  2: "やや悪い",
  1: "悪い/つらい",
};

export function HistoryCharts({ data }: { data: Point[] }) {
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <ChartCard title="体調・気分の変化">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ddc8" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis
            domain={[1, 5]}
            ticks={scoreTicks}
            tickFormatter={(v: number) => scoreLabels[v] ?? String(v)}
            width={90}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            formatter={(v) => (typeof v === "number" ? scoreLabels[v] ?? v : v)}
          />
          <Line type="monotone" dataKey="体調" stroke="#3f8f7f" strokeWidth={2} dot />
          <Line type="monotone" dataKey="気分" stroke="#d99a1f" strokeWidth={2} dot />
        </LineChart>
      </ChartCard>

      <ChartCard title="睡眠時間の変化">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ddc8" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={[0, 12]} width={50} tick={{ fontSize: 11 }} unit="h" />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="睡眠時間"
            stroke="#3f8f7f"
            strokeWidth={2}
            dot
            connectNulls
          />
        </LineChart>
      </ChartCard>

      <ChartCard title="体温の変化">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ddc8" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={[35, 39]} width={50} tick={{ fontSize: 11 }} unit="℃" />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="体温"
            stroke="#e0554b"
            strokeWidth={2}
            dot
            connectNulls
          />
        </LineChart>
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="rounded-2xl border-2 border-(--color-border) bg-white p-4">
      <h3 className="font-bold mb-2">{title}</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
