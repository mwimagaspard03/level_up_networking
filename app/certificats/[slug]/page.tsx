import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Award, ArrowLeft } from 'lucide-react';
import PrintButton from '@/src/components/certificate/PrintButton';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { noIndexMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = noIndexMetadata(
  'Certificat',
  'Certificat de réussite NETWORKING LEVEL UP.',
);

type CertificateData = {
  code: string;
  score: number;
  issued_at: string;
  display_name: string | null;
  course_title: string;
};

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    identity = null;
  }
  const profile = identity?.profile ?? null;
  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(`/certificats/${slug}`)}`);
  }
  if (profile.role !== 'STUDENT') {
    redirect(`/courses/${slug}`);
  }

  const db = await createSupabaseServerClient();
  const { data: course } = await db
    .from('courses')
    .select('id,title,slug')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!course) {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app nl-cert-page">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <Award size={22} />
            </span>
            <h1>Certificat indisponible</h1>
            <p>Ce parcours n’existe pas ou n’est plus publié.</p>
            <Link className="nl-btn nl-btn--ghost" href="/courses">
              Voir le catalogue
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { data, error } = await db.rpc('issue_certificate', {
    p_course_id: course.id,
  });

  if (error) {
    const unavailable =
      error.code === 'PGRST202' ||
      (error.message ?? '').includes('Could not find the function');
    return (
      <main tabIndex={-1} id="main-content" className="nl-app nl-cert-page">
        <div className="nl-container nl-app__main">
          <Link className="nl-auth__back" href={`/courses/${slug}`}>
            <ArrowLeft size={15} aria-hidden="true" />
            {course.title}
          </Link>
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <Award size={22} />
            </span>
            <h1>
              {unavailable
                ? 'Certificats bientôt disponibles'
                : 'Certificat pas encore disponible'}
            </h1>
            <p>
              {unavailable
                ? 'La délivrance de certificats est en cours d’activation sur cet environnement.'
                : error.message || 'Termine le parcours pour débloquer ton certificat.'}
            </p>
            <p className="nl-hint">
              Le certificat est délivré lorsque toutes les leçons sont terminées et
              que chaque quiz obtenu atteint au moins 60 %.
            </p>
            <Link className="nl-btn nl-btn--primary" href={`/courses/${slug}`}>
              Retour au parcours
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const issued = (data ?? {}) as { code?: string; score?: number };
  if (!issued.code) {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app nl-cert-page">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <Award size={22} />
            </span>
            <h1>Certificat indisponible</h1>
            <p>Réessaie dans un instant.</p>
            <Link className="nl-btn nl-btn--ghost" href={`/courses/${slug}`}>
              Retour au parcours
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { data: certificate } = await db.rpc('get_certificate', {
    p_code: issued.code,
  });
  const details = (certificate ?? null) as CertificateData | null;
  const displayName = details?.display_name?.trim() || profile.display_name || 'Apprenant';
  const score = Number(details?.score ?? issued.score ?? 100);
  const issuedAt = details?.issued_at ? new Date(details.issued_at) : new Date();
  const issuedLabel = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
  }).format(issuedAt);

  return (
    <main tabIndex={-1} id="main-content" className="nl-app nl-cert-page">
      <div className="nl-cert-actions">
        <Link className="nl-btn nl-btn--ghost nl-btn--sm" href={`/courses/${slug}`}>
          <ArrowLeft size={14} aria-hidden="true" />
          Retour au parcours
        </Link>
        <PrintButton />
      </div>

      <article className="nl-cert" aria-label={`Certificat de ${displayName}`}>
        <span className="nl-cert__badge" aria-hidden="true">
          <Award size={28} />
        </span>
        <span className="nl-eyebrow">Certificat de réussite</span>
        <h1 className="nl-cert__brand">NETWORKING LEVEL UP</h1>
        <p className="nl-cert__lead">Ce certificat atteste que</p>
        <p className="nl-cert__name">{displayName}</p>
        <p className="nl-cert__lead">a terminé avec succès le parcours</p>
        <h2 className="nl-cert__course">{details?.course_title ?? course.title}</h2>
        <p className="nl-cert__score">Score moyen : {score} %</p>

        <div className="nl-cert__meta">
          <span>Délivré le {issuedLabel}</span>
          <span className="nl-cert__code">N° {issued.code}</span>
        </div>

        <p className="nl-cert__legal">
          Certificat délivré par NETWORKING LEVEL UP. Il atteste la réussite du
          parcours sur cette plateforme et ne constitue pas une certification Cisco
          officielle.
        </p>
        <p className="nl-cert__verify">
          Vérification publique : /verifier/{issued.code}
        </p>
      </article>
    </main>
  );
}
