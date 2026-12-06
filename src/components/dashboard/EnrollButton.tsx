'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, GraduationCap, Play } from 'lucide-react';

type EnrollButtonProps = {
  courseId: string;
  label?: string;
  /** Destination proposée dès l'inscription confirmée. */
  continueHref?: string;
  continueLabel?: string;
};

export default function EnrollButton({
  courseId,
  label = 'S’inscrire gratuitement',
  continueHref,
  continueLabel = 'Commencer le parcours',
}: EnrollButtonProps) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  async function enroll() {
    setBusy(true);
    setMessage('');
    setError(false);
    try {
      const response = await fetch('/api/student/enrollments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ course_id: courseId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Inscription impossible.');
      setEnrolled(true);
      setMessage('Inscription confirmée. Toutes les leçons sont accessibles.');
      router.refresh();
    } catch (caught) {
      setError(true);
      setMessage(
        caught instanceof Error ? caught.message : 'Inscription impossible.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="nl-enroll">
      {enrolled && continueHref ? (
        <Link className="nl-btn nl-btn--primary nl-btn--lg" href={continueHref}>
          <Play size={16} aria-hidden="true" />
          {continueLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <button
          className="nl-btn nl-btn--primary nl-btn--lg"
          type="button"
          disabled={busy}
          onClick={() => void enroll()}
        >
          <GraduationCap size={17} aria-hidden="true" />
          {busy ? 'Inscription…' : label}
          {!busy ? <ArrowRight size={16} aria-hidden="true" /> : null}
        </button>
      )}
      {message ? (
        <p
          className={`nl-notice${error ? ' nl-notice--error' : ' nl-notice--success'}`}
          role={error ? 'alert' : 'status'}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
