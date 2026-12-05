'use client';

import { useEffect, useRef } from 'react';

/**
 * Barre de progression de lecture.
 * Elle mesure le défilement du document et reste purement décorative.
 */
export default function ReadingProgress() {
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;

    function update() {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      const clamped = Math.min(1, Math.max(0, ratio));
      if (bar.current) {
        bar.current.style.transform = `scaleX(${clamped})`;
      }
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
  }, []);

  return (
    <div className="nl-reading-progress" aria-hidden="true">
      <span ref={bar} />
    </div>
  );
}
