/** Seuil de réussite d'un quiz de parcours, sans chrono. */
export const QUIZ_PASSING_SCORE = 60;

/** Seuil de réussite d'un examen blanc chronométré. */
export const EXAM_PASSING_SCORE = 82;

/**
 * Le seuil dépend du format : un quiz de parcours se valide à 60/100,
 * un examen blanc chronométré à 82/100.
 */
export function passingScoreFor(timeLimitSeconds: number): number {
  return timeLimitSeconds > 0 ? EXAM_PASSING_SCORE : QUIZ_PASSING_SCORE;
}
