import Link from 'next/link';
import { Compass } from 'lucide-react';
import BrandName from '@/src/components/branding/BrandName';

export default function NotFound() {
  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <div
        className="nl-container nl-app__main"
        style={{
          display: 'grid',
          minHeight: '100vh',
          alignContent: 'center',
          justifyItems: 'center',
          gap: '2.5rem',
        }}
      >
        <BrandName />

        <section className="nl-empty" style={{ maxWidth: '520px', width: '100%' }}>
          <span className="nl-empty__icon" aria-hidden="true">
            <Compass size={22} />
          </span>
          <h2>Cette page n’existe pas</h2>
          <p>
            Le lien est peut-être obsolète, ou l’adresse contient une faute de
            frappe. Retourne à l’accueil ou explore le catalogue.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center' }}>
            <Link className="nl-btn nl-btn--primary" href="/">
              Retour à l’accueil
            </Link>
            <Link className="nl-btn nl-btn--ghost" href="/courses">
              Voir les cours
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
