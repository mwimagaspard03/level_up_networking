import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";
import BrandName from "../branding/BrandName";

const navigation = [
  { href: "/#parcours", label: "Parcours" },
  { href: "/courses", label: "Cours" },
  { href: "/#comment", label: "Comment ça marche" },
  { href: "/#faq", label: "FAQ" },
];

export default function Navbar() {
  return (
    <header className="nl-nav">
      <div className="nl-container nl-nav__inner">
        <BrandName />

        <nav className="nl-nav__links" aria-label="Navigation principale">
          {navigation.map((item) => (
            <Link href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nl-nav__actions">
          <Link className="nl-btn nl-btn--ghost nl-btn--sm" href="/login">
            Connexion
          </Link>
          <Link className="nl-btn nl-btn--primary nl-btn--sm" href="/signup">
            Commencer
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <details className="nl-mobile">
          <summary aria-label="Ouvrir le menu">
            <Menu size={20} aria-hidden="true" />
          </summary>
          <nav className="nl-mobile__panel" aria-label="Navigation mobile">
            {navigation.map((item) => (
              <Link href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
            <Link href="/login">Connexion</Link>
            <Link className="nl-btn nl-btn--primary nl-btn--sm" href="/signup">
              Commencer
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
