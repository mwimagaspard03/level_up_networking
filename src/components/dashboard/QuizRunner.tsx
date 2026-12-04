'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Timer,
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
  /** Durée d'un examen chronométré. Absent ou nul : quiz classique sans chrono. */
  timeLimitSeconds?: number | null;
  kind?: 'quiz' | 'exam';
};

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function QuizRunner({
  assessment,
  courseSlug,
  timeLimitSeconds = null,
  kind = 'quiz',
}: QuizRunnerProps) {
  const router = useRouter();
  const timed = Boolean(timeLimitSeconds && timeLimitSeconds > 0);
  const passingScore = kind === 'exam' ? 82 : 60;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(!timed);
  const [remaining, setRemaining] = useState(timeLimitSeconds ?? 0);
  const [timedOut, setTimedOut] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const submittingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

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

  const submitAnswers = useCallback(
    async (payload: Record<string, string>) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setBusy(true);
      setError('');

      try {
        const response = await fetch('/api/student/assessments/submit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            assessment_id: assessment.id,
            answers: payload,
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
        submittingRef.current = false;
        setBusy(false);
      }
    },
    [assessment.id, router],
  );

  useEffect(() => {
    if (!timed || !started || result) return;

    const deadline = Date.now() + (timeLimitSeconds ?? 0) * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setTimedOut(true);
        void submitAnswers(answersRef.current);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timed, started, result, timeLimitSeconds, submitAnswers]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitAnswers(answers);
  }

  const questionIndex = new Map(
    assessment.questions.map((question, index) => [question.id, index + 1]),
  );
  const answeredCount = Object.keys(answers).length;
  const showStart = timed && !started && !result;
  const passed = result ? result.score >= passingScore : false;

  return (
    <div className="nl-quiz">
      {result ? (
        <div
          className={`nl-result${result.score < passingScore ? ' nl-result--low' : ''}`}
          role="status"
        >
          <div className="nl-result__score">
            <b>{Math.round(result.score)}</b>
            <span>/ 100 · {result.correct}/{result.total} bonnes réponses</span>
          </div>

          <h3>
            {kind === 'exam'
              ? passed
                ? 'Examen réussi'
                : result.score >= 70
                  ? 'Proche du seuil'
                  : 'Seuil non atteint'
              : result.score >= 100
                ? 'Sans faute, bravo !'
                : result.score >= 60
                  ? 'Quiz validé'
                  : 'Presque ! Encore un effort'}
          </h3>

          <p>
            {kind === 'exam'
              ? passed
                ? `Score au-dessus du seuil de ${passingScore}/100. Les questions ratées indiquent les domaines à revoir avant le jour J.`
                : `Le seuil de réussite est ${passingScore}/100. Lis les explications ci-dessous, révise les domaines faibles, puis retente l’examen.`
              : result.score >= 60
                ? 'Tu maîtrises les bases de ce module. Continue sur le parcours suivant.'
                : 'Relis les leçons du parcours puis retente le quiz : chaque tentative te fait progresser.'}
          </p>

          {timedOut ? (
            <p className="nl-notice nl-notice--error" role="alert">
              Temps écoulé : copie remise automatiquement. Les questions sans
              réponse comptent fausses.
            </p>
          ) : null}

          {result.xp_awarded > 0 ? (
            <span className="nl-result__xp">
              <Zap size={14} aria-hidden="true" />
              +{result.xp_awarded} XP gagnés
            </span>
          ) : null}

          <ul className="nl-result__feedback">
            {result.feedback.map((item, feedbackIndex) => {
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
                <li
                  key={item.id}
                  data-correct={item.correct}
                  style={{ '--nl-i': feedbackIndex } as CSSProperties}
                >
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
              onClick={() => {
                setResult(null);
                setTimedOut(false);
                setStarted(!timed);
              }}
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
      ) : showStart ? (
        <div className="nl-notice nl-reveal" style={{ display: 'block' }}>
          <p
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              margin: '0 0 0.6rem',
              fontWeight: 600,
            }}
          >
            <Timer size={15} aria-hidden="true" />
            Examen chronométré · {formatClock(timeLimitSeconds ?? 0)}
          </p>
          <p style={{ margin: '0 0 0.6rem' }}>
            {assessment.questions.length} questions, seuil de réussite{' '}
            {passingScore}/100. Le chrono démarre au clic. Les questions sans
            réponse comptent fausses.
          </p>
          <p style={{ margin: '0 0 0.9rem', opacity: 0.85 }}>
            Prépare une feuille et un crayon. Ne consulte aucun cours pendant
            l’épreuve : le score doit refléter ton niveau réel.
          </p>
          <button
            type="button"
            className="nl-btn nl-btn--primary"
            onClick={() => {
              setRemaining(timeLimitSeconds ?? 0);
              setStarted(true);
            }}
          >
            <Timer size={15} aria-hidden="true" />
            Commencer l’examen
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="nl-quiz">
            {timed ? (
              <div
                role="timer"
                aria-label="Temps restant"
                style={{
                  position: 'sticky',
                  top: '0.5rem',
                  zIndex: 5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  margin: '0 0 1rem',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '0.6rem',
                  border: '1px solid rgba(0,0,0,0.12)',
                  background: '#fff',
                  color: remaining <= 300 ? '#c0392b' : 'inherit',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <span
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Timer size={16} aria-hidden="true" />
                  <b>{formatClock(remaining)}</b>
                  <span style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                    temps restant
                  </span>
                </span>
                <span style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                  {answeredCount}/{assessment.questions.length} répondues
                </span>
              </div>
            ) : null}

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
                          required={kind !== 'exam'}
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
                    required={kind !== 'exam'}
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
                {busy
                  ? 'Correction…'
                  : kind === 'exam'
                    ? 'Remettre ma copie'
                    : 'Valider mes réponses'}
              </button>
              <small>
                {kind === 'exam'
                  ? `Correction immédiate · seuil de réussite ${passingScore}/100.`
                  : 'Correction immédiate · 20 XP à partir de 60 %, 35 XP pour un sans-faute.'}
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
