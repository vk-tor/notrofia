export function normalizeText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Retorna a data local no formato ISO YYYY-MM-DD (evita bugs de fuso horário UTC à noite no Brasil).
 */
export function formatLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const MONTHS_SHORT_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function formatHeaderDatePT(date: Date = new Date()): string {
  return `${WEEKDAYS_PT[date.getDay()]}, ${date.getDate()}`;
}

export function formatShortDatePT(iso: string): string {
  const d = parseLocalDateISO(iso);
  return `${d.getDate()} ${MONTHS_SHORT_PT[d.getMonth()]}`;
}

export function formatFullDatePT(iso: string): string {
  const d = parseLocalDateISO(iso);
  return `${WEEKDAYS_PT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT_PT[d.getMonth()]}`;
}

export const MUSCLE_PT_LABELS: Record<string, string> = {
  chest: 'Peitoral',
  shoulders: 'Ombros',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  lats: 'Dorsais',
  'middle back': 'Costas',
  'lower back': 'Lombar',
  traps: 'Trapézio',
  quadriceps: 'Quadríceps',
  hamstrings: 'Posterior',
  glutes: 'Glúteos',
  calves: 'Panturrilha',
  abdominals: 'Abdômen',
  forearms: 'Antebraço',
  abductors: 'Abdutores',
  adductors: 'Adutores',
  neck: 'Pescoço',
};

export function translateMuscle(m: string): string {
  return MUSCLE_PT_LABELS[m.toLowerCase()] || m;
}

export function computeEffectiveWeightKg(
  weightValue: number,
  unit: 'kg' | 'plates' = 'kg',
  extraWeightKg = 0,
  kgPerPlate = 5
): number {
  const base = unit === 'plates' ? weightValue * kgPerPlate : weightValue;
  return +(base + (extraWeightKg || 0)).toFixed(2);
}

export function computeEpley1RM(effectiveKg: number, reps: number): number {
  if (effectiveKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return +effectiveKg.toFixed(1);
  return +(effectiveKg * (1 + reps / 30)).toFixed(1);
}
