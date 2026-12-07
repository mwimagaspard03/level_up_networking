import AppHeader from '@/src/components/dashboard/AppHeader';
import ManagementPanel from '@/src/components/dashboard/ManagementPanel';
import BadgeManager from '@/src/components/dashboard/BadgeManager';
import { requireRole } from '@/src/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function ManagementPage() {
  const { client, profile } = await requireRole(['OWNER', 'ADMIN']);

  const [badgeResult, courseResult, profileCount, lessonCount, assessmentCount] =
    await Promise.all([
      client
        .from('badges')
        .select('id,slug,name,description,icon,xp_reward')
        .order('name'),
      client.from('courses').select('id,status'),
      client.from('profiles').select('id', { count: 'exact', head: true }),
      client.from('lessons').select('id', { count: 'exact', head: true }),
      client.from('assessments').select('id', { count: 'exact', head: true }),
    ]);

  const badges = badgeResult.data ?? [];
  const courses = courseResult.data ?? [];
  const publishedCourses = courses.filter(
    (course) => course.status === 'published',
  ).length;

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

        <section className="nl-admin-stats" aria-label="Chiffres de la plateforme">
          <article>
            <span>Membres</span>
            <b>{profileCount.count ?? 0}</b>
            <small>comptes créés</small>
          </article>
          <article>
            <span>Parcours</span>
            <b>{courses.length}</b>
            <small>
              {publishedCourses} publié{publishedCourses > 1 ? 's' : ''}
            </small>
          </article>
          <article>
            <span>Leçons</span>
            <b>{lessonCount.count ?? 0}</b>
            <small>toutes catégories</small>
          </article>
          <article>
            <span>Évaluations</span>
            <b>{assessmentCount.count ?? 0}</b>
            <small>quiz et examens</small>
          </article>
        </section>

        <ManagementPanel role={profile.role} />
        <BadgeManager initial={badges} />
      </div>
    </main>
  );
}
