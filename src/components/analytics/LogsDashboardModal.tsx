import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Flame, X } from 'lucide-react';
import { db } from '../../db/database';
import {
  computeAnalyticsSnapshot,
  computeSessionComparison,
  type AnalyticsSnapshot,
  type SessionComparisonReport,
} from '../../services/analyticsEngine';
import { getLazyLinkSuggestions, type LazyLinkSuggestion } from '../../services/fuzzyLinker';
import type { ScheduleMode, UserExercise, WorkoutTemplate } from '../../types/models';
import { useTheme } from '../../hooks/useTheme';
import { NotrofiaEmblemIcon } from '../NotrofiaIcons';
import { CardioBarChart } from './CardioBarChart';

const WorkoutShareModal = React.lazy(() =>
  import('../WorkoutShareModal').then((m) => ({ default: m.WorkoutShareModal }))
);
import { LazyLinkerBanner } from './LazyLinkerBanner';
import { MonthlyConsistencyCalendar } from './MonthlyConsistencyCalendar';
import { ProgressionChart } from './ProgressionChart';
import { SessionHistoryList, type SessionWithLogs } from './SessionHistoryList';
import { SettingsTab } from './SettingsTab';
import { SkippedTracker } from './SkippedTracker';

export type DashboardTabKey = 'progress' | 'history' | 'settings';

interface LogsDashboardModalProps {
  isOpen: boolean;
  initialTab?: DashboardTabKey;
  onClose: () => void;
  onDataMutated: () => Promise<void>;
  onOpenImporter: (tab: 'routine' | 'history') => void;
  onOpenLibrary?: () => void;
  onReplayOnboarding?: () => void;
}

function formatCompactVolume(volumeKg: number): string {
  if (volumeKg <= 0) return '0 kg';
  if (volumeKg >= 1000) {
    return `${(volumeKg / 1000).toFixed(1).replace('.', ',')} t`;
  }
  return `${Math.round(volumeKg)} kg`;
}

export const LogsDashboardModal: React.FC<LogsDashboardModalProps> = ({
  isOpen,
  initialTab = 'progress',
  onClose,
  onDataMutated,
  onOpenImporter,
  onOpenLibrary,
  onReplayOnboarding,
}) => {
  const { resolvedTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<DashboardTabKey>(initialTab);
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [historyItems, setHistoryItems] = useState<SessionWithLogs[]>([]);
  const [lazySuggestions, setLazySuggestions] = useState<LazyLinkSuggestion[]>([]);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('auto-weekly');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [plateExercises, setPlateExercises] = useState<UserExercise[]>([]);
  const [shareReport, setShareReport] = useState<SessionComparisonReport | null>(null);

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
      setActiveTab(initialTab);
      void loadDashboard();
    }
  }, [isOpen, initialTab, loadDashboard]);

  if (!isOpen) return null;

  const handleFullRefresh = async () => {
    await loadDashboard();
    await onDataMutated();
  };

  const handleShareSession = async (sessionId: string) => {
    const report = await computeSessionComparison(sessionId);
    if (report) {
      setShareReport(report);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--nf-overlay)] backdrop-blur-[2px]">
        <div className="anim-popover w-full sm:max-w-[410px] h-[95dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[var(--nf-canvas)] text-[var(--nf-ink)] shadow-2xl flex flex-col overflow-hidden ring-1 ring-[var(--nf-ring)]">
          {/* Header Editorial Limpo */}
          <div className="grid grid-cols-[40px_1fr_40px] items-center px-6 pt-5 pb-2">
            <div className="w-8 h-8 flex items-center justify-center">
              <NotrofiaEmblemIcon variant={resolvedTheme} className="w-7 h-7" />
            </div>
            <h2 className="justify-self-center font-display text-[16px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
              Notrofia
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="justify-self-end w-9 h-9 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-pill)] active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>

          {/* Abas Underline minimalistas */}
          <div className="px-6 flex items-center gap-6 border-b border-[var(--nf-hairline)]">
            {(
              [
                { id: 'progress', label: 'Relatórios' },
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
                    ? 'text-[var(--nf-ink)]'
                    : 'text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
                )}
              </button>
            ))}
          </div>

          {/* Conteúdo Direto no Canvas separado por filetes sutis */}
          <div className="flex-1 overflow-y-auto px-6 pb-8">
            {activeTab === 'progress' && snapshot && (
              <div className="divide-y divide-[var(--nf-hairline)]">
                {/* Strip de 3 KPIs tipográficos */}
                <section className="py-5 grid grid-cols-3 gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 font-numeric text-[24px] leading-none font-bold text-[#F24E1E]">
                      <Flame className="w-4 h-4 fill-[#F24E1E] text-[#F24E1E] shrink-0" />
                      <span>{snapshot.currentStreakDays}d</span>
                    </div>
                    <div className="text-[10.5px] font-semibold text-[var(--nf-muted)] mt-1.5">
                      Sequência · rec. {snapshot.bestStreakDays}d
                    </div>
                  </div>

                  <div>
                    <div className="font-numeric text-[24px] leading-none font-bold text-[var(--nf-ink)]">
                      {snapshot.sessionsThisMonth}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[var(--nf-muted)] mt-1.5">
                      Treinos no mês
                    </div>
                  </div>

                  <div>
                    <div className="font-numeric text-[24px] leading-none font-bold text-[var(--nf-ink)]">
                      {formatCompactVolume(snapshot.volumeThisMonthKg)}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[var(--nf-muted)] mt-1.5">
                      Volume mês
                    </div>
                  </div>
                </section>

                <MonthlyConsistencyCalendar
                  sessionsByDate={snapshot.sessionsByDate}
                  scheduledWeekdays={snapshot.scheduledWeekdays}
                  scheduleMode={snapshot.scheduleMode}
                  firstSessionDate={snapshot.firstSessionDate}
                  onShareSession={(sid) => void handleShareSession(sid)}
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
                onOpenImporter={(tab) => onOpenImporter(tab)}
                onOpenLibrary={onOpenLibrary}
                onReplayOnboarding={onReplayOnboarding}
              />
            )}
          </div>
        </div>
      </div>

      {shareReport && (
        <Suspense fallback={null}>
          <WorkoutShareModal report={shareReport} onClose={() => setShareReport(null)} />
        </Suspense>
      )}
    </>
  );
};
