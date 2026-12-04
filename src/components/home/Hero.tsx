import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Flame,
  Play,
  Trophy,
  Zap,
} from "lucide-react";

export default function Hero({
  stats,
}: {
  stats: { courses: number; lessons: number } | null;
}) {
  return (
    <section className="nl-hero" id="accueil" aria-labelledby="hero-title">
      <div className="nl-container nl-hero__inner">
        <div>
          <span className="nl-pill">
            <span className="nl-pill__dot" aria-hidden="true" />
            Nouveau · Parcours réseaux 2026
          </span>

          <h1 id="hero-title">
            Passe au <em>niveau supérieur</em> en réseaux.
          </h1>

          <p className="nl-hero__lead">
            Des parcours guidés, des leçons courtes et des quiz corrigés
            instantanément. Gagne de l’XP, débloque des badges et progresse à
            ton rythme — gratuitement.
          </p>

          <div className="nl-hero__actions">
            <Link className="nl-btn nl-btn--primary nl-btn--lg" href="/signup">
              Commencer gratuitement
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              className="nl-btn nl-btn--secondary nl-btn--lg"
              href="#comment"
            >
              Voir comment ça marche
            </Link>
          </div>

          {stats ? (
            <div className="nl-hero__meta" aria-label="En quelques chiffres">
              <div className="nl-hero__stat">
                <b>{stats.courses}</b>
                <span>parcours</span>
              </div>
              <div className="nl-hero__stat">
                <b>{stats.lessons}</b>
                <span>leçons</span>
              </div>
              <div className="nl-hero__stat">
                <b>100 %</b>
                <span>gratuit</span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="nl-preview">
          <div className="nl-preview__glow" aria-hidden="true" />
          <div className="nl-float nl-float--xp" aria-hidden="true">
            <Zap size={14} /> +10 XP
          </div>
          <div className="nl-float nl-float--badge" aria-hidden="true">
            <BadgeCheck size={14} /> Badge débloqué
          </div>

          <div
            className="nl-card-preview"
            role="img"
            aria-label="Aperçu du tableau de bord : niveau 4, 720 XP sur 1000, série de 7 jours, 6 badges et prochaine leçon sur le subnetting IPv4"
          >
            <div className="nl-preview__head">
              <div className="nl-preview__user">
                <span className="nl-avatar" aria-hidden="true">
                  M
                </span>
                <div>
                  <strong>Bonjour, Gaspard</strong>
                  <small>Parcours Fondamentaux réseau</small>
                </div>
              </div>
              <span className="nl-level">
                <Trophy size={12} aria-hidden="true" /> Niveau 4
              </span>
            </div>

            <div className="nl-xp">
              <div className="nl-xp__row">
                <span>Progression</span>
                <span>
                  <b>720</b> / 1 000 XP
                </span>
              </div>
              <div className="nl-bar">
                <span style={{ width: "72%" }} />
              </div>
            </div>

            <div className="nl-preview__grid">
              <div className="nl-mini">
                <small>Série</small>
                <b>
                  <Flame size={15} aria-hidden="true" /> 7 jours
                </b>
              </div>
              <div className="nl-mini">
                <small>Badges</small>
                <b>
                  <Trophy size={15} aria-hidden="true" /> 6 obtenus
                </b>
              </div>
            </div>

            <div className="nl-next">
              <span className="nl-next__icon" aria-hidden="true">
                <BookOpen size={18} />
              </span>
              <div>
                <strong>IPv4 : le subnetting</strong>
                <small>Module 2 · Leçon 3</small>
              </div>
              <span className="nl-next__go" aria-hidden="true">
                <Play size={14} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
