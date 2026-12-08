/**
 * Build-time Merge Script — Catálogo Unificado Notrofia (EN + PT-BR)
 * Unifica yuhonas/free-exercise-db + gugeldev/exercicios-bd-ptbr
 * e gera public/data/exercises_catalog.json (+800 exercícios).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT, 'public', 'data', 'exercises_catalog.json');

const FREE_EX_DB_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';

const PTBR_CANDIDATE_URLS = [
  'https://raw.githubusercontent.com/gugeldev/exercicios-bd-ptbr/main/exercises/exercises-ptbr-full-translation.json',
  'https://raw.githubusercontent.com/gugeldev/exercicios-bd-ptbr/main/exercises/exercises-ptbr-minimal.json',
  'https://raw.githubusercontent.com/gugeldev/exercicios-bd-ptbr/master/exercises/exercises-ptbr-full-translation.json',
];

function normalizeText(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Dicionário de tradução rápida para termos de fallback caso algum item não tenha tradução PT-BR no repo
const MUSCLE_PT = {
  chest: 'chest',
  shoulders: 'shoulders',
  triceps: 'triceps',
  biceps: 'biceps',
  lats: 'lats',
  'middle back': 'middle back',
  'lower back': 'lower back',
  traps: 'traps',
  quadriceps: 'quadriceps',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  calves: 'calves',
  abdominals: 'abdominals',
  forearms: 'forearms',
  abductors: 'abductors',
  adductors: 'adductors',
  neck: 'neck',
};

// Exercícios populares brasileiros garantidos no catálogo (incluindo máquinas de placas e cardio)
const CURATED_BR_EXERCISES = [
  {
    id: 'Notrofia_Supino_Reto_Barra',
    namePt: 'Supino Reto com Barra',
    nameEn: 'Barbell Bench Press - Medium Grip',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders', 'triceps'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Supino_Inclinado_Halteres',
    namePt: 'Supino Inclinado com Halteres',
    nameEn: 'Incline Dumbbell Press',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders', 'triceps'],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Supino_Inclinado_Barra',
    namePt: 'Supino Inclinado com Barra',
    nameEn: 'Barbell Incline Bench Press',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders', 'triceps'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Supino_Maquina',
    namePt: 'Supino Máquina',
    nameEn: 'Leverage Chest Press',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders', 'triceps'],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Crucifixo_Maquina',
    namePt: 'Crucifixo Máquina (Peck Deck)',
    nameEn: 'Butterfly',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders'],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Crossover_Polia',
    namePt: 'Crossover na Polia',
    nameEn: 'Cable Crossover',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['shoulders'],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Desenvolvimento_Halteres',
    namePt: 'Desenvolvimento com Halteres',
    nameEn: 'Dumbbell Shoulder Press',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['triceps'],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Elevacao_Lateral_Halteres',
    namePt: 'Elevação Lateral com Halteres',
    nameEn: 'Side Lateral Raise',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['traps'],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Elevacao_Lateral_Polia',
    namePt: 'Elevação Lateral na Polia',
    nameEn: 'Cable One Arm Lateral Raise',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['traps'],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Triceps_Corda',
    namePt: 'Tríceps Corda na Polia',
    nameEn: 'Triceps Pushdown - Rope Attachment',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Triceps_Frances',
    namePt: 'Tríceps Francês',
    nameEn: 'Standing Overhead Dumbbell Triceps Extension',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Triceps_Testa',
    namePt: 'Tríceps Testa',
    nameEn: 'Lying Triceps Press',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'e-z curl bar',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Puxada_Frontal',
    namePt: 'Puxada Frontal na Polia',
    nameEn: 'Wide-Grip Lat Pulldown',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'middle back'],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Remada_Curvada',
    namePt: 'Remada Curvada com Barra',
    nameEn: 'Bent Over Barbell Row',
    primaryMuscles: ['middle back'],
    secondaryMuscles: ['lats', 'biceps', 'lower back'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Remada_Baixa',
    namePt: 'Remada Baixa na Polia',
    nameEn: 'Seated Cable Rows',
    primaryMuscles: ['middle back'],
    secondaryMuscles: ['lats', 'biceps'],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Remada_Unilateral',
    namePt: 'Remada Unilateral (Serrote)',
    nameEn: 'One-Arm Dumbbell Row',
    primaryMuscles: ['middle back'],
    secondaryMuscles: ['lats', 'biceps'],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Barra_Fixa',
    namePt: 'Barra Fixa (Pull-up)',
    nameEn: 'Pullups',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'middle back'],
    equipment: 'body only',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Rosca_Direta',
    namePt: 'Rosca Direta com Barra',
    nameEn: 'Barbell Curl',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Rosca_Martelo',
    namePt: 'Rosca Martelo com Halteres',
    nameEn: 'Hammer Curls',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: 'dumbbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Rosca_Scott',
    namePt: 'Rosca Scott',
    nameEn: 'Preacher Curl',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: 'e-z curl bar',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Agachamento_Livre',
    namePt: 'Agachamento Livre com Barra',
    nameEn: 'Barbell Full Squat',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: ['glutes', 'hamstrings', 'lower back'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Leg_Press_45',
    namePt: 'Leg Press 45°',
    nameEn: 'Leg Press',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Cadeira_Extensora',
    namePt: 'Cadeira Extensora',
    nameEn: 'Leg Extensions',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: [],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Mesa_Flexora',
    namePt: 'Mesa Flexora',
    nameEn: 'Lying Leg Curls',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Cadeira_Flexora',
    namePt: 'Cadeira Flexora',
    nameEn: 'Seated Leg Curl',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Stiff',
    namePt: 'Stiff com Barra',
    nameEn: 'Stiff-Legged Barbell Deadlift',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'lower back'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Elevacao_Pelvica',
    namePt: 'Elevação Pélvica com Barra',
    nameEn: 'Barbell Hip Thrust',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'barbell',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Panturrilha_Em_Pe',
    namePt: 'Panturrilha em Pé',
    nameEn: 'Standing Calf Raises',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Panturrilha_Sentado',
    namePt: 'Panturrilha Sentado',
    nameEn: 'Seated Calf Raise',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machine',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Abdominal_Infra',
    namePt: 'Abdominal Infra na Paralela',
    nameEn: 'Hanging Leg Raise',
    primaryMuscles: ['abdominals'],
    secondaryMuscles: [],
    equipment: 'body only',
    category: 'strength',
    images: [],
  },
  {
    id: 'Notrofia_Abdominal_Corda',
    namePt: 'Abdominal Supra na Polia',
    nameEn: 'Cable Crunch',
    primaryMuscles: ['abdominals'],
    secondaryMuscles: [],
    equipment: 'cable',
    category: 'strength',
    images: [],
  },
  // Cardio populares PT-BR
  {
    id: 'Notrofia_Esteira',
    namePt: 'Esteira',
    nameEn: 'Treadmill Running',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: ['calves', 'hamstrings'],
    equipment: 'machine',
    category: 'cardio',
    images: [],
  },
  {
    id: 'Notrofia_Esteira_Inclinada',
    namePt: 'Esteira Inclinada',
    nameEn: 'Incline Treadmill Walk',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['calves', 'hamstrings'],
    equipment: 'machine',
    category: 'cardio',
    images: [],
  },
  {
    id: 'Notrofia_Bicicleta_Ergometrica',
    namePt: 'Bicicleta Ergométrica',
    nameEn: 'Bicycling, Stationary',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: ['calves'],
    equipment: 'machine',
    category: 'cardio',
    images: [],
  },
  {
    id: 'Notrofia_Escada_Simulador',
    namePt: 'Escada (StairMaster)',
    nameEn: 'Stairmaster',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['quadriceps', 'calves'],
    equipment: 'machine',
    category: 'cardio',
    images: [],
  },
  {
    id: 'Notrofia_Eliptico',
    namePt: 'Elíptico (Transport)',
    nameEn: 'Elliptical Trainer',
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'machine',
    category: 'cardio',
    images: [],
  },
  {
    id: 'Notrofia_Pular_Corda',
    namePt: 'Pular Corda',
    nameEn: 'Rope Jumping',
    primaryMuscles: ['calves'],
    secondaryMuscles: ['quadriceps', 'shoulders'],
    equipment: 'other',
    category: 'cardio',
    images: [],
  },
];

async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function main() {
  console.log('⏳ Baixando free-exercise-db (EN)...');
  const enList = (await fetchJsonSafe(FREE_EX_DB_URL)) || [];
  console.log(`✓ free-exercise-db: ${enList.length} exercícios`);

  let ptList = null;
  for (const url of PTBR_CANDIDATE_URLS) {
    const data = await fetchJsonSafe(url);
    if (Array.isArray(data) && data.length > 0) {
      ptList = data;
      console.log(`✓ exercicios-bd-ptbr (${url}): ${ptList.length} exercícios`);
      break;
    }
  }

  // Mapa PT-BR por id ou índice
  const ptById = new Map();
  if (ptList) {
    ptList.forEach((item, idx) => {
      if (item.id) ptById.set(item.id, item);
      ptById.set(`__idx_${idx}`, item);
    });
  }

  const unified = [];
  const seenNormalizedPt = new Set();

  // 1. Insere os exercícios brasileiros curados primeiro para prioridade no autocomplete
  for (const cur of CURATED_BR_EXERCISES) {
    const norm = normalizeText(cur.namePt);
    seenNormalizedPt.add(norm);
    unified.push({
      ...cur,
      normalizedNamePt: norm,
    });
  }

  // 2. Unifica a base completa (+800 exercícios)
  enList.forEach((enItem, idx) => {
    const ptItem = ptById.get(enItem.id) || ptById.get(`__idx_${idx}`);
    const nameEn = enItem.name || '';
    const namePt = (ptItem && (ptItem.name || ptItem.nome)) || nameEn;
    const normalizedNamePt = normalizeText(namePt);
    if (!normalizedNamePt || seenNormalizedPt.has(normalizedNamePt)) return;

    seenNormalizedPt.add(normalizedNamePt);
    const rawCat = (enItem.category || '').toLowerCase();
    const category =
      rawCat === 'cardio' ? 'cardio' : rawCat === 'stretching' ? 'stretching' : 'strength';

    unified.push({
      id: enItem.id || `ex_${idx}`,
      namePt,
      normalizedNamePt,
      nameEn,
      primaryMuscles: (enItem.primaryMuscles || []).map((m) => MUSCLE_PT[m] || m),
      secondaryMuscles: (enItem.secondaryMuscles || []).map((m) => MUSCLE_PT[m] || m),
      equipment: enItem.equipment || 'other',
      category,
      images: enItem.images || [],
    });
  });

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(unified), 'utf-8');
  console.log(`✅ Catálogo salvo em ${OUTPUT_PATH} com ${unified.length} exercícios!`);
}

main().catch((err) => {
  console.error('Erro ao gerar catálogo:', err);
  process.exit(1);
});
