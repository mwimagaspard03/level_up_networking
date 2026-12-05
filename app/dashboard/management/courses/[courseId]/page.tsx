import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import AssessmentManager from '@/src/components/dashboard/AssessmentManager';
import LessonManager from '@/src/components/dashboard/LessonManager';
import { requireRole } from '@/src/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function ManageCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { client, profile } = await requireRole(['OWNER', 'ADMIN']);
  const { courseId } = await params;

  const { data: course } = await client
    .from('courses')
    .select('id,title,slug,status')
    .eq('id', courseId)
    .maybeSingle();
  if (!course) notFound();

  let lessons: Array<{
    id: string;
    title: string;
    slug: string;
    content: string;
    status: 'draft' | 'published';
    sort_order: number;
    module_id: string | null;
  }> = [];
  const lessonQuery = await client
    .from('lessons')
    .select('id,title,slug,content,status,sort_order,module_id')
    .eq('course_id', courseId)
    .order('sort_order');
  if (lessonQuery.error) {
    const fallback = await client
      .from('lessons')
      .select('id,title,slug,content,status,sort_order')
      .eq('course_id', courseId)
      .order('sort_order');
    lessons = (fallback.data ?? []).map((lesson) => ({
      ...lesson,
      module_id: null,
    }));
  } else {
    lessons = (lessonQuery.data ?? []).map((lesson) => ({
      ...lesson,
      module_id: lesson.module_id ?? null,
    }));
  }

  const { data: moduleRows, error: modulesError } = await client
    .from('modules')
    .select('id,title,sort_order')
    .eq('course_id', courseId)
    .order('sort_order');
  const modules = modulesError ? [] : moduleRows ?? [];

  const lessonOptions = lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
  }));

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="management"
      />

      <div className="nl-container nl-app__main">
        <Link className="nl-auth__back" href="/dashboard/management">
          <ArrowLeft size={15} aria-hidden="true" />
          Centre de gestion
        </Link>

        <div className="nl-page-head">
          <div>
            <span className="nl-eyebrow">Gestion du cours</span>
            <h1>{course.title}</h1>
            <p>
              État : {course.status} · {lessons.length} leçon
              {lessons.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="nl-page-head__actions">
            <Link className="nl-btn nl-btn--ghost nl-btn--sm" href={`/courses/${course.slug}`}>
              Voir le parcours public
            </Link>
          </div>
        </div>

        <section className="management-card">
          <LessonManager
            courseId={course.id}
            modules={modules}
            modulesReady={!modulesError}
            initial={lessons.map((lesson) => ({
              ...lesson,
              content: lesson.content ?? '',
              module_id: lesson.module_id ?? null,
            }))}
          />
        </section>

        <AssessmentManager courseId={course.id} lessons={lessonOptions} />
      </div>
    </main>
  );
}
