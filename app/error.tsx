'use client';

import Link from 'next/link';
import { RotateCcw, TriangleAlert } from 'lucide-react';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <div className="nl-container nl-app__main">
        <section className="nl-status" aria-labelledby="error-title">
          <span className="nl-status__icon" aria-hidden="true">
            <TriangleAlert size={22} />
          </span>
          <p className="nl-eyebrow">Erreur inattendue</p>
          <h1 id="error-title">La page n’a pas pu s’afficher</h1>
          <p>
            Un incident est survenu pendant le chargement. Tu peux réessayer :
            si le problème persiste, reviens plus tard ou ouvre une autre page.
          </p>
          {error.digest ? (
            <p className="nl-status__code">Référence : {error.digest}</p>
          ) : null}
          <div className="nl-status__actions">
            <button
              type="button"
              className="nl-btn nl-btn--primary"
              onClick={reset}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Réessayer
            </button>
            <Link className="nl-btn nl-btn--ghost" href="/">
              Retour à l’accueil
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
