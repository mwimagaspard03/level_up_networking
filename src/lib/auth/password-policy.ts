export type PasswordCheckId = 'length' | 'variety' | 'digit' | 'symbol';

export type PasswordCheck = {
  id: PasswordCheckId;
  label: string;
  met: boolean;
};

export type PasswordStrengthTone = 'weak' | 'medium' | 'strong';

/**
 * Critères affichés sous un champ de mot de passe.
 * Seule la longueur est bloquante côté API ; les autres critères renforcent
 * le mot de passe sans empêcher l'inscription.
 */
export function passwordChecks(password: string, minLength = 8): PasswordCheck[] {
  return [
    {
      id: 'length',
      label: `${minLength} caractères minimum`,
      met: password.length >= minLength,
    },
    {
      id: 'variety',
      label: 'Une majuscule et une minuscule',
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    {
      id: 'digit',
      label: 'Au moins un chiffre',
      met: /\d/.test(password),
    },
    {
      id: 'symbol',
      label: 'Au moins un symbole',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

export function passwordScore(checks: readonly PasswordCheck[]): number {
  return checks.filter((check) => check.met).length;
}

export function passwordStrengthLabel(
  checks: readonly PasswordCheck[],
): 'Trop court' | 'Faible' | 'Moyen' | 'Bon' {
  const longEnough = checks.find((check) => check.id === 'length')?.met === true;
  if (!longEnough) return 'Trop court';

  const score = passwordScore(checks);
  if (score <= 2) return 'Faible';
  if (score === 3) return 'Moyen';
  return 'Bon';
}

export function passwordStrengthTone(
  checks: readonly PasswordCheck[],
): PasswordStrengthTone {
  const longEnough = checks.find((check) => check.id === 'length')?.met === true;
  const score = passwordScore(checks);
  if (!longEnough || score <= 2) return 'weak';
  if (score === 3) return 'medium';
  return 'strong';
}
