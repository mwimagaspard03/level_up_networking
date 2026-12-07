'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, Zap } from 'lucide-react';

type LessonCompleteButtonProps = {
  lessonId: string;
  completed: boolean;
  nextHref?: string;
  nextTitle?: string;
  courseHref?: string;
};

export default function LessonCompleteButton({
  lessonId,
  completed,
  nextHref,
  nextTitle,
  courseHref,
}: LessonCompleteButtonProps) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function update(target: boolean) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/student/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lesson_id: lessonId, completed: target }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Progression non enregistrée.');
      }
      setDone(target);
      setMessage(
        target
          ? 'Leçon terminée. Progression enregistrée.'
          : 'Leçon marquée à revoir.',
      );
      // Met à jour le sommaire, le compteur du parcours et la barre latérale.
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Erreur de progression.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nl-lesson-end" aria-labelledby="lesson-end-title">
      <div className="nl-lesson-end__copy">
        <span className="nl-eyebrow">Fin de leçon</span>
        <h2 id="lesson-end-title">
          {done ? 'Leçon terminée' : 'Leçon lue ?'}
        </h2>
        <p>
          {done
            ? 'Ta progression est à jour. Tu peux passer à la suite ou marquer la leçon à revoir.'
            : 'Marque cette leçon comme terminée pour la compter dans ton parcours.'}
        </p>
        {nextTitle ? (
          <p className="nl-lesson-end__next">
            Ensuite : <b>{nextTitle}</b>
          </p>
        ) : null}
      </div>

      <div className="nl-lesson-end__actions">
        {done ? (
          <>
            <span className="nl-lesson-end__done">
              <Check size={15} aria-hidden="true" />
              Terminée
            </span>
            <button
              className="nl-btn nl-btn--ghost nl-btn--sm"
              type="button"
              disabled={busy}
              onClick={() => void update(false)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Marquer à revoir
            </button>
          </>
        ) : (
          <button
            className="nl-btn nl-btn--primary"
            type="button"
            disabled={busy}
            onClick={() => void update(true)}
          >
            <Zap size={16} aria-hidden="true" />
            {busy ? 'Enregistrement…' : 'Marquer comme terminée'}
          </button>
        )}

        {nextHref ? (
          <Link
            className={`nl-btn nl-btn--sm ${done ? 'nl-btn--primary' : 'nl-btn--ghost'}`}
            href={nextHref}
          >
            Leçon suivante
            {nextTitle ? <span className="nl-sr-only"> : {nextTitle}</span> : null}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : courseHref ? (
          <Link
            className={`nl-btn nl-btn--sm ${done ? 'nl-btn--primary' : 'nl-btn--ghost'}`}
            href={courseHref}
          >
            Terminer le parcours
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      {message ? (
        <p className="nl-notice nl-notice--success" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
