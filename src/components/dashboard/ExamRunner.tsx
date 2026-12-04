'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  RotateCcw,
  Send,
  Timer,
  XCircle,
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

type ExamRunnerProps = {
  assessment: {
    id: string;
    title: string;
    instructions: string;
    questions: AssessmentQuestion[];
  };
  courseSlug: string;
  courseTitle: string;
  timeLimitSeconds: number;
  passingScore?: number;
};

type Screen = 'intro' | 'exam' | 'review' | 'result';

type StoredState = {
  deadline: number;
  answers: Record<string, string>;
  index: number;
};

const storageKey = (id: string) => `nl-exam-${id}`;

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function ExamRunner({
  assessment,
  courseSlug,
  courseTitle,
  timeLimitSeconds,
  passingScore = 82,
}: ExamRunnerProps) {
  const router = useRouter();
  const total = assessment.questions.length;
  // Un quiz de parcours peut ne pas avoir de limite de temps.
  const timed = timeLimitSeconds > 0;

  const [screen, setScreen] = useState<Screen>('intro');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(timeLimitSeconds);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [graded, setGraded] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [onlyMissed, setOnlyMissed] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const submittingRef = useRef(false);
  const deadlineRef = useRef<number>(0);
  const questionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Reprise après rechargement : la copie et l'échéance sont restaurées.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(assessment.id));
      if (!raw) return;
      const stored = JSON.parse(raw) as StoredState;
      if (!stored || typeof stored.deadline !== 'number') return;
      if (stored.deadline > 0 && stored.deadline <= Date.now()) {
        window.localStorage.removeItem(storageKey(assessment.id));
        return;
      }
      setAnswers(stored.answers ?? {});
      setIndex(
        Math.min(
          Math.max(0, stored.index ?? 0),
          assessment.questions.length - 1,
        ),
      );
      deadlineRef.current = stored.deadline;
      setScreen('exam');
    } catch {
      /* état local illisible : on repart de l'accueil */
    }
  }, [assessment.id, assessment.questions.length]);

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

  // Avertit avant de quitter une épreuve en cours.
  useEffect(() => {
    if (screen !== 'exam' && screen !== 'review') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [screen]);

  const start = useCallback(() => {
    const deadline = timed ? Date.now() + timeLimitSeconds * 1000 : 0;
    deadlineRef.current = deadline;
    setAnswers({});
    setFlagged(new Set());
    setIndex(0);
    setRemaining(timed ? timeLimitSeconds : 0);
    setTimedOut(false);
    setResult(null);
    setScreen('exam');
    try {
      window.localStorage.setItem(
        storageKey(assessment.id),
        JSON.stringify({ deadline, answers: {}, index: 0 }),
      );
    } catch {
      /* stockage local indisponible */
    }
  }, [assessment.id, timed, timeLimitSeconds]);

  const submitAnswers = useCallback(
    async (payload: Record<string, string>, automatic = false) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setBusy(true);
      setError('');
      if (automatic) setTimedOut(true);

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
              : 'La copie n’a pas pu être corrigée.',
          );
          return;
        }

        setGraded(payload);
        setResult(data as QuizResult);
        setScreen('result');
        setAnswers({});
        try {
          window.localStorage.removeItem(storageKey(assessment.id));
        } catch {
          /* stockage local indisponible */
        }
        setAttempts((current) =>
          [
            {
              id: (data as QuizResult).attempt_id,
              score: (data as QuizResult).score,
              submitted_at: new Date().toISOString(),
            },
            ...current,
          ].slice(0, 5),
        );
        router.refresh();
      } catch {
        setError(
          'Le service est temporairement indisponible. Réessaie dans quelques instants.',
        );
      } finally {
        submittingRef.current = false;
        setBusy(false);
      }
    },
    [assessment.id, router],
  );

  // Chrono : démarre au clic, continue pendant la revue, soumet à zéro.
  useEffect(() => {
    if (!timed) return;
    if (screen !== 'exam' && screen !== 'review') return;

    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil((deadlineRef.current - Date.now()) / 1000),
      );
      setRemaining(left);
      if (left === 0) {
        void submitAnswers(answersRef.current, true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [screen, submitAnswers, timed]);

  // Sauvegarde locale à chaque changement utile.
  useEffect(() => {
    if (screen !== 'exam') return;
    try {
      window.localStorage.setItem(
        storageKey(assessment.id),
        JSON.stringify({
          deadline: deadlineRef.current,
          answers,
          index,
        } satisfies StoredState),
      );
    } catch {
      /* stockage local indisponible */
    }
  }, [answers, index, screen, assessment.id]);

  // Navigation clavier entre les questions.
  useEffect(() => {
    if (screen !== 'exam') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      if (event.key === 'ArrowRight') {
        setIndex((current) => Math.min(current + 1, total - 1));
      } else if (event.key === 'ArrowLeft') {
        setIndex((current) => Math.max(current - 1, 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, total]);

  const answeredCount = Object.keys(answers).length;
  const current = assessment.questions[index];
  const questionIndex = useMemo(
    () => new Map(assessment.questions.map((q, i) => [q.id, i + 1])),
    [assessment.questions],
  );
  const missedIds = result
    ? result.feedback.filter((f) => !f.correct).map((f) => f.id)
    : [];
  const unansweredNumbers = assessment.questions
    .map((q, i) => (answers[q.id] ? null : i + 1))
    .filter((n): n is number => n !== null);
  const unansweredTotal = Math.max(0, total - Object.keys(graded).length);

  const optionLabel = (questionId: string, optionId?: string | null) => {
    if (!optionId) return '';
    const question = assessment.questions.find((q) => q.id === questionId);
    return (
      question?.options?.find((option) => option.id === optionId)?.text ??
      optionId
    );
  };

  function jumpTo(target: number) {
    setIndex(Math.min(Math.max(0, target), total - 1));
    setScreen('exam');
    questionRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function toggleFlag() {
    setFlagged((currentSet) => {
      const next = new Set(currentSet);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      return next;
    });
  }

  return (
    <div className="nl-exam">
      {screen === 'intro' ? (
        <section className="nl-exam__intro">
          <p className="nl-exam__eyebrow">
            {timed ? 'Examen blanc' : 'Quiz du parcours'} · {courseTitle}
          </p>
          <h1>{assessment.title}</h1>
          <p className="nl-exam__lede">{assessment.instructions}</p>

          <dl className="nl-exam__facts">
            <div>
              <dt>Questions</dt>
              <dd>{total}</dd>
            </div>
            <div>
              <dt>Durée</dt>
              <dd>{timed ? formatClock(timeLimitSeconds) : 'Illimitée'}</dd>
            </div>
            <div>
              <dt>Seuil</dt>
              <dd>{passingScore}/100</dd>
            </div>
            <div>
              <dt>Correction</dt>
              <dd>Immédiate</dd>
            </div>
          </dl>

          <ul className="nl-exam__rules">
            <li>
              {timed
                ? 'Le chrono démarre au clic et ne s’arrête pas pendant la revue.'
                : 'Pas de chrono : prends le temps de réfléchir et de revoir ta copie.'}
            </li>
            <li>Une seule réponse par question. Les questions vides comptent fausses.</li>
            <li>Tu peux marquer une question pour y revenir avant de remettre.</li>
            <li>La copie est conservée si tu recharges la page.</li>
          </ul>

          <div className="nl-exam__intro-actions">
            <button type="button" className="nl-btn nl-btn--primary" onClick={start}>
              <Timer size={16} aria-hidden="true" />
              {timed ? 'Commencer l’examen' : 'Commencer le quiz'}
            </button>
            <Link className="nl-btn nl-btn--ghost" href={`/courses/${courseSlug}`}>
              Retour au parcours
            </Link>
          </div>

          {attempts.length > 0 ? (
            <div className="nl-attempts">
              <span className="nl-exam__eyebrow">Tes tentatives</span>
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
        </section>
      ) : null}

      {screen === 'exam' && current ? (
        <>
          <div
            className="nl-exam__bar"
            role={timed ? 'timer' : undefined}
            aria-label={timed ? 'Temps restant' : undefined}
          >
            {timed ? (
              <span
                className={`nl-exam__clock${remaining <= 300 ? ' nl-exam__clock--low' : ''}`}
              >
                <Clock size={16} aria-hidden="true" />
                <b>{formatClock(remaining)}</b>
                <span>restant</span>
              </span>
            ) : (
              <span className="nl-exam__count">Sans chrono</span>
            )}
            <span className="nl-exam__count">
              {answeredCount}/{total} répondues
            </span>
            <div
              className="nl-exam__progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={answeredCount}
              aria-label="Questions répondues"
            >
              <span style={{ width: `${(answeredCount / total) * 100}%` }} />
            </div>
          </div>

          <div className="nl-exam__layout">
            <div className="nl-exam__main" ref={questionRef}>
              <article className="nl-exam__card">
                <header className="nl-exam__card-head">
                  <span className="nl-exam__qnum">
                    Question {index + 1} / {total}
                  </span>
                  <button
                    type="button"
                    className={`nl-exam__flag${flagged.has(current.id) ? ' is-on' : ''}`}
                    onClick={toggleFlag}
                    aria-pressed={flagged.has(current.id)}
                  >
                    <Flag size={14} aria-hidden="true" />
                    {flagged.has(current.id) ? 'Marquée' : 'Marquer'}
                  </button>
                </header>

                <h2 className="nl-exam__prompt">{current.prompt}</h2>

                {current.type === 'single_choice' ? (
                  <div className="nl-exam__options">
                    {(current.options ?? []).map((option) => {
                      const selected = answers[current.id] === option.id;
                      return (
                        <label
                          key={option.id}
                          className={`nl-exam__option${selected ? ' is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`exam-${assessment.id}-${current.id}`}
                            value={option.id}
                            checked={selected}
                            onChange={() =>
                              setAnswers((existing) => ({
                                ...existing,
                                [current.id]: option.id,
                              }))
                            }
                          />
                          <span className="nl-exam__letter" aria-hidden="true">
                            {option.id.toUpperCase()}
                          </span>
                          <span>{option.text}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    className="nl-quiz__input"
                    type="text"
                    maxLength={200}
                    placeholder="Ta réponse…"
                    aria-label={current.prompt}
                    value={answers[current.id] ?? ''}
                    onChange={(event) =>
                      setAnswers((existing) => ({
                        ...existing,
                        [current.id]: event.target.value,
                      }))
                    }
                  />
                )}
              </article>

              <div className="nl-exam__nav">
                <button
                  type="button"
                  className="nl-btn nl-btn--ghost"
                  onClick={() => setIndex((value) => Math.max(0, value - 1))}
                  disabled={index === 0}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Précédent
                </button>

                {index < total - 1 ? (
                  <button
                    type="button"
                    className="nl-btn nl-btn--primary"
                    onClick={() => setIndex((value) => Math.min(total - 1, value + 1))}
                  >
                    Suivant
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="nl-btn nl-btn--primary"
                    onClick={() => setScreen('review')}
                  >
                    Vérifier ma copie
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <aside className="nl-exam__side" aria-label="Palette des questions">
              <div className="nl-exam__side-head">
                <span>Questions</span>
                <span>{answeredCount}/{total}</span>
              </div>
              <div className="nl-exam__palette">
                {assessment.questions.map((question, questionPosition) => {
                  const isCurrent = questionPosition === index;
                  const isAnswered = Boolean(answers[question.id]);
                  const isFlagged = flagged.has(question.id);
                  return (
                    <button
                      key={question.id}
                      type="button"
                      className="nl-exam__pal"
                      data-state={
                        isAnswered ? 'answered' : isFlagged ? 'flagged' : 'empty'
                      }
                      data-current={isCurrent ? 'true' : undefined}
                      onClick={() => setIndex(questionPosition)}
                      aria-current={isCurrent ? 'true' : undefined}
                      aria-label={`Question ${questionPosition + 1}, ${
                        isAnswered ? 'répondue' : 'sans réponse'
                      }${isFlagged ? ', marquée' : ''}`}
                    >
                      {questionPosition + 1}
                    </button>
                  );
                })}
              </div>
              <div className="nl-exam__legend">
                <span data-dot="answered">Répondue</span>
                <span data-dot="empty">Vide</span>
                <span data-dot="flagged">Marquée</span>
              </div>
              <button
                type="button"
                className="nl-btn nl-btn--ghost nl-btn--sm"
                onClick={() => setScreen('review')}
              >
                Vérifier ma copie
              </button>
            </aside>
          </div>
        </>
      ) : null}

      {screen === 'review' ? (
        <section className="nl-exam__review">
          <p className="nl-exam__eyebrow">Avant de remettre</p>
          <h1>Vérifie ta copie</h1>
          <p className="nl-exam__lede">
            {answeredCount} question{answeredCount > 1 ? 's' : ''} sur {total}{' '}
            répondues. Les questions vides comptent fausses.
          </p>

          <div className="nl-exam__review-grid">
            <div className="nl-exam__review-block">
              <h2>Sans réponse · {unansweredNumbers.length}</h2>
              {unansweredNumbers.length === 0 ? (
                <p className="nl-exam__ok">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Toutes les questions ont une réponse.
                </p>
              ) : (
                <div className="nl-exam__review-list">
                  {unansweredNumbers.map((number) => (
                    <button
                      key={number}
                      type="button"
                      className="nl-exam__review-chip"
                      onClick={() => jumpTo(number - 1)}
                      aria-label={`Question ${number}`}
                    >
                      {number}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="nl-exam__review-block">
              <h2>Marquées · {flagged.size}</h2>
              {flagged.size === 0 ? (
                <p className="nl-exam__muted">Aucune question marquée.</p>
              ) : (
                <div className="nl-exam__review-list">
                  {assessment.questions.map((question, questionPosition) =>
                    flagged.has(question.id) ? (
                      <button
                        key={question.id}
                        type="button"
                        className="nl-exam__review-chip"
                        onClick={() => jumpTo(questionPosition)}
                        aria-label={`Question ${questionPosition + 1}`}
                      >
                        {questionPosition + 1}
                      </button>
                    ) : null,
                  )}
                </div>
              )}
            </div>
          </div>

          {error ? (
            <p className="nl-notice nl-notice--error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="nl-exam__intro-actions">
            <button
              type="button"
              className="nl-btn nl-btn--ghost"
              onClick={() => setScreen('exam')}
              disabled={busy}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Revenir aux questions
            </button>
            <button
              type="button"
              className="nl-btn nl-btn--primary"
              onClick={() => void submitAnswers(answers)}
              disabled={busy}
            >
              <Send size={15} aria-hidden="true" />
              {busy ? 'Correction…' : 'Remettre ma copie'}
            </button>
          </div>
        </section>
      ) : null}

      {screen === 'result' && result ? (
        <section
          className={`nl-exam__result${result.score < passingScore ? ' is-failed' : ''}`}
          role="status"
        >
          <div className="nl-exam__result-head">
            <div className="nl-exam__score">
              <b>{Math.round(result.score)}</b>
              <span>/ 100</span>
            </div>
            <div>
              <h1>
                {result.score >= passingScore
                  ? timed
                    ? 'Examen réussi'
                    : 'Quiz réussi'
                  : 'Seuil non atteint'}
              </h1>
              <p>
                {result.correct}/{result.total} bonnes réponses · seuil{' '}
                {passingScore}/100
              </p>
            </div>
          </div>

          {timedOut ? (
            <p className="nl-notice nl-notice--error" role="alert">
              Temps écoulé : copie remise automatiquement. Les questions sans
              réponse comptent fausses.
            </p>
          ) : null}

          <dl className="nl-exam__facts">
            <div>
              <dt>Bonnes</dt>
              <dd>{result.correct}</dd>
            </div>
            <div>
              <dt>Fausses</dt>
              <dd>{Math.max(0, result.total - result.correct - unansweredTotal)}</dd>
            </div>
            <div>
              <dt>Sans réponse</dt>
              <dd>{unansweredTotal}</dd>
            </div>
            <div>
              <dt>XP</dt>
              <dd>+{result.xp_awarded}</dd>
            </div>
          </dl>

          <p>
            {result.score >= passingScore
              ? 'Score au-dessus du seuil. Relis les questions ratées ci-dessous pour consolider avant le jour J.'
              : 'Lis les explications, révise les domaines faibles, puis retente l’examen. Chaque tentative te fait progresser.'}
          </p>

          <div className="nl-exam__result-actions">
            <button
              type="button"
              className={`nl-exam__toggle${onlyMissed ? ' is-on' : ''}`}
              onClick={() => setOnlyMissed((value) => !value)}
              aria-pressed={onlyMissed}
            >
              <XCircle size={15} aria-hidden="true" />
              À revoir seulement ({missedIds.length})
            </button>
            <button
              type="button"
              className="nl-btn nl-btn--primary nl-btn--sm"
              onClick={start}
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

          <ol className="nl-exam__feedback">
            {result.feedback.map((item) => {
              if (onlyMissed && item.correct) return null;
              const given = graded[item.id];
              const expectedLabel = optionLabel(item.id, item.expected);
              return (
                <li key={item.id} data-correct={item.correct}>
                  <div className="nl-exam__feedback-head">
                    <span className="nl-exam__feedback-status">
                      {item.correct ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <XCircle size={14} aria-hidden="true" />
                      )}
                      Question {questionIndex.get(item.id) ?? '?'}
                    </span>
                    <span className="nl-exam__feedback-verdict">
                      {item.correct
                        ? 'Correcte'
                        : given
                          ? 'Réponse fausse'
                          : 'Sans réponse'}
                    </span>
                  </div>
                  {!item.correct && given ? (
                    <p className="nl-exam__given">
                      Ta réponse : <b>{optionLabel(item.id, given)}</b>
                    </p>
                  ) : null}
                  {!item.correct && expectedLabel ? (
                    <p className="nl-exam__expected">
                      Bonne réponse : <b>{expectedLabel}</b>
                    </p>
                  ) : null}
                  {item.explanation ? (
                    <p className="nl-exam__explanation">{item.explanation}</p>
                  ) : null}
                </li>
              );
            })}
          </ol>

          {attempts.length > 0 ? (
            <div className="nl-attempts">
              <span className="nl-exam__eyebrow">Tes tentatives</span>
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
        </section>
      ) : null}
    </div>
  );
}
