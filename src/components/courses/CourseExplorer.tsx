'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Search, SearchX, X } from 'lucide-react';
import CourseCard, { type CourseCardData } from './CourseCard';
import {
  CATEGORY_ORDER,
  LEVEL_LABELS,
  categoryLabel,
  courseLevel,
  levelLabel,
  type CourseLevel,
} from '@/src/lib/courses/categories';
import { searchRank } from '@/src/lib/search';

type CourseExplorerProps = {
  courses: CourseCardData[];
  enrolledIds?: string[];
  isAuthenticated?: boolean;
};

type StatusFilter = 'all' | 'todo' | 'started' | 'done';
type SortKey = 'recommande' | 'duree' | 'progression' | 'alpha';

const LEVEL_FILTERS: Array<{ value: CourseLevel; label: string }> = [
  { value: 'debutant', label: 'Débutant' },
  { value: 'intermediaire', label: 'Intermédiaire' },
  { value: 'avance', label: 'Avancé' },
];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Tous les cours' },
  { value: 'todo', label: 'Pas encore commencé' },
  { value: 'started', label: 'En cours' },
  { value: 'done', label: 'Terminé' },
];

function progressOf(course: CourseCardData) {
  const total = course.lessonCount ?? 0;
  const done = course.completedCount ?? 0;
  return { total, done, percent: total > 0 ? Math.round((done / total) * 100) : 0 };
}

function searchContext(course: CourseCardData) {
  return [
    course.description,
    categoryLabel(course.category),
    levelLabel(course.category),
  ];
}

export default function CourseExplorer({
  courses,
  enrolledIds = [],
  isAuthenticated = false,
}: CourseExplorerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [level, setLevel] = useState<'all' | CourseLevel>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortKey>('recommande');

  const categories = useMemo(() => {
    const found = new Set(courses.map((course) => course.category));
    return CATEGORY_ORDER.filter((value) => found.has(value));
  }, [courses]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const course of courses) {
      counts.set(course.category, (counts.get(course.category) ?? 0) + 1);
    }
    return counts;
  }, [courses]);

  const filtered = useMemo(() => {
    const needle = query.trim();
    const rows = courses.filter((course) => {
      const matchesCategory = category === 'all' || course.category === category;
      const courseLevelValue = courseLevel(course.category);
      const matchesLevel =
        level === 'all' ||
        courseLevelValue === 'tous' ||
        courseLevelValue === level;
      const { done, total } = progressOf(course);
      const matchesStatus =
        status === 'all' ||
        (status === 'todo' && done === 0) ||
        (status === 'started' && done > 0 && done < total) ||
        (status === 'done' && total > 0 && done === total);
      const matchesSearch =
        needle.length === 0 ||
        searchRank(needle, course.title, searchContext(course)) > 0;
      return matchesCategory && matchesLevel && matchesStatus && matchesSearch;
    });

    const sorted = [...rows];
    if (sort === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
    } else if (sort === 'duree') {
      sorted.sort((a, b) => (a.minutes ?? 0) - (b.minutes ?? 0));
    } else if (sort === 'progression') {
      sorted.sort((a, b) => {
        const enrolledA = enrolledIds.includes(a.id) ? 1 : 0;
        const enrolledB = enrolledIds.includes(b.id) ? 1 : 0;
        if (enrolledA !== enrolledB) return enrolledB - enrolledA;
        return progressOf(b).percent - progressOf(a).percent;
      });
    } else {
      sorted.sort((a, b) => {
        if (needle.length > 0) {
          const rankDiff =
            searchRank(needle, b.title, searchContext(b)) -
            searchRank(needle, a.title, searchContext(a));
          if (rankDiff !== 0) return rankDiff;
        }
        const rankA = CATEGORY_ORDER.indexOf(a.category);
        const rankB = CATEGORY_ORDER.indexOf(b.category);
        if (rankA !== rankB) return rankA - rankB;
        return a.title.localeCompare(b.title, 'fr');
      });
    }
    return sorted;
  }, [courses, query, category, level, status, sort, enrolledIds]);

  const activeFilters =
    (category !== 'all' ? 1 : 0) +
    (level !== 'all' ? 1 : 0) +
    (status !== 'all' ? 1 : 0) +
    (query.trim() ? 1 : 0);

  type ActiveChip = { key: string; label: string; clear: () => void };
  const activeChips: ActiveChip[] = [];
  if (query.trim()) {
    activeChips.push({
      key: 'query',
      label: `« ${query.trim()} »`,
      clear: () => setQuery(''),
    });
  }
  if (category !== 'all') {
    activeChips.push({
      key: 'category',
      label: categoryLabel(category),
      clear: () => setCategory('all'),
    });
  }
  if (level !== 'all') {
    activeChips.push({
      key: 'level',
      label: LEVEL_LABELS[level],
      clear: () => setLevel('all'),
    });
  }
  if (status !== 'all') {
    activeChips.push({
      key: 'status',
      label:
        STATUS_FILTERS.find((item) => item.value === status)?.label ?? 'Statut',
      clear: () => setStatus('all'),
    });
  }

  function reset() {
    setQuery('');
    setCategory('all');
    setLevel('all');
    setStatus('all');
    setSort('recommande');
  }

  return (
    <div className="nl-catalog">
      <details className="nl-catalog__side" open>
        <summary>Filtres</summary>

        <div className="nl-catalog__group">
          <div className="nl-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un cours…"
              aria-label="Rechercher un cours"
            />
          </div>
        </div>

        <div className="nl-catalog__group">
          <h2>Thème</h2>
          <div className="nl-catalog__options">
            <button
              type="button"
              className="nl-filter-chip"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              Tous les thèmes
              <span>{courses.length}</span>
            </button>
            {categories.map((value) => (
              <button
                type="button"
                key={value}
                className="nl-filter-chip"
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
              >
                {categoryLabel(value)}
                <span>{categoryCounts.get(value) ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="nl-catalog__group">
          <h2>Niveau</h2>
          <div className="nl-catalog__options">
            <button
              type="button"
              className="nl-filter-chip"
              aria-pressed={level === 'all'}
              onClick={() => setLevel('all')}
            >
              Tous les niveaux
            </button>
            {LEVEL_FILTERS.map((item) => (
              <button
                type="button"
                key={item.value}
                className="nl-filter-chip"
                aria-pressed={level === item.value}
                onClick={() => setLevel(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {isAuthenticated ? (
          <div className="nl-catalog__group">
            <h2>Ma progression</h2>
            <div className="nl-catalog__options">
              {STATUS_FILTERS.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className="nl-filter-chip"
                  aria-pressed={status === item.value}
                  onClick={() => setStatus(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className="nl-catalog__reset"
          onClick={reset}
          disabled={activeFilters === 0}
        >
          <RotateCcw size={13} aria-hidden="true" />
          Réinitialiser les filtres
        </button>
      </details>

      <div className="nl-catalog__results">
        <div className="nl-catalog__bar">
          <p role="status" aria-live="polite">
            <b>{filtered.length}</b>{' '}
            {filtered.length === 1 ? 'parcours trouvé' : 'parcours trouvés'}
            {activeFilters > 0 ? (
              <span className="nl-catalog__hint">
                {' '}
                · {activeFilters} filtre{activeFilters > 1 ? 's' : ''} actif
                {activeFilters > 1 ? 's' : ''}
              </span>
            ) : null}
          </p>
          <label className="nl-catalog__sort">
            <span>Trier par</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
            >
              <option value="recommande">Recommandé</option>
              <option value="duree">Durée croissante</option>
              {isAuthenticated ? (
                <option value="progression">Ma progression</option>
              ) : null}
              <option value="alpha">Titre A → Z</option>
            </select>
          </label>
        </div>

        {activeChips.length > 0 ? (
          <ul className="nl-catalog__active" aria-label="Filtres actifs">
            {activeChips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  onClick={chip.clear}
                  aria-label={`Retirer le filtre ${chip.label}`}
                >
                  {chip.label}
                  <X size={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {filtered.length > 0 ? (
          <div className="nl-course-grid">
            {filtered.map((course, index) => {
              const enrolled = enrolledIds.includes(course.id);
              const { done, total } = progressOf(course);
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={index}
                  showProgress={enrolled}
                  actionLabel={
                    !enrolled
                      ? 'Découvrir'
                      : total > 0 && done === total
                        ? 'Revoir'
                        : 'Continuer'
                  }
                />
              );
            })}
          </div>
        ) : (
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <SearchX size={22} />
            </span>
            <h2>
              {query.trim()
                ? `Aucun résultat pour « ${query.trim()} »`
                : 'Aucun cours ne correspond'}
            </h2>
            <p>
              {activeChips.length > 1
                ? 'Plusieurs filtres sont actifs. Retire-en un, ou relance la recherche avec un terme plus court.'
                : 'Essaie un autre mot-clé, ou retire un thème ou un niveau pour voir tous les parcours.'}
            </p>
            <button
              type="button"
              className="nl-btn nl-btn--ghost nl-btn--sm"
              onClick={reset}
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
