import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  ClipboardCheck,
  CloudOff,
  ListTree,
} from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import Navbar from '@/src/components/layout/Navbar';
import Footer from '@/src/components/layout/Footer';
import LessonCompleteButton from '@/src/components/dashboard/LessonCompleteButton';
import LessonSections from '@/src/components/lesson/LessonSections';
import ReadingProgress from '@/src/components/lesson/ReadingProgress';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import {
  extractLessonHeadings,
  renderMarkdown,
  splitLessonSummary,
} from '@/src/lib/markdown';
import { readingMinutes } from '@/src/lib/reading';
import { pageMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

type LessonSummary = {
  id: string;
  title: string;
  slug: string;
  sort_order: number;
};

/** Retire le titre H1 du markdown quand il répète le titre de la page. */
function stripDuplicateTitle(source: string, title: string): string {
  const lines = source.split('\n');
  const first = lines.findIndex((line) => line.trim());
  if (first === -1) return source;
  const match = lines[first].match(/^\s*#\s+(.*)$/);
  if (!match) return source;
  if (match[1].trim().toLowerCase() !== title.trim().toLowerCase()) return source;
  return [...lines.slice(0, first), ...lines.slice(first + 1)].join('\n');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}): Promise<Metadata> {
  const { slug, lessonSlug } = await params;

  try {
    const db = await createSupabaseServerClient();
    const { data: course } = await db
      .from('courses')
      .select('id,title,slug')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!course) {
      return {
        title: 'Leçon introuvable',
        robots: { index: false, follow: false },
      };
    }

    const { data: lesson } = await db
      .from('lessons')
      .select('title')
      .eq('course_id', course.id)
      .eq('slug', lessonSlug)
      .eq('status', 'published')
      .maybeSingle();

    if (!lesson) {
      return {
        title: 'Leçon introuvable',
        robots: { index: false, follow: false },
      };
    }

    return pageMetadata({
      title: lesson.title,
      description: `Leçon « ${lesson.title} » du cours ${course.title} : notions clés, exemples et exercices pour maîtriser les réseaux informatiques.`,
      path: `/courses/${course.slug}/${lessonSlug}`,
      type: 'article',
    });
  } catch {
    return {};
  }
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  const { slug, lessonSlug } = await params;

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
            <h1>Contenu indisponible</h1>
            <p>La base de données n’est pas configurée sur cet environnement.</p>
          </div>
        </div>
      </main>
    );
  }

  const { data: course } = await db
    .from('courses')
    .select('id,title,slug')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (!course) notFound();

  const { data: lessonData } = await db
    .from('lessons')
    .select('id,title,content,sort_order')
    .eq('course_id', course.id)
    .eq('slug', lessonSlug)
    .eq('status', 'published')
    .maybeSingle();
  if (!lessonData) notFound();
  const lesson = lessonData as {
    id: string;
    title: string;
    content: string;
    sort_order: number;
  };

  const { data: lessonsData } = await db
    .from('lessons')
    .select('id,title,slug,sort_order')
    .eq('course_id', course.id)
    .eq('status', 'published')
    .order('sort_order');
  const lessons = (lessonsData ?? []) as LessonSummary[];

  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;

  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    identity = null;
  }
  const profile = identity?.profile ?? null;

  if (profile && profile.role !== 'STUDENT') redirect(`/courses/${slug}`);

  let enrolled = false;
  if (profile) {
    const { data: enrollment } = await db
      .from('enrollments')
      .select('id')
      .eq('course_id', course.id)
      .eq('user_id', profile.id)
      .maybeSingle();
    enrolled = Boolean(enrollment);
  }

  // La première leçon est un aperçu gratuit ; le reste exige une inscription.
  const isPreview = !enrolled;
  if (isPreview && index !== 0) {
    if (!profile) {
      redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/${lessonSlug}`)}`);
    }
    redirect(`/courses/${slug}`);
  }

  let completedIds = new Set<string>();
  if (enrolled && profile) {
    const { data: progress } = await db
      .from('lesson_progress')
      .select('lesson_id,completed_at')
      .eq('user_id', profile.id);
    completedIds = new Set(
      ((progress ?? []) as Array<{ lesson_id: string; completed_at: string | null }>)
        .filter((row) => row.completed_at)
        .map((row) => row.lesson_id),
    );
  }

  const isDone = completedIds.has(lesson.id);
  const {
    body: rawBody,
    summary: lessonSummary,
    after: lessonAfter,
  } = splitLessonSummary(lesson.content);
  const lessonBody = stripDuplicateTitle(rawBody, lesson.title);
  const minutes = readingMinutes(lesson.content);
  const headings = [
    ...extractLessonHeadings(lessonBody),
    ...(lessonSummary ? [{ id: 'takeaway-title', text: 'À retenir' }] : []),
    ...extractLessonHeadings(lessonAfter),
  ];

  let assessment: {
    id: string;
    title: string;
    time_limit_seconds: number | null;
  } | null = null;
  if (enrolled) {
    try {
      const { data } = await db
        .from('assessments')
        .select('id,title,time_limit_seconds')
        .eq('course_id', course.id)
        .eq('status', 'published')
        .order('created_at')
        .limit(1);
      assessment =
        ((
          data ?? []
        ) as Array<{
          id: string;
          title: string;
          time_limit_seconds: number | null;
        }>)[0] ?? null;
    } catch {
      assessment = null;
    }
  }

  const content = (
      <div className="nl-container nl-app__main">
        <ReadingProgress />
        <Link className="nl-auth__back" href={`/courses/${slug}`}>
          <ArrowLeft size={15} aria-hidden="true" />
          {course.title}
        </Link>

        {isPreview ? (
          <p className="nl-notice">
            {profile
              ? 'Aperçu gratuit. Inscris-toi pour débloquer la suite du parcours et enregistrer ta progression.'
              : 'Aperçu gratuit. Crée un compte pour débloquer la suite du parcours et enregistrer ta progression.'}
          </p>
        ) : null}

        <div className="nl-reader">
          <article aria-labelledby="lesson-title">
            <nav
              className="nl-reader__topbar"
              aria-label="Navigation rapide entre les leçons"
            >
              {previous ? (
                <Link
                  href={`/courses/${slug}/${previous.slug}`}
                  aria-label={`Leçon précédente : ${previous.title}`}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Précédent
                </Link>
              ) : (
                <span aria-hidden="true" />
              )}
              <span className="nl-reader__position">
                Leçon {index + 1} / {lessons.length}
              </span>
              {next ? (
                <Link
                  href={`/courses/${slug}/${next.slug}`}
                  aria-label={`Leçon suivante : ${next.title}`}
                >
                  Suivant
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <Link href={`/courses/${slug}`}>Fin du parcours</Link>
              )}
            </nav>

            <header className="nl-reader__head">
              <span className="nl-eyebrow">
                Leçon {index + 1} sur {lessons.length}
              </span>
              <h1 id="lesson-title">{lesson.title}</h1>
              <p className="nl-reader__meta">
                <span>
                  <Clock size={13} aria-hidden="true" />~{minutes} min de lecture
                </span>
                <span>
                  <ListTree size={13} aria-hidden="true" />
                  {headings.length} section{headings.length > 1 ? 's' : ''}
                </span>
                {!isPreview ? (
                  <span>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {completedIds.size}/{lessons.length} leçons terminées
                  </span>
                ) : null}
              </p>
            </header>

            <LessonSections headings={headings} variant="inline" />

            <div className="nl-prose">
              {lessonBody.trim() ? (
                renderMarkdown(lessonBody)
              ) : (
                <p>Cette leçon n’a pas encore de contenu.</p>
              )}
            </div>

            {lessonSummary ? (
              <aside className="nl-takeaway" aria-labelledby="takeaway-title">
                <h2 id="takeaway-title">À retenir</h2>
                <div className="nl-takeaway__body">
                  {renderMarkdown(lessonSummary)}
                </div>
              </aside>
            ) : null}

            {lessonAfter ? (
              <div className="nl-prose nl-prose--after">
                {renderMarkdown(lessonAfter)}
              </div>
            ) : null}

            {isPreview ? (
              <div className="nl-preview-cta">
                <h2>{profile ? 'Rejoins ce parcours' : 'Continue ton parcours'}</h2>
                <p>
                  {profile
                    ? 'Inscris-toi pour débloquer toutes les leçons, les quiz corrigés et ta progression.'
                    : 'Crée ton compte gratuit pour débloquer toutes les leçons, les quiz corrigés et ta progression.'}
                </p>
                <div className="nl-course-hero__actions">
                  {profile ? (
                    <Link
                      className="nl-btn nl-btn--primary"
                      href={`/courses/${slug}`}
                    >
                      Rejoindre le parcours
                    </Link>
                  ) : (
                    <>
                      <Link
                        className="nl-btn nl-btn--primary"
                        href={`/signup?next=${encodeURIComponent(`/courses/${slug}`)}`}
                      >
                        Créer mon compte gratuit
                      </Link>
                      <Link
                        className="nl-btn nl-btn--ghost"
                        href={`/login?next=${encodeURIComponent(`/courses/${slug}/${lessonSlug}`)}`}
                      >
                        J’ai déjà un compte
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <LessonCompleteButton
                lessonId={lesson.id}
                completed={isDone}
                nextHref={next ? `/courses/${slug}/${next.slug}` : undefined}
                nextTitle={next?.title}
                courseHref={`/courses/${slug}`}
              />
            )}

            {assessment ? (
              <aside className="nl-lesson-quiz" aria-labelledby="lesson-quiz-title">
                <div>
                  <span className="nl-eyebrow">
                    <ClipboardCheck size={13} aria-hidden="true" />
                    {assessment.time_limit_seconds
                      ? 'Examen blanc · chronométré'
                      : 'Évaluation du parcours'}
                  </span>
                  <h2 id="lesson-quiz-title">{assessment.title}</h2>
                  <p>
                    {assessment.time_limit_seconds
                      ? `Questions corrigées et expliquées · ${Math.round(
                          assessment.time_limit_seconds / 60,
                        )} min. Tu peux le retenter autant de fois que nécessaire.`
                      : 'Questions corrigées et expliquées. Tu peux le retenter autant de fois que nécessaire.'}
                  </p>
                </div>
                <Link
                  className="nl-btn nl-btn--ghost nl-btn--sm"
                  href={`/courses/${slug}/examens/${assessment.id}`}
                >
                  {assessment.time_limit_seconds
                    ? 'Passer l’examen'
                    : 'Répondre au quiz'}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </aside>
            ) : null}

            <a className="nl-reader__totop" href="#main-content">
              <ArrowUp size={13} aria-hidden="true" />
              Revenir en haut
            </a>
          </article>

          <aside className="nl-reader__side">
            <LessonSections headings={headings} />

            <section className="nl-panel">
              <div className="nl-panel__head">
                <h2 style={{ fontSize: '0.9rem' }}>Dans ce parcours</h2>
              </div>
              <ul className="nl-toc">
                {lessons.map((item) => {
                  const done = completedIds.has(item.id);
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/courses/${slug}/${item.slug}`}
                        aria-current={item.id === lesson.id ? 'page' : undefined}
                      >
                        {done ? (
                          <CheckCircle2
                            size={13}
                            aria-hidden="true"
                            style={{ flexShrink: 0, color: 'var(--nl2-success)' }}
                          />
                        ) : (
                          <Circle
                            size={13}
                            aria-hidden="true"
                            style={{ flexShrink: 0, opacity: 0.5 }}
                          />
                        )}
                        {item.title}
                        {item.id === lesson.id ? (
                          <span className="nl-sr-only"> (en cours)</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="nl-panel nl-reader__facts">
              <div className="nl-panel__head">
                <h2 style={{ fontSize: '0.9rem' }}>Repères</h2>
              </div>
              <p
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  margin: 0,
                  color: 'var(--nl2-steel)',
                  fontSize: '0.8rem',
                }}
              >
                <Clock size={14} aria-hidden="true" />~{minutes} min de lecture
              </p>
              <p
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  margin: '0.6rem 0 0',
                  color: 'var(--nl2-steel)',
                  fontSize: '0.8rem',
                }}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {completedIds.size}/{lessons.length} leçons terminées
              </p>
            </section>
          </aside>

          {!isPreview ? (
            <nav
              className="nl-reader__dock"
              aria-label="Navigation collante entre les leçons"
            >
              {previous ? (
                <Link
                  className="nl-reader__dock-link"
                  href={`/courses/${slug}/${previous.slug}`}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>
                    <em>Précédent</em>
                    {previous.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              <span className="nl-reader__dock-position">
                {index + 1} / {lessons.length}
              </span>
              {next ? (
                <Link
                  className="nl-reader__dock-link nl-reader__dock-link--next"
                  href={`/courses/${slug}/${next.slug}`}
                >
                  <span>
                    <em>Suivant</em>
                    {next.title}
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  className="nl-reader__dock-link nl-reader__dock-link--next"
                  href={`/courses/${slug}`}
                >
                  <span>
                    <em>Dernière leçon</em>
                    Terminer le parcours
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </nav>
          ) : null}
        </div>
      </div>
  );

  if (isPreview) {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app">
        <Navbar />
        {content}
        <Footer />
      </main>
    );
  }

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <AppHeader
        displayName={profile?.display_name ?? null}
        role={profile?.role ?? 'STUDENT'}
        active="learning"
      />
      {content}
    </main>
  );
}
