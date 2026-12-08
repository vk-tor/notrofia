import React, { useEffect, useState } from 'react';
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

interface ProgressionChartProps {
  workoutNames: string[];
  workoutOverlays: Record<string, WorkoutOverlayData>;
  exerciseHistoryMap: Record<string, MicroExercisePoint[]>;
}

const EXERCISE_COLORS = [
  '#F24E1E', // Coral Notrofia
  '#161F30', // Navy Profundo
  '#16A34A', // Esmeralda
  '#2563EB', // Azul Cobalto
  '#D97706', // Âmbar
  '#7C3AED', // Violeta
  '#0D9488', // Teal
  '#DB2777', // Magenta
];

type FocusedMetric = 'delta' | 'estimated1RM' | 'topSetKg' | 'volumeKg';

function formatDeltaPct(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

export const ProgressionChart: React.FC<ProgressionChartProps> = ({
  workoutNames,
  workoutOverlays,
  exerciseHistoryMap,
}) => {
  const [selectedWorkout, setSelectedWorkout] = useState<string>(workoutNames[0] || '');
  const [focusedExId, setFocusedExId] = useState<string | null>(null);
  const [focusedMetric, setFocusedMetric] = useState<FocusedMetric>('delta');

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

  const focusedExMeta = focusedExId
    ? overlay?.exercises.find((e) => e.userExerciseId === focusedExId)
    : undefined;
  const focusedRawPoints = focusedExId ? exerciseHistoryMap[focusedExId] || [] : [];
  const showRawSingleMode = Boolean(focusedExId && focusedMetric !== 'delta');

  return (
    <section className="py-5 space-y-4">
      {/* Cabeçalho + Seletor de Treino (Push / Pull / Legs) */}
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
          Progressão por Exercício
        </h3>
        {overlay && (
          <span className="font-numeric text-[11px] font-semibold text-[#8A8E96]">
            {showRawSingleMode ? focusedExMeta?.name : 'Δ% vs base'}
          </span>
        )}
      </div>

      {workoutNames.length > 0 ? (
        <>
          {/* Abas horizontais dos treinos (Push · Pull · Legs) */}
          <div className="flex items-center gap-5 overflow-x-auto border-b border-[#161F30]/[0.08]">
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
                    isSelected ? 'text-[#161F30]' : 'text-[#8A8E96] hover:text-[#161F30]/75'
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
                    { id: 'estimated1RM', label: '1RM' },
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
                        : 'text-[#8A8E96] hover:text-[#161F30]'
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
                className="text-[11px] font-semibold text-[#8A8E96] hover:text-[#161F30] cursor-pointer"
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
                  <CartesianGrid
                    strokeDasharray="3 4"
                    stroke="rgba(22,31,48,0.07)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#8A8E96' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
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
                    formatter={(value: unknown) => [
                      `${value} kg`,
                      focusedMetric === 'estimated1RM'
                        ? '1RM Est.'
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
                    dot={{ r: 3.5, strokeWidth: 2, fill: '#FAF9F5' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : overlay && overlay.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={overlay.timeline}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 4"
                    stroke="rgba(22,31,48,0.07)"
                    vertical={false}
                  />
                  <ReferenceLine y={0} stroke="rgba(22,31,48,0.22)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#8A8E96' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 10, fill: '#8A8E96' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161F30',
                      border: 'none',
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
                    const color = EXERCISE_COLORS[idx % EXERCISE_COLORS.length];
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
                            : { r: isFocused ? 4 : 3, strokeWidth: 1.8, fill: '#FAF9F5' }
                        }
                        activeDot={{ r: 5 }}
                        connectNulls
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#8A8E96]">
                Sem registros suficientes neste treino.
              </div>
            )}
          </div>

          {/* Lista Interativa dos Exercícios (Toque para destacar/inspecionar cada curva) */}
          {overlay && overlay.exercises.length > 0 && (
            <div className="divide-y divide-[#161F30]/[0.06] pt-1">
              {overlay.exercises.map((ex, idx) => {
                const color = EXERCISE_COLORS[idx % EXERCISE_COLORS.length];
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
                        <div className="font-display text-[13px] font-bold text-[#161F30] truncate">
                          {ex.name}
                        </div>
                        <div className="font-numeric text-[11px] text-[#8A8E96]">
                          {ex.latestBestDisplay}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`font-numeric text-[13px] font-bold shrink-0 ${
                        ex.latestDeltaPct > 0.2
                          ? 'text-[#16A34A]'
                          : ex.latestDeltaPct < -0.2
                          ? 'text-[#F24E1E]'
                          : 'text-[#8A8E96]'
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
        <div className="py-6 text-xs text-[#8A8E96]">
          Registre suas séries para acompanhar a evolução de cada exercício.
        </div>
      )}
    </section>
  );
};
