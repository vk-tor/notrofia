import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type {
  MicroExercisePoint,
  WorkoutOverlayData,
} from '../../services/analyticsEngine';
import { useTheme } from '../../hooks/useTheme';
import { formatLocalDateISO } from '../../utils/text';

interface ProgressionChartProps {
  workoutNames: string[];
  workoutOverlays: Record<string, WorkoutOverlayData>;
  exerciseHistoryMap: Record<string, MicroExercisePoint[]>;
}

const LIGHT_COLORS = [
  '#F24E1E',
  '#161F30',
  '#16A34A',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#0D9488',
  '#DB2777',
];

const DARK_COLORS = [
  '#FF6030',
  '#FAF9F5',
  '#22C55E',
  '#60A5FA',
  '#FBBF24',
  '#A78BFA',
  '#2DD4BF',
  '#F472B6',
];

type FocusedMetric = 'delta' | 'estimated1RM' | 'topSetKg' | 'volumeKg';
type PeriodFilter = '30d' | '90d' | 'all';

function formatDeltaPct(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

export const ProgressionChart: React.FC<ProgressionChartProps> = ({
  workoutNames,
  workoutOverlays,
  exerciseHistoryMap,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const linePalette = isDark ? DARK_COLORS : LIGHT_COLORS;

  const [selectedWorkout, setSelectedWorkout] = useState<string>(workoutNames[0] || '');
  const [focusedExId, setFocusedExId] = useState<string | null>(null);
  const [focusedMetric, setFocusedMetric] = useState<FocusedMetric>('delta');
  const [period, setPeriod] = useState<PeriodFilter>('all');

  useEffect(() => {
    if (workoutNames.length > 0 && !workoutNames.includes(selectedWorkout)) {
      setSelectedWorkout(workoutNames[0]);
      setFocusedExId(null);
      setFocusedMetric('delta');
    }
  }, [workoutNames, selectedWorkout]);

  const activeWorkoutName = workoutNames.includes(selectedWorkout)
    ? selectedWorkout
    : workoutNames[0] || '';
  const overlay = activeWorkoutName ? workoutOverlays[activeWorkoutName] : undefined;

  const cutoffISO = useMemo(() => {
    if (period === 'all') return '';
    const days = period === '30d' ? 30 : 90;
    const dt = new Date();
    dt.setDate(dt.getDate() - days);
    return formatLocalDateISO(dt);
  }, [period]);

  const filteredTimeline = useMemo(() => {
    if (!overlay) return [];
    if (!cutoffISO) return overlay.timeline;
    return overlay.timeline.filter((pt) => pt.date >= cutoffISO);
  }, [overlay, cutoffISO]);

  const focusedExMeta = focusedExId
    ? overlay?.exercises.find((e) => e.userExerciseId === focusedExId)
    : undefined;

  const focusedRawPoints = useMemo(() => {
    if (!focusedExId) return [];
    const list = exerciseHistoryMap[focusedExId] || [];
    if (!cutoffISO) return list;
    return list.filter((pt) => pt.date >= cutoffISO);
  }, [focusedExId, exerciseHistoryMap, cutoffISO]);

  const showRawSingleMode = Boolean(focusedExId && focusedMetric !== 'delta');
  const gridStroke = isDark ? 'rgba(250,249,245,0.08)' : 'rgba(22,31,48,0.07)';
  const refLineStroke = isDark ? 'rgba(250,249,245,0.24)' : 'rgba(22,31,48,0.22)';
  const tickColor = isDark ? '#7C8599' : '#8A8E96';
  const dotBg = isDark ? '#111622' : '#FAF9F5';

  return (
    <section className="py-5 space-y-4">
      {/* Cabeçalho + Filtro de Período (30d · 90d · Tudo) */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-subtle)]">
          Progressão por Exercício
        </h3>

        <div className="inline-flex items-center gap-2.5 font-numeric text-[11px] font-bold">
          {(
            [
              { id: '30d', label: '30d' },
              { id: '90d', label: '90d' },
              { id: 'all', label: 'Tudo' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`cursor-pointer transition-colors ${
                period === p.id
                  ? 'text-[#F24E1E]'
                  : 'text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {workoutNames.length > 0 ? (
        <>
          {/* Abas horizontais dos treinos (Push · Pull · Legs) */}
          <div className="flex items-center gap-5 overflow-x-auto border-b border-[var(--nf-hairline)]">
            {workoutNames.map((wName) => {
              const isSelected = wName === activeWorkoutName;
              return (
                <button
                  key={wName}
                  type="button"
                  onClick={() => {
                    setSelectedWorkout(wName);
                    setFocusedExId(null);
                    setFocusedMetric('delta');
                  }}
                  className={`relative pb-2 font-display text-[13.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-[var(--nf-ink)]'
                      : 'text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]/75'
                  }`}
                >
                  {wName}
                  {isSelected && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Barra de métrica quando um exercício está focado */}
          {focusedExMeta && (
            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <div className="flex items-center gap-3 font-bold">
                {(
                  [
                    { id: 'delta', label: 'Δ%' },
                    { id: 'estimated1RM', label: 'Força est.' },
                    { id: 'topSetKg', label: 'Máx kg' },
                    { id: 'volumeKg', label: 'Volume' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFocusedMetric(m.id)}
                    className={`cursor-pointer transition-colors ${
                      focusedMetric === m.id
                        ? 'text-[#F24E1E]'
                        : 'text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setFocusedExId(null);
                  setFocusedMetric('delta');
                }}
                className="text-[11px] font-semibold text-[var(--nf-subtle)] hover:text-[var(--nf-ink)] cursor-pointer"
              >
                Mostrar todos
              </button>
            </div>
          )}

          {/* Gráfico Recharts — Todos os exercícios sobrepostos (Δ% com linha base 0%) */}
          <div className="w-full h-[200px]">
            {showRawSingleMode && focusedRawPoints.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={focusedRawPoints}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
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
                    formatter={(value: unknown) => [
                      `${value} kg`,
                      focusedMetric === 'estimated1RM'
                        ? 'Força est.'
                        : focusedMetric === 'topSetKg'
                        ? 'Carga Máx'
                        : 'Volume',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey={focusedMetric}
                    stroke="#F24E1E"
                    strokeWidth={2.6}
                    dot={{ r: 3.5, strokeWidth: 2, fill: dotBg }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : overlay && filteredTimeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={filteredTimeline}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} vertical={false} />
                  <ReferenceLine y={0} stroke={refLineStroke} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 10, fill: tickColor }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161F30',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '12px',
                      fontSize: '11.5px',
                      color: '#FFFFFF',
                    }}
                    formatter={(value: unknown, name: unknown) => {
                      const ex = overlay.exercises.find((e) => e.userExerciseId === String(name));
                      const num = Number(value);
                      return [formatDeltaPct(num), ex?.name || String(name)];
                    }}
                  />
                  {overlay.exercises.map((ex, idx) => {
                    const color = linePalette[idx % linePalette.length];
                    const isDimmed = Boolean(focusedExId && focusedExId !== ex.userExerciseId);
                    const isFocused = focusedExId === ex.userExerciseId;
                    return (
                      <Line
                        key={ex.userExerciseId}
                        type="monotone"
                        dataKey={ex.userExerciseId}
                        name={ex.userExerciseId}
                        stroke={color}
                        strokeWidth={isFocused ? 3 : isDimmed ? 1.2 : 2.2}
                        strokeOpacity={isDimmed ? 0.18 : 1}
                        dot={
                          isDimmed
                            ? false
                            : { r: isFocused ? 4 : 3, strokeWidth: 1.8, fill: dotBg }
                        }
                        activeDot={{ r: 5 }}
                        connectNulls
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[var(--nf-subtle)]">
                Sem registros neste período.
              </div>
            )}
          </div>

          {/* Lista Interativa dos Exercícios (Toque para destacar/inspecionar cada curva) */}
          {overlay && overlay.exercises.length > 0 && (
            <div className="divide-y divide-[var(--nf-hairline)] pt-1">
              {overlay.exercises.map((ex, idx) => {
                const color = linePalette[idx % linePalette.length];
                const isFocused = focusedExId === ex.userExerciseId;
                const isDimmed = Boolean(focusedExId && !isFocused);
                return (
                  <button
                    key={ex.userExerciseId}
                    type="button"
                    onClick={() => {
                      if (isFocused) {
                        setFocusedExId(null);
                        setFocusedMetric('delta');
                      } else {
                        setFocusedExId(ex.userExerciseId);
                        setFocusedMetric('delta');
                      }
                    }}
                    className={`w-full py-2.5 flex items-center justify-between gap-3 text-left transition-opacity cursor-pointer ${
                      isDimmed ? 'opacity-40 hover:opacity-75' : 'opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        style={{ backgroundColor: color }}
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[13px] font-bold text-[var(--nf-ink)] truncate">
                          {ex.name}
                        </div>
                        <div className="font-numeric text-[11px] text-[var(--nf-subtle)]">
                          {ex.latestBestDisplay}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`font-numeric text-[13px] font-bold shrink-0 ${
                        ex.latestDeltaPct > 0.2
                          ? 'text-[#16A34A] dark:text-[#22C55E]'
                          : ex.latestDeltaPct < -0.2
                          ? 'text-[#F24E1E]'
                          : 'text-[var(--nf-subtle)]'
                      }`}
                    >
                      {formatDeltaPct(ex.latestDeltaPct)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="py-6 text-xs text-[var(--nf-subtle)]">
          Registre suas séries para acompanhar a evolução de cada exercício.
        </div>
      )}
    </section>
  );
};
