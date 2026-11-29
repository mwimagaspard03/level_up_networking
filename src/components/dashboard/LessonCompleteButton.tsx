'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Check, Zap } from 'lucide-react';

type LessonCompleteButtonProps = {
  lessonId: string;
  completed: boolean;
  nextHref?: string;
};

export default function LessonCompleteButton({
  lessonId,
  completed,
  nextHref,
}: LessonCompleteButtonProps) {
  const [done, setDone] = useState(completed);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function toggle() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/student/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lesson_id: lessonId, completed: !done }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Progression non enregistrée.');
      const nowDone = !done;
      setDone(nowDone);
      setMessage(nowDone ? 'Leçon terminée · +10 XP' : 'Leçon marquée à revoir.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Erreur de progression.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="nl-quiz" style={{ gap: '0.7rem' }}>
      <div className="nl-reader__actions" style={{ margin: 0, padding: 0, border: 0 }}>
        <button
          className={`nl-btn ${done ? 'nl-btn--ghost' : 'nl-btn--primary'}`}
          type="button"
          disabled={busy}
          aria-pressed={done}
          onClick={() => void toggle()}
        >
          {busy ? (
            'Enregistrement…'
          ) : done ? (
            <>
              <Check size={16} aria-hidden="true" />
              Leçon terminée
            </>
          ) : (
            <>
              <Zap size={16} aria-hidden="true" />
              Marquer comme terminée
            </>
          )}
        </button>

        {done && nextHref ? (
          <Link className="nl-btn nl-btn--primary" href={nextHref}>
            Leçon suivante
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      {message ? (
        <p className="nl-notice nl-notice--success" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
