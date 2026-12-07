'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { safeInternalPath } from '@/src/lib/auth/redirect';
import PasswordInput from './PasswordInput';

type LoginFormProps = { callbackError?: boolean };

export default function LoginForm({ callbackError = false }: LoginFormProps) {
  const [message, setMessage] = useState(
    callbackError ? 'Ce lien de connexion n’est plus valide. Demandez-en un nouveau.' : '',
  );
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setMessage(result.message ?? 'Connexion impossible. Vérifiez vos identifiants.');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const next = safeInternalPath(params.get('next'));
      window.location.assign(next);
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
          <label className="nl-label" htmlFor="login-email">
            Adresse e-mail
          </label>
          <input
            className="nl-input"
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="vous@exemple.fr"
            required
            maxLength={254}
            disabled={pending}
            onChange={() => {
              if (message) setMessage('');
            }}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? 'login-feedback' : undefined}
          />
        </div>

        <PasswordInput
          id="login-password"
          name="password"
          label="Mot de passe"
          autoComplete="current-password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (message) setMessage('');
          }}
          disabled={pending}
          invalid={Boolean(message)}
          describedBy={message ? 'login-feedback' : undefined}
          toggleLabel="Afficher le mot de passe"
        />

        {message ? (
          <p
            className="nl-message nl-message--error"
            id="login-feedback"
            role="alert"
          >
            {message}
          </p>
        ) : null}

        <button
          className="nl-btn nl-btn--primary nl-btn--lg nl-form__submit"
          type="submit"
          disabled={pending}
        >
          {pending ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>

      <div className="nl-auth__links">
        <Link href="/forgot-password">Mot de passe oublié ?</Link>
        <span>
          Pas encore de compte ? <Link href="/signup">S’inscrire</Link>
        </span>
      </div>
    </>
  );
}
