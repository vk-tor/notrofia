import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { CardioDayPoint } from '../../services/analyticsEngine';
import { useTheme } from '../../hooks/useTheme';

interface CardioBarChartProps {
  daily: CardioDayPoint[];
  weeklyTotalMin: number;
}

export const CardioBarChart: React.FC<CardioBarChartProps> = ({ daily, weeklyTotalMin }) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const hasAny = daily.some((d) => d.minutes > 0);
  const gridStroke = isDark ? 'rgba(250,249,245,0.08)' : 'rgba(22,31,48,0.07)';
  const tickColor = isDark ? '#7C8599' : '#8A8E96';

  return (
    <section className="py-5 space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-subtle)]">
          Cardio · 14 dias
        </h3>
        <span className="font-numeric text-[13px] font-bold text-[#F24E1E]">
          {weeklyTotalMin} min{' '}
          <span className="text-[10.5px] font-semibold text-[var(--nf-subtle)]">/ 7d</span>
        </span>
      </div>

      <div className="w-full h-[145px]">
        {hasAny ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9.5, fill: tickColor }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fontSize: 10, fill: tickColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161F30',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#FFFFFF',
                }}
                formatter={(v: unknown) => [`${v} min`, 'Cardio']}
              />
              <Bar dataKey="minutes" fill="#F24E1E" radius={[4, 4, 0, 0]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center text-xs text-[var(--nf-subtle)]">
            Sem registros de cardio nos últimos 14 dias.
          </div>
        )}
      </div>
    </section>
  );
};
