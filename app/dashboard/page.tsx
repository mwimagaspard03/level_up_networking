import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { redirect } from 'next/navigation';
import DashboardView, {
  type BadgeRow,
  type DashboardCourse,
  type DashboardStats,
} from '@/src/components/dashboard/DashboardView';
import type { CourseCardData } from '@/src/components/courses/CourseCard';
import { courseLevel } from '@/src/lib/courses/categories';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { readingMinutes } from '@/src/lib/reading';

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
  content: string | null;
};

export default async function DashboardPage() {
  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <WifiOff size={22} />
            </span>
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
  const completedRows = (
    (progressData ?? []) as Array<{
      lesson_id: string;
      completed_at: string | null;
    }>
  ).filter((row) => row.completed_at);
  const completedLessonIds = new Set(
    completedRows.map((row) => row.lesson_id),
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
      .select('id,course_id,title,slug,sort_order,content')
      .in('course_id', courseIds)
      .eq('status', 'published')
      .order('sort_order');
    lessons = (lessonData ?? []) as LessonRow[];
  }

  const lessonsByCourse = new Map<string, LessonRow[]>();
  const minutesByCourse = new Map<string, number>();
  for (const lesson of lessons) {
    const list = lessonsByCourse.get(lesson.course_id) ?? [];
    list.push(lesson);
    lessonsByCourse.set(lesson.course_id, list);
    minutesByCourse.set(
      lesson.course_id,
      (minutesByCourse.get(lesson.course_id) ?? 0) + readingMinutes(lesson.content),
    );
  }

  const enrolledIds = new Set(enrollments.map((row) => row.course_id));

  const enrolledCourses: DashboardCourse[] = enrollments.flatMap((row) => {
    if (!row.courses) return [];
    const list = lessonsByCourse.get(row.course_id) ?? [];
    const next = list.find((lesson) => !completedLessonIds.has(lesson.id));
    return [
      {
        ...row.courses,
        lessonCount: list.length,
        completedCount: list.filter((lesson) => completedLessonIds.has(lesson.id))
          .length,
        minutes: minutesByCourse.get(row.course_id) ?? 0,
        nextLesson: next ? { title: next.title, slug: next.slug } : null,
      },
    ];
  });

  const completedCoursesCount = enrolledCourses.filter(
    (course) =>
      (course.lessonCount ?? 0) > 0 &&
      (course.completedCount ?? 0) >= (course.lessonCount ?? 0),
  ).length;

  // Ordre de lecture : commencés, puis à commencer, puis terminés.
  const courseRank = (course: DashboardCourse) => {
    const total = course.lessonCount ?? 0;
    const done = course.completedCount ?? 0;
    if (total > 0 && done >= total) return 2;
    return done > 0 ? 0 : 1;
  };
  enrolledCourses.sort((a, b) => courseRank(a) - courseRank(b));

  // --- Activité des 7 derniers jours (dates locales du serveur)
  const DAY_LABELS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const dayKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate(),
    ).padStart(2, '0')}`;
  const completedPerDay = new Map<string, number>();
  for (const row of completedRows) {
    if (!row.completed_at) continue;
    const key = dayKey(new Date(row.completed_at));
    completedPerDay.set(key, (completedPerDay.get(key) ?? 0) + 1);
  }
  const now = new Date();
  const activity = Array.from({ length: 7 }, (_, position) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (6 - position),
    );
    const key = dayKey(date);
    return {
      key,
      label: DAY_LABELS[date.getDay()],
      count: completedPerDay.get(key) ?? 0,
      isToday: position === 6,
    };
  });
  const weekLessons = activity.reduce((sum, day) => sum + day.count, 0);

  // --- Temps de lecture restant sur les parcours suivis
  let remainingMinutes = 0;
  for (const course of enrolledCourses) {
    for (const lesson of lessonsByCourse.get(course.id) ?? []) {
      if (!completedLessonIds.has(lesson.id)) {
        remainingMinutes += readingMinutes(lesson.content);
      }
    }
  }

  const recommended = publishedCourses
    .filter((course) => !enrolledIds.has(course.id))
    .sort((a, b) => {
      const rank = { debutant: 0, intermediaire: 1, avance: 2, tous: 3 };
      return rank[courseLevel(a.category)] - rank[courseLevel(b.category)];
    })
    .slice(0, 3)
    .map((course) => {
      const list = lessonsByCourse.get(course.id) ?? [];
      return {
        ...course,
        lessonCount: list.length,
        completedCount: 0,
        minutes: minutesByCourse.get(course.id) ?? 0,
      };
    });

  // --- Cours à reprendre : priorité au parcours commencé mais non terminé
  const isUnfinished = (course: DashboardCourse) =>
    (course.lessonCount ?? 0) > 0 &&
    (course.completedCount ?? 0) < (course.lessonCount ?? 0);
  const resumeCourse =
    enrolledCourses.find(
      (course) => isUnfinished(course) && (course.completedCount ?? 0) > 0,
    ) ??
    enrolledCourses.find(isUnfinished) ??
    null;

  return (
    <DashboardView
      profile={profile}
      stats={stats}
      badges={badges}
      earnedBadgeIds={earnedBadgeIds}
      enrolledCourses={enrolledCourses}
      recommended={recommended}
      resumeCourse={resumeCourse}
      completedCount={completedLessonIds.size}
      completedCoursesCount={completedCoursesCount}
      publishedCount={publishedCourses.length}
      activity={activity}
      weekLessons={weekLessons}
      remainingMinutes={remainingMinutes}
    />
  );
}
