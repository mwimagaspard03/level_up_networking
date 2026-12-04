import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, GraduationCap } from "lucide-react";

const entries = [
  {
    step: "01",
    icon: BookOpen,
    title: "Je débute",
    description:
      "Fondamentaux, IPv4 et Packet Tracer : le socle pour comprendre un réseau et le configurer.",
    href: "/courses/fondamentaux-reseaux",
    action: "Commencer par les bases",
  },
  {
    step: "02",
    icon: ClipboardCheck,
    title: "Je révise",
    description:
      "Fiches courtes et quiz par domaine pour consolider avant de passer à la suite.",
    href: "/courses/fiches-revision",
    action: "Ouvrir les fiches",
  },
  {
    step: "03",
    icon: GraduationCap,
    title: "Je passe l’examen",
    description:
      "Deux examens blancs de 60 questions, 75 minutes, seuil de réussite 82/100.",
    href: "/courses/examens-blancs",
    action: "Voir les examens",
  },
];

export default function EntryPoints() {
  return (
    <section className="nl-section" id="parcours" aria-labelledby="entry-title">
      <div className="nl-container">
        <span className="nl-eyebrow">Choisis ton point de départ</span>
        <h2 className="nl-title" id="entry-title">
          Tu arrives à quel niveau ?
        </h2>
        <p className="nl-lead">
          Trois entrées, un même objectif : comprendre, pratiquer, puis te
          mesurer au programme CCNA.
        </p>

        <div className="nl-entry-grid">
          {entries.map((entry) => {
            const Icon = entry.icon;
            return (
              <Link className="nl-entry" href={entry.href} key={entry.title}>
                <span className="nl-entry__step" aria-hidden="true">
                  {entry.step}
                </span>
                <span className="nl-entry__icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <h3>{entry.title}</h3>
                <p>{entry.description}</p>
                <span className="nl-entry__action">
                  {entry.action}
                  <ArrowRight size={15} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
