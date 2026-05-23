"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface MonthlyBarChartProps {
  byMonth: Record<string, number>;
}

const MONTH_LABELS: Record<string, string> = {
  "01": "1월", "02": "2월", "03": "3월", "04": "4월",
  "05": "5월", "06": "6월", "07": "7월", "08": "8월",
  "09": "9월", "10": "10월", "11": "11월", "12": "12월",
};

export default function MonthlyBarChart({ byMonth }: MonthlyBarChartProps) {
  const data = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, value]) => {
      const [, mm] = month.split("-");
      return {
        month: MONTH_LABELS[mm] ?? month,
        value: parseFloat(value.toFixed(2)),
      };
    });

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        데이터가 없습니다
      </div>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.value));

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
          tickFormatter={(v) => `${v.toFixed(0)}`}
          width={55}
          label={{
            value: "kgCO₂e",
            position: "insideTopLeft",
            offset: -5,
            style: { fontSize: 11, fill: "#9ca3af" },
          }}
        />
        <Tooltip
          formatter={(value: number) => [`${value.toFixed(1)} kgCO₂e`, "월별 배출량"]}
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
            fontSize: "13px",
          }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell
              key={index}
              fill={
                entry.value === maxValue
                  ? "#059669"
                  : "#6ee7b7"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
