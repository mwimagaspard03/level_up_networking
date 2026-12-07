import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  Flame,
  Play,
  Trophy,
  Zap,
} from "lucide-react";

type ContentStats = {
  courses: number;
  lessons: number;
  questions: number;
  exams: number;
};

export default function Hero({ stats }: { stats: ContentStats | null }) {
  return (
    <section className="nl-hero" id="accueil" aria-labelledby="hero-title">
      <div className="nl-container nl-hero__inner">
        <div>
          <span className="nl-pill">
            <span className="nl-pill__dot" aria-hidden="true" />
            CCNA 200-301 · programme officiel
          </span>

          <h1 id="hero-title">
            Passe au <em>niveau supérieur</em> en réseaux.
          </h1>

          <p className="nl-hero__lead">
            Des leçons courtes, des schémas clairs et des examens blancs
            corrigés pour préparer la CCNA. Tu avances à ton rythme, sans rien
            payer.
          </p>

          <div className="nl-hero__actions">
            <Link className="nl-btn nl-btn--primary nl-btn--lg" href="/signup">
              Commencer gratuitement
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="nl-hero__text-link" href="/courses">
              Voir le catalogue
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <p className="nl-hero__note">
            <Check size={14} aria-hidden="true" />
            Sans carte bancaire · Inscription immédiate · Tout le contenu inclus
          </p>

          {stats ? (
            <div className="nl-hero__meta" aria-label="Contenu disponible">
              <div className="nl-hero__stat">
                <b>{stats.courses}</b>
                <span>parcours</span>
              </div>
              <div className="nl-hero__stat">
                <b>{stats.lessons}</b>
                <span>leçons</span>
              </div>
              <div className="nl-hero__stat">
                <b>{stats.questions}</b>
                <span>questions</span>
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

          <div
            className="nl-card-preview"
            role="img"
            aria-label="Aperçu de l’espace membre : progression du parcours, prochaine leçon sur le subnetting IPv4 et quiz corrigé"
          >
            <div className="nl-preview__head">
              <div className="nl-preview__user">
                <span className="nl-avatar" aria-hidden="true">
                  N
                </span>
                <div>
                  <strong>Aperçu de l’espace membre</strong>
                  <small>Parcours fondamentaux réseau</small>
                </div>
              </div>
              <span className="nl-level">
                <Trophy size={12} aria-hidden="true" /> Niveau 4
              </span>
            </div>

            <div className="nl-xp">
              <div className="nl-xp__row">
                <span>Progression du parcours</span>
                <span>
                  <b>72</b> %
                </span>
              </div>
              <div className="nl-bar">
                <span style={{ width: "72%" }} />
              </div>
            </div>

            <div className="nl-preview__grid">
              <div className="nl-mini">
                <small>Leçons terminées</small>
                <b>
                  <BadgeCheck size={15} aria-hidden="true" /> 3 sur 4
                </b>
              </div>
              <div className="nl-mini">
                <small>Quiz corrigés</small>
                <b>
                  <Flame size={15} aria-hidden="true" /> 2 réussis
                </b>
              </div>
            </div>

            <div className="nl-next">
              <span className="nl-next__icon" aria-hidden="true">
                <BookOpen size={18} />
              </span>
              <div>
                <strong>IPv4 : le subnetting</strong>
                <small>Prochaine leçon · ~9 min</small>
              </div>
              <span className="nl-next__go" aria-hidden="true">
                <Play size={14} />
              </span>
            </div>

            <div className="nl-preview__foot">
              <Zap size={14} aria-hidden="true" />
              Chaque leçon terminée met à jour ta progression.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
