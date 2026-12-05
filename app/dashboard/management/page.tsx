import AppHeader from '@/src/components/dashboard/AppHeader';
import ManagementPanel from '@/src/components/dashboard/ManagementPanel';
import BadgeManager from '@/src/components/dashboard/BadgeManager';
import { requireRole } from '@/src/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function ManagementPage() {
  const { client, profile } = await requireRole(['OWNER', 'ADMIN']);

  const { data: badges } = await client
    .from('badges')
    .select('id,slug,name,description,icon,xp_reward')
    .order('name');

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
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
        <BadgeManager initial={badges ?? []} />
      </div>
    </main>
  );
}
