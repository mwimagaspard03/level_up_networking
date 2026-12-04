import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";

const objectives = [
  "Définir un réseau et nommer ses quatre familles de composants.",
  "Distinguer LAN, MAN et WAN par la portée et la propriété.",
  "Décrire l’encapsulation et nommer la PDU de chaque couche.",
];

export default function LessonPreview() {
  return (
    <section className="nl-section" id="comment" aria-labelledby="preview-title">
      <div className="nl-container nl-lesson-preview">
        <div>
          <span className="nl-eyebrow">Une leçon, concrètement</span>
          <h2 className="nl-title" id="preview-title">
            Ce que tu lis dans une leçon
          </h2>
          <p className="nl-lead">
            Pas de résumé vide : chaque leçon part d’une définition, la décompose
            et finit par un cas concret. Voici le début de la première leçon du
            parcours fondamentaux.
          </p>

          <div className="nl-excerpt">
            <span className="nl-excerpt__meta">
              <BookOpen size={14} aria-hidden="true" />
              Les bases des réseaux · Leçon 1
            </span>
            <h3>Qu’est-ce qu’un réseau ?</h3>
            <p>
              Un réseau est un ensemble d’équipements interconnectés qui
              échangent des données par un support commun, selon des règles
              partagées appelées protocoles.
            </p>
            <ul>
              <li>
                <b>Interconnectés</b> : un chemin physique ou radio relie les
                équipements.
              </li>
              <li>
                <b>Échangent</b> : le but est de transporter une information.
              </li>
              <li>
                <b>Règles</b> : sans protocole commun, deux machines se voient
                sans se comprendre.
              </li>
            </ul>
            <Link
              className="nl-excerpt__link"
              href="/courses/fondamentaux-reseaux/quest-ce-qu-un-reseau"
            >
              Lire la leçon gratuitement
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <aside className="nl-lesson-card" aria-label="Aperçu de la leçon">
          <div className="nl-lesson-card__head">
            <span className="nl-tag">Aperçu gratuit</span>
            <span className="nl-lesson-card__time">
              <Clock size={13} aria-hidden="true" />
              ~11 min
            </span>
          </div>
          <h3>À la fin de cette leçon, tu sais :</h3>
          <ul>
            {objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
          <div className="nl-lesson-card__foot">
            <span>4 leçons · 39 min</span>
            <span>Quiz corrigé</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
