import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, isValidUuid, readJsonObject } from '@/src/lib/auth/request';

const privateHeaders = { 'Cache-Control': 'private, no-store' };

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || !['OWNER', 'ADMIN'].includes(profile.role)) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body || !isValidUuid(body.course_id) || typeof body.title !== 'string') {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const title = body.title.trim();
  if (!title || title.length > 160) {
    return NextResponse.json({ error: 'Titre invalide.' }, { status: 400 });
  }

  const order =
    Number.isInteger(body.sort_order) && Number(body.sort_order) >= 0
      ? Number(body.sort_order)
      : 0;

  const { data: course, error: courseError } = await client
    .from('courses')
    .select('id')
    .eq('id', body.course_id)
    .maybeSingle();
  if (courseError) {
    return NextResponse.json(
      { error: 'Vérification du cours impossible.' },
      { status: courseError.code === '42501' ? 403 : 500, headers: privateHeaders },
    );
  }
  if (!course) {
    return NextResponse.json({ error: 'Cours introuvable.' }, { status: 404 });
  }

  const { data, error } = await client
    .from('modules')
    .insert({ course_id: body.course_id, title, sort_order: order })
    .select('id')
    .single();

  if (error) {
    return NextResponse.json(
      { error: 'Création du module impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ id: data.id }, { status: 201, headers: privateHeaders });
}
