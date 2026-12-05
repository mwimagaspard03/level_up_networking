"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu } from "lucide-react";
import BrandName from "../branding/BrandName";
import SearchForm from "./SearchForm";

const navigation = [
  { href: "/courses", label: "Cours" },
  { href: "/#comment", label: "Comment ça marche" },
  { href: "/faq", label: "FAQ" },
];

export default function Navbar() {
  const pathname = usePathname();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = false;
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function closeMenu() {
      if (!detailsRef.current?.open) return;
      detailsRef.current.open = false;
      setMenuOpen(false);
    }

    function onPointerDown(event: PointerEvent) {
      const details = detailsRef.current;
      if (!details?.open) return;
      if (event.target instanceof Node && details.contains(event.target)) return;
      closeMenu();
    }

    function onKeyDown(event: KeyboardEvent) {
      const details = detailsRef.current;
      if (event.key !== "Escape" || !details?.open) return;
      closeMenu();
      details.querySelector("summary")?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <header className="nl-nav">
      <div className="nl-container nl-nav__inner">
        <BrandName />

        <div className="nl-nav__middle">
          <nav className="nl-nav__links" aria-label="Navigation principale">
            {navigation.map((item) => (
              <Link
                href={item.href}
                key={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <SearchForm
            id="nl-nav-search"
            label="Rechercher un cours ou une leçon"
            placeholder="Rechercher…"
          />
        </div>

        <div className="nl-nav__actions">
          <Link className="nl-btn nl-btn--ghost nl-btn--sm" href="/login">
            Connexion
          </Link>
          <Link className="nl-btn nl-btn--primary nl-btn--sm" href="/signup">
            Commencer
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <details
          className="nl-mobile"
          ref={detailsRef}
          onToggle={(event) => setMenuOpen(event.currentTarget.open)}
        >
          <summary aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}>
            <Menu size={20} aria-hidden="true" />
          </summary>
          <nav className="nl-mobile__panel" aria-label="Navigation mobile">
            <SearchForm
              id="nl-mobile-search"
              label="Rechercher un cours ou une leçon"
              placeholder="Rechercher…"
              className="nl-search--mobile"
            />
            {navigation.map((item) => (
              <Link
                href={item.href}
                key={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
              >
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
