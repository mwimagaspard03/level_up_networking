import Link from 'next/link';
import { BookOpen, LibraryBig } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import Navbar from '@/src/components/layout/Navbar';
import Footer from '@/src/components/layout/Footer';
import CourseExplorer from '@/src/components/courses/CourseExplorer';
import type { CourseCardData } from '@/src/components/courses/CourseCard';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { readingMinutes } from '@/src/lib/reading';
import { pageMetadata } from '@/src/lib/seo';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Catalogue des cours',
  description:
    'Parcours guidés en réseaux informatiques : fondamentaux, IPv4, subnetting, Packet Tracer. Cours et quiz gratuits.',
  path: '/courses',
});

export default async function CoursesPage() {
  let courses: CourseCardData[] = [];
  let unavailable = false;
  let profile: { id: string; display_name: string | null; role: 'OWNER' | 'ADMIN' | 'STUDENT' } | null =
    null;
  let enrolledIds: string[] = [];

  try {
    const identity = await getRequestIdentity();
    profile = identity.profile;
  } catch {
    profile = null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('courses')
      .select('id,title,slug,description,category')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) {
      unavailable = true;
    } else {
      const rows = (data ?? []) as Array<Omit<CourseCardData, 'lessonCount'>>;
      const ids = rows.map((row) => row.id);

      // Leçons publiées, regroupées par cours (compteurs, progression, durée).
      const lessonsByCourse = new Map<string, string[]>();
      const minutesByCourse = new Map<string, number>();
      if (ids.length > 0) {
        const { data: lessons } = await supabase
          .from('lessons')
          .select('id,course_id,content')
          .in('course_id', ids)
          .eq('status', 'published');
        for (const lesson of (lessons ?? []) as Array<{
          id: string;
          course_id: string;
          content: string | null;
        }>) {
          const list = lessonsByCourse.get(lesson.course_id) ?? [];
          list.push(lesson.id);
          lessonsByCourse.set(lesson.course_id, list);
          minutesByCourse.set(
            lesson.course_id,
            (minutesByCourse.get(lesson.course_id) ?? 0) +
              readingMinutes(lesson.content),
          );
        }
      }

      let completed = new Set<string>();
      if (profile) {
        const { data: progress } = await supabase
          .from('lesson_progress')
          .select('lesson_id,completed_at')
          .eq('user_id', profile.id);
        completed = new Set(
          ((progress ?? []) as Array<{
            lesson_id: string;
            completed_at: string | null;
          }>)
            .filter((row) => row.completed_at)
            .map((row) => row.lesson_id),
        );

        const { data: enrollments } = await supabase
          .from('enrollments')
          .select('course_id')
          .eq('user_id', profile.id);
        enrolledIds = ((enrollments ?? []) as Array<{ course_id: string }>).map(
          (row) => row.course_id,
        );
      }

      courses = rows.map((row) => {
        const lessonIds = lessonsByCourse.get(row.id) ?? [];
        return {
          ...row,
          lessonCount: lessonIds.length,
          completedCount: lessonIds.filter((id) => completed.has(id)).length,
          minutes: minutesByCourse.get(row.id) ?? 0,
        };
      });
    }
  } catch {
    unavailable = true;
  }

  const body = (
    <div className="nl-container nl-app__main">
      <div className="nl-page-head">
        <div>
          <span className="nl-eyebrow">Catalogue</span>
          <h1>Cours de réseaux informatiques</h1>
          <p>
            Des parcours guidés, courts et pratiques. Chaque cours se termine par
            un quiz corrigé immédiatement pour valider tes acquis.
          </p>
        </div>
        {!profile ? (
          <div className="nl-page-head__actions">
            <Link className="nl-btn nl-btn--primary" href="/signup">
              Créer mon compte gratuit
            </Link>
          </div>
        ) : null}
      </div>

      {unavailable ? (
        <div className="nl-empty">
          <span className="nl-empty__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <h2>Catalogue temporairement indisponible</h2>
          <p>
            La connexion à la base de données n’est pas configurée sur cet
            environnement. Réessaie plus tard.
          </p>
        </div>
      ) : courses.length === 0 ? (
        <div className="nl-empty">
          <span className="nl-empty__icon" aria-hidden="true">
            <LibraryBig size={22} />
          </span>
          <h2>Les premiers cours arrivent</h2>
          <p>
            Aucun cours publié pour le moment. Les parcours fondamentaux seront
            disponibles très bientôt.
          </p>
        </div>
      ) : (
        <CourseExplorer
          courses={courses}
          enrolledIds={enrolledIds}
          isAuthenticated={Boolean(profile)}
        />
      )}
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
        {body}
      </main>
    );
  }

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <Navbar />
      {body}
      <Footer />
    </main>
  );
}
