export type ExerciseType = 'strength' | 'cardio';
export type WeightUnit = 'kg' | 'plates';
export type SetTechnique = 'normal' | 'drop' | 'cluster' | 'rest-pause' | 'partials' | 'failure';
export type ScheduleMode = 'auto-weekly' | 'cyclic';
export type ThemePreference = 'light' | 'dark' | 'system';
export type SessionCompletionStatus = 'in_progress' | 'full' | 'partial' | 'free';

export interface CatalogExercise {
  id: string;
  namePt: string;
  normalizedNamePt: string;
  nameEn: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  category: 'strength' | 'cardio' | 'stretching';
  images: string[];
}

export interface UserExercise {
  id: string;
  customName: string;
  normalizedName: string;
  catalogExerciseId?: string;
  lazyLinkDismissed?: boolean;
  type: ExerciseType;
  weightUnit: WeightUnit;
  kgPerPlate?: number;
  lastWeightKg?: number;
  lastExtraWeightKg?: number;
  lastReps?: number;
  lastDurationMin?: number;
  lastDistanceKm?: number;
  lastIntensity?: string;
  updatedAt: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  normalizedName: string;
  source: 'imported' | 'auto-learned' | 'manual';
  assignedDaysOfWeek: number[];
  cycleOrder?: number;
  items: WorkoutTemplateItem[];
  updatedAt: number;
}

export interface WorkoutTemplateItem {
  userExerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetReps?: string;
  type: ExerciseType;
  weightUnit?: WeightUnit;
  targetDurationMin?: number;
  targetDistanceKm?: number;
  order: number;
}

export interface ActiveQueueCursor {
  currentTemplateItemIndex: number;
  currentUserExerciseId: string;
  currentExerciseName: string;
  currentExerciseType: ExerciseType;
  currentSetNumber: number;
  targetSets?: number;
  targetReps?: string;
  isGhostState: boolean;
  retainForContinuation: boolean;
  continuationTechnique?: SetTechnique;
  parentSetIdForContinuation?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD local
  startedAt: number;
  lastActivityAt: number;
  completedAt?: number;
  templateId?: string;
  workoutName: string;
  status: SessionCompletionStatus;
  plannedExerciseIds: string[];
  completedExerciseIds: string[];
  skippedExerciseIds: string[];
  totalVolumeKg: number;
  totalCardioMin: number;
  isCardioOnly?: boolean;
  isGuestPreset?: boolean;
  guestItems?: WorkoutTemplateItem[];
  progressionIndexPct?: number;
  activeCursor?: ActiveQueueCursor;
}

export interface SetLog {
  id: string;
  sessionId: string;
  date: string; // YYYY-MM-DD local
  userExerciseId: string;
  exerciseNameSnapshot: string;
  setNumber: number;
  isSubSet?: boolean;
  parentSetId?: string;
  type: ExerciseType;
  reps?: number;
  weightUnit?: WeightUnit;
  weightKg?: number;
  extraWeightKg?: number;
  technique?: SetTechnique;
  notes?: string;
  volumeKg?: number;
  estimated1RM?: number;
  durationMin?: number;
  distanceKm?: number;
  intensity?: string;
  createdAt: number;
}

export interface UserSettings {
  id: 'default';
  scheduleMode: ScheduleMode;
  lastCompletedTemplateId?: string;
  lastCompletedSessionDate?: string;
  activeSessionId?: string;
  hasCompletedOnboarding: boolean;
  themePreference?: ThemePreference;
}
