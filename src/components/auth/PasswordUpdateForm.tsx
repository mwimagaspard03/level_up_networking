'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import PasswordInput from './PasswordInput';
import PasswordStrength from './PasswordStrength';

type PasswordUpdateFlow = 'account' | 'recovery' | 'invitation';
type PasswordUpdateFormProps = { flow: PasswordUpdateFlow };

type FieldErrors = {
  password?: string;
  confirmation?: string;
};

const MIN_LENGTH = 12;

const fieldIds: Record<keyof FieldErrors, string> = {
  password: 'new-password',
  confirmation: 'password-confirmation',
};

export default function PasswordUpdateForm({ flow }: PasswordUpdateFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  function clearError(field: keyof FieldErrors) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setSuccess(false);

    const nextErrors: FieldErrors = {};
    if (password.length < MIN_LENGTH) {
      nextErrors.password = `Choisis un mot de passe d’au moins ${MIN_LENGTH} caractères.`;
    }
    if (!confirmation) {
      nextErrors.confirmation = 'Confirme ton mot de passe.';
    } else if (password !== confirmation) {
      nextErrors.confirmation = 'Les deux mots de passe ne correspondent pas.';
    }

    setErrors(nextErrors);
    const firstInvalid = (Object.keys(nextErrors) as Array<keyof FieldErrors>)[0];
    if (firstInvalid) {
      document.getElementById(fieldIds[firstInvalid])?.focus();
      return;
    }

    setPending(true);
    try {
      const response = await fetch('/api/auth/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, flow }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        setMessage(result.message ?? 'Le mot de passe n’a pas pu être mis à jour.');
        return;
      }
      setSuccess(true);
      setMessage('Mot de passe enregistré. Redirection vers votre espace…');
      router.push('/dashboard');
    } catch {
      setMessage('Le service est temporairement indisponible. Réessayez plus tard.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="nl-form" onSubmit={handleSubmit} noValidate>
      <PasswordInput
        id="new-password"
        name="password"
        label="Nouveau mot de passe"
        autoComplete="new-password"
        minLength={MIN_LENGTH}
        value={password}
        onChange={(value) => {
          setPassword(value);
          clearError('password');
          clearError('confirmation');
        }}
        disabled={pending}
        hint={`${MIN_LENGTH} caractères minimum.`}
        hintId="new-password-hint"
        error={errors.password}
        errorId="new-password-error"
        toggleLabel="Afficher le nouveau mot de passe"
      />

      {password ? (
        <PasswordStrength password={password} minLength={MIN_LENGTH} id="new-password-strength" />
      ) : null}

      <PasswordInput
        id="password-confirmation"
        name="password-confirmation"
        label="Confirmer le mot de passe"
        autoComplete="new-password"
        minLength={MIN_LENGTH}
        value={confirmation}
        onChange={(value) => {
          setConfirmation(value);
          clearError('confirmation');
        }}
        disabled={pending}
        error={errors.confirmation}
        errorId="password-confirmation-error"
        toggleLabel="Afficher la confirmation"
      />

      {message ? (
        <p
          className={`nl-message ${success ? 'nl-message--success' : 'nl-message--error'}`}
          id="password-feedback"
          role={success ? 'status' : 'alert'}
        >
          {message}
        </p>
      ) : null}

      <button
        className="nl-btn nl-btn--primary nl-btn--lg nl-form__submit"
        type="submit"
        disabled={pending}
      >
        {pending
          ? 'Enregistrement…'
          : flow === 'invitation'
            ? 'Activer mon compte'
            : flow === 'recovery'
              ? 'Réinitialiser le mot de passe'
              : 'Enregistrer le nouveau mot de passe'}
      </button>
    </form>
  );
}
