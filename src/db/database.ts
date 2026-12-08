import Dexie, { type Table } from 'dexie';
import type {
  CatalogExercise,
  UserExercise,
  WorkoutTemplate,
  WorkoutSession,
  SetLog,
  UserSettings,
} from '../types/models';

export class NotrofiaDB extends Dexie {
  catalogExercises!: Table<CatalogExercise, string>;
  userExercises!: Table<UserExercise, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  setLogs!: Table<SetLog, string>;
  userSettings!: Table<UserSettings, 'default'>;

  constructor() {
    super('NotrofiaDB');

    this.version(1).stores({
      catalogExercises: 'id, normalizedNamePt, category, *primaryMuscles',
      userExercises: 'id, &normalizedName, catalogExerciseId, type, updatedAt',
      workoutTemplates: 'id, normalizedName, cycleOrder, *assignedDaysOfWeek, updatedAt',
      workoutSessions: 'id, date, templateId, status, [templateId+date], lastActivityAt',
      setLogs:
        'id, sessionId, userExerciseId, date, [sessionId+userExerciseId], [userExerciseId+createdAt], createdAt',
      userSettings: 'id',
    });
  }
}

export const db = new NotrofiaDB();
