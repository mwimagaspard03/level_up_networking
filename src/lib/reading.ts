// Estimation de lecture : 200 mots par minute, plancher à 1 minute.
export function readingMinutes(content: string | null | undefined): number {
  const words = (content ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// « 1 h 45 » ou « 42 min », pour les totaux d'un cours.
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}
