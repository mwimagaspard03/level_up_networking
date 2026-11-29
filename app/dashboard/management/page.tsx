import AppHeader from '@/src/components/dashboard/AppHeader';
import ManagementPanel from '@/src/components/dashboard/ManagementPanel';
import { requireRole } from '@/src/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function ManagementPage() {
  const { profile } = await requireRole(['OWNER', 'ADMIN']);

  return (
    <main className="nl-app">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="management"
      />

      <div className="nl-container nl-app__main">
        <div className="nl-page-head">
          <div>
            <span className="nl-eyebrow">Administration</span>
            <h1>Centre de gestion</h1>
            <p>
              Gère les membres, les cours, les leçons et les évaluations de la
              plateforme.
            </p>
          </div>
        </div>

        <ManagementPanel role={profile.role} />
      </div>
    </main>
  );
}
