'use client';

import { useEffect, useState } from 'react';
import type { LessonHeading } from '@/src/lib/markdown';

type LessonSectionsProps = {
  headings: LessonHeading[];
};

/** Sommaire de leçon avec suivi de la section visible. */
export default function LessonSections({ headings }: LessonSectionsProps) {
  const [active, setActive] = useState(headings[0]?.id ?? '');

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

  if (headings.length < 2) return null;

  return (
    <section className="nl-panel">
      <div className="nl-panel__head">
        <h2 style={{ fontSize: '0.9rem' }}>Dans cette leçon</h2>
      </div>
      <ol className="nl-sections">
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
    </section>
  );
}
