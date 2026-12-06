import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudOff,
  Lock,
  Play,
  Target,
  Users,
} from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import Navbar from '@/src/components/layout/Navbar';
import Footer from '@/src/components/layout/Footer';
import EnrollButton from '@/src/components/dashboard/EnrollButton';
import QuizRunner from '@/src/components/dashboard/QuizRunner';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import {
  parsePublicAssessmentQuestions,
  type AssessmentQuestion,
} from '@/src/lib/assessments/validation';
import { categoryLabel, levelLabel } from '@/src/lib/courses/categories';
import { courseOutline, lessonObjectives } from '@/src/lib/courses/outline';
import { readingMinutes, formatDuration } from '@/src/lib/reading';
import { pageMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

type PublicAssessment = {
  id: string;
  title: string;
  instructions: string;
  questions: AssessmentQuestion[];
  time_limit_seconds: number | null;
};

type Lesson = {
  id: string;
  title: string;
  slug: string;
  sort_order: number;
  module_id: string | null;
  content: string | null;
};

type CourseModule = {
  id: string;
  title: string;
  sort_order: number;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const db = await createSupabaseServerClient();
    const { data: course } = await db
      .from('courses')
      .select('title,description,slug')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!course) {
      return {
        title: 'Cours introuvable',
        robots: { index: false, follow: false },
      };
    }

    const description =
      course.description?.trim() ||
      `Cours ${course.title} : leçons, exemples et exercices pour progresser en réseaux informatiques.`;

    return pageMetadata({
      title: course.title,
      description,
      path: `/courses/${course.slug}`,
      type: 'article',
    });
  } catch {
    return {};
  }
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let db;
  try {
    db = await createSupabaseServerClient();
  } catch {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <CloudOff size={22} />
            </span>
            <h1>Catalogue indisponible</h1>
            <p>La base de données n’est pas configurée sur cet environnement.</p>
            <Link className="nl-btn nl-btn--ghost" href="/">
              Retour à l’accueil
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { data: course } = await db
    .from('courses')
    .select('id,title,description,slug,category')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!course) notFound();

  let lessons: Lesson[] = [];
  const lessonQuery = await db
    .from('lessons')
    .select('id,title,slug,sort_order,module_id,content')
    .eq('course_id', course.id)
    .eq('status', 'published')
    .order('sort_order');
  if (lessonQuery.error) {
    const fallback = await db
      .from('lessons')
      .select('id,title,slug,sort_order,content')
      .eq('course_id', course.id)
      .eq('status', 'published')
      .order('sort_order');
    lessons = ((fallback.data ?? []) as Omit<Lesson, 'module_id'>[]).map((lesson) => ({
      ...lesson,
      module_id: null,
    }));
  } else {
    lessons = (lessonQuery.data ?? []) as Lesson[];
  }

  const { data: moduleData, error: moduleError } = await db
    .from('modules')
    .select('id,title,sort_order')
    .eq('course_id', course.id)
    .order('sort_order');
  const modules = (moduleError ? [] : moduleData ?? []) as CourseModule[];
  const lessonsByModule = modules
    .map((module) => ({
      module,
      lessons: lessons.filter((lesson) => lesson.module_id === module.id),
    }))
    .filter((group) => group.lessons.length > 0);
  const ungroupedLessons = lessons.filter((lesson) => !lesson.module_id);

  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    identity = null;
  }
  const profile = identity?.profile ?? null;

  let enrolled = false;
  let completedIds = new Set<string>();
  let assessments: PublicAssessment[] = [];

  if (profile?.role === 'STUDENT') {
    const { data: enrollment } = await db
      .from('enrollments')
      .select('id')
      .eq('course_id', course.id)
      .eq('user_id', profile.id)
      .maybeSingle();
    enrolled = Boolean(enrollment);

    const { data: progress } = await db
      .from('lesson_progress')
      .select('lesson_id,completed_at')
      .eq('user_id', profile.id);
    completedIds = new Set(
      ((progress ?? []) as Array<{ lesson_id: string; completed_at: string | null }>)
        .filter((row) => row.completed_at)
        .map((row) => row.lesson_id),
    );

    if (enrolled) {
      try {
        const primary = await db
          .from('assessments')
          .select('id,title,instructions,questions,time_limit_seconds')
          .eq('course_id', course.id)
          .eq('status', 'published')
          .order('created_at', { ascending: false });
        let rows: Array<{
          id: string;
          title: string;
          instructions: string;
          questions: unknown;
          time_limit_seconds: number | null;
        }> = [];
        if (primary.error) {
          // Compatibilité avant l’ajout de la colonne time_limit_seconds.
          const fallback = await db
            .from('assessments')
            .select('id,title,instructions,questions')
            .eq('course_id', course.id)
            .eq('status', 'published')
            .order('created_at', { ascending: false });
          rows = (fallback.data ?? []).map((assessment) => ({
            ...assessment,
            time_limit_seconds: null,
          }));
        } else {
          rows = primary.data ?? [];
        }
        assessments = rows.flatMap((assessment) => {
          const questions = parsePublicAssessmentQuestions(assessment.questions);
          return questions
            ? [
                {
                  id: assessment.id,
                  title: assessment.title,
                  instructions: assessment.instructions,
                  questions,
                  time_limit_seconds: assessment.time_limit_seconds ?? null,
                },
              ]
            : [];
        });
      } catch {
        assessments = [];
      }
    }
  }

  const completedCount = lessons.filter((lesson) => completedIds.has(lesson.id)).length;
  const percent =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const nextLesson = lessons.find((lesson) => !completedIds.has(lesson.id)) ?? null;
  const firstLesson = lessons[0] ?? null;
  const totalMinutes = lessons.reduce(
    (sum, lesson) => sum + readingMinutes(lesson.content),
    0,
  );
  const outline = courseOutline(slug);

  const renderLessonRow = (lesson: Lesson) => {
    const index = lessons.findIndex((item) => item.id === lesson.id);
    const done = completedIds.has(lesson.id);
    const isNext = enrolled && nextLesson?.id === lesson.id;
    const isFirst = index === 0;
    const objectives = lessonObjectives(lesson.content);
    const stateClass = done
      ? ' nl-lesson-row--done'
      : isNext
        ? ' nl-lesson-row--next'
        : '';

    return (
      <li className={`nl-lesson-row${stateClass}`} key={lesson.id}>
        <span className="nl-lesson-row__num" aria-hidden="true">
          {done ? <CheckCircle2 size={15} /> : index + 1}
        </span>
        <div className="nl-lesson-row__body">
          <b>{lesson.title}</b>
          <small>
            Leçon {index + 1} · ~{readingMinutes(lesson.content)} min
          </small>
          {objectives.length > 0 ? (
            <details className="nl-lesson-row__more">
              <summary>Ce que tu apprends</summary>
              <ul>
                {objectives.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
        {enrolled ? (
          <Link
            className="nl-lesson-row__state"
            href={`/courses/${slug}/${lesson.slug}`}
          >
            {done ? 'Revoir' : isNext ? 'Commencer →' : 'Ouvrir →'}
          </Link>
        ) : profile && profile.role !== 'STUDENT' ? (
          <Link
            className="nl-lesson-row__state"
            href="/dashboard/management"
          >
            Gérer
          </Link>
        ) : isFirst ? (
          <Link
            className="nl-lesson-row__state"
            href={`/courses/${slug}/${lesson.slug}`}
          >
            Aperçu gratuit →
          </Link>
        ) : profile ? (
          <span className="nl-lesson-row__state">
            <Lock size={13} aria-hidden="true" /> Inscription
          </span>
        ) : (
          <Link
            className="nl-lesson-row__state"
            href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`}
          >
            Se connecter
          </Link>
        )}
      </li>
    );
  };

  const content = (
    <div className="nl-container nl-app__main">
      <Link
        className="nl-auth__back"
        href="/courses"
        style={{ marginBottom: '1.2rem' }}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Tous les cours
      </Link>

      <section className="nl-course-hero">
        <div className="nl-course-hero__body">
          <span className="nl-eyebrow">
            {categoryLabel(course.category)} · {levelLabel(course.category)}
          </span>
          <h1>{course.title}</h1>
          {course.description ? <p>{course.description}</p> : null}

          <div className="nl-course-hero__actions">
            {!profile ? (
              <>
                <Link
                  className="nl-btn nl-btn--primary nl-btn--lg"
                  href={`/signup?next=${encodeURIComponent(`/courses/${slug}`)}`}
                >
                  Créer un compte gratuit
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                {firstLesson ? (
                  <Link
                    className="nl-btn nl-btn--ghost"
                    href={`/courses/${slug}/${firstLesson.slug}`}
                  >
                    Lire l’aperçu gratuit
                  </Link>
                ) : null}
              </>
            ) : profile.role !== 'STUDENT' ? (
              <Link className="nl-btn nl-btn--ghost" href="/dashboard/management">
                Gérer ce cours
              </Link>
            ) : enrolled ? (
              <>
                <Link
                  className="nl-btn nl-btn--primary nl-btn--lg"
                  href={
                    nextLesson
                      ? `/courses/${slug}/${nextLesson.slug}`
                      : firstLesson
                        ? `/courses/${slug}/${firstLesson.slug}`
                        : '#programme'
                  }
                >
                  <Play size={16} aria-hidden="true" />
                  {completedCount === 0
                    ? 'Commencer le parcours'
                    : nextLesson
                      ? 'Reprendre'
                      : 'Revoir le cours'}
                </Link>
                <Link className="nl-btn nl-btn--ghost" href="#programme">
                  Voir le programme
                </Link>
                {lessons.length > 0 && completedCount === lessons.length ? (
                  <Link className="nl-btn nl-btn--ghost" href={`/certificats/${slug}`}>
                    Mon certificat
                  </Link>
                ) : null}
              </>
            ) : (
              <>
                <EnrollButton
                  courseId={course.id}
                  continueHref={
                    nextLesson
                      ? `/courses/${slug}/${nextLesson.slug}`
                      : firstLesson
                        ? `/courses/${slug}/${firstLesson.slug}`
                        : '#programme'
                  }
                  continueLabel={
                    completedCount === 0 ? 'Commencer le parcours' : 'Reprendre'
                  }
                />
                {firstLesson ? (
                  <Link
                    className="nl-btn nl-btn--ghost"
                    href={`/courses/${slug}/${firstLesson.slug}`}
                  >
                    Lire l’aperçu gratuit
                  </Link>
                ) : null}
              </>
            )}
          </div>

          {!profile ? (
            <p className="nl-course-hero__note">
              Compte gratuit ·{' '}
              <Link
                href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`}
              >
                déjà inscrit ? Se connecter
              </Link>
            </p>
          ) : profile.role === 'STUDENT' ? (
            <p className="nl-course-hero__note">
              {enrolled ? (
                nextLesson ? (
                  <>
                    Prochaine leçon : <b>{nextLesson.title}</b> · {percent} %
                    terminé
                  </>
                ) : (
                  <>
                    <b>Parcours terminé</b> · {completedCount}/{lessons.length}{' '}
                    leçons
                  </>
                )
              ) : (
                'Inscription gratuite · toutes les leçons et l’évaluation débloquées.'
              )}
            </p>
          ) : null}

          {enrolled && lessons.length > 0 ? (
            <div
              className="nl-course-hero__progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={`${completedCount} leçons terminées sur ${lessons.length}`}
              aria-label={`Progression dans ${course.title}`}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
          ) : null}

          <div className="nl-course-hero__stats">
            <div>
              <b>{lessons.length}</b>
              <span>{lessons.length === 1 ? 'Leçon' : 'Leçons'}</span>
            </div>
            <div>
              <b>{formatDuration(totalMinutes)}</b>
              <span>De contenu</span>
            </div>
            <div>
              <b>{assessments.length || (enrolled ? 0 : '—')}</b>
              <span>
                {assessments.length === 1 ? 'Évaluation' : 'Évaluations'}
              </span>
            </div>
            {enrolled ? (
              <div>
                <b>{percent} %</b>
                <span>Progression</span>
              </div>
            ) : (
              <div>
                <b>{levelLabel(course.category)}</b>
                <span>Niveau</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="nl-course-layout">
        <div className="nl-dash__col">
          {outline ? (
            <section className="nl-panel nl-outline" aria-labelledby="objectifs-title">
              <div className="nl-panel__head">
                <h2 id="objectifs-title">
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <Target size={17} aria-hidden="true" />
                    Objectifs du parcours
                  </span>
                </h2>
              </div>

              <ul className="nl-outline__list">
                {outline.objectives.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ul>

              <div className="nl-outline__meta">
                <div>
                  <h3>
                    <Users size={15} aria-hidden="true" />
                    Pour qui
                  </h3>
                  <p>{outline.audience}</p>
                </div>
                <div>
                  <h3>
                    <BookOpen size={15} aria-hidden="true" />
                    Prérequis
                  </h3>
                  <p>{outline.prerequisites}</p>
                </div>
              </div>
            </section>
          ) : null}

          <section className="nl-panel" id="programme" aria-labelledby="programme-title">
            <div className="nl-panel__head">
              <h2 id="programme-title">Programme</h2>
              <span style={{ color: 'var(--nl2-muted)', fontSize: '0.78rem' }}>
                {lessons.length} leçon{lessons.length > 1 ? 's' : ''}
              </span>
            </div>

            {lessons.length === 0 ? (
              <p className="nl-notice">
                <BookOpen size={16} aria-hidden="true" />
                Les leçons de ce parcours arrivent bientôt.
              </p>
            ) : modules.length > 0 ? (
              <div className="nl-modules">
                {lessonsByModule.map((group) => {
                  const groupDone = group.lessons.filter((lesson) =>
                    completedIds.has(lesson.id),
                  ).length;
                  const groupPercent = Math.round(
                    (groupDone / group.lessons.length) * 100,
                  );
                  return (
                    <details className="nl-module" key={group.module.id} open>
                      <summary>
                        <span className="nl-module__title">
                          {group.module.title}
                        </span>
                        <span className="nl-module__meta">
                          {groupDone}/{group.lessons.length} · {groupPercent} %
                        </span>
                      </summary>
                      <div className="nl-module__bar" aria-hidden="true">
                        <span style={{ width: `${groupPercent}%` }} />
                      </div>
                      <ol className="nl-lessons">
                        {group.lessons.map(renderLessonRow)}
                      </ol>
                    </details>
                  );
                })}
                {ungroupedLessons.length > 0 ? (
                  <details className="nl-module" open>
                    <summary>
                      <span className="nl-module__title">
                        Leçons complémentaires
                      </span>
                      <span className="nl-module__meta">
                        {ungroupedLessons.filter((lesson) =>
                          completedIds.has(lesson.id),
                        ).length}
                        /{ungroupedLessons.length}
                      </span>
                    </summary>
                    <ol className="nl-lessons">
                      {ungroupedLessons.map(renderLessonRow)}
                    </ol>
                  </details>
                ) : null}
              </div>
            ) : (
              <ol className="nl-lessons">{lessons.map(renderLessonRow)}</ol>
            )}
          </section>

          {enrolled && assessments.length > 0 ? (
            <section className="nl-panel" aria-labelledby="quiz-title">
              <div className="nl-panel__head">
                <h2 id="quiz-title">
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <ClipboardCheck size={17} aria-hidden="true" />
                    Évaluations
                  </span>
                </h2>
              </div>
              {assessments.map((assessment) =>
                assessment.time_limit_seconds ? (
                  <article className="nl-exam-card" key={assessment.id}>
                    <div className="nl-exam-card__body">
                      <span className="nl-exam-card__eyebrow">
                        Examen blanc · chronométré
                      </span>
                      <h3>{assessment.title}</h3>
                      <p>
                        {assessment.questions.length} questions ·{' '}
                        {Math.round(assessment.time_limit_seconds / 60)} min ·
                        seuil 82/100
                      </p>
                    </div>
                    <Link
                      className="nl-btn nl-btn--primary nl-btn--sm"
                      href={`/courses/${slug}/examens/${assessment.id}`}
                    >
                      <Play size={14} aria-hidden="true" />
                      Commencer
                    </Link>
                  </article>
                ) : (
                  <div key={assessment.id}>
                    <h3
                      style={{
                        margin: '0 0 0.35rem',
                        fontFamily: 'var(--nl2-display)',
                        fontSize: '1rem',
                      }}
                    >
                      {assessment.title}
                    </h3>
                    <QuizRunner
                      assessment={assessment}
                      courseSlug={slug}
                      kind="quiz"
                    />
                  </div>
                ),
              )}
            </section>
          ) : null}
        </div>

        <aside className="nl-dash__col">
          <section className="nl-panel" aria-labelledby="progress-title">
            <div className="nl-panel__head">
              <h2 id="progress-title">Ton avancement</h2>
            </div>
            <div className="nl-xp">
              <div
                className="nl-xp__bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label="Progression dans le cours"
              >
                <div className="nl-xp__fill" style={{ width: `${percent}%` }} />
              </div>
              <div className="nl-xp__labels">
                <span>
                  {completedCount}/{lessons.length} leçons
                </span>
                <span>{percent} %</span>
              </div>
            </div>

            <ul
              style={{
                display: 'grid',
                gap: '0.55rem',
                margin: '1.2rem 0 0',
                padding: 0,
                listStyle: 'none',
                color: 'var(--nl2-steel)',
                fontSize: '0.82rem',
              }}
            >
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <Clock size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
                {formatDuration(totalMinutes)} de contenu
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <ClipboardCheck
                  size={15}
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                />
                {assessments.length} évaluation
                {assessments.length > 1 ? 's' : ''} auto-corrigée
                {assessments.length > 1 ? 's' : ''}
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <BookOpen size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
                10 XP par leçon terminée
              </li>
            </ul>
          </section>

          {enrolled && lessons.length > 0 && completedCount === lessons.length ? (
            <section className="nl-panel">
              <div className="nl-panel__head">
                <h2>Certificat</h2>
              </div>
              <p
                style={{
                  margin: '0 0 1rem',
                  color: 'var(--nl2-steel)',
                  fontSize: '0.85rem',
                  lineHeight: 1.6,
                }}
              >
                Parcours terminé. Génère ton certificat de réussite, imprimable et
                partageable.
              </p>
              <Link
                className="nl-btn nl-btn--primary"
                href={`/certificats/${slug}`}
              >
                Voir mon certificat
              </Link>
            </section>
          ) : null}

          {!enrolled && profile?.role === 'STUDENT' ? (
            <section className="nl-panel">
              <div className="nl-panel__head">
                <h2>Prêt à commencer ?</h2>
              </div>
              <p
                style={{
                  margin: '0 0 1rem',
                  color: 'var(--nl2-steel)',
                  fontSize: '0.85rem',
                  lineHeight: 1.6,
                }}
              >
                L’inscription est gratuite et immédiate. Tu débloques toutes les
                leçons et le quiz de ce parcours.
              </p>
              <EnrollButton
                courseId={course.id}
                label="Rejoindre ce parcours"
                continueHref={
                  nextLesson
                    ? `/courses/${slug}/${nextLesson.slug}`
                    : firstLesson
                      ? `/courses/${slug}/${firstLesson.slug}`
                      : '#programme'
                }
              />
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );

  if (profile) {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app">
        <AppHeader
          displayName={profile.display_name}
          role={profile.role}
          active="courses"
        />
        {content}
      </main>
    );
  }

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <Navbar />
      {content}
      <Footer />
    </main>
  );
}
