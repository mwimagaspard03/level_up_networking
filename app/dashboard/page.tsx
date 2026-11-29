import Link from 'next/link';
import { redirect } from 'next/navigation';
import DashboardView, {
  type BadgeRow,
  type DashboardStats,
} from '@/src/components/dashboard/DashboardView';
import type { CourseCardData } from '@/src/components/courses/CourseCard';
import { getRequestIdentity } from '@/src/lib/auth/server';

export const dynamic = 'force-dynamic';

type EnrollmentRow = {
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
};

export default async function DashboardPage() {
  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    return (
      <main className="nl-app">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <h1>Connexion indisponible</h1>
            <p>La configuration d’authentification n’est pas encore disponible.</p>
            <Link className="nl-btn nl-btn--primary" href="/login">
              Retour à la connexion
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!identity.profile) redirect('/login?next=%2Fdashboard');

  const { client, profile } = identity;

  // --- Statistiques de jeu (tolérant si la migration n'est pas encore appliquée)
  let stats: DashboardStats = {
    xp: 0,
    streak_days: 0,
    last_activity_date: null,
  };
  try {
    const { data, error } = await client
      .from('user_stats')
      .select('xp,streak_days,last_activity_date')
      .eq('user_id', profile.id)
      .maybeSingle();
    if (!error && data) stats = data as DashboardStats;
  } catch {
    /* table absente : valeurs par défaut */
  }

  // --- Badges
  let badges: BadgeRow[] = [];
  let earnedBadgeIds = new Set<string>();
  try {
    const { data: badgeRows } = await client
      .from('badges')
      .select('id,slug,name,description,icon')
      .order('name');
    badges = (badgeRows ?? []) as BadgeRow[];

    const { data: earned } = await client
      .from('user_badges')
      .select('badge_id')
      .eq('user_id', profile.id);
    earnedBadgeIds = new Set(
      ((earned ?? []) as Array<{ badge_id: string }>).map((row) => row.badge_id),
    );
  } catch {
    badges = [];
  }

  // --- Inscriptions et progression
  const { data: enrollmentData } = await client
    .from('enrollments')
    .select('course_id,courses(id,title,slug,description,category)')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });
  const enrollments = (enrollmentData ?? []) as unknown as EnrollmentRow[];

  const { data: progressData } = await client
    .from('lesson_progress')
    .select('lesson_id,completed_at')
    .eq('user_id', profile.id);
  const completedLessonIds = new Set(
    ((progressData ?? []) as Array<{ lesson_id: string; completed_at: string | null }>)
      .filter((row) => row.completed_at)
      .map((row) => row.lesson_id),
  );

  // --- Catalogue publié (recommandations et compteurs)
  const { data: courseData } = await client
    .from('courses')
    .select('id,title,slug,description,category')
    .eq('status', 'published')
    .order('created_at', { ascending: false });
  const publishedCourses = (courseData ?? []) as Array<
    Omit<CourseCardData, 'lessonCount' | 'completedCount'>
  >;

  const courseIds = publishedCourses.map((course) => course.id);
  let lessons: LessonRow[] = [];
  if (courseIds.length > 0) {
    const { data: lessonData } = await client
      .from('lessons')
      .select('id,course_id,title,slug,sort_order')
      .in('course_id', courseIds)
      .eq('status', 'published')
      .order('sort_order');
    lessons = (lessonData ?? []) as LessonRow[];
  }

  const lessonsByCourse = new Map<string, LessonRow[]>();
  for (const lesson of lessons) {
    const list = lessonsByCourse.get(lesson.course_id) ?? [];
    list.push(lesson);
    lessonsByCourse.set(lesson.course_id, list);
  }

  const enrolledIds = new Set(enrollments.map((row) => row.course_id));

  const enrolledCourses: CourseCardData[] = enrollments.flatMap((row) => {
    if (!row.courses) return [];
    const list = lessonsByCourse.get(row.course_id) ?? [];
    return [
      {
        ...row.courses,
        lessonCount: list.length,
        completedCount: list.filter((lesson) => completedLessonIds.has(lesson.id))
          .length,
      },
    ];
  });

  const recommended = publishedCourses
    .filter((course) => !enrolledIds.has(course.id))
    .slice(0, 3)
    .map((course) => {
      const list = lessonsByCourse.get(course.id) ?? [];
      return { ...course, lessonCount: list.length, completedCount: 0 };
    });

  // --- Cours à reprendre
  const inProgress = enrolledCourses.find(
    (course) =>
      (course.lessonCount ?? 0) > 0 &&
      (course.completedCount ?? 0) < (course.lessonCount ?? 0),
  );
  const resumeCourse = inProgress ?? enrolledCourses[0] ?? null;
  let resumeLesson: { title: string; slug: string } | null = null;
  if (resumeCourse) {
    const list = lessonsByCourse.get(resumeCourse.id) ?? [];
    const next = list.find((lesson) => !completedLessonIds.has(lesson.id));
    resumeLesson = next ? { title: next.title, slug: next.slug } : null;
  }

  return (
    <DashboardView
      profile={profile}
      stats={stats}
      badges={badges}
      earnedBadgeIds={earnedBadgeIds}
      enrolledCourses={enrolledCourses}
      recommended={recommended}
      resumeCourse={resumeCourse}
      resumeLesson={resumeLesson}
      completedCount={completedLessonIds.size}
    />
  );
}
