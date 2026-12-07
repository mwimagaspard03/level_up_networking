'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import PasswordInput from './PasswordInput';
import PasswordStrength from './PasswordStrength';

type ApiResponse = {
  message?: string;
  ok?: boolean;
  needsConfirmation?: boolean;
};

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmation?: string;
};

const fieldIds: Record<keyof FieldErrors, string> = {
  name: 'signup-name',
  email: 'signup-email',
  password: 'signup-password',
  confirmation: 'signup-confirmation',
};

export default function SignupForm() {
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
    const formElement = event.currentTarget;
    setMessage('');
    setSuccess(false);

    const form = new FormData(formElement);
    const displayName = String(form.get('displayName') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();

    const nextErrors: FieldErrors = {};
    if (!displayName) {
      nextErrors.name = 'Indique ton nom ou pseudo.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Indique une adresse e-mail valide.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Choisis un mot de passe d’au moins 8 caractères.';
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
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName, email, password }),
      });
      const result = (await response.json()) as ApiResponse;

      if (!response.ok) {
        setMessage(result.message ?? 'Inscription impossible. Réessayez.');
        return;
      }

      if (result.needsConfirmation) {
        setSuccess(true);
        setMessage(
          'Compte créé ! Vérifie ta boîte mail et clique sur le lien de confirmation pour activer ton compte.',
        );
        formElement.reset();
        setPassword('');
        setConfirmation('');
        setErrors({});
        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setMessage('Le service est temporairement indisponible. Réessayez plus tard.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className="nl-form" onSubmit={handleSubmit} noValidate>
        <div className="nl-field">
          <label className="nl-label" htmlFor="signup-name">
            Nom ou pseudo
          </label>
          <input
            className="nl-input"
            id="signup-name"
            name="displayName"
            type="text"
            autoComplete="nickname"
            placeholder="Ex. Gaspard"
            required
            maxLength={80}
            disabled={pending}
            onChange={() => clearError('name')}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'signup-name-error' : undefined}
          />
          {errors.name ? (
            <span className="nl-field__error" id="signup-name-error">
              {errors.name}
            </span>
          ) : null}
        </div>

        <div className="nl-field">
          <label className="nl-label" htmlFor="signup-email">
            Adresse e-mail
          </label>
          <input
            className="nl-input"
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="vous@exemple.fr"
            required
            maxLength={254}
            disabled={pending}
            onChange={() => clearError('email')}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
          />
          {errors.email ? (
            <span className="nl-field__error" id="signup-email-error">
              {errors.email}
            </span>
          ) : null}
        </div>

        <PasswordInput
          id="signup-password"
          name="password"
          label="Mot de passe"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(value) => {
            setPassword(value);
            clearError('password');
            clearError('confirmation');
          }}
          disabled={pending}
          hint="8 caractères minimum. Utilise une phrase unique."
          hintId="signup-password-hint"
          error={errors.password}
          errorId="signup-password-error"
          toggleLabel="Afficher le mot de passe"
        />

        {password ? (
          <PasswordStrength password={password} minLength={8} id="signup-password-strength" />
        ) : null}

        <PasswordInput
          id="signup-confirmation"
          name="confirmation"
          label="Confirmer le mot de passe"
          autoComplete="new-password"
          minLength={8}
          value={confirmation}
          onChange={(value) => {
            setConfirmation(value);
            clearError('confirmation');
          }}
          disabled={pending}
          error={errors.confirmation}
          errorId="signup-confirmation-error"
          toggleLabel="Afficher la confirmation"
        />

        {message ? (
          <p
            className={`nl-message ${success ? 'nl-message--success' : 'nl-message--error'}`}
            id="signup-feedback"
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
          {pending ? 'Création…' : 'Créer mon compte'}
        </button>

        <p className="nl-auth__terms">
          En créant un compte, tu acceptes les{' '}
          <Link href="/mentions-legales">mentions légales</Link> et la{' '}
          <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </form>

      <div className="nl-auth__links">
        <span>Déjà un compte ?</span>
        <Link href="/login">Se connecter</Link>
      </div>
    </>
  );
}
