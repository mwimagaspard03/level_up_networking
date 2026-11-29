import Link from "next/link";
import {
  ArrowRight,
  Award,
  Flame,
  Lock,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "XP à chaque étape",
    description:
      "Une leçon terminée, un quiz réussi : chaque action utile fait avancer ta barre de progression.",
  },
  {
    icon: TrendingUp,
    title: "Niveaux progressifs",
    description:
      "Monte de niveau au fil de tes XP et vois concrètement les efforts payer.",
  },
  {
    icon: Flame,
    title: "Séries et régularité",
    description:
      "Reviens chaque jour pour entretenir ta série et débloquer des bonus.",
  },
  {
    icon: Award,
    title: "Badges à collectionner",
    description:
      "Premier quiz parfait, premier cours terminé, 7 jours d’affilée : il y a toujours un objectif à atteindre.",
  },
];

const badges = [
  { icon: Star, label: "Premier pas", locked: false },
  { icon: Target, label: "Quiz parfait", locked: false },
  { icon: Flame, label: "7 jours", locked: false },
  { icon: Trophy, label: "Sans faute", locked: true },
  { icon: Zap, label: "Quiz rapide", locked: true },
  { icon: Award, label: "Marathon", locked: true },
];

export default function Gamification() {
  return (
    <section className="nl-section" id="progression" aria-labelledby="xp-title">
      <div className="nl-container nl-split">
        <div>
          <span className="nl-eyebrow">Progresse pour de vrai</span>
          <h2 className="nl-title" id="xp-title">
            Ton effort devient visible
          </h2>
          <p className="nl-lead">
            Pas de progression abstraite : chaque leçon, chaque quiz et chaque
            jour de régularité se transforme en XP, en niveau et en badges.
          </p>

          <ul className="nl-feature-list">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title}>
                  <span className="nl-feature-list__icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div>
                    <strong>{feature.title}</strong>
                    <span>{feature.description}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <Link
            className="nl-btn nl-btn--primary"
            href="/courses"
            style={{ marginTop: "1.8rem" }}
          >
            Lancer mon premier parcours
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="nl-badges-panel">
          <div className="nl-badges-panel__head">
            <strong>Ta collection</strong>
            <span>3 / 6 débloqués</span>
          </div>

          <div className="nl-xp" style={{ marginTop: "1.2rem" }}>
            <div className="nl-xp__row">
              <span>Niveau 4 · Explorateur</span>
              <span>
                <b>720</b> / 1 000 XP
              </span>
            </div>
            <div className="nl-bar">
              <span style={{ width: "72%" }} />
            </div>
          </div>

          <div className="nl-badge-grid">
            {badges.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  className={`nl-badge${badge.locked ? " nl-badge--locked" : ""}`}
                  key={badge.label}
                >
                  <span className="nl-badge__icon" aria-hidden="true">
                    {badge.locked ? <Lock size={16} /> : <Icon size={16} />}
                  </span>
                  <small>{badge.label}</small>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
