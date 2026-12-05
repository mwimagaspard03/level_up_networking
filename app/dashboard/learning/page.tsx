import Link from 'next/link';
import { Compass } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import CourseCard, {
  type CourseCardData,
} from '@/src/components/courses/CourseCard';
import { requireRole } from '@/src/lib/auth/guards';

export const dynamic = 'force-dynamic';

type EnrollmentRow = {
  id: string;
  course_id: string;
  courses: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    category: string;
  } | null;
};

export default async function LearningPage() {
  const { client, profile } = await requireRole(['STUDENT']);

  const { data } = await client
    .from('enrollments')
    .select('id,course_id,courses(id,title,slug,description,category)')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as unknown as EnrollmentRow[];

  const { data: progressData } = await client
    .from('lesson_progress')
    .select('lesson_id,completed_at')
    .eq('user_id', profile.id);
  const completed = new Set(
    ((progressData ?? []) as Array<{ lesson_id: string; completed_at: string | null }>)
      .filter((row) => row.completed_at)
      .map((row) => row.lesson_id),
  );

  const courseIds = rows.map((row) => row.course_id);
  const lessonsByCourse = new Map<string, string[]>();
  if (courseIds.length > 0) {
    const { data: lessonData } = await client
      .from('lessons')
      .select('id,course_id')
      .in('course_id', courseIds)
      .eq('status', 'published');
    for (const lesson of (lessonData ?? []) as Array<{
      id: string;
      course_id: string;
    }>) {
      const list = lessonsByCourse.get(lesson.course_id) ?? [];
      list.push(lesson.id);
      lessonsByCourse.set(lesson.course_id, list);
    }
  }

  const courses: CourseCardData[] = rows.flatMap((row) => {
    if (!row.courses) return [];
    const lessonIds = lessonsByCourse.get(row.course_id) ?? [];
    return [
      {
        ...row.courses,
        lessonCount: lessonIds.length,
        completedCount: lessonIds.filter((id) => completed.has(id)).length,
      },
    ];
  });

  const finished = courses.filter(
    (course) => (course.lessonCount ?? 0) > 0 && (course.completedCount ?? 0) >= (course.lessonCount ?? 1),
  );
  const active = courses.filter((course) => !finished.includes(course));

  // Complète l'affichage si l'utilisateur n'a aucun parcours : suggestions.
  let suggestions: CourseCardData[] = [];
  if (courses.length === 0) {
    const { data: published } = await client
      .from('courses')
      .select('id,title,slug,description,category')
      .eq('status', 'published')
      .limit(3);
    suggestions = ((published ?? []) as Array<
      Omit<CourseCardData, 'lessonCount'>
    >).map((course) => ({ ...course, lessonCount: 4, completedCount: 0 }));
  }

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="learning"
      />

      <div className="nl-container nl-app__main">
        <div className="nl-page-head">
          <div>
            <span className="nl-eyebrow">Mon apprentissage</span>
            <h1>Mes parcours</h1>
            <p>
              {courses.length > 0
                ? `${courses.length} parcours suivi${courses.length > 1 ? 's' : ''} · ${completed.size} leçon${completed.size > 1 ? 's' : ''} terminée${completed.size > 1 ? 's' : ''}.`
                : 'Tu n’as pas encore rejoint de parcours. Le catalogue est gratuit et ouvert.'}
            </p>
          </div>
          <div className="nl-page-head__actions">
            <Link className="nl-btn nl-btn--ghost" href="/courses">
              Explorer le catalogue
            </Link>
          </div>
        </div>

        {active.length > 0 ? (
          <section style={{ marginBottom: '2.2rem' }} aria-labelledby="active-title">
            <div className="nl-panel__head">
              <h2 id="active-title">En cours</h2>
            </div>
            <div className="nl-course-grid">
              {active.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  showProgress
                  actionLabel="Continuer"
                />
              ))}
            </div>
          </section>
        ) : null}

        {finished.length > 0 ? (
          <section style={{ marginBottom: '2.2rem' }} aria-labelledby="done-title">
            <div className="nl-panel__head">
              <h2 id="done-title">Terminés</h2>
            </div>
            <div className="nl-course-grid">
              {finished.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  showProgress
                  actionLabel="Revoir"
                />
              ))}
            </div>
          </section>
        ) : null}

        {courses.length === 0 ? (
          <>
            <div className="nl-empty" style={{ marginBottom: '2rem' }}>
              <span className="nl-empty__icon" aria-hidden="true">
                <Compass size={22} />
              </span>
              <h2>Pas encore inscrit</h2>
              <p>
                Choisis un parcours dans le catalogue : l’inscription prend un
                clic et débloque toutes les leçons.
              </p>
              <Link className="nl-btn nl-btn--primary" href="/courses">
                Découvrir les cours
              </Link>
            </div>

            {suggestions.length > 0 ? (
              <section aria-labelledby="suggestions-title">
                <div className="nl-panel__head">
                  <h2 id="suggestions-title">Pour commencer</h2>
                </div>
                <div className="nl-course-grid">
                  {suggestions.map((course) => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </main>
  );
}
