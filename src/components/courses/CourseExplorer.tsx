'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import CourseCard, { type CourseCardData } from './CourseCard';
import { categoryLabel } from '@/src/lib/courses/categories';

type CourseExplorerProps = {
  courses: CourseCardData[];
  enrolledIds?: string[];
};

export default function CourseExplorer({
  courses,
  enrolledIds = [],
}: CourseExplorerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const found = new Set(courses.map((course) => course.category));
    return Array.from(found);
  }, [courses]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesCategory = category === 'all' || course.category === category;
      const matchesQuery =
        needle.length === 0 ||
        course.title.toLowerCase().includes(needle) ||
        (course.description ?? '').toLowerCase().includes(needle) ||
        categoryLabel(course.category).toLowerCase().includes(needle);
      return matchesCategory && matchesQuery;
    });
  }, [courses, query, category]);

  return (
    <>
      <div className="nl-filters">
        <div className="nl-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un cours, un thème…"
            aria-label="Rechercher un cours"
          />
        </div>

        <button
          type="button"
          className="nl-chip"
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          Tous
        </button>

        {categories.map((value) => (
          <button
            type="button"
            key={value}
            className="nl-chip"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
          >
            {categoryLabel(value)}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <>
          <p
            style={{
              margin: '0 0 1rem',
              color: 'var(--nl2-muted)',
              fontSize: '0.8rem',
            }}
          >
            {filtered.length} parcours {filtered.length > 1 ? 'disponibles' : 'disponible'}
          </p>
          <div className="nl-course-grid">
            {filtered.map((course, index) => {
              const enrolled = enrolledIds.includes(course.id);
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={index}
                  showProgress={enrolled}
                  actionLabel={enrolled ? 'Continuer' : 'Découvrir'}
                />
              );
            })}
          </div>
        </>
      ) : (
        <div className="nl-empty">
          <h2>Aucun cours ne correspond</h2>
          <p>
            Essaie un autre mot-clé ou retire le filtre de catégorie pour voir
            tous les parcours.
          </p>
          <button
            type="button"
            className="nl-btn nl-btn--ghost nl-btn--sm"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}
    </>
  );
}
