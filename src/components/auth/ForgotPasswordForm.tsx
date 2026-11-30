'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';

export default function ForgotPasswordForm() {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(
        result.message ??
          'Si un compte correspond à cette adresse et si l’envoi est disponible, des instructions seront transmises.',
      );
      if (!response.ok) {
        setMessage('La demande ne peut pas être traitée pour le moment. Réessayez plus tard.');
      }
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
          <label className="nl-label" htmlFor="recovery-email">
            Adresse e-mail
          </label>
          <input
            className="nl-input"
            id="recovery-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="mupilagaspard1@gmail.com"
            required
            maxLength={254}
            disabled={pending}
          />
        </div>

        {message ? (
          <p className="nl-message nl-message--info" role="status">
            {message}
          </p>
        ) : null}

        <button
          className="nl-btn nl-btn--primary nl-btn--lg nl-form__submit"
          type="submit"
          disabled={pending}
        >
          {pending ? 'Envoi…' : 'Demander les instructions'}
        </button>
      </form>

      <div className="nl-auth__links">
        <Link href="/login">Retour à la connexion</Link>
        <span>
          Pas de compte ? <Link href="/signup">S’inscrire</Link>
        </span>
      </div>
    </>
  );
}
