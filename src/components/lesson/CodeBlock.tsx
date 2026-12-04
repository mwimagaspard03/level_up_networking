'use client';

import { useEffect, useRef, useState } from 'react';

type CodeBlockProps = {
  code: string;
};

/** Bloc de code avec bouton de copie, pour les commandes des leçons. */
export default function CodeBlock({ code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="nl-code">
      <button
        type="button"
        className="nl-code__copy"
        onClick={copy}
        aria-label="Copier le bloc de code"
      >
        {copied ? 'Copié' : 'Copier'}
      </button>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
