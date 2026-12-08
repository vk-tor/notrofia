import type { ScheduleMode } from '../types/models';

export type PresetCategory = 'essentials' | 'glutes' | 'legends' | 'rehab';
export type PresetDifficulty = 'Iniciante' | 'Intermediário' | 'Avançado';
export type PresetPriorityTag =
  | 'Iniciante'
  | 'Hipertrofia'
  | 'Glúteos'
  | 'Alta Intensidade'
  | 'Prehab'
  | 'Só Hoje';

export interface PresetWorkoutExercise {
  name: string;
  targetSets: number;
  repHint?: string;
  type?: 'strength' | 'cardio';
  weightUnit?: 'kg' | 'plates';
  targetDurationMin?: number;
}

export interface PresetWorkoutDay {
  name: string;
  assignedDaysOfWeek: number[]; // 0=Dom..6=Sáb
  exercises: PresetWorkoutExercise[];
}

export interface WorkoutPreset {
  id: string;
  title: string;
  subtitle: string;
  category: PresetCategory;
  difficulty: PresetDifficulty;
  frequencyLabel: string;
  recommendedMode: ScheduleMode;
  priorities: PresetPriorityTag[];
  bannerUrl: string;
  bannerPosition?: string;
  titleFontFamily?: string;
  titleFontClass?: string;
  philosophy: string;
  warning?: string;
  isSingleSession?: boolean;
  workouts: PresetWorkoutDay[];
}

export const WORKOUT_PRESETS: WorkoutPreset[] = [
  // =========================================================================
  // 1. ESSENCIAIS (Splits prontos para iniciantes e intermediários)
  // =========================================================================
  {
    id: 'fullbody-3x',
    title: 'Full Body 3×',
    subtitle: 'Corpo inteiro em três sessões semanais',
    category: 'essentials',
    difficulty: 'Iniciante',
    frequencyLabel: '3×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Iniciante', 'Hipertrofia'],
    bannerUrl: '/banners/fullbody.jpg',
    philosophy:
      'Base clássica para quem está começando ou treina 3 dias por semana. Trabalha grandes movimentos multiarticulares em cada ida à academia.',
    workouts: [
      {
        name: 'Full Body A',
        assignedDaysOfWeek: [1],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 3, repHint: '8–10' },
          { name: 'Supino Reto com Barra', targetSets: 3, repHint: '8–10' },
          { name: 'Puxada Frontal na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Desenvolvimento com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Rosca Direta com Barra', targetSets: 2, repHint: '10–12' },
          { name: 'Tríceps Corda na Polia', targetSets: 2, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Full Body B',
        assignedDaysOfWeek: [3],
        exercises: [
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '8–10' },
          { name: 'Supino Inclinado com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Remada Curvada com Barra', targetSets: 3, repHint: '8–10' },
          { name: 'Elevação Lateral com Halteres', targetSets: 3, repHint: '12–15' },
          { name: 'Mesa Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 3, repHint: '12–15' },
        ],
      },
      {
        name: 'Full Body C',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Leg Press 45°', targetSets: 3, repHint: '10–12' },
          { name: 'Elevação Pélvica com Barra', targetSets: 3, repHint: '10–12' },
          { name: 'Remada Baixa no Triângulo', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Rosca Martelo com Halteres', targetSets: 2, repHint: '10–12' },
          { name: 'Tríceps Testa com Barra W', targetSets: 2, repHint: '10–12' },
        ],
      },
    ],
  },
  {
    id: 'upper-lower-4x',
    title: 'Upper / Lower 4×',
    subtitle: 'Superiores e Inferiores duas vezes na semana',
    category: 'essentials',
    difficulty: 'Intermediário',
    frequencyLabel: '4×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Hipertrofia', 'Iniciante'],
    bannerUrl: '/banners/upper-lower.jpg',
    philosophy:
      'Divisão equilibrada entre dias de membros superiores e inferiores, garantindo alta frequência com excelente recuperação.',
    workouts: [
      {
        name: 'Upper A',
        assignedDaysOfWeek: [1],
        exercises: [
          { name: 'Supino Reto com Barra', targetSets: 4, repHint: '6–8' },
          { name: 'Remada Curvada com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Desenvolvimento com Halteres', targetSets: 3, repHint: '8–10' },
          { name: 'Puxada Frontal na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Elevação Lateral na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Rosca Direta com Barra', targetSets: 3, repHint: '10–12' },
          { name: 'Tríceps Corda na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Lower A',
        assignedDaysOfWeek: [2],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 4, repHint: '6–8' },
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '8–10' },
          { name: 'Leg Press 45°', targetSets: 3, repHint: '10–12' },
          { name: 'Mesa Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 4, repHint: '12–15' },
        ],
      },
      {
        name: 'Upper B',
        assignedDaysOfWeek: [4],
        exercises: [
          { name: 'Supino Inclinado com Halteres', targetSets: 4, repHint: '8–10' },
          { name: 'Remada Baixa no Triângulo', targetSets: 4, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Face Pull na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Rosca Alternada com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Tríceps Testa com Barra W', targetSets: 3, repHint: '10–12' },
        ],
      },
      {
        name: 'Lower B',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Elevação Pélvica com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Hack Squat na Máquina', targetSets: 3, repHint: '10–12' },
          { name: 'Cadeira Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Cadeira Extensora', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Panturrilha Sentado', targetSets: 4, repHint: '15–20' },
        ],
      },
    ],
  },
  {
    id: 'ppl-classic',
    title: 'Push / Pull / Legs',
    subtitle: 'Empurrar, Puxar e Pernas em fila cíclica',
    category: 'essentials',
    difficulty: 'Intermediário',
    frequencyLabel: 'Cíclico 3–6×',
    recommendedMode: 'cyclic',
    priorities: ['Hipertrofia'],
    bannerUrl: '/banners/ppl.jpg',
    philosophy:
      'Um dos splits mais populares da musculação moderna: agrupa sinergistas para máxima eficiência mecânica no modo cíclico do Notrofia.',
    workouts: [
      {
        name: 'Push',
        assignedDaysOfWeek: [1, 4],
        exercises: [
          { name: 'Supino Inclinado com Halteres', targetSets: 4, repHint: '8–10' },
          { name: 'Supino Reto com Barra', targetSets: 3, repHint: '8–10' },
          { name: 'Desenvolvimento com Halteres', targetSets: 3, repHint: '8–10' },
          { name: 'Elevação Lateral na Polia', targetSets: 4, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Tríceps Corda na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Tríceps Francês na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Pull',
        assignedDaysOfWeek: [2, 5],
        exercises: [
          { name: 'Puxada Frontal na Polia', targetSets: 4, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Remada Curvada com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Remada Baixa no Triângulo', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Crucifixo Inverso na Máquina', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Rosca Direta com Barra', targetSets: 3, repHint: '10–12' },
          { name: 'Rosca Martelo com Halteres', targetSets: 3, repHint: '10–12' },
        ],
      },
      {
        name: 'Legs',
        assignedDaysOfWeek: [3, 6],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 4, repHint: '6–8' },
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '8–10' },
          { name: 'Leg Press 45°', targetSets: 3, repHint: '10–12' },
          { name: 'Cadeira Extensora', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Mesa Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 4, repHint: '12–15' },
        ],
      },
    ],
  },
  {
    id: 'abcde-5x',
    title: 'ABCDE Clássico 5×',
    subtitle: 'Um grupamento foco por dia da semana',
    category: 'essentials',
    difficulty: 'Intermediário',
    frequencyLabel: '5×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Hipertrofia'],
    bannerUrl: '/banners/abcde.jpg',
    philosophy:
      'Divisão tradicional de segunda a sexta que permite volume concentrado e múltiplas variações de ângulo por músculo.',
    workouts: [
      {
        name: 'Peito',
        assignedDaysOfWeek: [1],
        exercises: [
          { name: 'Supino Reto com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Supino Inclinado com Halteres', targetSets: 4, repHint: '8–10' },
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Crossover na Polia Alta', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Costas',
        assignedDaysOfWeek: [2],
        exercises: [
          { name: 'Puxada Frontal na Polia', targetSets: 4, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Remada Curvada com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Remada Unilateral com Halter', targetSets: 3, repHint: '10–12' },
          { name: 'Pullover na Polia (Corda)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Pernas',
        assignedDaysOfWeek: [3],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Leg Press 45°', targetSets: 4, repHint: '10–12' },
          { name: 'Cadeira Extensora', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Mesa Flexora', targetSets: 4, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 4, repHint: '15' },
        ],
      },
      {
        name: 'Ombros',
        assignedDaysOfWeek: [4],
        exercises: [
          { name: 'Desenvolvimento com Halteres', targetSets: 4, repHint: '8–10' },
          { name: 'Elevação Lateral com Halteres', targetSets: 4, repHint: '12–15' },
          { name: 'Elevação Frontal com Barra', targetSets: 3, repHint: '10–12' },
          { name: 'Crucifixo Inverso na Máquina', targetSets: 4, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Braços',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Rosca Direta com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Tríceps Testa com Barra W', targetSets: 4, repHint: '8–10' },
          { name: 'Rosca Scott com Barra W', targetSets: 3, repHint: '10–12' },
          { name: 'Tríceps Corda na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Rosca Martelo com Halteres', targetSets: 3, repHint: '10–12' },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. PRIORIDADE GLÚTEOS & INFERIORES (Bret Contreras & Split 4x)
  // =========================================================================
  {
    id: 'strong-curves-bb',
    title: 'Strong Curves · Início',
    subtitle: 'Protocolo Bret Contreras (Bootyful Beginnings)',
    category: 'glutes',
    difficulty: 'Iniciante',
    frequencyLabel: '3×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Glúteos', 'Iniciante'],
    bannerUrl: '/banners/strong-curves.jpg',
    philosophy:
      'Programa de Bret Contreras com prioridade de glúteos: cada sessão começa com ativação e extensão de quadril antes dos demais compostos de corpo inteiro.',
    workouts: [
      {
        name: 'Glúteos & Full A',
        assignedDaysOfWeek: [1],
        exercises: [
          { name: 'Elevação Pélvica com Barra', targetSets: 3, repHint: '10–20' },
          { name: 'Remada Unilateral com Halter', targetSets: 3, repHint: '8–12' },
          { name: 'Agachamento Livre com Barra', targetSets: 3, repHint: '10–15' },
          { name: 'Supino Reto com Halteres', targetSets: 3, repHint: '8–12' },
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '10–15' },
          { name: 'Cadeira Abdutora', targetSets: 2, repHint: '15–25', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Glúteos & Full B',
        assignedDaysOfWeek: [3],
        exercises: [
          { name: 'Elevação Pélvica Unilateral', targetSets: 3, repHint: '10–15' },
          { name: 'Puxada Frontal na Polia', targetSets: 3, repHint: '8–12', weightUnit: 'plates' },
          { name: 'Subida no Caixote (Step-Up)', targetSets: 3, repHint: '10–15' },
          { name: 'Desenvolvimento com Halteres', targetSets: 3, repHint: '8–12' },
          { name: 'Hiperextensão Lombar (Foco Glúteo)', targetSets: 3, repHint: '12–20' },
          { name: 'Prancha Lateral', targetSets: 2, repHint: '30–45s' },
        ],
      },
      {
        name: 'Glúteos & Full C',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Elevação Pélvica na Máquina', targetSets: 3, repHint: '12–20' },
          { name: 'Remada Baixa no Triângulo', targetSets: 3, repHint: '8–12', weightUnit: 'plates' },
          { name: 'Agachamento Goblet com Halter', targetSets: 3, repHint: '10–15' },
          { name: 'Supino Inclinado com Halteres', targetSets: 3, repHint: '8–12' },
          { name: 'Stiff Unilateral com Halter', targetSets: 2, repHint: '10–15' },
          { name: 'Abdução de Quadril na Polia', targetSets: 2, repHint: '15–20', weightUnit: 'plates' },
        ],
      },
    ],
  },
  {
    id: 'glutes-lower-upper-4x',
    title: 'Lower Focus · Glúteos 4×',
    subtitle: '2 dias de glúteo/posterior + 2 de superiores',
    category: 'glutes',
    difficulty: 'Intermediário',
    frequencyLabel: '4×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Glúteos', 'Hipertrofia'],
    bannerUrl: '/banners/glutes-lower.jpg',
    philosophy:
      'Estrutura Lower/Upper voltada para máximo desenvolvimento de glúteos e posteriores sem descuidar de postura, ombros e dorsais.',
    workouts: [
      {
        name: 'Inferior · Glúteo',
        assignedDaysOfWeek: [1],
        exercises: [
          { name: 'Elevação Pélvica com Barra', targetSets: 4, repHint: '8–12' },
          { name: 'Agachamento Búlgaro com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '8–10' },
          { name: 'Cadeira Abdutora', targetSets: 3, repHint: '15–20', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 3, repHint: '15' },
        ],
      },
      {
        name: 'Superior A',
        assignedDaysOfWeek: [2],
        exercises: [
          { name: 'Puxada Frontal na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Supino Inclinado com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Desenvolvimento com Halteres', targetSets: 3, repHint: '10–12' },
          { name: 'Elevação Lateral com Halteres', targetSets: 3, repHint: '12–15' },
          { name: 'Tríceps Corda na Polia', targetSets: 2, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Inferior · Posterior',
        assignedDaysOfWeek: [4],
        exercises: [
          { name: 'Stiff com Barra', targetSets: 4, repHint: '8–10' },
          { name: 'Leg Press 45° (Pés Altos)', targetSets: 3, repHint: '10–12' },
          { name: 'Mesa Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Coice na Polia (Glúteo)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Cadeira Extensora', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Superior B',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Remada Baixa no Triângulo', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Remada Unilateral com Halter', targetSets: 3, repHint: '10–12' },
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Face Pull na Polia', targetSets: 3, repHint: '15', weightUnit: 'plates' },
          { name: 'Rosca Alternada com Halteres', targetSets: 2, repHint: '10–12' },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. LENDAS DO FISICULTURISMO
  // =========================================================================
  {
    id: 'tom-platz-leg-day',
    title: 'Leg Day · Tom Platz',
    subtitle: 'O lendário treino de pernas do Quadfather',
    category: 'legends',
    difficulty: 'Avançado',
    frequencyLabel: 'Treino Único',
    recommendedMode: 'cyclic',
    priorities: ['Alta Intensidade', 'Só Hoje', 'Hipertrofia'],
    bannerUrl: '/banners/platz.jpg',
    bannerPosition: '50% 42%',
    titleFontFamily: '"Anton", Impact, sans-serif',
    titleFontClass: 'uppercase tracking-[0.04em] font-normal',
    isSingleSession: true,
    philosophy:
      'Amplitude total (ATG), volume altíssimo e séries longas até o limite psicológico. Ideal para testar em uma sessão especial ("Fazer só hoje").',
    warning:
      'Volume extremo: reduza as séries ou cargas se não estiver adaptado a treinos de alta densidade para quadríceps.',
    workouts: [
      {
        name: 'Leg Day Platz',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 8, repHint: '5–20' },
          { name: 'Hack Squat na Máquina', targetSets: 5, repHint: '10–15' },
          { name: 'Cadeira Extensora', targetSets: 5, repHint: '10–15', weightUnit: 'plates' },
          { name: 'Mesa Flexora', targetSets: 6, repHint: '10–15', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 4, repHint: '12–20' },
          { name: 'Panturrilha Sentado', targetSets: 4, repHint: '15–20' },
        ],
      },
    ],
  },
  {
    id: 'dorian-yates-back',
    title: 'Back Day · Dorian Yates',
    subtitle: 'Blood & Guts — HIT de 1 série válida até a falha',
    category: 'legends',
    difficulty: 'Avançado',
    frequencyLabel: 'Treino Único',
    recommendedMode: 'cyclic',
    priorities: ['Alta Intensidade', 'Só Hoje'],
    bannerUrl: '/banners/yates.jpg',
    bannerPosition: '50% 22%',
    titleFontFamily: '"Black Ops One", Impact, sans-serif',
    titleFontClass: 'uppercase tracking-[0.04em] font-normal',
    isSingleSession: true,
    philosophy:
      'Pré-exaustão dos dorsais com pullover seguida de movimentos compostos pesados em apenas 1 série válida máxima por exercício (após 1–2 séries de aquecimento).',
    warning:
      'Protocolo HIT: registre aqui sua série máxima válida de cada exercício após aquecer progressivamente.',
    workouts: [
      {
        name: 'Blood & Guts Back',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Pullover na Polia (Corda)', targetSets: 1, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Puxada Supinada na Polia', targetSets: 1, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Remada Curvada Supinada (Yates Row)', targetSets: 1, repHint: '8–10' },
          { name: 'Remada Unilateral na Máquina', targetSets: 1, repHint: '8–10' },
          { name: 'Hiperextensão Lombar com Carga', targetSets: 1, repHint: '10–12' },
          { name: 'Levantamento Terra com Barra', targetSets: 1, repHint: '6–8' },
          { name: 'Crucifixo Inverso na Máquina', targetSets: 1, repHint: '10–12', weightUnit: 'plates' },
        ],
      },
    ],
  },
  {
    id: 'mike-mentzer-heavy-duty',
    title: 'Heavy Duty · Mike Mentzer',
    subtitle: 'Ideal Routine · 1 série máxima até a falha',
    category: 'legends',
    difficulty: 'Avançado',
    frequencyLabel: 'Cíclico HIT',
    recommendedMode: 'cyclic',
    priorities: ['Alta Intensidade', 'Hipertrofia'],
    bannerUrl: '/banners/mentzer.jpg',
    bannerPosition: '50% 16%',
    titleFontFamily: '"Playfair Display", Georgia, serif',
    titleFontClass: 'italic font-bold tracking-[-0.01em]',
    philosophy:
      'Divisão rotativa em 4 treinos usando superséries de pré-exaustão (isolador direto para composto) e apenas 1 série válida levada à falha muscular momentânea.',
    warning:
      'Descanse de 48h a 96h entre sessões quando levado ao limite real. Use 1–2 séries leves de aquecimento fora do log.',
    workouts: [
      {
        name: 'HD · Peito e Costas',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 1, repHint: '6–10', weightUnit: 'plates' },
          { name: 'Supino Inclinado na Máquina', targetSets: 1, repHint: '6–8' },
          { name: 'Pullover na Polia ou Máquina', targetSets: 1, repHint: '6–10', weightUnit: 'plates' },
          { name: 'Puxada Supinada Fechada', targetSets: 1, repHint: '6–10', weightUnit: 'plates' },
          { name: 'Levantamento Terra com Barra', targetSets: 1, repHint: '5–8' },
        ],
      },
      {
        name: 'HD · Pernas A',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Cadeira Extensora', targetSets: 1, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Leg Press 45°', targetSets: 1, repHint: '10–15' },
          { name: 'Panturrilha em Pé', targetSets: 1, repHint: '12–15' },
        ],
      },
      {
        name: 'HD · Ombros e Braços',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Elevação Lateral com Halteres', targetSets: 1, repHint: '6–10' },
          { name: 'Crucifixo Inverso na Máquina', targetSets: 1, repHint: '6–10', weightUnit: 'plates' },
          { name: 'Rosca Direta com Barra', targetSets: 1, repHint: '6–8' },
          { name: 'Tríceps na Polia', targetSets: 1, repHint: '6–10', weightUnit: 'plates' },
          { name: 'Paralelas para Tríceps', targetSets: 1, repHint: '5–8' },
        ],
      },
      {
        name: 'HD · Pernas B',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Cadeira Extensora', targetSets: 1, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Agachamento Livre com Barra', targetSets: 1, repHint: '10–12' },
          { name: 'Mesa Flexora', targetSets: 1, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 1, repHint: '12–15' },
        ],
      },
    ],
  },
  {
    id: 'arnold-split-6x',
    title: 'Arnold Split 6×',
    subtitle: 'Peito+Costas / Ombros+Braços / Pernas (Golden Era)',
    category: 'legends',
    difficulty: 'Avançado',
    frequencyLabel: '6×/sem',
    recommendedMode: 'auto-weekly',
    priorities: ['Hipertrofia', 'Alta Intensidade'],
    bannerUrl: '/banners/arnold.jpg',
    bannerPosition: '50% 24%',
    titleFontFamily: '"Cinzel", Georgia, serif',
    titleFontClass: 'uppercase tracking-[0.06em] font-extrabold',
    philosophy:
      'Assinatura de Arnold Schwarzenegger: antagonistas no mesmo treino (Peito & Costas) em pirâmide de carga, atingindo cada músculo duas vezes na semana.',
    workouts: [
      {
        name: 'Peito & Costas',
        assignedDaysOfWeek: [1, 4],
        exercises: [
          { name: 'Supino Reto com Barra', targetSets: 4, repHint: '12–6' },
          { name: 'Barra Fixa Aberta', targetSets: 4, repHint: '8–12' },
          { name: 'Supino Inclinado com Barra', targetSets: 4, repHint: '12–6' },
          { name: 'Remada Curvada com Barra', targetSets: 4, repHint: '12–6' },
          { name: 'Crucifixo Reto com Halteres', targetSets: 4, repHint: '10–12' },
          { name: 'Remada Cavalinho (T-Bar)', targetSets: 4, repHint: '10–12' },
        ],
      },
      {
        name: 'Ombros & Braços',
        assignedDaysOfWeek: [2, 5],
        exercises: [
          { name: 'Desenvolvimento com Barra', targetSets: 4, repHint: '12–6' },
          { name: 'Elevação Lateral com Halteres', targetSets: 4, repHint: '10–12' },
          { name: 'Crucifixo Inverso Curvado', targetSets: 4, repHint: '12' },
          { name: 'Rosca Direta com Barra', targetSets: 4, repHint: '10–12' },
          { name: 'Tríceps Testa com Barra', targetSets: 4, repHint: '10–12' },
          { name: 'Rosca Alternada com Halteres', targetSets: 4, repHint: '10–12' },
          { name: 'Tríceps Corda na Polia', targetSets: 4, repHint: '10–12', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Pernas & Abdômen',
        assignedDaysOfWeek: [3, 6],
        exercises: [
          { name: 'Agachamento Livre com Barra', targetSets: 5, repHint: '15–6' },
          { name: 'Leg Press 45°', targetSets: 4, repHint: '10–12' },
          { name: 'Cadeira Extensora', targetSets: 4, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Mesa Flexora', targetSets: 4, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Panturrilha em Pé', targetSets: 5, repHint: '15–20' },
          { name: 'Abdominal Supra com Carga', targetSets: 4, repHint: '20' },
        ],
      },
    ],
  },
  {
    id: 'cbum-classic-physique',
    title: 'CBUM · Classic Physique',
    subtitle: 'Ciclo de 5 treinos com foco estético e tensão mecânica',
    category: 'legends',
    difficulty: 'Avançado',
    frequencyLabel: 'Cíclico 5×',
    recommendedMode: 'cyclic',
    priorities: ['Hipertrofia', 'Alta Intensidade'],
    bannerUrl: '/banners/cbum.jpg',
    bannerPosition: '50% 34%',
    titleFontFamily: '"Syne", sans-serif',
    titleFontClass: 'font-bold tracking-[-0.01em] text-[14px]',
    philosophy:
      'Inspirado na rotação de Chris Bumstead: divide quadríceps de posteriores/glúteos e destaca ombros e dorsais com controle excêntrico rigoroso.',
    workouts: [
      {
        name: 'CBUM · Peito & Tríceps',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Supino Inclinado com Halteres', targetSets: 4, repHint: '6–8' },
          { name: 'Supino na Máquina', targetSets: 4, repHint: '10' },
          { name: 'Crucifixo na Máquina (Peck Deck)', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Tríceps na Máquina (Mergulho)', targetSets: 3, repHint: '10–12' },
          { name: 'Tríceps Francês na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Face Pull na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'CBUM · Costas & Bíceps',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Puxada Aberta na Polia', targetSets: 3, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Remada Curvada com Barra', targetSets: 3, repHint: '6–8' },
          { name: 'Remada Apoiada no Peito (Máquina)', targetSets: 3, repHint: '8–10' },
          { name: 'Pullover na Polia', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Rosca Scott com Barra W', targetSets: 3, repHint: '8–10' },
          { name: 'Rosca Martelo com Halteres', targetSets: 2, repHint: '10–12' },
        ],
      },
      {
        name: 'CBUM · Quadríceps',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Cadeira Extensora', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Agachamento Livre ou Hack Squat', targetSets: 4, repHint: '6–10' },
          { name: 'Leg Press 45°', targetSets: 3, repHint: '10–12' },
          { name: 'Agachamento Búlgaro com Halteres', targetSets: 2, repHint: '10–12' },
          { name: 'Panturrilha em Pé', targetSets: 4, repHint: '12–15' },
        ],
      },
      {
        name: 'CBUM · Ombros & Braços',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Desenvolvimento Sentado com Halteres', targetSets: 4, repHint: '8–10' },
          { name: 'Elevação Lateral com Halteres', targetSets: 4, repHint: '10–15' },
          { name: 'Elevação Lateral na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
          { name: 'Tríceps Corda na Polia', targetSets: 3, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Tríceps Testa Inclinado com Halteres', targetSets: 3, repHint: '8–10' },
          { name: 'Rosca na Polia Baixa', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
        ],
      },
      {
        name: 'CBUM · Posteriores & Glúteos',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Mesa Flexora', targetSets: 4, repHint: '8–10', weightUnit: 'plates' },
          { name: 'Levantamento Terra Romeno (RDL)', targetSets: 3, repHint: '8–10' },
          { name: 'Cadeira Flexora', targetSets: 3, repHint: '10–12', weightUnit: 'plates' },
          { name: 'Elevação Pélvica com Barra', targetSets: 3, repHint: '10–12' },
          { name: 'Panturrilha Sentado', targetSets: 4, repHint: '15–20' },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. FUNCIONAL & PREHAB (Base educativa / preventiva)
  // =========================================================================
  {
    id: 'mcgill-big-3-core',
    title: 'Core & Coluna · McGill Big 3',
    subtitle: 'Estabilidade lombar e resistência de tronco',
    category: 'rehab',
    difficulty: 'Iniciante',
    frequencyLabel: 'Treino Único',
    recommendedMode: 'cyclic',
    priorities: ['Prehab', 'Só Hoje', 'Iniciante'],
    bannerUrl: '/banners/core-rehab.svg',
    philosophy:
      'Protocolo do Dr. Stuart McGill focado em resistência isométrica (8–10s por repetição em pirâmide 5-3-1) para estabilizar a coluna sem sobrecarga compressiva.',
    warning:
      'Rotina preventiva e educativa. Em caso de dor lombar aguda ou irradiação, consulte um fisioterapeuta ou médico.',
    isSingleSession: true,
    workouts: [
      {
        name: 'McGill Big 3',
        assignedDaysOfWeek: [],
        exercises: [
          { name: 'Curl-Up Modificado (McGill)', targetSets: 3, repHint: '5-3-1 · 10s' },
          { name: 'Prancha Lateral (Side Bridge)', targetSets: 3, repHint: '5-3-1 · 10s' },
          { name: 'Perdigueiro (Bird-Dog)', targetSets: 3, repHint: '5-3-1 · 10s' },
        ],
      },
    ],
  },
  {
    id: 'prehab-ombro-joelho',
    title: 'Prehab · Ombro & Joelho',
    subtitle: 'Mobilidade articular e controle escapular/patelar',
    category: 'rehab',
    difficulty: 'Iniciante',
    frequencyLabel: '2 Sessões',
    recommendedMode: 'cyclic',
    priorities: ['Prehab', 'Iniciante'],
    bannerUrl: '/banners/prehab-mobility.svg',
    philosophy:
      'Sessões curtas preventivas para melhorar rotação torácica, controle escapular, dorsiflexão de tornozelo e resistência do tendão patelar.',
    warning:
      'Rotina preventiva e educativa — interrompa qualquer movimento que gere dor articular aguda e busque avaliação profissional.',
    workouts: [
      {
        name: 'Prehab · Ombro',
        assignedDaysOfWeek: [2],
        exercises: [
          { name: 'Rotação Torácica (Open Book)', targetSets: 2, repHint: '8–10/lado' },
          { name: 'Elevação Y-T-W-L em Pronação', targetSets: 3, repHint: '8–10' },
          { name: 'Face Pull na Polia', targetSets: 3, repHint: '12–15', weightUnit: 'plates' },
        ],
      },
      {
        name: 'Prehab · Joelho',
        assignedDaysOfWeek: [5],
        exercises: [
          { name: 'Mobilidade de Tornozelo na Parede', targetSets: 2, repHint: '10–12/lado' },
          { name: 'Extensão Terminal de Joelho (TKE Elástico)', targetSets: 3, repHint: '12–15/lado' },
          { name: 'Agachamento Goblet Excêntrico (4s)', targetSets: 3, repHint: '8–10' },
        ],
      },
    ],
  },
];
