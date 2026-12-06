import Link from 'next/link';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';
import { noIndexMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = noIndexMetadata(
  'Vérification de certificat',
  'Vérifie l’authenticité d’un certificat NETWORKING LEVEL UP.',
);

type CertificateData = {
  code: string;
  score: number;
  issued_at: string;
  display_name: string | null;
  course_title: string;
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const db = await createSupabaseServerClient();
  const { data } = await db.rpc('get_certificate', { p_code: code });
  const certificate = (data ?? null) as CertificateData | null;

  return (
    <main tabIndex={-1} id="main-content" className="nl-app">
      <div className="nl-container nl-app__main">
        <div className="nl-empty">
          {certificate ? (
            <>
              <span className="nl-eyebrow">
                <BadgeCheck size={15} aria-hidden="true" /> Certificat vérifié
              </span>
              <h1>{certificate.display_name?.trim() || 'Apprenant'}</h1>
              <p>
                A terminé le parcours <strong>{certificate.course_title}</strong>
                {Number.isFinite(Number(certificate.score))
                  ? ` avec un score moyen de ${Number(certificate.score)} %.`
                  : '.'}
              </p>
              <p className="nl-hint">
                Délivré le{' '}
                {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(
                  new Date(certificate.issued_at),
                )}{' '}
                · N° {certificate.code}
              </p>
              <Link className="nl-btn nl-btn--ghost" href="/courses">
                Voir le catalogue
              </Link>
            </>
          ) : (
            <>
              <span className="nl-eyebrow">
                <ShieldAlert size={15} aria-hidden="true" /> Vérification
              </span>
              <h1>Certificat introuvable</h1>
              <p>
                Ce numéro ne correspond à aucun certificat délivré par la
                plateforme. Vérifie le code ou contacte l’équipe.
              </p>
              <Link className="nl-btn nl-btn--ghost" href="/">
                Retour à l’accueil
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
