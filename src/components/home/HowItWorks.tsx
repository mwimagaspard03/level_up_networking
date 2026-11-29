import {
  BookOpenCheck,
  Compass,
  Trophy,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Compass,
    title: "Choisis ton parcours",
    description:
      "Commence par les fondamentaux ou attaque directement l’adressage IP et le subnetting.",
    gold: false,
  },
  {
    number: "02",
    icon: BookOpenCheck,
    title: "Apprends et pratique",
    description:
      "Des leçons courtes, des schémas clairs et des quiz corrigés instantanément après chaque module.",
    gold: true,
  },
  {
    number: "03",
    icon: Trophy,
    title: "Gagne de l’XP",
    description:
      "Chaque leçon terminée et chaque quiz réussi te rapportent de l’XP, des niveaux et des badges.",
    gold: false,
  },
];

export default function HowItWorks() {
  return (
    <section className="nl-section" id="comment" aria-labelledby="how-title">
      <div className="nl-container">
        <span className="nl-eyebrow">Simple et progressif</span>
        <h2 className="nl-title" id="how-title">
          Comment ça marche
        </h2>
        <p className="nl-lead">
          Un chemin clair, du premier clic jusqu’à ton premier badge. Pas de
          contenu noyé dans un catalogue interminable.
        </p>

        <div className="nl-grid-3" style={{ marginTop: "2.5rem" }}>
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article className="nl-card" key={step.number}>
                <span className="nl-step">{step.number}</span>
                <span
                  className={`nl-card__icon${step.gold ? " nl-card__icon--gold" : ""}`}
                  aria-hidden="true"
                >
                  <Icon size={20} />
                </span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
