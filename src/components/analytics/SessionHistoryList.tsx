import React, { useState } from 'react';
import { ChevronDown, Trash2, Share2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  computeSessionComparison,
  type SessionComparisonReport,
} from '../../services/analyticsEngine';
import type { SetLog, WorkoutSession } from '../../types/models';
import { formatFullDatePT } from '../../utils/text';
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

export const SessionHistoryList: React.FC<SessionHistoryListProps> = ({ items, onChanged }) => {
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.session.id || null);
  const [shareReport, setShareReport] = useState<SessionComparisonReport | null>(null);

  if (items.length === 0) {
    return <div className="py-10 text-center text-xs text-[#8A8E96]">Nenhuma sessão registrada.</div>;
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
    <div className="divide-y divide-[#161F30]/[0.08]">
      {items.map(({ session, logs }) => {
        const isOpen = expandedId === session.id;
        return (
          <div key={session.id}>
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : session.id)}
              className="w-full py-4 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-[15px] font-bold text-[#161F30]">
                    {session.workoutName || 'Treino Livre'}
                  </span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      session.status === 'partial'
                        ? 'bg-[#F59E0B]'
                        : session.status === 'in_progress'
                        ? 'bg-[#F24E1E]'
                        : 'bg-[#16A34A]'
                    }`}
                  />
                </div>
                <div className="font-numeric text-[11.5px] text-[#8A8E96] mt-0.5">
                  {formatFullDatePT(session.date)} · {logs.length} séries
                  {session.totalVolumeKg > 0
                    ? ` · ${Math.round(session.totalVolumeKg).toLocaleString('pt-BR')} kg`
                    : ''}
                  {session.totalCardioMin > 0 ? ` · ${session.totalCardioMin}m` : ''}
                </div>
              </div>

              <ChevronDown
                className={`w-4 h-4 text-[#8A8E96] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#161F30]' : ''
                }`}
              />
            </button>

            {isOpen && (
              <div className="pb-4 pl-2 divide-y divide-[#161F30]/[0.05]">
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
                        <div className="font-semibold text-[#161F30] truncate">
                          {log.exerciseNameSnapshot}
                          <span className="font-numeric text-[#8A8E96] font-normal ml-1.5">
                            #{log.setNumber}
                            {log.isSubSet ? '+' : ''}
                          </span>
                        </div>
                        <div className="font-numeric text-[11.5px] text-[#6E727B] flex items-center gap-2 mt-0.5">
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
                          <div className="text-[11px] italic text-[#6E727B] mt-0.5 leading-snug">
                            &ldquo;{log.notes}&rdquo;
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleDeleteSet(log, session)}
                        title="Excluir série"
                        className="p-1.5 rounded-lg text-[#B3B0A8] hover:text-red-600 transition-colors cursor-pointer shrink-0"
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

      <WorkoutShareModal report={shareReport} onClose={() => setShareReport(null)} />
    </div>
  );
};
