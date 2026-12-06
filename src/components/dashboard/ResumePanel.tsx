import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import { categoryLabel } from '@/src/lib/courses/categories';

type ResumeCourse = {
  title: string;
  slug: string;
  category: string;
  lessonCount?: number;
  completedCount?: number;
  nextLesson: { title: string; slug: string } | null;
};

type ResumePanelProps = {
  course: ResumeCourse;
};

/**
 * Bandeau de reprise : prochaine leçon, progression et action directe.
 * Partagé par le tableau de bord et la page Mes parcours.
 */
export default function ResumePanel({ course }: ResumePanelProps) {
  const total = course.lessonCount ?? 0;
  const done = course.completedCount ?? 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const complete = total > 0 && done >= total;
  const started = done > 0;

  return (
    <section
      className={`nl-resume${complete ? ' nl-resume--done' : ''}`}
      aria-labelledby="resume-title"
    >
      <span className="nl-resume__eyebrow">
        <Play size={13} aria-hidden="true" />
        {complete ? 'Parcours terminé' : started ? 'Reprendre' : 'Commencer'}
      </span>
      <h2 id="resume-title">{course.title}</h2>
      <p>
        {complete
          ? 'Toutes les leçons sont terminées. Passe le quiz du parcours ou choisis une nouvelle série.'
          : course.nextLesson
            ? `Prochaine leçon : ${course.nextLesson.title}`
            : 'Ce parcours n’a pas encore de leçon publiée.'}
      </p>
      <div
        className="nl-resume__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${done} leçons terminées sur ${total}`}
        aria-label={`Progression dans ${course.title}`}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="nl-resume__meta">
        <span>
          {done}/{total} leçons · {percent} % · {categoryLabel(course.category)}
        </span>
        <Link
          className="nl-btn nl-btn--primary nl-btn--sm"
          href={
            course.nextLesson
              ? `/courses/${course.slug}/${course.nextLesson.slug}`
              : `/courses/${course.slug}`
          }
        >
          {complete ? 'Voir le parcours' : started ? 'Continuer' : 'Commencer'}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
