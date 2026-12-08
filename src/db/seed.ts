import { db } from './database';
import type { CatalogExercise, UserSettings } from '../types/models';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed();
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Garante configurações padrão
  const existingSettings = await db.userSettings.get('default');
  if (!existingSettings) {
    const defaultSettings: UserSettings = {
      id: 'default',
      scheduleMode: 'auto-weekly',
      hasCompletedOnboarding: false,
    };
    await db.userSettings.put(defaultSettings);
  }

  // 2. Carrega catálogo estático PT-BR (+890 exercícios) para IndexedDB uma única vez
  const catalogCount = await db.catalogExercises.count();
  if (catalogCount < 50) {
    try {
      const res = await fetch('/data/exercises_catalog.json');
      if (res.ok) {
        const items: CatalogExercise[] = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          await db.catalogExercises.bulkPut(items);
        }
      }
    } catch (err) {
      console.warn('Falha ao carregar catálogo local de exercícios:', err);
    }
  }
}
