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

interface CardioBarChartProps {
  daily: CardioDayPoint[];
  weeklyTotalMin: number;
}

export const CardioBarChart: React.FC<CardioBarChartProps> = ({ daily, weeklyTotalMin }) => {
  const hasAny = daily.some((d) => d.minutes > 0);

  return (
    <section className="py-5 space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
          Cardio · 14 dias
        </h3>
        <span className="font-numeric text-[13px] font-bold text-[#F24E1E]">
          {weeklyTotalMin} min{' '}
          <span className="text-[10.5px] font-semibold text-[#8A8E96]">/ 7d</span>
        </span>
      </div>

      <div className="w-full h-[145px]">
        {hasAny ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 4"
                stroke="rgba(22,31,48,0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9.5, fill: '#8A8E96' }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#8A8E96' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161F30',
                  border: 'none',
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
          <div className="h-full flex items-center text-xs text-[#8A8E96]">
            Sem registros de cardio nos últimos 14 dias.
          </div>
        )}
      </div>
    </section>
  );
};
