'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, GraduationCap } from 'lucide-react';

type EnrollButtonProps = {
  courseId: string;
  label?: string;
};

export default function EnrollButton({
  courseId,
  label = 'S’inscrire gratuitement',
}: EnrollButtonProps) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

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
      setMessage('Inscription confirmée. Les leçons sont accessibles.');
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
    <div className="nl-quiz">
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
      {message ? (
        <p
          className={`nl-notice${error ? ' nl-notice--error' : ' nl-notice--success'}`}
          role="status"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
