import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Navbar from '@/src/components/layout/Navbar';
import Footer from '@/src/components/layout/Footer';

type LegalSection = {
  id: string;
  title: string;
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
  children: React.ReactNode;
};

export default function LegalPage({
  eyebrow,
  title,
  description,
  updatedAt,
  sections,
  children,
}: LegalPageProps) {
  return (
    <div className="nl-page">
      <Navbar />
      <main tabIndex={-1} id="main-content" className="nl-app">
        <div className="nl-container nl-app__main nl-legal">
          <Link className="nl-auth__back" href="/">
            <ArrowLeft size={15} aria-hidden="true" />
            Retour à l’accueil
          </Link>

          <header className="nl-legal__head">
            <span className="nl-eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{description}</p>
            <p className="nl-legal__updated">Dernière mise à jour : {updatedAt}</p>
          </header>

          <div className="nl-legal__layout">
            <nav className="nl-legal__toc" aria-labelledby="legal-toc-title">
              <h2 id="legal-toc-title">Sommaire</h2>
              <ol>
                {sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            </nav>

            <article className="nl-prose nl-legal__content">{children}</article>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
