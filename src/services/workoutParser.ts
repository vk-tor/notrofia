import { db } from '../db/database';
import type {
  ExerciseType,
  ScheduleMode,
  UserExercise,
  WeightUnit,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types/models';
import { generateId, normalizeText } from '../utils/text';

export interface ParsedExerciseDraft {
  name: string;
  targetSets: number;
  type: ExerciseType;
  weightUnit: WeightUnit;
  targetDurationMin?: number;
  targetDistanceKm?: number;
}

export interface ParsedWorkoutDraft {
  name: string;
  assignedDaysOfWeek: number[];
  items: ParsedExerciseDraft[];
}

export interface ParsedPlanResult {
  scheduleMode?: ScheduleMode;
  workouts: ParsedWorkoutDraft[];
  warnings: string[];
}

const WEEKDAY_MAP: Record<string, number> = {
  dom: 0,
  domingo: 0,
  sun: 0,
  sunday: 0,
  seg: 1,
  segunda: 1,
  'segunda feira': 1,
  mon: 1,
  monday: 1,
  ter: 2,
  terca: 2,
  'terca feira': 2,
  tue: 2,
  tuesday: 2,
  qua: 3,
  quarta: 3,
  'quarta feira': 3,
  wed: 3,
  wednesday: 3,
  qui: 4,
  quinta: 4,
  'quinta feira': 4,
  thu: 4,
  thursday: 4,
  sex: 5,
  sexta: 5,
  'sexta feira': 5,
  fri: 5,
  friday: 5,
  sab: 6,
  sabado: 6,
  sat: 6,
  saturday: 6,
};

const CARDIO_KEYWORDS = [
  'esteira',
  'bicicleta',
  'bike',
  'escada',
  'stairmaster',
  'eliptico',
  'transport',
  'corrida',
  'caminhada',
  'pular corda',
  'cardio',
  'remo',
  'natacao',
];

const PLATES_KEYWORDS = [
  'polia',
  'cabo',
  'cable',
  'puxada',
  'remada baixa',
  'extensora',
  'flexora',
  'peck',
  'crossover',
  'triceps corda',
  'maquina',
];

export const SAMPLE_DSL_CYCLIC = `@mode: cyclic
# Push
Supino Inclinado com Halteres | 3
Elevação Lateral na Polia | 3 | placas
Supino Reto com Barra | 3
Desenvolvimento com Halteres | 3
Tríceps Corda na Polia | 3 | placas
Esteira Inclinada | cardio | 20min

# Pull
Puxada Frontal na Polia | 3 | placas
Remada Curvada com Barra | 3
Remada Baixa na Polia | 3 | placas
Rosca Direta com Barra | 3

# Legs
Agachamento Livre com Barra | 3
Leg Press 45° | 3
Cadeira Extensora | 3 | placas
Mesa Flexora | 3 | placas
Panturrilha em Pé | 4`;

export const SAMPLE_DSL_WEEKLY = `@mode: weekly
# Push (segunda, quinta)
Supino Inclinado com Halteres | 3
Elevação Lateral na Polia | 3 | placas
Supino Reto com Barra | 3
Tríceps Corda na Polia | 3 | placas
Esteira Inclinada | cardio | 20min

# Pull (terca, sexta)
Puxada Frontal na Polia | 3 | placas
Remada Curvada com Barra | 3
Rosca Direta com Barra | 3

# Legs (quarta, sabado)
Agachamento Livre com Barra | 3
Cadeira Extensora | 3 | placas
Mesa Flexora | 3 | placas
Panturrilha em Pé | 4`;

export const AI_PROMPT_ROUTINE_JSON = `Converta minha ficha de treino abaixo exatamente neste formato JSON para importar no app Notrofia (responda SOMENTE com o JSON válido, sem markdown ou comentários):

{
  "mode": "cyclic",
  "workouts": [
    {
      "name": "Push",
      "assignedDaysOfWeek": [1, 4],
      "items": [
        { "name": "Supino Inclinado", "targetSets": 3, "type": "strength", "weightUnit": "kg" },
        { "name": "Elevação Lateral na Polia", "targetSets": 3, "type": "strength", "weightUnit": "plates" },
        { "name": "Esteira", "targetSets": 1, "type": "cardio", "targetDurationMin": 20 }
      ]
    }
  ]
}

Regras:
- "mode": use "weekly" se houver dias fixos da semana (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb) ou "cyclic" para rotina sequencial.
- "weightUnit": "plates" para polias/máquinas de placas ou "kg" para pesos livres/anilhas.
- "type": "cardio" para aeróbicos (com "targetDurationMin") ou "strength" para musculação.

Minha ficha de treino:
[COLE SUA FICHA AQUI]`;

export function parseDaysString(raw: string): number[] {
  const days = new Set<number>();
  const parts = String(raw || '').split(/[,;/+&]+/);
  for (const part of parts) {
    const num = Number(part.trim());
    if (!Number.isNaN(num) && part.trim() !== '' && num >= 0 && num <= 6) {
      days.add(num);
      continue;
    }
    const key = normalizeText(part);
    if (key in WEEKDAY_MAP) {
      days.add(WEEKDAY_MAP[key]);
    }
  }
  return Array.from(days).sort((a, b) => a - b);
}

function inferExerciseDefaults(name: string): { type: ExerciseType; unit: WeightUnit } {
  const norm = normalizeText(name);
  const isCardio = CARDIO_KEYWORDS.some((kw) => norm.includes(kw));
  if (isCardio) return { type: 'cardio', unit: 'kg' };
  const isPlates = PLATES_KEYWORDS.some((kw) => norm.includes(kw));
  return { type: 'strength', unit: isPlates ? 'plates' : 'kg' };
}

/**
 * Interpreta arquivos Excel (.xlsx / .xls) de rotina de treino.
 * Suporta planilhas tabulares (colunas Treino, Dia, Exercicio, Series, Unidade, Cardio)
 * e também múltiplas abas onde cada aba é um treino!
 */
export async function parseRoutineXlsx(buffer: ArrayBuffer): Promise<ParsedPlanResult> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buffer, { type: 'array' });
  const workoutsMap = new Map<string, ParsedWorkoutDraft>();
  const warnings: string[] = [];
  let anyExplicitWeekday = false;

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    if (rows.length === 0) continue;

    // Detecta se a primeira linha é cabeçalho tabular
    const firstRowNorm = (rows[0] || []).map((c) => normalizeText(String(c)));
    const idxWorkout = firstRowNorm.findIndex((h) =>
      ['treino', 'workout', 'rotina', 'divisao', 'grupo', 'ficha'].some((k) => h.includes(k))
    );
    const idxDay = firstRowNorm.findIndex((h) =>
      ['dia', 'day', 'semana', 'weekday'].some((k) => h.includes(k))
    );
    const idxExercise = firstRowNorm.findIndex((h) =>
      ['exercicio', 'exercise', 'atividade', 'nome', 'movimento'].some((k) => h.includes(k))
    );
    const idxSets = firstRowNorm.findIndex((h) =>
      ['serie', 'sets', 'qtd', 'volume'].some((k) => h.includes(k))
    );
    const idxUnit = firstRowNorm.findIndex((h) =>
      ['unidade', 'unit', 'carga', 'medida', 'tipo'].some((k) => h.includes(k))
    );
    const idxCardio = firstRowNorm.findIndex((h) =>
      ['cardio', 'minuto', 'tempo', 'duracao', 'min'].some((k) => h.includes(k))
    );

    const hasTabularHeader = idxExercise >= 0 || idxWorkout >= 0;

    if (hasTabularHeader) {
      let lastWorkoutName = sheetName.replace(/^Planilha\d*$/i, 'Treino A') || 'Treino A';

      for (let r = 1; r < rows.length; r++) {
        const row = rows[r] || [];
        const rawWorkout = idxWorkout >= 0 ? String(row[idxWorkout] ?? '').trim() : '';
        const rawDay = idxDay >= 0 ? String(row[idxDay] ?? '').trim() : '';
        const rawExercise =
          idxExercise >= 0
            ? String(row[idxExercise] ?? '').trim()
            : String(row[idxWorkout >= 0 ? idxWorkout + 1 : 0] ?? '').trim();

        if (rawWorkout) lastWorkoutName = rawWorkout;
        if (!rawExercise) continue;

        const days = parseDaysString(rawDay);
        if (days.length > 0) anyExplicitWeekday = true;

        const wKey = normalizeText(lastWorkoutName);
        let draft = workoutsMap.get(wKey);
        if (!draft) {
          draft = { name: lastWorkoutName, assignedDaysOfWeek: [...days], items: [] };
          workoutsMap.set(wKey, draft);
        } else if (days.length > 0) {
          draft.assignedDaysOfWeek = Array.from(
            new Set([...draft.assignedDaysOfWeek, ...days])
          ).sort((a, b) => a - b);
        }

        const inferred = inferExerciseDefaults(rawExercise);
        const rawUnit = idxUnit >= 0 ? normalizeText(String(row[idxUnit] ?? '')) : '';
        const rawCardio = idxCardio >= 0 ? String(row[idxCardio] ?? '').trim() : '';
        const rawSets = idxSets >= 0 ? String(row[idxSets] ?? '').trim() : '';

        let type: ExerciseType = inferred.type;
        let weightUnit: WeightUnit = inferred.unit;
        let targetDurationMin: number | undefined;
        let targetSets = 3;

        if (rawUnit.includes('cardio') || (rawCardio && Number(rawCardio.replace(',', '.')) > 0)) {
          type = 'cardio';
          targetSets = 1;
          targetDurationMin = Math.max(
            1,
            Math.round(parseFloat(rawCardio.replace(',', '.')) || 20)
          );
        } else {
          if (rawUnit.includes('placa') || rawUnit.includes('plate')) weightUnit = 'plates';
          else if (rawUnit.includes('kg') || rawUnit.includes('quilo')) weightUnit = 'kg';

          const setNumMatch = rawSets.match(/(\d+)/);
          if (setNumMatch) {
            targetSets = Math.max(1, Math.min(20, parseInt(setNumMatch[1], 10)));
          }
        }

        draft.items.push({
          name: rawExercise,
          targetSets,
          type,
          weightUnit,
          targetDurationMin,
        });
      }
    } else {
      // Fallback: planilha sem cabeçalho padrão (cada linha vira linha DSL ou "Col A | Col B")
      const fallbackLines: string[] = [];
      if (wb.SheetNames.length > 1) {
        fallbackLines.push(`# ${sheetName}`);
      }
      for (const row of rows) {
        const nonEmpty = row.map((c) => String(c ?? '').trim()).filter(Boolean);
        if (nonEmpty.length > 0) {
          fallbackLines.push(nonEmpty.join(' | '));
        }
      }
      const subParsed = parseWorkoutDSL(fallbackLines.join('\n'));
      for (const w of subParsed.workouts) {
        workoutsMap.set(normalizeText(w.name) + '_' + workoutsMap.size, w);
        if (w.assignedDaysOfWeek.length > 0) anyExplicitWeekday = true;
      }
    }
  }

  const workouts = Array.from(workoutsMap.values()).filter((w) => w.items.length > 0);
  if (workouts.length === 0) {
    warnings.push('Nenhum exercício encontrado no arquivo Excel. Baixe o arquivo modelo para referência.');
  }

  return {
    scheduleMode: anyExplicitWeekday ? 'auto-weekly' : workouts.length > 0 ? 'cyclic' : undefined,
    workouts,
    warnings,
  };
}

/**
 * Parser resiliente para DSL Notrofia, JSON, texto do WhatsApp ou CSV simples.
 */
export function parseWorkoutDSL(rawInput: string): ParsedPlanResult {
  const trimmed = (rawInput || '').trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return { workouts: [], warnings: [] };
  }

  // Suporte direto a JSON estruturado (inclusive o gerado pelo Prompt IA ou modelo .json)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const json = JSON.parse(trimmed);
      const rawWorkouts = Array.isArray(json) ? json : json.workouts || json.templates || [];
      let hasWeekdays = false;
      const workouts: ParsedWorkoutDraft[] = rawWorkouts
        .filter((w: Record<string, unknown>) => w && typeof w.name === 'string')
        .map((w: Record<string, unknown>) => {
          const days = Array.isArray(w.assignedDaysOfWeek)
            ? (w.assignedDaysOfWeek as unknown[])
                .map((d) => (typeof d === 'number' ? d : parseDaysString(String(d))[0]))
                .filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
            : typeof w.days === 'string'
            ? parseDaysString(w.days)
            : [];
          if (days.length > 0) hasWeekdays = true;

          return {
            name: String(w.name).trim(),
            assignedDaysOfWeek: days,
            items: Array.isArray(w.items)
              ? (w.items as Record<string, unknown>[]).map((it) => {
                  const name = String(it.name || it.exerciseName || '').trim();
                  const inferred = inferExerciseDefaults(name);
                  const type: ExerciseType =
                    it.type === 'cardio' ? 'cardio' : it.type === 'strength' ? 'strength' : inferred.type;
                  const weightUnit: WeightUnit =
                    it.weightUnit === 'plates' || it.unit === 'plates'
                      ? 'plates'
                      : it.weightUnit === 'kg' || it.unit === 'kg'
                      ? 'kg'
                      : inferred.unit;
                  return {
                    name,
                    targetSets: Math.max(1, Number(it.targetSets || it.sets || (type === 'cardio' ? 1 : 3))),
                    type,
                    weightUnit,
                    targetDurationMin: it.targetDurationMin
                      ? Number(it.targetDurationMin)
                      : type === 'cardio'
                      ? 20
                      : undefined,
                    targetDistanceKm: it.targetDistanceKm ? Number(it.targetDistanceKm) : undefined,
                  };
                })
              : [],
          };
        })
        .filter((w: ParsedWorkoutDraft) => w.items.length > 0);

      const modeVal = String(json.mode || json.scheduleMode || '').toLowerCase();
      return {
        scheduleMode:
          modeVal === 'cyclic'
            ? 'cyclic'
            : modeVal === 'weekly' || modeVal === 'auto-weekly'
            ? 'auto-weekly'
            : hasWeekdays
            ? 'auto-weekly'
            : 'cyclic',
        workouts,
        warnings,
      };
    } catch {
      warnings.push('JSON inválido detectado; tentando interpretar como texto/DSL.');
    }
  }

  let declaredMode: ScheduleMode | undefined;
  const workouts: ParsedWorkoutDraft[] = [];
  let currentWorkout: ParsedWorkoutDraft | null = null;
  let anyExplicitWeekday = false;

  const lines = trimmed.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.toLowerCase().startsWith('@mode')) {
      const val = line.split(/[:=]/)[1]?.split('#')[0]?.trim().toLowerCase();
      if (val === 'cyclic' || val === 'ciclico' || val === 'cíclico') {
        declaredMode = 'cyclic';
      } else if (val === 'weekly' || val === 'semanal' || val === 'auto-weekly') {
        declaredMode = 'auto-weekly';
      }
      continue;
    }

    if (line.startsWith('//') || line.startsWith('--')) continue;

    if (
      line.startsWith('#') ||
      (/^(treino|dia|push|pull|legs|upper|lower|full)/i.test(line) && line.endsWith(':'))
    ) {
      const cleanedHeader = line.replace(/^#+\s*/, '').replace(/:$/, '').trim();
      if (!cleanedHeader) continue;

      let name = cleanedHeader;
      let assignedDaysOfWeek: number[] = [];

      const parenMatch = cleanedHeader.match(/\(([^)]+)\)/);
      if (parenMatch) {
        const parsedDays = parseDaysString(parenMatch[1]);
        if (parsedDays.length > 0) {
          assignedDaysOfWeek = parsedDays;
          anyExplicitWeekday = true;
          name = cleanedHeader.replace(parenMatch[0], '').trim();
        }
      }

      currentWorkout = {
        name: name || 'Treino',
        assignedDaysOfWeek,
        items: [],
      };
      workouts.push(currentWorkout);
      continue;
    }

    if (!currentWorkout) {
      currentWorkout = { name: 'Treino A', assignedDaysOfWeek: [], items: [] };
      workouts.push(currentWorkout);
    }

    const cleanExerciseLine = line.replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, '');
    let segments: string[];
    if (cleanExerciseLine.includes('|')) {
      segments = cleanExerciseLine.split('|').map((s) => s.trim()).filter(Boolean);
    } else if (cleanExerciseLine.includes(';')) {
      segments = cleanExerciseLine.split(';').map((s) => s.trim()).filter(Boolean);
    } else if (/\s+[-–]\s+\d/.test(cleanExerciseLine)) {
      segments = cleanExerciseLine.split(/\s+[-–]\s+/).map((s) => s.trim()).filter(Boolean);
    } else {
      segments = [cleanExerciseLine];
    }

    const exerciseName = segments[0];
    if (!exerciseName) continue;

    const inferred = inferExerciseDefaults(exerciseName);
    let type: ExerciseType = inferred.type;
    let weightUnit: WeightUnit = inferred.unit;
    let targetSets = type === 'cardio' ? 1 : 3;
    let targetDurationMin: number | undefined = type === 'cardio' ? 20 : undefined;
    let targetDistanceKm: number | undefined;

    for (let i = 1; i < segments.length; i++) {
      const token = segments[i].toLowerCase();
      if (token.includes('cardio') || token.includes('aerob')) {
        type = 'cardio';
        targetSets = 1;
        if (!targetDurationMin) targetDurationMin = 20;
        continue;
      }
      if (token.includes('placa') || token.includes('plate') || token.includes('tijolo')) {
        weightUnit = 'plates';
        continue;
      }
      if (token === 'kg' || token === 'quilos') {
        weightUnit = 'kg';
        continue;
      }

      const minMatch = token.match(/(\d+(?:[.,]\d+)?)\s*(?:min|m\b|minutos?)/);
      if (minMatch) {
        type = 'cardio';
        targetSets = 1;
        targetDurationMin = Math.max(1, Math.round(parseFloat(minMatch[1].replace(',', '.'))));
        continue;
      }

      const kmMatch = token.match(/(\d+(?:[.,]\d+)?)\s*km/);
      if (kmMatch) {
        type = 'cardio';
        targetDistanceKm = parseFloat(kmMatch[1].replace(',', '.'));
        continue;
      }

      const setsMatch = token.match(/^(\d+)\s*(?:x\d+|s[eé]ries?|sets?)?/);
      if (setsMatch && type !== 'cardio') {
        targetSets = Math.max(1, Math.min(20, parseInt(setsMatch[1], 10)));
      }
    }

    currentWorkout.items.push({
      name: exerciseName,
      targetSets,
      type,
      weightUnit,
      targetDurationMin,
      targetDistanceKm,
    });
  }

  const validWorkouts = workouts.filter((w) => w.items.length > 0);
  const inferredMode: ScheduleMode | undefined =
    declaredMode || (anyExplicitWeekday ? 'auto-weekly' : validWorkouts.length > 0 ? 'cyclic' : undefined);

  return {
    scheduleMode: inferredMode,
    workouts: validWorkouts,
    warnings,
  };
}

/**
 * Baixa um arquivo modelo Excel (.xlsx) pronto para o usuário preencher sua rotina.
 */
export async function downloadRoutineTemplateXlsx(): Promise<void> {
  const XLSX = await import('xlsx');
  const rows = [
    ['Treino', 'Dia', 'Exercicio', 'Series', 'Unidade', 'Cardio_Min'],
    ['Push', 'Segunda, Quinta', 'Supino Inclinado com Halteres', 3, 'kg', ''],
    ['Push', 'Segunda, Quinta', 'Elevação Lateral na Polia', 3, 'placas', ''],
    ['Push', 'Segunda, Quinta', 'Tríceps Corda na Polia', 3, 'placas', ''],
    ['Push', 'Segunda, Quinta', 'Esteira Inclinada', 1, 'cardio', 20],
    ['Pull', 'Terca, Sexta', 'Puxada Frontal na Polia', 3, 'placas', ''],
    ['Pull', 'Terca, Sexta', 'Remada Curvada com Barra', 3, 'kg', ''],
    ['Pull', 'Terca, Sexta', 'Rosca Direta com Barra', 3, 'kg', ''],
    ['Legs', 'Quarta, Sabado', 'Agachamento Livre com Barra', 3, 'kg', ''],
    ['Legs', 'Quarta, Sabado', 'Cadeira Extensora', 3, 'placas', ''],
    ['Legs', 'Quarta, Sabado', 'Panturrilha em Pé', 4, 'kg', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 32 }, { wch: 8 }, { wch: 10 }, { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rotina');
  XLSX.writeFile(wb, 'modelo-rotina-notrofia.xlsx');
}

/**
 * Baixa um arquivo modelo JSON pronto para preencher ou passar para uma IA.
 */
export function downloadRoutineTemplateJson(): void {
  const payload = {
    mode: 'weekly',
    workouts: [
      {
        name: 'Push',
        assignedDaysOfWeek: [1, 4],
        items: [
          { name: 'Supino Inclinado com Halteres', targetSets: 3, type: 'strength', weightUnit: 'kg' },
          { name: 'Elevação Lateral na Polia', targetSets: 3, type: 'strength', weightUnit: 'plates' },
          { name: 'Esteira Inclinada', targetSets: 1, type: 'cardio', targetDurationMin: 20 },
        ],
      },
      {
        name: 'Pull',
        assignedDaysOfWeek: [2, 5],
        items: [
          { name: 'Puxada Frontal na Polia', targetSets: 3, type: 'strength', weightUnit: 'plates' },
          { name: 'Remada Curvada com Barra', targetSets: 3, type: 'strength', weightUnit: 'kg' },
        ],
      },
      {
        name: 'Legs',
        assignedDaysOfWeek: [3, 6],
        items: [
          { name: 'Agachamento Livre com Barra', targetSets: 3, type: 'strength', weightUnit: 'kg' },
          { name: 'Cadeira Extensora', targetSets: 3, type: 'strength', weightUnit: 'plates' },
        ],
      },
    ],
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modelo-rotina-notrofia.json';
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Persiste uma planilha interpretada no Dexie.js.
 */
export async function commitParsedPlan(
  parsed: ParsedPlanResult,
  overrideMode?: ScheduleMode,
  replaceExistingTemplates = true
): Promise<WorkoutTemplate[]> {
  const modeToApply: ScheduleMode = overrideMode || parsed.scheduleMode || 'cyclic';
  const now = Date.now();

  return db.transaction(
    'rw',
    [db.catalogExercises, db.userExercises, db.workoutTemplates, db.userSettings],
    async () => {
      if (replaceExistingTemplates) {
        await db.workoutTemplates.clear();
      }

      const existingCount = replaceExistingTemplates ? 0 : await db.workoutTemplates.count();
      const createdTemplates: WorkoutTemplate[] = [];

      for (let wIdx = 0; wIdx < parsed.workouts.length; wIdx++) {
        const draft = parsed.workouts[wIdx];
        const templateItems: WorkoutTemplateItem[] = [];

        for (let eIdx = 0; eIdx < draft.items.length; eIdx++) {
          const item = draft.items[eIdx];
          const normName = normalizeText(item.name);

          let userEx = await db.userExercises.where('normalizedName').equals(normName).first();

          if (!userEx) {
            const catalogMatch = await db.catalogExercises
              .where('normalizedNamePt')
              .equals(normName)
              .first();

            const newUserEx: UserExercise = {
              id: generateId(),
              customName: item.name,
              normalizedName: normName,
              catalogExerciseId: catalogMatch?.id,
              type: item.type,
              weightUnit: item.weightUnit,
              lastDurationMin: item.targetDurationMin,
              lastDistanceKm: item.targetDistanceKm,
              updatedAt: now,
            };
            await db.userExercises.put(newUserEx);
            userEx = newUserEx;
          } else if (item.weightUnit && userEx.weightUnit !== item.weightUnit) {
            await db.userExercises.update(userEx.id, {
              weightUnit: item.weightUnit,
              type: item.type,
              updatedAt: now,
            });
          }

          templateItems.push({
            userExerciseId: userEx.id,
            exerciseName: userEx.customName,
            targetSets: item.targetSets,
            type: item.type,
            weightUnit: item.weightUnit,
            targetDurationMin: item.targetDurationMin,
            targetDistanceKm: item.targetDistanceKm,
            order: eIdx,
          });
        }

        const template: WorkoutTemplate = {
          id: generateId(),
          name: draft.name,
          normalizedName: normalizeText(draft.name),
          source: 'imported',
          assignedDaysOfWeek: draft.assignedDaysOfWeek,
          cycleOrder: existingCount + wIdx,
          items: templateItems,
          updatedAt: now,
        };

        await db.workoutTemplates.put(template);
        createdTemplates.push(template);
      }

      const currentSettings = (await db.userSettings.get('default')) || {
        id: 'default' as const,
        scheduleMode: modeToApply,
        hasCompletedOnboarding: true,
      };

      await db.userSettings.put({
        ...currentSettings,
        scheduleMode: modeToApply,
        hasCompletedOnboarding: true,
        activeSessionId: undefined,
      });

      return createdTemplates;
    }
  );
}
