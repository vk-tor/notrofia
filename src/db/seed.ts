import { db } from './database';
import type { CatalogExercise, UserSettings } from '../types/models';

let settingsSeedPromise: Promise<void> | null = null;
let catalogSeedPromise: Promise<void> | null = null;

/**
 * Garante as configurações essenciais imediatamente sem bloquear a tela inicial
 * no carregamento de +890 exercícios do catálogo (feito em segundo plano).
 */
export async function ensureSeeded(): Promise<void> {
  if (!settingsSeedPromise) {
    settingsSeedPromise = (async () => {
      const existingSettings = await db.userSettings.get('default');
      if (!existingSettings) {
        const defaultSettings: UserSettings = {
          id: 'default',
          scheduleMode: 'auto-weekly',
          hasCompletedOnboarding: false,
        };
        await db.userSettings.put(defaultSettings);
      }
    })();
  }
  await settingsSeedPromise;

  // Dispara seed do catálogo PT-BR em background para não segurar a primeira renderização
  void ensureCatalogSeeded();
}

export async function ensureCatalogSeeded(): Promise<void> {
  if (catalogSeedPromise) return catalogSeedPromise;

  catalogSeedPromise = (async () => {
    const catalogCount = await db.catalogExercises.count();
    if (catalogCount >= 50) return;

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
      catalogSeedPromise = null;
    }
  })();

  return catalogSeedPromise;
}
