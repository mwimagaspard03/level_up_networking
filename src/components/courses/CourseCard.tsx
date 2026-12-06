import Link from 'next/link';
import type { CSSProperties } from 'react';
import {
  Binary,
  BookOpen,
  Cable,
  Clock,
  FlaskConical,
  Network,
  Router,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';
import { categoryLabel, levelLabel } from '@/src/lib/courses/categories';
import { formatDuration } from '@/src/lib/reading';

export type CourseCardData = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  lessonCount?: number;
  completedCount?: number;
  minutes?: number;
  nextLesson?: { title: string; slug: string } | null;
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  networking_fundamentals: Network,
  ipv4_subnetting: Binary,
  ipv6: Waypoints,
  switching: Cable,
  routing: Router,
  packet_tracer: FlaskConical,
};

type CourseCardProps = {
  course: CourseCardData;
  href?: string;
  actionLabel?: string;
  showProgress?: boolean;
  /** Rang de la carte dans sa grille, pour décaler son apparition. */
  index?: number;
};

export default function CourseCard({
  course,
  href,
  actionLabel = 'Découvrir',
  showProgress = false,
  index = 0,
}: CourseCardProps) {
  const Icon = CATEGORY_ICONS[course.category] ?? BookOpen;
  const total = course.lessonCount ?? 0;
  const done = course.completedCount ?? 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const complete = total > 0 && done >= total;
  const actionHref =
    href ??
    (course.nextLesson
      ? `/courses/${course.slug}/${course.nextLesson.slug}`
      : `/courses/${course.slug}`);

  return (
    <article
      className="nl-course nl-reveal"
      style={{ '--nl-i': index } as CSSProperties}
    >
      <div className="nl-course__visual">
        <div className="nl-course__cat">
          <small>{levelLabel(course.category)}</small>
          <b>{categoryLabel(course.category)}</b>
        </div>
        <span className="nl-course__glyph" aria-hidden="true">
          <Icon size={19} />
        </span>
      </div>

      <div className="nl-course__body">
        <h2>{course.title}</h2>
        <p>
          {course.description ||
            'Un parcours pratique pour développer tes compétences réseau.'}
        </p>

        <div className="nl-course__meta">
          <span>
            <BookOpen size={13} aria-hidden="true" />
            {total > 0 ? `${total} leçon${total > 1 ? 's' : ''}` : 'Leçons à venir'}
          </span>
          <span>
            <Clock size={13} aria-hidden="true" />
            {course.minutes && course.minutes > 0
              ? formatDuration(course.minutes)
              : total > 0
                ? `~${Math.max(1, Math.round(total * 0.4))} h`
                : 'Bientôt'}
          </span>
        </div>

        {showProgress && course.nextLesson && !complete ? (
          <p className="nl-course__next">
            Prochaine leçon : <b>{course.nextLesson.title}</b>
          </p>
        ) : null}

        <div className="nl-course__footer">
          {showProgress && total > 0 ? (
            <div className="nl-progress-mini">
              <div
                className="nl-progress-mini__bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-valuetext={`${done} leçons terminées sur ${total}`}
                aria-label={`Progression dans ${course.title}`}
              >
                <span style={{ width: `${percent}%` }} />
              </div>
              <small>
                {done}/{total} terminées · {percent} %
              </small>
            </div>
          ) : null}

          <Link
            className="nl-btn nl-btn--ghost nl-btn--sm"
            href={actionHref}
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
