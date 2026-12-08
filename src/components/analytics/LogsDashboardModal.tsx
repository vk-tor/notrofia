import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { db } from '../../db/database';
import {
  computeAnalyticsSnapshot,
  type AnalyticsSnapshot,
} from '../../services/analyticsEngine';
import { getLazyLinkSuggestions, type LazyLinkSuggestion } from '../../services/fuzzyLinker';
import type { ScheduleMode, UserExercise, WorkoutTemplate } from '../../types/models';
import { ConsistencyGrid } from './ConsistencyGrid';
import { ProgressionChart } from './ProgressionChart';
import { SkippedTracker } from './SkippedTracker';
import { CardioBarChart } from './CardioBarChart';
import { LazyLinkerBanner } from './LazyLinkerBanner';
import { SessionHistoryList, type SessionWithLogs } from './SessionHistoryList';
import { SettingsTab } from './SettingsTab';

interface LogsDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataMutated: () => Promise<void>;
}

type TabKey = 'progress' | 'history' | 'settings';

export const LogsDashboardModal: React.FC<LogsDashboardModalProps> = ({
  isOpen,
  onClose,
  onDataMutated,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('progress');
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [historyItems, setHistoryItems] = useState<SessionWithLogs[]>([]);
  const [lazySuggestions, setLazySuggestions] = useState<LazyLinkSuggestion[]>([]);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('auto-weekly');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [plateExercises, setPlateExercises] = useState<UserExercise[]>([]);

  const loadDashboard = useCallback(async () => {
    const [snap, sessions, allLogs, suggestions, settings, tpls, uExs] = await Promise.all([
      computeAnalyticsSnapshot(),
      db.workoutSessions.orderBy('date').reverse().toArray(),
      db.setLogs.orderBy('createdAt').toArray(),
      getLazyLinkSuggestions(),
      db.userSettings.get('default'),
      db.workoutTemplates.orderBy('cycleOrder').toArray(),
      db.userExercises.toArray(),
    ]);

    const logMap = new Map<string, typeof allLogs>();
    for (const l of allLogs) {
      const list = logMap.get(l.sessionId) || [];
      list.push(l);
      logMap.set(l.sessionId, list);
    }

    const withLogs: SessionWithLogs[] = sessions
      .map((s) => ({ session: s, logs: logMap.get(s.id) || [] }))
      .filter((item) => item.logs.length > 0);

    setSnapshot(snap);
    setHistoryItems(withLogs);
    setLazySuggestions(suggestions);
    setScheduleMode(settings?.scheduleMode || 'auto-weekly');
    setTemplates(tpls);
    setPlateExercises(uExs.filter((e) => e.weightUnit === 'plates'));
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadDashboard();
    }
  }, [isOpen, loadDashboard]);

  if (!isOpen) return null;

  const handleFullRefresh = async () => {
    await loadDashboard();
    await onDataMutated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#161F30]/30 backdrop-blur-[2px]">
      <div className="anim-popover w-full sm:max-w-[410px] h-[95dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[#FAF9F5] text-[#161B26] shadow-2xl flex flex-col overflow-hidden ring-1 ring-black/[0.06]">
        {/* Header Editorial Limpo */}
        <div className="grid grid-cols-[40px_1fr_40px] items-center px-6 pt-5 pb-2">
          <div className="w-8 h-8 flex items-center justify-center">
            <img src="/logo.svg" alt="Notrofia" className="w-7 h-7 object-contain" />
          </div>
          <h2 className="justify-self-center font-display text-[16px] font-bold tracking-[-0.02em] text-[#161F30]">
            Notrofia
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="justify-self-end w-9 h-9 rounded-full flex items-center justify-center text-[#161F30]/60 hover:text-[#161F30] hover:bg-black/[0.04] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* Abas Underline minimalistas (Zero caixas genéricas) */}
        <div className="px-6 flex items-center gap-6 border-b border-[#161F30]/[0.08]">
          {(
            [
              { id: 'progress', label: 'Progresso' },
              {
                id: 'history',
                label:
                  lazySuggestions.length > 0
                    ? `Histórico (${lazySuggestions.length})`
                    : 'Histórico',
              },
              { id: 'settings', label: 'Ajustes' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative py-2.5 font-display text-[13.5px] font-bold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'text-[#161F30]'
                  : 'text-[#8A8E96] hover:text-[#161F30]/75'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
              )}
            </button>
          ))}
        </div>

        {/* Conteúdo Direto no Canvas #FAF9F5 separado por filetes sutis */}
        <div className="flex-1 overflow-y-auto px-6 pb-8">
          {activeTab === 'progress' && snapshot && (
            <div className="divide-y divide-[#161F30]/[0.08]">
              <ConsistencyGrid
                weeks={snapshot.heatmapWeeks}
                sessionsLast30Days={snapshot.sessionsLast30Days}
                currentStreakDays={snapshot.currentStreakDays}
                totalSessions={snapshot.totalSessions}
              />

              <ProgressionChart
                workoutNames={snapshot.workoutNames}
                workoutOverlays={snapshot.workoutOverlays}
                exerciseHistoryMap={snapshot.exerciseHistoryMap}
              />

              <SkippedTracker stats={snapshot.skippedStats} />

              <CardioBarChart
                daily={snapshot.cardioDaily}
                weeklyTotalMin={snapshot.cardioWeeklyTotalMin}
              />
            </div>
          )}

          {activeTab === 'history' && (
            <div>
              <LazyLinkerBanner suggestions={lazySuggestions} onUpdated={handleFullRefresh} />
              <SessionHistoryList items={historyItems} onChanged={handleFullRefresh} />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              scheduleMode={scheduleMode}
              templates={templates}
              plateExercises={plateExercises}
              onDataMutated={handleFullRefresh}
            />
          )}
        </div>
      </div>
    </div>
  );
};
