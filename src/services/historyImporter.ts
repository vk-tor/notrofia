import { db } from '../db/database';
import { importBackupFromJson } from './backupService';
import type {
  ExerciseType,
  SetLog,
  SetTechnique,
  UserExercise,
  WeightUnit,
  WorkoutSession,
} from '../types/models';
import {
  computeEffectiveWeightKg,
  computeEpley1RM,
  formatLocalDateISO,
  generateId,
  normalizeText,
  parseLocalDateISO,
} from '../utils/text';

export interface ImportedHistoryEntry {
  date: string; // YYYY-MM-DD
  workoutName: string;
  exerciseName: string;
  setNumber: number;
  type: ExerciseType;
  reps?: number;
  weightKg?: number;
  weightUnit: WeightUnit;
  extraWeightKg?: number;
  technique?: SetTechnique;
  durationMin?: number;
  distanceKm?: number;
}

export interface ParsedHistoryResult {
  isFullNotrofiaBackup: boolean;
  rawBackupText?: string;
  entries: ImportedHistoryEntry[];
  sessionCount: number;
  warnings: string[];
}

export const AI_PROMPT_HISTORY_JSON = `Converta meu histórico de treinos abaixo exatamente neste formato JSON para importar no app Notrofia (responda SOMENTE com o JSON válido, sem markdown ou comentários):

{
  "history": [
    {
      "date": "2026-11-13",
      "workout": "Push",
      "exercise": "Supino Inclinado com Halteres",
      "set": 1,
      "reps": 8,
      "weight": 30.0,
      "unit": "kg",
      "extraKg": 0,
      "technique": "normal"
    },
    {
      "date": "2026-11-13",
      "workout": "Push",
      "exercise": "Elevação Lateral na Polia",
      "set": 1,
      "reps": 12,
      "weight": 3,
      "unit": "plates",
      "extraKg": 2,
      "technique": "drop"
    },
    {
      "date": "2026-11-13",
      "workout": "Push",
      "exercise": "Esteira",
      "set": 1,
      "type": "cardio",
      "durationMin": 20,
      "distanceKm": 2.4
    }
  ]
}

Regras:
- "date": sempre YYYY-MM-DD.
- "unit": "kg" ou "plates" (para máquinas de placas).
- "extraKg": peso adicional opcional em kg (ex: halter na polia).
- "technique": "normal" | "drop" | "rest-pause" | "cluster" | "partials" | "failure".

Meu histórico de treinos:
[COLE SEU HISTÓRICO AQUI]`;

type ExcelSerialParser = (serial: number) => { y: number; m: number; d: number } | null | undefined;

function normalizeDateCell(raw: unknown, parseExcelSerial?: ExcelSerialParser): string {
  if (typeof raw === 'number' && raw > 30000 && parseExcelSerial) {
    // Número serial de data do Excel
    const parsed = parseExcelSerial(raw);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const str = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const brMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (brMatch) {
    const day = brMatch[1].padStart(2, '0');
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return `${year}-${month}-${day}`;
  }
  return formatLocalDateISO();
}

function normalizeTechnique(raw: string): SetTechnique {
  const n = normalizeText(raw);
  if (n.includes('drop')) return 'drop';
  if (n.includes('rest')) return 'rest-pause';
  if (n.includes('cluster')) return 'cluster';
  if (n.includes('parcia')) return 'partials';
  if (n.includes('falha') || n.includes('fail')) return 'failure';
  return 'normal';
}

export function parseHistoryJson(rawText: string): ParsedHistoryResult {
  const trimmed = (rawText || '').trim();
  const warnings: string[] = [];
  if (!trimmed) {
    return { isFullNotrofiaBackup: false, entries: [], sessionCount: 0, warnings };
  }

  try {
    const json = JSON.parse(trimmed);

    // 1. Backup completo nativo do Notrofia
    if (json && Array.isArray(json.setLogs) && Array.isArray(json.workoutSessions)) {
      return {
        isFullNotrofiaBackup: true,
        rawBackupText: trimmed,
        entries: [],
        sessionCount: json.workoutSessions.length,
        warnings,
      };
    }

    // 2. JSON amigável de histórico (array direto ou { history: [...] })
    const list = Array.isArray(json) ? json : json.history || json.logs || json.sets || [];
    if (!Array.isArray(list)) {
      warnings.push('Estrutura JSON não reconhecida.');
      return { isFullNotrofiaBackup: false, entries: [], sessionCount: 0, warnings };
    }

    const entries: ImportedHistoryEntry[] = [];
    const sessionKeys = new Set<string>();

    for (const item of list as Record<string, unknown>[]) {
      const exerciseName = String(item.exercise || item.exerciseName || item.exercicio || '').trim();
      if (!exerciseName) continue;
      const date = normalizeDateCell(item.date || item.data);
      const workoutName = String(item.workout || item.workoutName || item.treino || 'Treino').trim();
      const isCardio =
        item.type === 'cardio' ||
        Number(item.durationMin || item.minutos || 0) > 0;
      const unitRaw = String(item.unit || item.weightUnit || item.unidade || 'kg').toLowerCase();
      const weightUnit: WeightUnit = unitRaw.includes('plac') || unitRaw.includes('plate') ? 'plates' : 'kg';

      sessionKeys.add(`${date}::${workoutName}`);
      entries.push({
        date,
        workoutName,
        exerciseName,
        setNumber: Math.max(1, Number(item.set || item.setNumber || item.serie || 1)),
        type: isCardio ? 'cardio' : 'strength',
        reps: isCardio ? undefined : Number(item.reps || item.repeticoes || 0),
        weightKg: isCardio ? undefined : Number(String(item.weight ?? item.weightKg ?? item.carga ?? 0).replace(',', '.')),
        weightUnit,
        extraWeightKg: Number(String(item.extraKg ?? item.extraWeightKg ?? 0).replace(',', '.')) || 0,
        technique: normalizeTechnique(String(item.technique || item.tecnica || 'normal')),
        durationMin: isCardio ? Number(item.durationMin || item.minutos || 20) : undefined,
        distanceKm: isCardio && item.distanceKm ? Number(item.distanceKm) : undefined,
      });
    }

    return {
      isFullNotrofiaBackup: false,
      entries,
      sessionCount: sessionKeys.size,
      warnings,
    };
  } catch {
    warnings.push('JSON inválido. Verifique as chaves/vírgulas ou use o Prompt IA.');
    return { isFullNotrofiaBackup: false, entries: [], sessionCount: 0, warnings };
  }
}

export async function parseHistoryXlsx(buffer: ArrayBuffer): Promise<ParsedHistoryResult> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) {
    return { isFullNotrofiaBackup: false, entries: [], sessionCount: 0, warnings: ['Planilha vazia.'] };
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rows.length < 2) {
    return { isFullNotrofiaBackup: false, entries: [], sessionCount: 0, warnings: ['Planilha sem registros.'] };
  }

  const headers = (rows[0] || []).map((c) => normalizeText(String(c)));
  const col = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));

  const iDate = col(['data', 'date', 'dia']);
  const iWorkout = col(['treino', 'workout', 'rotina']);
  const iEx = col(['exercicio', 'exercise', 'atividade']);
  const iSet = col(['serie', 'set']);
  const iReps = col(['rep', 'repet']);
  const iWeight = col(['carga', 'peso', 'weight', 'kg']);
  const iUnit = col(['unidade', 'unit']);
  const iExtra = col(['extra', 'halter', 'adicional']);
  const iTech = col(['tecnica', 'tech']);
  const iCardio = col(['cardio', 'minuto', 'duracao', 'tempo']);

  const entries: ImportedHistoryEntry[] = [];
  const sessionKeys = new Set<string>();

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const exerciseName = String(row[iEx >= 0 ? iEx : 2] ?? '').trim();
    if (!exerciseName) continue;

    const date = normalizeDateCell(row[iDate >= 0 ? iDate : 0], XLSX.SSF.parse_date_code);
    const workoutName = String(row[iWorkout >= 0 ? iWorkout : 1] ?? 'Treino').trim() || 'Treino';
    const rawCardio = iCardio >= 0 ? Number(String(row[iCardio] ?? '').replace(',', '.')) : 0;
    const isCardio = rawCardio > 0;
    const rawUnit = iUnit >= 0 ? normalizeText(String(row[iUnit] ?? '')) : 'kg';
    const weightUnit: WeightUnit = rawUnit.includes('plac') || rawUnit.includes('plate') ? 'plates' : 'kg';

    sessionKeys.add(`${date}::${workoutName}`);
    entries.push({
      date,
      workoutName,
      exerciseName,
      setNumber: Math.max(1, Number(row[iSet >= 0 ? iSet : 3] || 1)),
      type: isCardio ? 'cardio' : 'strength',
      reps: isCardio ? undefined : Number(row[iReps >= 0 ? iReps : 4] || 0),
      weightKg: isCardio
        ? undefined
        : Number(String(row[iWeight >= 0 ? iWeight : 5] || 0).replace(',', '.')) || 0,
      weightUnit,
      extraWeightKg:
        iExtra >= 0 ? Number(String(row[iExtra] || 0).replace(',', '.')) || 0 : 0,
      technique: iTech >= 0 ? normalizeTechnique(String(row[iTech] || 'normal')) : 'normal',
      durationMin: isCardio ? Math.round(rawCardio) : undefined,
    });
  }

  return {
    isFullNotrofiaBackup: false,
    entries,
    sessionCount: sessionKeys.size,
    warnings: entries.length === 0 ? ['Nenhuma linha válida encontrada. Use o modelo .xlsx.'] : [],
  };
}

export async function commitImportedHistory(parsed: ParsedHistoryResult): Promise<{
  sessionsImported: number;
  setsImported: number;
}> {
  if (parsed.isFullNotrofiaBackup && parsed.rawBackupText) {
    const res = await importBackupFromJson(parsed.rawBackupText);
    return { sessionsImported: res.sessionsCount, setsImported: res.setsCount };
  }

  const now = Date.now();
  const grouped = new Map<string, ImportedHistoryEntry[]>();

  for (const entry of parsed.entries) {
    const key = `${entry.date}::${entry.workoutName}`;
    const arr = grouped.get(key) || [];
    arr.push(entry);
    grouped.set(key, arr);
  }

  let sessionsImported = 0;
  let setsImported = 0;

  await db.transaction(
    'rw',
    [db.catalogExercises, db.userExercises, db.workoutTemplates, db.workoutSessions, db.setLogs],
    async () => {
      const allTemplates = await db.workoutTemplates.toArray();
      const tplByNorm = new Map(allTemplates.map((t) => [t.normalizedName, t]));

      for (const [, groupEntries] of grouped.entries()) {
        const first = groupEntries[0];
        const tpl = tplByNorm.get(normalizeText(first.workoutName));
        const sessionId = generateId();
        const baseTs = parseLocalDateISO(first.date).getTime();

        const completedIds = new Set<string>();
        let totalVolumeKg = 0;
        let totalCardioMin = 0;

        for (let idx = 0; idx < groupEntries.length; idx++) {
          const item = groupEntries[idx];
          const norm = normalizeText(item.exerciseName);
          let uEx = await db.userExercises.where('normalizedName').equals(norm).first();

          if (!uEx) {
            const cat = await db.catalogExercises.where('normalizedNamePt').equals(norm).first();
            const created: UserExercise = {
              id: generateId(),
              customName: item.exerciseName,
              normalizedName: norm,
              catalogExerciseId: cat?.id,
              type: item.type,
              weightUnit: item.weightUnit,
              lastReps: item.reps,
              lastWeightKg: item.weightKg,
              lastExtraWeightKg: item.extraWeightKg,
              lastDurationMin: item.durationMin,
              updatedAt: now,
            };
            await db.userExercises.put(created);
            uEx = created;
          } else {
            await db.userExercises.update(uEx.id, {
              weightUnit: item.weightUnit,
              lastReps: item.reps ?? uEx.lastReps,
              lastWeightKg: item.weightKg ?? uEx.lastWeightKg,
              lastExtraWeightKg: item.extraWeightKg ?? uEx.lastExtraWeightKg,
              lastDurationMin: item.durationMin ?? uEx.lastDurationMin,
              updatedAt: now,
            });
          }

          completedIds.add(uEx.id);

          const isCardio = item.type === 'cardio';
          const effKg = isCardio
            ? 0
            : computeEffectiveWeightKg(
                item.weightKg || 0,
                item.weightUnit,
                item.extraWeightKg || 0,
                uEx.kgPerPlate || 5
              );
          const vol = isCardio ? 0 : +(effKg * (item.reps || 0)).toFixed(1);
          totalVolumeKg += vol;
          totalCardioMin += isCardio ? item.durationMin || 0 : 0;

          const log: SetLog = {
            id: generateId(),
            sessionId,
            date: item.date,
            userExerciseId: uEx.id,
            exerciseNameSnapshot: uEx.customName,
            setNumber: item.setNumber,
            type: item.type,
            reps: item.reps,
            weightUnit: isCardio ? undefined : item.weightUnit,
            weightKg: item.weightKg,
            extraWeightKg: item.weightUnit === 'plates' ? item.extraWeightKg : undefined,
            technique: item.technique,
            volumeKg: isCardio ? undefined : vol,
            estimated1RM: isCardio ? undefined : computeEpley1RM(effKg, item.reps || 0),
            durationMin: item.durationMin,
            distanceKm: item.distanceKm,
            createdAt: baseTs + idx * 60000,
          };

          await db.setLogs.put(log);
          setsImported++;
        }

        const plannedIds = tpl ? tpl.items.map((it) => it.userExerciseId) : [];
        const skippedIds = plannedIds.filter((id) => !completedIds.has(id));

        const session: WorkoutSession = {
          id: sessionId,
          date: first.date,
          startedAt: baseTs,
          lastActivityAt: baseTs + groupEntries.length * 60000,
          completedAt: baseTs + groupEntries.length * 60000,
          templateId: tpl?.id,
          workoutName: first.workoutName,
          status:
            plannedIds.length === 0 ? 'free' : skippedIds.length === 0 ? 'full' : 'partial',
          plannedExerciseIds: plannedIds,
          completedExerciseIds: Array.from(completedIds),
          skippedExerciseIds: skippedIds,
          totalVolumeKg: Math.round(totalVolumeKg),
          totalCardioMin,
        };

        await db.workoutSessions.put(session);
        sessionsImported++;
      }
    }
  );

  return { sessionsImported, setsImported };
}

export async function downloadHistoryTemplateXlsx(): Promise<void> {
  const XLSX = await import('xlsx');
  const rows = [
    ['Data', 'Treino', 'Exercicio', 'Serie', 'Reps', 'Carga', 'Unidade', 'Extra_Kg', 'Tecnica', 'Cardio_Min'],
    ['2026-11-13', 'Push', 'Supino Inclinado com Halteres', 1, 8, 30, 'kg', 0, 'normal', ''],
    ['2026-11-13', 'Push', 'Supino Inclinado com Halteres', 2, 7, 30, 'kg', 0, 'normal', ''],
    ['2026-11-13', 'Push', 'Elevação Lateral na Polia', 1, 12, 3, 'placas', 2, 'normal', ''],
    ['2026-11-13', 'Push', 'Esteira Inclinada', 1, '', '', 'cardio', '', 'normal', 20],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 30 },
    { wch: 7 },
    { wch: 7 },
    { wch: 8 },
    { wch: 9 },
    { wch: 9 },
    { wch: 11 },
    { wch: 11 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Historico');
  XLSX.writeFile(wb, 'modelo-historico-notrofia.xlsx');
}

export function downloadHistoryTemplateJson(): void {
  const payload = {
    history: [
      {
        date: '2026-11-13',
        workout: 'Push',
        exercise: 'Supino Inclinado com Halteres',
        set: 1,
        reps: 8,
        weight: 30.0,
        unit: 'kg',
        extraKg: 0,
        technique: 'normal',
      },
      {
        date: '2026-11-13',
        workout: 'Push',
        exercise: 'Elevação Lateral na Polia',
        set: 1,
        reps: 12,
        weight: 3,
        unit: 'plates',
        extraKg: 2,
        technique: 'drop',
      },
      {
        date: '2026-11-13',
        workout: 'Push',
        exercise: 'Esteira Inclinada',
        set: 1,
        type: 'cardio',
        durationMin: 20,
        distanceKm: 2.2,
      },
    ],
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modelo-historico-notrofia.json';
  a.click();
  URL.revokeObjectURL(url);
}
