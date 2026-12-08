import { useEffect, useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { db } from '../db/database';
import type { CatalogExercise, ExerciseType, UserExercise, WeightUnit } from '../types/models';
import { normalizeText, translateMuscle } from '../utils/text';

export interface ExerciseSearchResult {
  key: string;
  name: string;
  muscleLabel: string;
  type: ExerciseType;
  source: 'user' | 'catalog';
  userExerciseId?: string;
  catalogExerciseId?: string;
  weightUnit?: WeightUnit;
  lastReps?: number;
  lastWeightKg?: number;
  lastExtraWeightKg?: number;
  lastDurationMin?: number;
}

export function useExerciseSearch(query: string, enabled: boolean): ExerciseSearchResult[] {
  const [catalog, setCatalog] = useState<CatalogExercise[]>([]);
  const [userExs, setUserExs] = useState<UserExercise[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    Promise.all([db.catalogExercises.toArray(), db.userExercises.orderBy('updatedAt').reverse().toArray()]).then(
      ([cat, uex]) => {
        if (!active) return;
        setCatalog(cat);
        setUserExs(uex);
      }
    );
    return () => {
      active = false;
    };
  }, [enabled]);

  const fuseCatalog = useMemo(() => {
    if (catalog.length === 0) return null;
    return new Fuse(catalog, {
      keys: [
        { name: 'normalizedNamePt', weight: 0.72 },
        { name: 'namePt', weight: 0.18 },
        { name: 'nameEn', weight: 0.1 },
      ],
      threshold: 0.38,
      ignoreLocation: true,
    });
  }, [catalog]);

  return useMemo(() => {
    if (!enabled) return [];
    const normQuery = normalizeText(query);
    const results: ExerciseSearchResult[] = [];
    const seen = new Set<string>();

    // 1. Exercícios recentes do usuário primeiro
    for (const u of userExs) {
      if (!normQuery || u.normalizedName.includes(normQuery)) {
        seen.add(u.normalizedName);
        results.push({
          key: `u-${u.id}`,
          name: u.customName,
          muscleLabel: u.type === 'cardio' ? 'Cardio' : 'Recente',
          type: u.type,
          source: 'user',
          userExerciseId: u.id,
          catalogExerciseId: u.catalogExerciseId,
          weightUnit: u.weightUnit,
          lastReps: u.lastReps,
          lastWeightKg: u.lastWeightKg,
          lastExtraWeightKg: u.lastExtraWeightKg,
          lastDurationMin: u.lastDurationMin,
        });
      }
      if (results.length >= 6) return results;
    }

    // 2. Se consulta vazia, exibe os top exercícios curados do catálogo PT-BR
    if (!normQuery) {
      for (const c of catalog.slice(0, 12)) {
        if (seen.has(c.normalizedNamePt)) continue;
        seen.add(c.normalizedNamePt);
        results.push({
          key: `c-${c.id}`,
          name: c.namePt,
          muscleLabel:
            c.category === 'cardio'
              ? 'Cardio'
              : c.primaryMuscles.map(translateMuscle).slice(0, 2).join(' · ') || 'Geral',
          type: c.category === 'cardio' ? 'cardio' : 'strength',
          source: 'catalog',
          catalogExerciseId: c.id,
        });
        if (results.length >= 6) break;
      }
      return results;
    }

    // 3. Match de prefixo/substring rápido no catálogo antes do fuzzy
    for (const c of catalog) {
      if (seen.has(c.normalizedNamePt)) continue;
      if (c.normalizedNamePt.includes(normQuery)) {
        seen.add(c.normalizedNamePt);
        results.push({
          key: `c-${c.id}`,
          name: c.namePt,
          muscleLabel:
            c.category === 'cardio'
              ? 'Cardio'
              : c.primaryMuscles.map(translateMuscle).slice(0, 2).join(' · ') || 'Geral',
          type: c.category === 'cardio' ? 'cardio' : 'strength',
          source: 'catalog',
          catalogExerciseId: c.id,
        });
        if (results.length >= 6) return results;
      }
    }

    // 4. Fallback aproximado (Fuse.js)
    if (fuseCatalog && results.length < 6) {
      const fuzzyHits = fuseCatalog.search(normQuery, { limit: 6 });
      for (const hit of fuzzyHits) {
        const c = hit.item;
        if (seen.has(c.normalizedNamePt)) continue;
        seen.add(c.normalizedNamePt);
        results.push({
          key: `c-${c.id}`,
          name: c.namePt,
          muscleLabel:
            c.category === 'cardio'
              ? 'Cardio'
              : c.primaryMuscles.map(translateMuscle).slice(0, 2).join(' · ') || 'Geral',
          type: c.category === 'cardio' ? 'cardio' : 'strength',
          source: 'catalog',
          catalogExerciseId: c.id,
        });
        if (results.length >= 6) break;
      }
    }

    return results;
  }, [enabled, query, userExs, catalog, fuseCatalog]);
}
