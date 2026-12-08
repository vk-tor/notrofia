import Fuse from 'fuse.js';
import { db } from '../db/database';
import type { CatalogExercise, UserExercise } from '../types/models';
import { normalizeText } from '../utils/text';

export interface LazyLinkSuggestion {
  userExercise: UserExercise;
  bestMatch: CatalogExercise;
  alternatives: CatalogExercise[];
  score: number;
}

/**
 * Encontra exercícios criados livremente pelo usuário que ainda não têm vínculo
 * com o catálogo oficial e sugere correspondências via Fuse.js (Seção 5.2).
 */
export async function getLazyLinkSuggestions(): Promise<LazyLinkSuggestion[]> {
  const allUserEx = await db.userExercises.toArray();
  const unlinked = allUserEx.filter((ex) => !ex.catalogExerciseId && !ex.lazyLinkDismissed);
  if (unlinked.length === 0) return [];

  const catalog = await db.catalogExercises.toArray();
  if (catalog.length === 0) return [];

  const fuse = new Fuse(catalog, {
    keys: [
      { name: 'normalizedNamePt', weight: 0.7 },
      { name: 'namePt', weight: 0.2 },
      { name: 'nameEn', weight: 0.1 },
    ],
    threshold: 0.48,
    includeScore: true,
    ignoreLocation: true,
  });

  const suggestions: LazyLinkSuggestion[] = [];

  for (const userEx of unlinked) {
    const query = userEx.normalizedName || normalizeText(userEx.customName);
    if (!query) continue;
    const results = fuse.search(query, { limit: 4 });
    if (results.length > 0) {
      suggestions.push({
        userExercise: userEx,
        bestMatch: results[0].item,
        alternatives: results.slice(1).map((r) => r.item),
        score: results[0].score ?? 0.5,
      });
    }
  }

  return suggestions;
}

export async function linkUserExerciseToCatalog(
  userExerciseId: string,
  catalogExerciseId: string
): Promise<void> {
  const cat = await db.catalogExercises.get(catalogExerciseId);
  await db.userExercises.update(userExerciseId, {
    catalogExerciseId,
    lazyLinkDismissed: false,
    type: cat?.category === 'cardio' ? 'cardio' : 'strength',
    updatedAt: Date.now(),
  });
}

export async function dismissLazyLink(userExerciseId: string): Promise<void> {
  await db.userExercises.update(userExerciseId, {
    lazyLinkDismissed: true,
    updatedAt: Date.now(),
  });
}
