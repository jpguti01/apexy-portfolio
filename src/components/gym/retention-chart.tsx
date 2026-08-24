"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface RetentionChartPoint {
  date: string;
  adoptionRatePct: number;
  weeklyActiveRatePct: number;
}

export function RetentionChart({ data }: { data: RetentionChartPoint[] }) {
  return (
    <div className="p-6 rounded-2xl border border-[var(--color-border)]">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Evolução do engajamento</h2>
        <p className="text-sm text-[var(--color-muted)]">Adoção do app e atividade semanal (últimos 30 dias)</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="date" stroke="var(--color-muted)" fontSize={12} />
            <YAxis domain={[0, 100]} unit="%" stroke="var(--color-muted)" fontSize={12} />
            <Tooltip />
            <Line type="monotone" dataKey="adoptionRatePct" stroke="var(--color-primary)" name="Adoção" />
            <Line type="monotone" dataKey="weeklyActiveRatePct" stroke="#8884d8" name="Ativos semanais" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
