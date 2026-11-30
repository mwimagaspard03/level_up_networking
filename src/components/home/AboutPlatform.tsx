import { Check, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import CreatorAbout from "@/src/components/layout/CreatorAbout";

const principles = [
  "Des ressources accessibles gratuitement",
  "Un apprentissage progressif et pratique",
  "Une communauté tournée vers le partage",
];

export default function AboutPlatform() {
  return (
    <section className="nl-section" id="apropos" aria-labelledby="about-title">
      <div className="nl-container nl-split">
        <div className="nl-card" style={{ padding: "clamp(1.5rem, 4vw, 2.5rem)" }}>
          <span className="nl-eyebrow">Notre principe</span>
          <p
            style={{
              margin: "1rem 0 0",
              fontFamily: "var(--nl2-display)",
              fontSize: "clamp(1.6rem, 3vw, 2.3rem)",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            Le savoir réseau doit{" "}
            <span className="nl-gold">connecter tout le monde.</span>
          </p>
          <ul className="nl-feature-list">
            {principles.map((principle) => (
              <li key={principle}>
                <span className="nl-feature-list__icon" aria-hidden="true">
                  <Check size={16} />
                </span>
                <div>
                  <strong style={{ fontWeight: 500 }}>{principle}</strong>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <span className="nl-eyebrow">Une communauté qui partage</span>
          <h2 className="nl-title" id="about-title">
            Apprendre ensemble, progresser ensemble
          </h2>
          <p className="nl-lead">
            NETWORKING LEVEL UP est une plateforme d’apprentissage dédiée aux
            réseaux informatiques. Elle rassemble des cours, des exercices et
            des parcours pensés pour rendre le savoir réseau accessible à tous.
          </p>
          <div className="nl-grid-2" style={{ marginTop: "1.6rem" }}>
            <div className="nl-mini">
              <small>Gratuité</small>
              <b>
                <ShieldCheck size={15} aria-hidden="true" /> 100 % gratuit
              </b>
            </div>
            <div className="nl-mini">
              <small>Approche</small>
              <b>
                <Sparkles size={15} aria-hidden="true" /> Pratique d’abord
              </b>
            </div>
            <div className="nl-mini">
              <small>Communauté</small>
              <b>
                <HeartHandshake size={15} aria-hidden="true" /> Entraide
              </b>
            </div>
            <div className="nl-mini">
              <small>Rythme</small>
              <b>
                <Check size={15} aria-hidden="true" /> À ton rythme
              </b>
            </div>
          </div>
        </div>
      </div>

      <div className="nl-container" style={{ marginTop: "1.4rem" }}>
        <CreatorAbout />
      </div>
    </section>
  );
}
