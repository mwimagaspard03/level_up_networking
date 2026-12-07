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
  X,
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
  studentId: string;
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

type StoredResult = {
  result: QuizResult;
  graded: Record<string, string>;
  timedOut: boolean;
  savedAt: string;
};

const storageKey = (userId: string, id: string) => `nl-exam-${userId}-${id}`;
const resultStorageKey = (userId: string, id: string) =>
  `nl-exam-result-${userId}-${id}`;

function formatAttemptDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function AttemptHistory({
  attempts,
  passingScore,
}: {
  attempts: Attempt[];
  passingScore: number;
}) {
  if (attempts.length === 0) return null;
  const scores = attempts
    .map((attempt) => attempt.score)
    .filter((score): score is number => score !== null);
  const best = scores.length > 0 ? Math.max(...scores) : null;
  const bestPosition = attempts.findIndex(
    (attempt) => attempt.score !== null && attempt.score === best,
  );

  return (
    <div className="nl-attempts">
      <span className="nl-exam__eyebrow">Tes tentatives</span>
      <ol className="nl-attempts__list">
        {attempts.map((attempt, position) => {
          const previous = attempts
            .slice(position + 1)
            .find((item) => item.score !== null);
          const delta =
            attempt.score !== null && previous?.score != null
              ? Math.round(attempt.score - previous.score)
              : null;
          const passed =
            attempt.score !== null && attempt.score >= passingScore;
          return (
            <li className="nl-attempts__row" key={attempt.id}>
              <span className="nl-attempts__date">
                {formatAttemptDate(attempt.submitted_at)}
              </span>
              <span
                className="nl-attempts__status"
                data-pass={attempt.score === null ? undefined : passed}
              >
                {attempt.score === null
                  ? 'En attente'
                  : passed
                    ? 'Réussi'
                    : 'Échec'}
              </span>
              <b>
                {attempt.score === null
                  ? '—'
                  : `${Math.round(attempt.score)}/100`}
              </b>
              <span className="nl-attempts__delta">
                {delta === null
                  ? 'Première tentative'
                  : `${delta > 0 ? '+' : ''}${delta} pts`}
              </span>
              {scores.length > 1 && position === bestPosition ? (
                <span className="nl-attempts__best">Meilleur</span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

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
  studentId,
  courseSlug,
  courseTitle,
  timeLimitSeconds,
  passingScore = 82,
}: ExamRunnerProps) {
  const router = useRouter();
  const total = assessment.questions.length;
  const singleChoiceCount = assessment.questions.filter(
    (question) => question.type === 'single_choice',
  ).length;
  const shortAnswerCount = total - singleChoiceCount;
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
  const [lastResult, setLastResult] = useState<StoredResult | null>(null);
  const [restored, setRestored] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const submittingRef = useRef(false);
  const deadlineRef = useRef<number>(0);
  const questionRef = useRef<HTMLDivElement | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Dernier résultat conservé : la correction reste consultable après rechargement.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        resultStorageKey(studentId, assessment.id),
      );
      if (!raw) return;
      const stored = JSON.parse(raw) as StoredResult;
      if (!stored?.result?.attempt_id || !stored.graded) return;
      setLastResult(stored);
    } catch {
      /* résultat local illisible */
    }
  }, [assessment.id, studentId]);

  // Le résultat est annoncé et reçoit le focus après la correction.
  useEffect(() => {
    if (screen === 'result') resultHeadingRef.current?.focus();
  }, [screen]);

  // Reprise après rechargement : la copie et l'échéance sont restaurées.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(studentId, assessment.id));
      if (!raw) return;
      const stored = JSON.parse(raw) as StoredState;
      if (!stored || typeof stored.deadline !== 'number') return;
      if (stored.deadline > 0 && stored.deadline <= Date.now()) {
        window.localStorage.removeItem(storageKey(studentId, assessment.id));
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
      setRestored(
        Object.keys(stored.answers ?? {}).length > 0 ||
          (stored.index ?? 0) > 0,
      );
      setScreen('exam');
    } catch {
      /* état local illisible : on repart de l'accueil */
    }
  }, [assessment.id, studentId, assessment.questions.length]);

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
    setOnlyMissed(false);
    setRestored(false);
    setScreen('exam');
    try {
      window.localStorage.setItem(
        storageKey(studentId, assessment.id),
        JSON.stringify({ deadline, answers: {}, index: 0 }),
      );
    } catch {
      /* stockage local indisponible */
    }
  }, [assessment.id, studentId, timed, timeLimitSeconds]);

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
        const gradedResult = data as QuizResult;
        const stored: StoredResult = {
          result: gradedResult,
          graded: payload,
          timedOut: automatic,
          savedAt: new Date().toISOString(),
        };
        setResult(gradedResult);
        setLastResult(stored);
        setOnlyMissed(false);
        setScreen('result');
        setAnswers({});
        setRestored(false);
        try {
          window.localStorage.removeItem(storageKey(studentId, assessment.id));
          window.localStorage.setItem(
            resultStorageKey(studentId, assessment.id),
            JSON.stringify(stored),
          );
        } catch {
          /* stockage local indisponible */
        }
        setAttempts((current) =>
          [
            {
              id: gradedResult.attempt_id,
              score: gradedResult.score,
              submitted_at: stored.savedAt,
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
    [assessment.id, router, studentId],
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
        storageKey(studentId, assessment.id),
        JSON.stringify({
          deadline: deadlineRef.current,
          answers,
          index,
        } satisfies StoredState),
      );
    } catch {
      /* stockage local indisponible */
    }
  }, [answers, index, screen, assessment.id, studentId]);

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
  const previousAttempt = result
    ? attempts.find(
        (attempt) => attempt.id !== result.attempt_id && attempt.score !== null,
      )
    : null;
  const scoreDelta =
    result && previousAttempt?.score != null
      ? Math.round(result.score - previousAttempt.score)
      : null;
  const scoredAttempts = attempts.filter(
    (attempt): attempt is Attempt & { score: number } => attempt.score !== null,
  );
  const bestScore =
    scoredAttempts.length > 0
      ? Math.max(...scoredAttempts.map((attempt) => attempt.score))
      : null;
  const missingPoints =
    result && result.score < passingScore
      ? Math.max(1, Math.ceil(passingScore - result.score))
      : 0;
  const scorePercent = result
    ? Math.max(0, Math.min(100, Math.round(result.score)))
    : 0;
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

  /** Efface la copie locale et repart de la première question. */
  function resetDraft() {
    setAnswers({});
    setFlagged(new Set());
    setIndex(0);
    setRestored(false);
    setError('');
    setTimedOut(false);
    if (timed) {
      const deadline = Date.now() + timeLimitSeconds * 1000;
      deadlineRef.current = deadline;
      setRemaining(timeLimitSeconds);
    }
    try {
      window.localStorage.removeItem(storageKey(studentId, assessment.id));
    } catch {
      /* stockage local indisponible */
    }
  }

  return (
    <div className="nl-exam">
      {screen === 'intro' ? (
        <section className="nl-exam__intro">
          <p className="nl-exam__eyebrow">
            {timed ? 'Examen blanc' : 'Quiz du parcours'} · {courseTitle}
          </p>
          <h1>{assessment.title}</h1>
          <p className="nl-exam__lede">
            {assessment.instructions?.trim() ||
              (timed
                ? 'Examen blanc chronométré. Réponds aux questions, vérifie ta copie, puis remets-la avant la fin du temps.'
                : 'Quiz de parcours sans chrono. Prends le temps de répondre, vérifie ta copie, puis remets-la pour obtenir la correction.')}
          </p>
          <p className="nl-exam__format">
            {total} question{total > 1 ? 's' : ''} · {singleChoiceCount} QCM
            {shortAnswerCount > 0
              ? ` · ${shortAnswerCount} réponse${shortAnswerCount > 1 ? 's' : ''} courte${shortAnswerCount > 1 ? 's' : ''}`
              : ''}{' '}
            · correction immédiate
          </p>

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
            {lastResult ? (
              <button
                type="button"
                className="nl-btn nl-btn--ghost"
                onClick={() => {
                  setResult(lastResult.result);
                  setGraded(lastResult.graded);
                  setTimedOut(lastResult.timedOut);
                  setOnlyMissed(false);
                  setScreen('result');
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Revoir ma dernière correction
              </button>
            ) : null}
            <Link className="nl-btn nl-btn--ghost" href={`/courses/${courseSlug}`}>
              Retour au parcours
            </Link>
          </div>

          <AttemptHistory attempts={attempts} passingScore={passingScore} />
        </section>
      ) : null}

      {screen === 'exam' && current ? (
        <>
          {restored ? (
            <div className="nl-exam__resume" role="status">
              <span>
                Copie restaurée : {answeredCount} réponse
                {answeredCount > 1 ? 's' : ''} enregistrée
                {answeredCount > 1 ? 's' : ''}, question {index + 1} sur {total}.
              </span>
              <div className="nl-exam__resume-actions">
                <button
                  type="button"
                  className="nl-btn nl-btn--ghost nl-btn--sm"
                  onClick={resetDraft}
                >
                  Recommencer à zéro
                </button>
                <button
                  type="button"
                  className="nl-exam__resume-close"
                  onClick={() => setRestored(false)}
                  aria-label="Masquer le message de reprise"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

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
          aria-labelledby="result-title"
        >
          <div className="nl-exam__result-head">
            <div className="nl-exam__score">
              <b>{Math.round(result.score)}</b>
              <span>/ 100</span>
            </div>
            <div>
              <h1 id="result-title" tabIndex={-1} ref={resultHeadingRef}>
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

          <div
            className="nl-exam__meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={scorePercent}
            aria-label={`Score de ${scorePercent} sur 100, seuil ${passingScore}`}
          >
            <span style={{ width: `${scorePercent}%` }} />
            <i
              style={{ left: `${passingScore}%` }}
              aria-hidden="true"
              title={`Seuil ${passingScore}/100`}
            />
            <em style={{ left: `${passingScore}%` }} aria-hidden="true">
              Seuil
            </em>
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
              ? missedIds.length > 0
                ? 'Score au-dessus du seuil. Relis les questions ratées ci-dessous pour consolider avant le jour J.'
                : 'Toutes les réponses sont bonnes. Rien à corriger : garde ce rythme pour l’examen.'
              : `Il manquait ${missingPoints} point${missingPoints > 1 ? 's' : ''} pour atteindre le seuil. Lis les explications, révise les questions ratées, puis retente.`}
            {scoreDelta !== null
              ? ` ${scoreDelta > 0 ? '+' : ''}${scoreDelta} point${Math.abs(scoreDelta) > 1 ? 's' : ''} par rapport à ta tentative précédente.`
              : ''}
            {bestScore !== null &&
            result.score >= bestScore &&
            attempts.length > 1
              ? ' C’est ton meilleur score.'
              : ''}
          </p>

          <div className="nl-exam__result-actions">
            {missedIds.length > 0 ? (
              <button
                type="button"
                className={`nl-exam__toggle${onlyMissed ? ' is-on' : ''}`}
                onClick={() => setOnlyMissed((value) => !value)}
                aria-pressed={onlyMissed}
              >
                <XCircle size={15} aria-hidden="true" />
                {onlyMissed
                  ? `Afficher tout (${result.feedback.length})`
                  : `À revoir seulement (${missedIds.length})`}
              </button>
            ) : null}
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
              if (onlyMissed && missedIds.length > 0 && item.correct) return null;
              const given = graded[item.id];
              const expectedLabel = optionLabel(item.id, item.expected);
              const prompt = assessment.questions.find((q) => q.id === item.id)?.prompt;
              const number = questionIndex.get(item.id) ?? '?';
              return (
                <li key={item.id} data-correct={item.correct} id={`q-${number}`}>
                  <div className="nl-exam__feedback-head">
                    <span className="nl-exam__feedback-status">
                      {item.correct ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <XCircle size={14} aria-hidden="true" />
                      )}
                      Question {number}
                    </span>
                    <span className="nl-exam__feedback-verdict">
                      {item.correct
                        ? 'Correcte'
                        : given
                          ? 'Réponse fausse'
                          : 'Sans réponse'}
                    </span>
                  </div>
                  {prompt ? (
                    <p className="nl-exam__feedback-prompt">{prompt}</p>
                  ) : null}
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

          <AttemptHistory attempts={attempts} passingScore={passingScore} />
        </section>
      ) : null}
    </div>
  );
}
