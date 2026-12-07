import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { WifiOff } from 'lucide-react';
import AppHeader from '@/src/components/dashboard/AppHeader';
import ExamRunner from '@/src/components/dashboard/ExamRunner';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { passingScoreFor } from '@/src/lib/assessments/passing';
import { parsePublicAssessmentQuestions } from '@/src/lib/assessments/validation';
import { noIndexMetadata } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = noIndexMetadata(
  'Examen du parcours',
  'Examen corrigé NETWORKING LEVEL UP.',
);

export default async function ExamPage({
  params,
}: {
  params: Promise<{ slug: string; assessmentId: string }>;
}) {
  const { slug, assessmentId } = await params;

  let identity;
  try {
    identity = await getRequestIdentity();
  } catch {
    return (
      <main tabIndex={-1} id="main-content" className="nl-app">
        <div className="nl-container nl-app__main">
          <div className="nl-empty">
            <span className="nl-empty__icon" aria-hidden="true">
              <WifiOff size={22} />
            </span>
            <h1>Connexion indisponible</h1>
            <p>La configuration d’authentification n’est pas disponible.</p>
            <Link className="nl-btn nl-btn--primary" href="/login">
              Retour à la connexion
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!identity.profile) {
    redirect(
      `/login?next=${encodeURIComponent(`/courses/${slug}/examens/${assessmentId}`)}`,
    );
  }

  const { client, profile } = identity;

  const { data: course } = await client
    .from('courses')
    .select('id,title,slug')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!course) notFound();

  const { data: enrollment } = await client
    .from('enrollments')
    .select('id')
    .eq('course_id', course.id)
    .eq('user_id', profile.id)
    .maybeSingle();

  if (!enrollment) redirect(`/courses/${slug}`);

  const { data: assessment } = await client
    .from('assessments')
    .select('id,title,instructions,questions,time_limit_seconds')
    .eq('id', assessmentId)
    .eq('course_id', course.id)
    .eq('status', 'published')
    .maybeSingle();

  if (!assessment) notFound();

  const questions = parsePublicAssessmentQuestions(assessment.questions);
  // Durée absente ou nulle : quiz de parcours sans chrono.
  const timeLimit = assessment.time_limit_seconds ?? 0;

  if (!questions) notFound();

  return (
    <div className="nl-app nl-app--exam">
      <AppHeader
        displayName={profile.display_name}
        role={profile.role}
        active="learning"
      />

      <main tabIndex={-1} id="main-content" className="nl-container nl-app__main nl-app__main--exam">
        <nav className="nl-exam__breadcrumb" aria-label="Fil d’Ariane">
          <Link href={`/courses/${slug}`}>← {course.title}</Link>
          <span aria-hidden="true">/</span>
          <span>{timeLimit > 0 ? 'Examen blanc' : 'Quiz du parcours'}</span>
        </nav>

        <ExamRunner
          assessment={{
            id: assessment.id,
            title: assessment.title,
            instructions: assessment.instructions,
            questions,
          }}
          courseSlug={slug}
          courseTitle={course.title}
          studentId={profile.id}
          timeLimitSeconds={timeLimit}
          passingScore={passingScoreFor(timeLimit)}
        />
      </main>
    </div>
  );
}
