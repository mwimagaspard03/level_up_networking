import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

type ContentStats = {
  courses: number;
  lessons: number;
  questions: number;
  exams: number;
};

const guarantees = [
  "Tous les parcours et quiz sont accessibles gratuitement, sans contenu verrouillé.",
  "Correction automatique des QCM, avec explication quand elle est fournie.",
  "Progression enregistrée sur ton compte : tu reprends où tu t’es arrêté.",
];

export default function Results({ stats }: { stats: ContentStats | null }) {
  return (
    <section className="nl-section nl-section--tight" id="apropos" aria-labelledby="results-title">
      <div className="nl-container">
        <div className="nl-proof">
          <span className="nl-eyebrow">Ce qui t’attend</span>
          <h2 id="results-title">Tout le programme, sans payer.</h2>
          <p className="nl-proof__lead">
            Le contenu est déjà en ligne. Il ne manque que ton premier clic.
          </p>

          {stats ? (
            <div className="nl-proof__stats">
              <div>
                <b>{stats.courses}</b>
                <span>parcours</span>
              </div>
              <div>
                <b>{stats.lessons}</b>
                <span>leçons</span>
              </div>
              <div>
                <b>{stats.questions}</b>
                <span>questions d’entraînement</span>
              </div>
              <div>
                <b>{stats.exams || 2}</b>
                <span>examens blancs</span>
              </div>
            </div>
          ) : null}

          <ul className="nl-proof__list">
            {guarantees.map((guarantee) => (
              <li key={guarantee}>
                <Check size={16} aria-hidden="true" />
                {guarantee}
              </li>
            ))}
          </ul>

          <div className="nl-proof__actions">
            <Link className="nl-btn nl-btn--primary nl-btn--lg" href="/signup">
              Créer mon compte gratuit
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="nl-proof__link" href="/login">
              J’ai déjà un compte
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
