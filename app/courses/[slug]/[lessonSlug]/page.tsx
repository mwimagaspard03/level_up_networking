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
import LessonCompleteButton from '@/src/components/dashboard/LessonCompleteButton';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { getRequestIdentity } from '@/src/lib/auth/server';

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

  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    identity = null;
  }
  if (!identity?.profile) {
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/${lessonSlug}`)}`);
  }
  const profile = identity.profile;
  if (profile.role !== 'STUDENT') redirect(`/courses/${slug}`);

  const { data: enrollment } = await db
    .from('enrollments')
    .select('id')
    .eq('course_id', course.id)
    .eq('user_id', profile.id)
    .maybeSingle();
  if (!enrollment) redirect(`/courses/${slug}`);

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

  const { data: progress } = await db
    .from('lesson_progress')
    .select('lesson_id,completed_at')
    .eq('user_id', profile.id);
  const completedIds = new Set(
    ((progress ?? []) as Array<{ lesson_id: string; completed_at: string | null }>)
      .filter((row) => row.completed_at)
      .map((row) => row.lesson_id),
  );

  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
  const isDone = completedIds.has(lesson.id);

  const paragraphs = (lesson.content ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <main className="nl-app">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="learning"
      />

      <div className="nl-container nl-app__main">
        <Link className="nl-auth__back" href={`/courses/${slug}`}>
          <ArrowLeft size={15} aria-hidden="true" />
          {course.title}
        </Link>

        <div className="nl-reader">
          <article>
            <header className="nl-reader__head">
              <span className="nl-eyebrow">
                Leçon {index + 1} sur {lessons.length}
              </span>
              <h1>{lesson.title}</h1>
            </header>

            <div className="nl-prose">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex}>{paragraph}</p>
                ))
              ) : (
                <p>Cette leçon n’a pas encore de contenu.</p>
              )}
            </div>

            <LessonCompleteButton
              lessonId={lesson.id}
              completed={isDone}
              nextHref={next ? `/courses/${slug}/${next.slug}` : undefined}
            />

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
                <Clock size={14} aria-hidden="true" />~{6 + index * 2} min de lecture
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
    </main>
  );
}
