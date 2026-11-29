import Link from 'next/link';
import { LogOut } from 'lucide-react';
import BrandName from '@/src/components/branding/BrandName';

type AppHeaderProps = {
  displayName: string | null;
  role: 'OWNER' | 'ADMIN' | 'STUDENT';
  active?: 'dashboard' | 'learning' | 'courses' | 'management';
};

const links = [
  { key: 'dashboard', href: '/dashboard', label: 'Tableau de bord' },
  { key: 'learning', href: '/dashboard/learning', label: 'Mon apprentissage' },
  { key: 'courses', href: '/courses', label: 'Catalogue' },
] as const;

function initials(name: string | null): string {
  if (!name) return 'NL';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AppHeader({
  displayName,
  role,
  active,
}: AppHeaderProps) {
  return (
    <header className="nl-app__header">
      <div className="nl-container nl-app__header-inner">
        <BrandName />

        <nav className="nl-app__nav" aria-label="Navigation de l’espace membre">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              aria-current={active === link.key ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
          {role !== 'STUDENT' ? (
            <Link
              href="/dashboard/management"
              aria-current={active === 'management' ? 'page' : undefined}
            >
              Gestion
            </Link>
          ) : null}
        </nav>

        <div className="nl-app__user">
          <span className="nl-app__avatar" aria-hidden="true">
            {initials(displayName)}
          </span>
          <span className="nl-app__user-name">{displayName ?? 'Mon compte'}</span>
          <form action="/auth/logout" method="post">
            <button
              className="nl-app__logout"
              type="submit"
              aria-label="Se déconnecter"
            >
              <LogOut size={14} aria-hidden="true" />
              <span className="nl-app__logout-label">Déconnexion</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
