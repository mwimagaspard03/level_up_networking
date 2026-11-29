/**
 * Modèle de progression partagé entre le serveur et le client.
 * Identique aux fonctions SQL app_private.level_for_xp / xp_for_level.
 */

export const XP_PER_LESSON = 10;
export const XP_PERFECT_QUIZ = 35;
export const XP_PASSED_QUIZ = 20;

export function levelForXp(xp: number): number {
  const safe = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * safe) / 100)) / 2));
}

/** XP total nécessaire pour atteindre le début d'un niveau. */
export function xpForLevel(level: number): number {
  const safe = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return (100 * safe * (safe - 1)) / 2;
}

export type LevelProgress = {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpForNext: number;
  percent: number;
  nextLevel: number;
};

export function getLevelProgress(xp: number): LevelProgress {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const level = levelForXp(safeXp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpForNext = nextLevelXp - currentLevelXp;
  const xpIntoLevel = safeXp - currentLevelXp;

  return {
    xp: safeXp,
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpForNext,
    percent: Math.min(100, Math.round((xpIntoLevel / xpForNext) * 100)),
    nextLevel: level + 1,
  };
}

export const LEVEL_TITLES = [
  'Novice',
  'Apprenti',
  'Technicien',
  'Administrateur',
  'Ingénieur',
  'Architecte',
  'Expert',
  'Maître réseau',
] as const;

export function levelTitle(level: number): string {
  const index = Math.min(LEVEL_TITLES.length - 1, Math.max(0, level - 1));
  return LEVEL_TITLES[index];
}
