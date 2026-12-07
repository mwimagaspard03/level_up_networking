'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { LessonHeading } from '@/src/lib/markdown';

type LessonSectionsProps = {
  headings: LessonHeading[];
  /** « side » : panneau de la colonne droite. « inline » : sommaire replié en haut de leçon. */
  variant?: 'side' | 'inline';
};

/** Sommaire de leçon avec suivi de la section visible. */
export default function LessonSections({
  headings,
  variant = 'side',
}: LessonSectionsProps) {
  const [active, setActive] = useState(headings[0]?.id ?? '');
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const elements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    let frame = 0;

    function update() {
      frame = 0;
      const offset = 150;
      let current = elements[0].id;
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= offset) {
          current = element.id;
        } else {
          break;
        }
      }
      setActive(current);
    }

    function schedule() {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [headings]);

  // Garde la section active visible quand le sommaire déborde.
  useEffect(() => {
    const container = list.current;
    if (!container) return;
    const current = container.querySelector<HTMLElement>(
      '[aria-current="location"]',
    );
    if (!current) return;
    const box = container.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      container.scrollTop +=
        item.top - box.top - container.clientHeight / 2 + item.height / 2;
    }
  }, [active]);

  if (headings.length < 2) return null;

  const items = (
    <ol className="nl-sections" ref={list}>
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            aria-current={active === heading.id ? 'location' : undefined}
            onClick={() => setActive(heading.id)}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === 'inline') {
    return (
      <details className="nl-reader__toc-inline">
        <summary
          aria-label={`Sommaire de la leçon, ${headings.length} section${headings.length > 1 ? 's' : ''}`}
        >
          <span>
            Sommaire de la leçon
            <em>
              {headings.length} section{headings.length > 1 ? 's' : ''}
            </em>
          </span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <nav aria-label="Sommaire de la leçon">{items}</nav>
      </details>
    );
  }

  return (
    <section
      className="nl-panel nl-reader__toc--side"
      aria-labelledby="lesson-toc-title"
    >
      <div className="nl-panel__head">
        <h2 id="lesson-toc-title" style={{ fontSize: '0.9rem' }}>
          Dans cette leçon
        </h2>
      </div>
      {items}
    </section>
  );
}
