import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import ResumePanel from '@/src/components/dashboard/ResumePanel';
import CourseCard, {
  type CourseCardData,
} from '@/src/components/courses/CourseCard';
import { requireRole } from '@/src/lib/auth/guards';
import { CATEGORY_ORDER, courseLevel } from '@/src/lib/courses/categories';
import { formatDuration, readingMinutes } from '@/src/lib/reading';
import { noIndexMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = noIndexMetadata(
  'Mes parcours',
  'Tes parcours, ta progression et ta prochaine leçon sur NETWORKING LEVEL UP.',
  '/dashboard/learning',
);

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

type LessonRow = {
  id: string;
  course_id: string;
  title: string;
  slug: string;
  sort_order: number;
  content: string | null;
};

type LearningCourse = CourseCardData & {
  nextLesson: { title: string; slug: string } | null;
};

function courseIsComplete(course: LearningCourse) {
  const total = course.lessonCount ?? 0;
  const done = course.completedCount ?? 0;
  return total > 0 && done >= total;
}

function courseStarted(course: LearningCourse) {
  return (course.completedCount ?? 0) > 0;
}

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
  const lessonsByCourse = new Map<string, LessonRow[]>();
  const minutesByCourse = new Map<string, number>();
  if (courseIds.length > 0) {
    const { data: lessonData } = await client
      .from('lessons')
      .select('id,course_id,title,slug,sort_order,content')
      .in('course_id', courseIds)
      .eq('status', 'published')
      .order('sort_order');
    for (const lesson of (lessonData ?? []) as LessonRow[]) {
      const list = lessonsByCourse.get(lesson.course_id) ?? [];
      list.push(lesson);
      lessonsByCourse.set(lesson.course_id, list);
      minutesByCourse.set(
        lesson.course_id,
        (minutesByCourse.get(lesson.course_id) ?? 0) + readingMinutes(lesson.content),
      );
    }
  }

  const courses: LearningCourse[] = rows.flatMap((row) => {
    if (!row.courses) return [];
    const lessons = lessonsByCourse.get(row.course_id) ?? [];
    const next = lessons.find((lesson) => !completed.has(lesson.id));
    return [
      {
        ...row.courses,
        lessonCount: lessons.length,
        completedCount: lessons.filter((lesson) => completed.has(lesson.id)).length,
        minutes: minutesByCourse.get(row.course_id) ?? 0,
        nextLesson: next ? { title: next.title, slug: next.slug } : null,
      },
    ];
  });

  const toResume = courses.filter(
    (course) =>
      (course.lessonCount ?? 0) > 0 &&
      courseStarted(course) &&
      !courseIsComplete(course),
  );
  const toStart = courses.filter(
    (course) =>
      (course.lessonCount ?? 0) > 0 &&
      !courseStarted(course) &&
      !courseIsComplete(course),
  );
  const finished = courses.filter(courseIsComplete);
  const upcoming = courses.filter((course) => (course.lessonCount ?? 0) === 0);

  const resumeCourse = toResume[0] ?? toStart[0] ?? finished[0] ?? null;

  const completedInCourses = courses.reduce(
    (total, course) => total + (course.completedCount ?? 0),
    0,
  );

  const remainingMinutes = courses.reduce((total, course) => {
    const count = course.lessonCount ?? 0;
    if (count === 0) return total;
    const done = course.completedCount ?? 0;
    const remaining = Math.max(0, 1 - done / count);
    return total + Math.round((course.minutes ?? 0) * remaining);
  }, 0);

  // Complète l'affichage si l'utilisateur n'a aucun parcours : suggestions réelles.
  let suggestions: LearningCourse[] = [];
  if (courses.length === 0) {
    const levelRank = { debutant: 0, intermediaire: 1, avance: 2, tous: 3 };
    const { data: published } = await client
      .from('courses')
      .select('id,title,slug,description,category')
      .eq('status', 'published')
      .order('created_at');

    const publishedCourses = (published ?? []) as Array<
      Omit<CourseCardData, 'lessonCount' | 'completedCount' | 'minutes'>
    >;

    const publishedIds = publishedCourses.map((course) => course.id);
    const counts = new Map<string, { lessons: number; minutes: number }>();

    if (publishedIds.length > 0) {
      const { data: lessonData } = await client
        .from('lessons')
        .select('id,course_id,content')
        .in('course_id', publishedIds)
        .eq('status', 'published');
      for (const lesson of (lessonData ?? []) as Array<{
        id: string;
        course_id: string;
        content: string | null;
      }>) {
        const current = counts.get(lesson.course_id) ?? { lessons: 0, minutes: 0 };
        counts.set(lesson.course_id, {
          lessons: current.lessons + 1,
          minutes: current.minutes + readingMinutes(lesson.content),
        });
      }
    }

    suggestions = publishedCourses.map((course) => ({
      ...course,
      lessonCount: counts.get(course.id)?.lessons ?? 0,
      completedCount: 0,
      minutes: counts.get(course.id)?.minutes ?? 0,
      nextLesson: null,
    }));
    suggestions.sort(
      (a, b) =>
        levelRank[courseLevel(a.category)] - levelRank[courseLevel(b.category)] ||
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
    );
    suggestions = suggestions.slice(0, 3);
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
                ? `${courses.length} parcours suivi${courses.length > 1 ? 's' : ''} · ${completedInCourses} leçon${completedInCourses > 1 ? 's' : ''} terminée${completedInCourses > 1 ? 's' : ''}${remainingMinutes > 0 ? ` · ≈ ${formatDuration(remainingMinutes)} restantes` : ''}.`
                : 'Tu n’as pas encore rejoint de parcours. Le catalogue est gratuit et ouvert.'}
            </p>
          </div>
          <div className="nl-page-head__actions">
            <Link className="nl-btn nl-btn--ghost" href="/courses">
              Explorer le catalogue
            </Link>
          </div>
        </div>

        {resumeCourse ? (
          <div style={{ marginBottom: '2.2rem' }}>
            <ResumePanel course={resumeCourse} />
          </div>
        ) : null}

        {toResume.length > 0 ? (
          <section style={{ marginBottom: '2.2rem' }} aria-labelledby="resume-list-title">
            <div className="nl-panel__head">
              <h2 id="resume-list-title">À reprendre</h2>
            </div>
            <div className="nl-course-grid">
              {toResume.map((course) => (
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

        {toStart.length > 0 ? (
          <section style={{ marginBottom: '2.2rem' }} aria-labelledby="start-list-title">
            <div className="nl-panel__head">
              <h2 id="start-list-title">À commencer</h2>
            </div>
            <div className="nl-course-grid">
              {toStart.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  showProgress
                  actionLabel="Commencer"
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

        {upcoming.length > 0 ? (
          <section style={{ marginBottom: '2.2rem' }} aria-labelledby="upcoming-title">
            <div className="nl-panel__head">
              <h2 id="upcoming-title">Bientôt disponible</h2>
            </div>
            <div className="nl-course-grid">
              {upcoming.map((course) => (
                <CourseCard key={course.id} course={course} actionLabel="Ouvrir" />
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
