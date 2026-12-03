'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  RotateCcw,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import type { AssessmentQuestion } from '@/src/lib/assessments/validation';

type QuizResult = {
  attempt_id: string;
  score: number;
  correct: number;
  total: number;
  xp_awarded: number;
  xp: number;
  level: number;
  streak: number;
  feedback: Array<{
    id: string;
    correct: boolean;
    expected?: string | null;
    explanation?: string | null;
  }>;
};

type Attempt = {
  id: string;
  score: number | null;
  submitted_at: string;
};

type QuizRunnerProps = {
  assessment: {
    id: string;
    title: string;
    instructions: string;
    questions: AssessmentQuestion[];
  };
  courseSlug: string;
};

export default function QuizRunner({ assessment, courseSlug }: QuizRunnerProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(
          `/api/student/assessments/attempts?assessment_id=${assessment.id}`,
        );
        if (!response.ok) return;
        const data = (await response.json()) as { attempts?: Attempt[] };
        if (active) setAttempts((data.attempts ?? []).slice(0, 5));
      } catch {
        /* historique facultatif */
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [assessment.id]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/student/assessments/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          assessment_id: assessment.id,
          answers,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as
        | QuizResult
        | { error?: string };

      if (!response.ok) {
        setError(
          'error' in data && data.error
            ? data.error
            : 'Le quiz n’a pas pu être corrigé.',
        );
        return;
      }

      setResult(data as QuizResult);
      setAnswers({});
      setAttempts((current) => [
        {
          id: (data as QuizResult).attempt_id,
          score: (data as QuizResult).score,
          submitted_at: new Date().toISOString(),
        },
        ...current,
      ].slice(0, 5));
      router.refresh();
    } catch {
      setError('Le service est temporairement indisponible. Réessaie plus tard.');
    } finally {
      setBusy(false);
    }
  }

  const questionIndex = new Map(
    assessment.questions.map((question, index) => [question.id, index + 1]),
  );

  return (
    <div className="nl-quiz">
      {result ? (
        <div
          className={`nl-result${result.score < 60 ? ' nl-result--low' : ''}`}
          role="status"
        >
          <div className="nl-result__score">
            <b>{Math.round(result.score)}</b>
            <span>/ 100 · {result.correct}/{result.total} bonnes réponses</span>
          </div>

          <h3>
            {result.score >= 100
              ? 'Sans faute, bravo !'
              : result.score >= 60
                ? 'Quiz validé'
                : 'Presque ! Encore un effort'}
          </h3>

          <p>
            {result.score >= 60
              ? 'Tu maîtrises les bases de ce module. Continue sur le parcours suivant.'
              : 'Relis les leçons du parcours puis retente le quiz : chaque tentative te fait progresser.'}
          </p>

          {result.xp_awarded > 0 ? (
            <span className="nl-result__xp">
              <Zap size={14} aria-hidden="true" />
              +{result.xp_awarded} XP gagnés
            </span>
          ) : null}

          <ul className="nl-result__feedback">
            {result.feedback.map((item) => {
              const question = assessment.questions.find(
                (candidate) => candidate.id === item.id,
              );
              const answerLabel =
                question?.type === 'single_choice' && item.expected
                  ? question.options?.find(
                      (option) => option.id === item.expected,
                    )?.text ?? ''
                  : item.expected ?? '';

              return (
                <li key={item.id} data-correct={item.correct}>
                  <span className="nl-result__line">
                    {item.correct ? (
                      <CheckCircle2 size={14} aria-hidden="true" />
                    ) : (
                      <XCircle size={14} aria-hidden="true" />
                    )}
                    Question {questionIndex.get(item.id) ?? '?'} —{' '}
                    {item.correct ? 'bonne réponse' : 'à revoir'}
                  </span>
                  {!item.correct && answerLabel ? (
                    <span className="nl-result__answer">
                      Bonne réponse : <b>{answerLabel}</b>
                    </span>
                  ) : null}
                  {item.explanation ? (
                    <span className="nl-result__explanation">
                      {item.explanation}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <div className="nl-quiz__footer">
            <button
              type="button"
              className="nl-btn nl-btn--primary nl-btn--sm"
              onClick={() => setResult(null)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Recommencer
            </button>
            <Link
              className="nl-btn nl-btn--ghost nl-btn--sm"
              href={`/courses/${courseSlug}`}
            >
              Retour au parcours
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="nl-quiz">
            {assessment.instructions ? (
              <p className="nl-notice">
                <Sparkles size={15} aria-hidden="true" />
                {assessment.instructions}
              </p>
            ) : null}

            {assessment.questions.map((question, index) => (
              <fieldset className="nl-quiz__question" key={question.id}>
                <legend>
                  <span className="nl-quiz__num" aria-hidden="true">
                    {index + 1}
                  </span>
                  {question.prompt}
                </legend>

                {question.type === 'single_choice' ? (
                  <div className="nl-quiz__options">
                    {(question.options ?? []).map((option) => (
                      <label className="nl-quiz__option" key={option.id}>
                        <input
                          type="radio"
                          name={`${assessment.id}-${question.id}`}
                          value={option.id}
                          required
                          checked={answers[question.id] === option.id}
                          onChange={() =>
                            setAnswers((current) => ({
                              ...current,
                              [question.id]: option.id,
                            }))
                          }
                        />
                        {option.text}
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    className="nl-quiz__input"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Ta réponse…"
                    aria-label={question.prompt}
                    value={answers[question.id] ?? ''}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: event.target.value,
                      }))
                    }
                  />
                )}
              </fieldset>
            ))}

            {error ? (
              <p className="nl-notice nl-notice--error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="nl-quiz__footer">
              <button
                className="nl-btn nl-btn--primary"
                type="submit"
                disabled={busy}
              >
                {busy ? 'Correction…' : 'Valider mes réponses'}
              </button>
              <small>
                Correction immédiate · 20 XP à partir de 60 %, 35 XP pour un sans-faute.
              </small>
            </div>
          </div>
        </form>
      )}

      {attempts.length > 0 ? (
        <div className="nl-attempts">
          <span className="nl-eyebrow" style={{ letterSpacing: '0.08em' }}>
            Tes tentatives
          </span>
          {attempts.map((attempt) => (
            <div className="nl-attempts__row" key={attempt.id}>
              <span>
                {new Date(attempt.submitted_at).toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <b>
                {attempt.score === null
                  ? 'En attente'
                  : `${Math.round(attempt.score)}/100`}
              </b>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
