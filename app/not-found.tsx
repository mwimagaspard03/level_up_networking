import Link from 'next/link';
import { Compass } from 'lucide-react';
import BrandName from '@/src/components/branding/BrandName';

export default function NotFound() {
  return (
    <main tabIndex={-1} id="main-content" className="nl-app nl-status-page">
      <div className="nl-container nl-status-page__inner">
        <BrandName />

        <section className="nl-status">
          <span className="nl-status__icon" aria-hidden="true">
            <Compass size={22} />
          </span>
          <p className="nl-eyebrow">Page introuvable</p>
          <h1>Cette page n’existe pas</h1>
          <p>
            Le lien est peut-être obsolète, ou l’adresse contient une faute de
            frappe. Retourne à l’accueil ou explore le catalogue.
          </p>
          <div className="nl-status__actions">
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
