import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { isValidUuid } from '@/src/lib/auth/request';

const isStaff = (role: string | undefined) => role === 'OWNER' || role === 'ADMIN';

export async function GET(request: NextRequest) {
  const { client, profile } = await getRequestIdentity();
  if (!profile || !isStaff(profile.role)) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  const courseId = request.nextUrl.searchParams.get('course_id');
  if (courseId && !isValidUuid(courseId)) {
    return NextResponse.json({ error: 'Cours invalide.' }, { status: 400 });
  }

  let query = client
    .from('assessment_attempts')
    .select('id, score, submitted_at, assessments!inner(title, course_id, courses!inner(title)), profiles!inner(display_name, id)')
    .order('submitted_at', { ascending: false })
    .limit(1000);

  if (courseId) {
    query = query.eq('assessments.course_id', courseId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Export impossible.' }, { status: 500 });
  }

  const rows = [
    ['ID Tentative', 'Étudiant', 'ID Étudiant', 'Cours', 'Évaluation', 'Score (%)', 'Soumis le'].join(';'),
  ];

  for (const item of data ?? []) {
    const assessment = Array.isArray(item.assessments) ? item.assessments[0] : item.assessments;
    const course = assessment && Array.isArray((assessment as any).courses) ? (assessment as any).courses[0] : (assessment as any)?.courses;
    const student = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;

    const line = [
      item.id,
      `"${String(student?.display_name ?? 'Anonyme').replace(/"/g, '""')}"`,
      student?.id ?? '',
      `"${String(course?.title ?? '').replace(/"/g, '""')}"`,
      `"${String(assessment?.title ?? '').replace(/"/g, '""')}"`,
      item.score !== null && item.score !== undefined ? Number(item.score).toFixed(2) : '',
      item.submitted_at ? new Date(item.submitted_at).toISOString() : '',
    ];
    rows.push(line.join(';'));
  }

  const csv = '\uFEFF' + rows.join('\r\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tentatives-quiz.csv"',
      'Cache-Control': 'private, no-store',
    },
  });
}
