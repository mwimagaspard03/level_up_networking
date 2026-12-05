import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Flame, Trophy, Zap } from "lucide-react";
import BrandName from "@/src/components/branding/BrandName";

type AuthFrameProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

const features = [
  { icon: Zap, label: "XP et niveaux à chaque leçon" },
  { icon: Trophy, label: "Badges à débloquer" },
  { icon: Flame, label: "Séries de régularité" },
  { icon: BadgeCheck, label: "Quiz corrigés instantanément" },
];

export default function AuthFrame({
  eyebrow,
  title,
  description,
  children,
}: AuthFrameProps) {
  return (
    <div className="nl-auth">
      <aside className="nl-auth__brand">
        <BrandName />

        <div className="nl-auth__pitch">
          <span className="nl-eyebrow">Plateforme d’apprentissage</span>
          <h2>
            Passe au <em>niveau supérieur</em>, une leçon à la fois.
          </h2>
          <p>
            Des parcours guidés en réseaux informatiques, des quiz corrigés
            immédiatement et une progression qui se voit.
          </p>

          <ul className="nl-auth__features">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.label}>
                  <span aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  {feature.label}
                </li>
              );
            })}
          </ul>
        </div>

        <p className="nl-auth__brand-note">
          100 % gratuit · Sans publicité · Apprends à ton rythme
        </p>
      </aside>

      <main tabIndex={-1} id="main-content" className="nl-auth__main">
        <div className="nl-auth__card">
          <Link className="nl-auth__back" href="/">
            <ArrowLeft size={15} aria-hidden="true" />
            Retour à l’accueil
          </Link>

          <span className="nl-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="nl-auth__desc">{description}</p>

          {children}
        </div>
      </main>
    </div>
  );
}
