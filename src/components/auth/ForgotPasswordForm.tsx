'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';

type MessageTone = 'info' | 'error' | 'success';

export default function ForgotPasswordForm() {
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<MessageTone>('info');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    setTone('info');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setTone('error');
        setMessage(
          result.message ??
            'La demande ne peut pas être traitée pour le moment. Réessayez plus tard.',
        );
        return;
      }

      setTone('success');
      setMessage(
        result.message ??
          'Si un compte correspond à cette adresse et si l’envoi est disponible, des instructions seront transmises.',
      );
    } catch {
      setTone('error');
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
            placeholder="vous@exemple.fr"
            required
            maxLength={254}
            disabled={pending}
            onChange={() => {
              if (tone === 'error') {
                setMessage('');
                setTone('info');
              }
            }}
            aria-invalid={tone === 'error' ? true : undefined}
            aria-describedby={message ? 'recovery-feedback' : undefined}
          />
        </div>

        {message ? (
          <p
            className={`nl-message nl-message--${tone}`}
            id="recovery-feedback"
            role={tone === 'error' ? 'alert' : 'status'}
          >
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
