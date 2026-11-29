import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export default function CallToAction() {
  return (
    <section className="nl-section nl-section--tight" aria-labelledby="cta-title">
      <div className="nl-container">
        <div className="nl-cta">
          <span className="nl-eyebrow" style={{ justifyContent: "center" }}>
            <Sparkles size={14} aria-hidden="true" />
            Ton prochain niveau commence ici
          </span>
          <h2 id="cta-title">Prêt à faire évoluer tes compétences ?</h2>
          <p>
            Choisis un parcours, termine ta première leçon et gagne ton premier
            badge. Tout commence par un clic.
          </p>
          <div className="nl-cta__actions">
            <Link className="nl-btn nl-btn--primary nl-btn--lg" href="/signup">
              Commencer maintenant
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="nl-btn nl-btn--secondary nl-btn--lg" href="/login">
              J’ai déjà un compte
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
