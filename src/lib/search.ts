/**
 * Normalisation commune à la recherche : minuscules, accents retirés,
 * apostrophes et espaces ramenés à une forme unique.
 */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Vrai si le texte contient l'aiguille, accents et casse ignorés. */
export function matchesQuery(
  needle: string,
  text: string | null | undefined,
): boolean {
  const query = normalizeForSearch(needle);
  if (!query) return true;
  if (!text) return false;
  return normalizeForSearch(text).includes(query);
}

/**
 * Pertinence d'un résultat : 3 = le titre commence par la requête,
 * 2 = le titre contient la requête, 1 = un autre champ contient la requête,
 * 0 = aucun résultat.
 */
export function searchRank(
  needle: string,
  title: string,
  context: Array<string | null | undefined> = [],
): number {
  const query = normalizeForSearch(needle);
  if (!query) return 1;

  const normalizedTitle = normalizeForSearch(title);
  if (normalizedTitle.startsWith(query)) return 3;
  if (normalizedTitle.includes(query)) return 2;

  return context.some((value) => matchesQuery(query, value)) ? 1 : 0;
}
