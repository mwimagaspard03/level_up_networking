import Link from 'next/link';
import { ArrowRight, SearchX } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import Footer from '@/src/components/layout/Footer';
import Navbar from '@/src/components/layout/Navbar';
import SearchForm from '@/src/components/layout/SearchForm';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { categoryLabel } from '@/src/lib/courses/categories';
import { searchRank } from '@/src/lib/search';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { pageMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Recherche',
  description: 'Rechercher un cours ou une leçon dans le catalogue.',
  path: '/recherche',
  noIndex: true,
});

type CourseRow = {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string | null;
};

type LessonRow = {
  id: string;
  title: string;
  slug: string;
  course_id: string;
};

const suggestions = ['reseaux', 'subnetting', 'OSPF', 'VLAN', 'IPv6', 'Packet Tracer'];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? '').trim().slice(0, 80);

  let courses: CourseRow[] = [];
  let lessons: Array<LessonRow & { courseSlug: string; courseTitle: string }> = [];
  let unavailable = false;

  if (query) {
    try {
      const supabase = await createSupabaseServerClient();
      const [courseResult, lessonResult] = await Promise.all([
        supabase
          .from('courses')
          .select('id,title,slug,category,description')
          .eq('status', 'published')
          .order('title')
          .limit(300),
        supabase
          .from('lessons')
          .select('id,title,slug,course_id')
          .eq('status', 'published')
          .order('title')
          .limit(500),
      ]);

      if (courseResult.error || lessonResult.error) {
        unavailable = true;
      } else {
        courses = ((courseResult.data ?? []) as CourseRow[])
          .map((course) => ({
            course,
            rank: searchRank(query, course.title, [
              course.description,
              categoryLabel(course.category),
            ]),
          }))
          .filter((row) => row.rank > 0)
          .sort(
            (a, b) =>
              b.rank - a.rank ||
              a.course.title.localeCompare(b.course.title, 'fr'),
          )
          .slice(0, 20)
          .map((row) => row.course);

        const matchedLessons = ((lessonResult.data ?? []) as LessonRow[])
          .map((lesson) => ({
            lesson,
            rank: searchRank(query, lesson.title),
          }))
          .filter((row) => row.rank > 0)
          .sort(
            (a, b) =>
              b.rank - a.rank ||
              a.lesson.title.localeCompare(b.lesson.title, 'fr'),
          )
          .slice(0, 30)
          .map((row) => row.lesson);

        const courseIds = Array.from(
          new Set(matchedLessons.map((lesson) => lesson.course_id)),
        );

        if (courseIds.length > 0) {
          const { data: related } = await supabase
            .from('courses')
            .select('id,title,slug,status')
            .in('id', courseIds);
          const byId = new Map(
            ((related ?? []) as Array<{
              id: string;
              title: string;
              slug: string;
              status: string;
            }>)
              .filter((course) => course.status === 'published')
              .map((course) => [course.id, course]),
          );

          lessons = matchedLessons.flatMap((lesson) => {
            const course = byId.get(lesson.course_id);
            return course
              ? [
                  {
                    ...lesson,
                    courseSlug: course.slug,
                    courseTitle: course.title,
                  },
                ]
              : [];
          });
        }
      }
    } catch {
      unavailable = true;
    }
  }

  let profile: { display_name: string | null; role: 'OWNER' | 'ADMIN' | 'STUDENT' } | null =
    null;
  try {
    profile = (await getRequestIdentity())?.profile ?? null;
  } catch {
    profile = null;
  }

  const total = courses.length + lessons.length;

  const content = (
    <div className="nl-container nl-search-page">
      <div className="nl-search-page__head">
        <span className="nl-eyebrow">Recherche</span>
        <h1>{query ? `Résultats pour « ${query} »` : 'Chercher un cours ou une leçon'}</h1>
        <p>
          Tape un thème, un protocole ou un titre. La recherche ignore les
          accents et porte sur les parcours, leurs thèmes et les titres de
          leçons.
        </p>
        <SearchForm
          id="nl-search-page"
          defaultValue={query}
          label="Rechercher un cours ou une leçon"
          placeholder="Subnetting, OSPF, VLAN…"
          className="nl-search--page"
        />
      </div>

      {!query ? (
        <div className="nl-search-page__suggestions">
          <span>Essaie par exemple :</span>
          <div>
            {suggestions.map((suggestion) => (
              <Link key={suggestion} href={`/recherche?q=${encodeURIComponent(suggestion)}`}>
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      ) : unavailable ? (
        <p className="nl-notice">
          La recherche est indisponible pour le moment. Réessaie dans un instant.
        </p>
      ) : total === 0 ? (
        <div className="nl-empty">
          <span className="nl-empty__icon" aria-hidden="true">
            <SearchX size={22} />
          </span>
          <h2>Aucun résultat</h2>
          <p>
            Aucun parcours ni leçon ne contient « {query} ». Essaie un terme plus
            court, ou parcours le catalogue.
          </p>
          <Link className="nl-btn nl-btn--ghost nl-btn--sm" href="/courses">
            Ouvrir le catalogue
          </Link>
        </div>
      ) : (
        <div className="nl-search-page__results">
          <p className="nl-search-page__count" role="status" aria-live="polite">
            <b>{total}</b> résultat{total > 1 ? 's' : ''}
          </p>

          {courses.length > 0 ? (
            <section className="nl-search-group" aria-labelledby="search-courses">
              <h2 id="search-courses">
                Parcours <span>{courses.length}</span>
              </h2>
              <ul>
                {courses.map((course) => (
                  <li key={course.id}>
                    <Link href={`/courses/${course.slug}`}>
                      <b>{course.title}</b>
                      <span>
                        {categoryLabel(course.category)}
                        {course.description ? ` · ${course.description}` : ''}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {lessons.length > 0 ? (
            <section className="nl-search-group" aria-labelledby="search-lessons">
              <h2 id="search-lessons">
                Leçons <span>{lessons.length}</span>
              </h2>
              <ul>
                {lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link href={`/courses/${lesson.courseSlug}/${lesson.slug}`}>
                      <b>{lesson.title}</b>
                      <span>{lesson.courseTitle}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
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
        {content}
      </main>
    );
  }

  return (
    <div className="nl-page">
      <Navbar />
      <main tabIndex={-1} id="main-content">{content}</main>
      <Footer />
    </div>
  );
}
