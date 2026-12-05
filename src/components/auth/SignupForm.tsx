'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

type ApiResponse = {
  message?: string;
  ok?: boolean;
  needsConfirmation?: boolean;
};

export default function SignupForm() {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setSuccess(false);

    const form = new FormData(event.currentTarget);
    const displayName = String(form.get('displayName') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const confirmation = String(form.get('confirmation') ?? '');

    if (displayName.length < 1) {
      setMessage('Indiquez un nom ou un pseudo.');
      return;
    }
    if (password.length < 8) {
      setMessage('Choisissez un mot de passe d’au moins 8 caractères.');
      return;
    }
    if (password !== confirmation) {
      setMessage('Les deux mots de passe ne correspondent pas.');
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
        event.currentTarget.reset();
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
      <form className="nl-form" onSubmit={handleSubmit}>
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
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? 'signup-feedback' : undefined}
          />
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
            placeholder="mupilagaspard1@gmail.com"
            required
            maxLength={254}
            disabled={pending}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? 'signup-feedback' : undefined}
          />
        </div>

        <div className="nl-field">
          <label className="nl-label" htmlFor="signup-password">
            Mot de passe
          </label>
          <input
            className="nl-input"
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            disabled={pending}
            aria-invalid={message ? true : undefined}
            aria-describedby={
              message ? 'signup-feedback signup-password-hint' : 'signup-password-hint'
            }
          />
          <span className="nl-hint" id="signup-password-hint">
            8 caractères minimum.
          </span>
        </div>

        <div className="nl-field">
          <label className="nl-label" htmlFor="signup-confirmation">
            Confirmer le mot de passe
          </label>
          <input
            className="nl-input"
            id="signup-confirmation"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            disabled={pending}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? 'signup-feedback' : undefined}
          />
        </div>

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
      </form>

      <div className="nl-auth__links">
        <span>Déjà un compte ?</span>
        <Link href="/login">Se connecter</Link>
      </div>
    </>
  );
}
