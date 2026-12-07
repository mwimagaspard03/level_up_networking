import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, GraduationCap } from "lucide-react";
import { EXAM_PASSING_SCORE } from "@/src/lib/assessments/passing";

type ContentStats = {
  exams: number;
  examQuestions: number;
  examMinutes: number;
};

export default function EntryPoints({ stats }: { stats: ContentStats | null }) {
  const examCount = stats?.exams && stats.exams > 0 ? stats.exams : 2;
  const examQuestions =
    stats?.examQuestions && stats.examQuestions > 0 ? stats.examQuestions : 60;
  const examMinutes =
    stats?.examMinutes && stats.examMinutes > 0 ? stats.examMinutes : 75;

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
      description: `${examCount} examen${examCount > 1 ? "s" : ""} blanc${examCount > 1 ? "s" : ""} de ${examQuestions} questions, ${examMinutes} minutes, seuil de réussite ${EXAM_PASSING_SCORE}/100.`,
      href: "/courses/examens-blancs",
      action: "Voir les examens",
    },
  ];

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
