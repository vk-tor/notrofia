import React, { useMemo, useState } from 'react';
import { ChevronDown, Trash2, Share2, Flame } from 'lucide-react';
import { db } from '../../db/database';
import {
  computeSessionComparison,
  type SessionComparisonReport,
} from '../../services/analyticsEngine';
import type { SetLog, WorkoutSession } from '../../types/models';
import { formatFullDatePT, parseLocalDateISO } from '../../utils/text';
import { WorkoutShareModal } from '../WorkoutShareModal';

export interface SessionWithLogs {
  session: WorkoutSession;
  logs: SetLog[];
}

interface SessionHistoryListProps {
  items: SessionWithLogs[];
  onChanged: () => Promise<void>;
}

const TECHNIQUE_PT: Record<string, string> = {
  drop: 'Drop-set',
  'rest-pause': 'Rest-Pause',
  cluster: 'Cluster',
  partials: 'Parciais',
  failure: 'Falha',
};

const MONTHS_CAP_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const SessionHistoryList: React.FC<SessionHistoryListProps> = ({ items, onChanged }) => {
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.session.id || null);
  const [workoutFilter, setWorkoutFilter] = useState<string>('Todos');
  const [shareReport, setShareReport] = useState<SessionComparisonReport | null>(null);

  const filterNames = useMemo(() => {
    const names = new Set<string>();
    for (const item of items) {
      names.add(item.session.workoutName || 'Treino Livre');
    }
    return ['Todos', ...Array.from(names)];
  }, [items]);

  const groupedByMonth = useMemo(() => {
    const filtered =
      workoutFilter === 'Todos'
        ? items
        : items.filter((it) => (it.session.workoutName || 'Treino Livre') === workoutFilter);

    const groups: { key: string; label: string; entries: SessionWithLogs[] }[] = [];
    const byKey = new Map<string, SessionWithLogs[]>();

    for (const entry of filtered) {
      const key = entry.session.date.slice(0, 7); // YYYY-MM
      let list = byKey.get(key);
      if (!list) {
        list = [];
        byKey.set(key, list);
        const dt = parseLocalDateISO(entry.session.date);
        groups.push({
          key,
          label: `${MONTHS_CAP_PT[dt.getMonth()]} ${dt.getFullYear()}`,
          entries: list,
        });
      }
      list.push(entry);
    }

    return groups;
  }, [items, workoutFilter]);

  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-[var(--nf-subtle)]">
        Nenhuma sessão registrada.
      </div>
    );
  }

  const handleOpenShare = async (sessionId: string) => {
    const rep = await computeSessionComparison(sessionId);
    if (rep) setShareReport(rep);
  };

  const handleDeleteSet = async (log: SetLog, session: WorkoutSession) => {
    await db.setLogs.delete(log.id);
    const remaining = await db.setLogs.where('sessionId').equals(session.id).toArray();
    if (remaining.length === 0) {
      await db.workoutSessions.delete(session.id);
    } else {
      const doneIds = Array.from(new Set(remaining.map((r) => r.userExerciseId)));
      const totalVol = +remaining.reduce((acc, r) => acc + (r.volumeKg || 0), 0).toFixed(1);
      const totalCardio = remaining.reduce((acc, r) => acc + (r.durationMin || 0), 0);
      await db.workoutSessions.update(session.id, {
        completedExerciseIds: doneIds,
        skippedExerciseIds: (session.plannedExerciseIds || []).filter((id) => !doneIds.includes(id)),
        totalVolumeKg: totalVol,
        totalCardioMin: totalCardio,
      });
    }
    await onChanged();
  };

  return (
    <div className="space-y-4">
      {/* Filtro Rápido por Treino */}
      {filterNames.length > 2 && (
        <div className="flex items-center gap-2 pt-3 overflow-x-auto pb-0.5">
          {filterNames.map((name) => {
            const active = workoutFilter === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setWorkoutFilter(name)}
                className={`px-3 py-1 rounded-full text-[11.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                    : 'bg-[var(--nf-pill)] text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      )}

      {/* Sessões Agrupadas por Mês */}
      <div className="space-y-5">
        {groupedByMonth.map((group) => (
          <div key={group.key} className="space-y-1">
            <div className="pt-2 pb-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--nf-subtle)]">
              {group.label}
            </div>

            <div className="divide-y divide-[var(--nf-hairline)]">
              {group.entries.map(({ session, logs }) => {
                const isOpen = expandedId === session.id;
                const isCardioSess =
                  Boolean(session.isCardioOnly) ||
                  (logs.length > 0 && logs.every((l) => l.type === 'cardio'));

                return (
                  <div key={session.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : session.id)}
                      className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {isCardioSess && (
                            <Flame className="w-3.5 h-3.5 text-[#F24E1E] shrink-0" />
                          )}
                          <span className="font-display text-[15px] font-bold text-[var(--nf-ink)]">
                            {session.workoutName || (isCardioSess ? 'Só Cardio' : 'Treino Livre')}
                          </span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isCardioSess
                                ? 'bg-[#F24E1E]'
                                : session.status === 'partial'
                                ? 'bg-[#F59E0B]'
                                : session.status === 'in_progress'
                                ? 'bg-[#F24E1E]'
                                : 'bg-[#16A34A] dark:bg-[#22C55E]'
                            }`}
                          />
                        </div>
                        <div className="font-numeric text-[11.5px] text-[var(--nf-subtle)] mt-0.5">
                          {formatFullDatePT(session.date)} · {logs.length} séries
                          {session.totalVolumeKg > 0
                            ? ` · ${Math.round(session.totalVolumeKg).toLocaleString('pt-BR')} kg`
                            : ''}
                          {session.totalCardioMin > 0 ? ` · ${session.totalCardioMin}m` : ''}
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-[var(--nf-subtle)] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[var(--nf-ink)]' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="pb-4 pl-2 divide-y divide-[var(--nf-hairline)]">
                        <div className="pb-2.5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => void handleOpenShare(session.id)}
                            className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#F24E1E] hover:opacity-80 cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            Compartilhar card
                          </button>
                        </div>
                        {logs.map((log) => {
                          const techLabel =
                            log.technique && log.technique !== 'normal'
                              ? TECHNIQUE_PT[log.technique] || log.technique
                              : log.isSubSet
                              ? 'Sub-série'
                              : null;

                          return (
                            <div
                              key={log.id}
                              className="py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="font-semibold text-[var(--nf-ink)] truncate">
                                  {log.exerciseNameSnapshot}
                                  <span className="font-numeric text-[var(--nf-subtle)] font-normal ml-1.5">
                                    #{log.setNumber}
                                    {log.isSubSet ? '+' : ''}
                                  </span>
                                </div>
                                <div className="font-numeric text-[11.5px] text-[var(--nf-muted)] flex items-center gap-2 mt-0.5">
                                  {log.type === 'cardio' ? (
                                    <span>
                                      {log.durationMin} min
                                      {log.distanceKm ? ` · ${log.distanceKm} km` : ''}
                                      {log.intensity ? ` · ${log.intensity}` : ''}
                                    </span>
                                  ) : (
                                    <span>
                                      {log.reps} ×{' '}
                                      {log.weightUnit === 'plates'
                                        ? `${log.weightKg} pl${
                                            log.extraWeightKg ? ` +${log.extraWeightKg}kg` : ''
                                          }`
                                        : `${(log.weightKg || 0).toFixed(1).replace('.', ',')} kg`}
                                    </span>
                                  )}
                                  {techLabel && (
                                    <span className="font-sans text-[10.5px] font-bold text-[#F24E1E]">
                                      · {techLabel}
                                    </span>
                                  )}
                                </div>
                                {log.notes && (
                                  <div className="text-[11px] italic text-[var(--nf-muted)] mt-0.5 leading-snug">
                                    &ldquo;{log.notes}&rdquo;
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleDeleteSet(log, session)}
                                title="Excluir série"
                                className="p-1.5 rounded-lg text-[var(--nf-faint)] hover:text-red-500 transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <WorkoutShareModal report={shareReport} onClose={() => setShareReport(null)} />
    </div>
  );
};
