import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
} from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import Navbar from '@/src/components/layout/Navbar';
import Footer from '@/src/components/layout/Footer';
import LessonCompleteButton from '@/src/components/dashboard/LessonCompleteButton';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { renderMarkdown } from '@/src/lib/markdown';
import { readingMinutes } from '@/src/lib/reading';

export const dynamic = 'force-dynamic';

type LessonSummary = {
  id: string;
  title: string;
  slug: string;
  sort_order: number;
};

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
      <main className="nl-app">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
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

  const content = (
      <div className="nl-container nl-app__main">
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
          <article>
            <header className="nl-reader__head">
              <span className="nl-eyebrow">
                Leçon {index + 1} sur {lessons.length}
              </span>
              <h1>{lesson.title}</h1>
            </header>

            <div className="nl-prose">
              {lesson.content?.trim() ? (
                renderMarkdown(lesson.content)
              ) : (
                <p>Cette leçon n’a pas encore de contenu.</p>
              )}
            </div>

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
              />
            )}

            <nav
              className="nl-reader__actions"
              aria-label="Navigation entre les leçons"
            >
              {previous ? (
                <Link
                  className="nl-btn nl-btn--ghost nl-btn--sm"
                  href={`/courses/${slug}/${previous.slug}`}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Précédent
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  className="nl-btn nl-btn--ghost nl-btn--sm"
                  href={`/courses/${slug}/${next.slug}`}
                >
                  Suivant
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  className="nl-btn nl-btn--primary nl-btn--sm"
                  href={`/courses/${slug}`}
                >
                  Terminer le parcours
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </nav>
          </article>

          <aside className="nl-reader__side">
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
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="nl-panel">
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
                <Clock size={14} aria-hidden="true" />~{readingMinutes(lesson.content)} min de lecture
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
        </div>
      </div>
  );

  if (isPreview) {
    return (
      <main className="nl-app">
        <Navbar />
        {content}
        <Footer />
      </main>
    );
  }

  return (
    <main className="nl-app">
      <AppHeader
        displayName={profile?.display_name ?? null}
        role={profile?.role ?? 'STUDENT'}
        active="learning"
      />
      {content}
    </main>
  );
}
