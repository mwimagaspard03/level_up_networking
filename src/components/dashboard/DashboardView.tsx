import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  Flame,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import ResumePanel from '@/src/components/dashboard/ResumePanel';
import CourseCard, {
  type CourseCardData,
} from '@/src/components/courses/CourseCard';
import { getLevelProgress, levelTitle } from '@/src/lib/gamification/levels';
import { categoryLabel } from '@/src/lib/courses/categories';
import { formatDuration } from '@/src/lib/reading';

export type BadgeRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
};

export type DashboardStats = {
  xp: number;
  streak_days: number;
  last_activity_date: string | null;
};

export type DashboardProfile = {
  display_name: string | null;
  role: 'OWNER' | 'ADMIN' | 'STUDENT';
};

/** Cours suivi, enrichi de sa prochaine leçon et de sa durée réelle. */
export type DashboardCourse = CourseCardData & {
  nextLesson: { title: string; slug: string } | null;
};

/** Jour d'activité affiché dans la bande des sept derniers jours. */
export type ActivityDay = {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
};

type DashboardViewProps = {
  profile: DashboardProfile;
  stats: DashboardStats;
  badges: BadgeRow[];
  earnedBadgeIds: Set<string>;
  enrolledCourses: DashboardCourse[];
  recommended: CourseCardData[];
  resumeCourse: DashboardCourse | null;
  completedCount: number;
  completedCoursesCount: number;
  publishedCount: number;
  activity: ActivityDay[];
  weekLessons: number;
  remainingMinutes: number;
};

const BADGE_ICONS: Record<string, LucideIcon> = {
  star: Star,
  zap: Zap,
  target: Target,
  trophy: Trophy,
  flame: Flame,
  award: Award,
};

const FALLBACK_BADGES: BadgeRow[] = [
  { id: 'first-lesson', slug: 'first-lesson', name: 'Premier pas', description: 'Terminer sa première leçon.', icon: 'star' },
  { id: 'ten-lessons', slug: 'ten-lessons', name: 'Marathon', description: 'Terminer 10 leçons.', icon: 'zap' },
  { id: 'first-quiz', slug: 'first-quiz', name: 'Premier quiz', description: 'Soumettre son premier quiz.', icon: 'target' },
  { id: 'perfect-quiz', slug: 'perfect-quiz', name: 'Quiz parfait', description: 'Obtenir 100 % à un quiz.', icon: 'trophy' },
  { id: 'streak-7', slug: 'streak-7', name: '7 jours', description: 'Apprendre 7 jours d’affilée.', icon: 'flame' },
  { id: 'course-complete', slug: 'course-complete', name: 'Cours terminé', description: 'Terminer un cours complet.', icon: 'award' },
];

function effectiveStreak(streak: number, last: string | null): number {
  if (!last || streak <= 0) return 0;
  const today = new Date();
  const then = new Date(`${last}T00:00:00`);
  const days = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(then.getFullYear(), then.getMonth(), then.getDate())) /
      86_400_000,
  );
  return days <= 1 ? streak : 0;
}

export default function DashboardView({
  profile,
  stats,
  badges,
  earnedBadgeIds,
  enrolledCourses,
  recommended,
  resumeCourse,
  completedCount,
  completedCoursesCount,
  publishedCount,
  activity,
  weekLessons,
  remainingMinutes,
}: DashboardViewProps) {
  const level = getLevelProgress(stats.xp);
  const streak = effectiveStreak(stats.streak_days, stats.last_activity_date);
  const displayBadges = badges.length > 0 ? badges : FALLBACK_BADGES;
  const earnedBadges = displayBadges.filter((badge) =>
    earnedBadgeIds.has(badge.id),
  );
  const visibleCourses = enrolledCourses.slice(0, 3);
  const peakActivity = Math.max(1, ...activity.map((day) => day.count));

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="dashboard"
      />

      <div className="nl-container nl-app__main">
        <div className="nl-page-head">
          <div>
            <span className="nl-eyebrow">Espace membre</span>
            <h1>
              {profile.display_name
                ? `Salut, ${profile.display_name}`
                : 'Ton tableau de bord'}
            </h1>
            <p>
              {enrolledCourses.length > 0
                ? [
                    `${enrolledCourses.length} parcours suivi${
                      enrolledCourses.length === 1 ? '' : 's'
                    }`,
                    `${completedCount} leçon${
                      completedCount === 1 ? '' : 's'
                    } terminée${completedCount === 1 ? '' : 's'}`,
                    remainingMinutes > 0
                      ? `≈ ${formatDuration(remainingMinutes)} de lecture restantes`
                      : 'tout est terminé',
                  ].join(' · ')
                : 'Choisis ton premier parcours et gagne tes premiers points d’XP.'}
            </p>
          </div>
          <div className="nl-page-head__actions">
            <Link className="nl-btn nl-btn--ghost" href="/courses">
              Explorer le catalogue
            </Link>
          </div>
        </div>

        <div className="nl-dash">
          <div className="nl-dash__col">
            {resumeCourse ? (
              <ResumePanel course={resumeCourse} />
            ) : enrolledCourses.length > 0 ? (
              <section className="nl-panel" aria-labelledby="all-done-title">
                <div className="nl-empty">
                  <span className="nl-empty__icon" aria-hidden="true">
                    <Trophy size={22} />
                  </span>
                  <h2 id="all-done-title">
                    Tous tes parcours sont terminés
                  </h2>
                  <p>
                    {completedCount} leçon
                    {completedCount === 1 ? '' : 's'} validée
                    {completedCount === 1 ? '' : 's'}. Révise avec les quiz ou
                    ouvre un nouveau parcours.
                  </p>
                  <Link className="nl-btn nl-btn--primary" href="/courses">
                    Explorer le catalogue
                  </Link>
                </div>
              </section>
            ) : (
              <section className="nl-panel">
                <div className="nl-empty">
                  <span className="nl-empty__icon" aria-hidden="true">
                    <Sparkles size={22} />
                  </span>
                  <h2>Bienvenue sur la plateforme</h2>
                  <p>
                    Tu n’es inscrit à aucun parcours pour le moment. Commence par
                    les fondamentaux : 4 leçons et un quiz pour valider tes bases.
                  </p>
                  <Link className="nl-btn nl-btn--primary" href="/courses">
                    Choisir mon premier cours
                  </Link>
                </div>
              </section>
            )}

            <section className="nl-panel" aria-labelledby="my-courses-title">
              <div className="nl-panel__head">
                <h2 id="my-courses-title">Mes parcours</h2>
                <Link href="/dashboard/learning">
                  {enrolledCourses.length > visibleCourses.length
                    ? `Tout voir (${enrolledCourses.length})`
                    : 'Vue détaillée'}
                </Link>
              </div>

              {enrolledCourses.length > 0 ? (
                <ul className="nl-dash-courses">
                  {visibleCourses.map((course) => {
                    const total = course.lessonCount ?? 0;
                    const done = course.completedCount ?? 0;
                    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
                    const complete = total > 0 && done >= total;
                    const started = done > 0;
                    const href = course.nextLesson
                      ? `/courses/${course.slug}/${course.nextLesson.slug}`
                      : `/courses/${course.slug}`;
                    return (
                      <li
                        className={`nl-dash-course${complete ? ' nl-dash-course--done' : ''}`}
                        key={course.id}
                      >
                        <div className="nl-dash-course__head">
                          <Link
                            className="nl-dash-course__title"
                            href={`/courses/${course.slug}`}
                          >
                            {course.title}
                          </Link>
                          <span className="nl-dash-course__cat">
                            {categoryLabel(course.category)}
                          </span>
                        </div>
                        <div className="nl-dash-course__progress">
                          <div
                            className="nl-progress-mini__bar"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                            aria-label={`Progression dans ${course.title}`}
                          >
                            <span style={{ width: `${percent}%` }} />
                          </div>
                          <small>
                            {done}/{total} leçons · {percent} %
                            {course.minutes
                              ? ` · ${formatDuration(course.minutes)}`
                              : ''}
                          </small>
                        </div>
                        <p className="nl-dash-course__next">
                          {complete ? (
                            'Terminé. Révise avec le quiz du parcours.'
                          ) : course.nextLesson ? (
                            <>
                              Prochaine leçon :{' '}
                              <b>{course.nextLesson.title}</b>
                            </>
                          ) : (
                            'Aucune leçon publiée pour le moment.'
                          )}
                        </p>
                        <Link
                          className="nl-btn nl-btn--ghost nl-btn--sm"
                          href={href}
                        >
                          {complete ? 'Revoir' : started ? 'Continuer' : 'Commencer'}
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="nl-notice">
                  <BookOpen size={16} aria-hidden="true" />
                  Aucun parcours suivi. Les cours ci-dessous sont gratuits et
                  accessibles immédiatement.
                </p>
              )}
            </section>

            <section className="nl-panel" aria-labelledby="activity-title">
              <div className="nl-panel__head">
                <h2 id="activity-title">
                  <CalendarCheck size={16} aria-hidden="true" /> Activité
                </h2>
                <span style={{ color: 'var(--nl2-muted)', fontSize: '0.78rem' }}>
                  7 derniers jours
                </span>
              </div>

              <ol className="nl-activity">
                {activity.map((day) => (
                  <li
                    className={`nl-activity__day${
                      day.count > 0 ? ' nl-activity__day--on' : ''
                    }${day.isToday ? ' nl-activity__day--today' : ''}`}
                    key={day.key}
                    aria-label={`${day.label} : ${day.count} leçon${
                      day.count === 1 ? '' : 's'
                    } terminée${day.count === 1 ? '' : 's'}`}
                  >
                    <span className="nl-activity__track" aria-hidden="true">
                      <span
                        className="nl-activity__bar"
                        style={{
                          height: `${
                            day.count > 0
                              ? Math.max(14, (day.count / peakActivity) * 100)
                              : 6
                          }%`,
                        }}
                      />
                    </span>
                    <span className="nl-activity__label" aria-hidden="true">
                      {day.label}
                    </span>
                  </li>
                ))}
              </ol>

              <p className="nl-activity__note">
                {weekLessons > 0 ? (
                  <>
                    <b>{weekLessons}</b> leçon
                    {weekLessons === 1 ? '' : 's'} terminée
                    {weekLessons === 1 ? '' : 's'} cette semaine.
                  </>
                ) : (
                  'Aucune leçon terminée cette semaine. Une leçon suffit pour relancer la série.'
                )}
              </p>
            </section>

            <section className="nl-panel" aria-labelledby="discover-title">
              <div className="nl-panel__head">
                <h2 id="discover-title">
                  {enrolledCourses.length > 0 ? 'À découvrir ensuite' : 'Pour commencer'}
                </h2>
                <Link href="/courses">Catalogue</Link>
              </div>

              {recommended.length > 0 ? (
                <div className="nl-course-grid">
                  {recommended.map((course) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      actionLabel="Ouvrir"
                    />
                  ))}
                </div>
              ) : (
                <p className="nl-notice">
                  {publishedCount === 0
                    ? 'Le catalogue est en cours de préparation. Reviens bientôt pour de nouveaux parcours.'
                    : 'Tu suis déjà tous les parcours publiés. Le catalogue s’enrichit régulièrement.'}
                </p>
              )}
            </section>
          </div>

          <aside className="nl-dash__col">
            <section className="nl-level" aria-labelledby="level-title">
              <div className="nl-level__top">
                <div
                  className="nl-level__ring"
                  style={
                    { '--nl-progress': `${level.percent}%` } as React.CSSProperties
                  }
                  aria-hidden="true"
                >
                  <div className="nl-level__ring-inner">
                    <b>{level.level}</b>
                    <span>niveau</span>
                  </div>
                </div>
                <div className="nl-level__meta">
                  <h2 id="level-title">{levelTitle(level.level)}</h2>
                  <p>
                    {level.xpIntoLevel} / {level.xpForNext} XP vers le niveau{' '}
                    {level.nextLevel}
                  </p>
                </div>
              </div>

              <div className="nl-xp">
                <div
                  className="nl-xp__bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={level.xpForNext}
                  aria-valuenow={level.xpIntoLevel}
                  aria-label="Progression vers le niveau suivant"
                >
                  <div
                    className="nl-xp__fill"
                    style={{ width: `${level.percent}%` }}
                  />
                </div>
                <div className="nl-xp__labels">
                  <span>{level.xp} XP au total</span>
                  <span>{level.percent} %</span>
                </div>
              </div>
            </section>

            <section className="nl-panel" aria-labelledby="stats-title">
              <div className="nl-panel__head">
                <h2 id="stats-title">Tes stats</h2>
              </div>
              <div className="nl-stats">
                <div className="nl-stat">
                  <span className="nl-stat__icon" aria-hidden="true">
                    <Trophy size={14} />
                  </span>
                  <b>{completedCoursesCount}</b>
                  <span>
                    Parcours terminé{completedCoursesCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="nl-stat">
                  <span className="nl-stat__icon" aria-hidden="true">
                    <Flame size={14} />
                  </span>
                  <b>{streak}</b>
                  <span>Série (jours)</span>
                </div>
                <div className="nl-stat">
                  <span className="nl-stat__icon" aria-hidden="true">
                    <BookOpen size={14} />
                  </span>
                  <b>{completedCount}</b>
                  <span>
                    {completedCount === 1 ? 'Leçon terminée' : 'Leçons terminées'}
                  </span>
                </div>
              </div>
              <p className="nl-stats__note">
                {remainingMinutes > 0
                  ? `Encore ≈ ${formatDuration(remainingMinutes)} de lecture sur tes parcours.`
                  : enrolledCourses.length > 0
                    ? 'Toutes les leçons de tes parcours sont terminées.'
                    : 'Inscris-toi à un parcours pour démarrer ton compteur.'}
              </p>
            </section>

            <section className="nl-panel" aria-labelledby="badges-title">
              <div className="nl-panel__head">
                <h2 id="badges-title">Badges</h2>
                <span style={{ color: 'var(--nl2-muted)', fontSize: '0.78rem' }}>
                  {earnedBadges.length}/{displayBadges.length}
                </span>
              </div>

              <ul className="nl-badges">
                {displayBadges.map((badge) => {
                  const Icon = BADGE_ICONS[badge.icon] ?? Award;
                  const earned = earnedBadgeIds.has(badge.id);
                  return (
                    <li
                      className={`nl-badge${earned ? ' nl-badge--earned' : ''}`}
                      key={badge.id}
                    >
                      <span className="nl-badge__icon" aria-hidden="true">
                        {earned ? <Icon size={16} /> : <Lock size={14} />}
                      </span>
                      <span className="nl-badge__name">{badge.name}</span>
                      <span className="nl-badge__desc">
                        {earned
                          ? badge.description || 'Obtenu.'
                          : `À débloquer · ${badge.description || badge.name}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {profile.role !== 'STUDENT' ? (
              <section className="nl-panel" aria-labelledby="admin-title">
                <div className="nl-panel__head">
                  <h2 id="admin-title">Administration</h2>
                </div>
                <p className="nl-notice" style={{ marginBottom: '0.9rem' }}>
                  Gère les membres, les cours et les évaluations.
                </p>
                <Link
                  className="nl-btn nl-btn--ghost nl-btn--sm"
                  href="/dashboard/management"
                >
                  Ouvrir la gestion
                </Link>
              </section>
            ) : null}

            <section className="nl-panel" aria-labelledby="account-title">
              <div className="nl-panel__head">
                <h2 id="account-title">Compte</h2>
              </div>
              <Link
                className="nl-btn nl-btn--ghost nl-btn--sm"
                href="/account/security"
              >
                Changer mon mot de passe
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
