"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface ActivityStackedBarProps {
  details: Array<{
    date: string;
    activityType: string;
    emission: number;
  }>;
}

const ACTIVITY_COLORS: Record<string, string> = {
  전기: "#3b82f6",
  원소재: "#10b981",
  운송: "#f59e0b",
};

const MONTH_LABELS: Record<string, string> = {
  "01": "1월", "02": "2월", "03": "3월", "04": "4월",
  "05": "5월", "06": "6월", "07": "7월", "08": "8월",
  "09": "9월", "10": "10월", "11": "11월", "12": "12월",
};

export default function ActivityStackedBar({ details }: ActivityStackedBarProps) {
  // 월별 + 활동 유형별로 집계
  const monthMap: Record<string, Record<string, number>> = {};
  for (const d of details) {
    const month = d.date.slice(0, 7);
    if (!monthMap[month]) monthMap[month] = {};
    monthMap[month][d.activityType] =
      (monthMap[month][d.activityType] ?? 0) + d.emission;
  }

  const data = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, types]) => {
      const [, mm] = month.split("-");
      return {
        month: MONTH_LABELS[mm] ?? month,
        ...Object.fromEntries(
          Object.entries(types).map(([k, v]) => [k, parseFloat(v.toFixed(2))])
        ),
      };
    });

  const activityTypes = [...new Set(details.map((d) => d.activityType))];

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        데이터가 없습니다
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12, fill: "#6b7280" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#6b7280" }}
          axisLine={false}
          tickLine={false}
          width={55}
          label={{
            value: "kgCO₂e",
            position: "insideTopLeft",
            offset: -5,
            style: { fontSize: 11, fill: "#9ca3af" },
          }}
        />
        <Tooltip
          formatter={(value: number, name: string) => [
            `${value.toFixed(1)} kgCO₂e`,
            name,
          ]}
          contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "13px" }}
        />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-gray-600">{value}</span>
          )}
        />
        {activityTypes.map((type) => (
          <Bar
            key={type}
            dataKey={type}
            stackId="a"
            fill={ACTIVITY_COLORS[type] ?? "#6b7280"}
            radius={
              type === activityTypes[activityTypes.length - 1]
                ? [4, 4, 0, 0]
                : [0, 0, 0, 0]
            }
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
