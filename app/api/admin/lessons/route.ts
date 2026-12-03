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
  if (
    !body ||
    !isValidUuid(body.course_id) ||
    typeof body.title !== 'string' ||
    typeof body.slug !== 'string' ||
    typeof body.content !== 'string'
  ) {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const title = body.title.trim();
  const slug = body.slug.trim().toLowerCase();
  const content = body.content.trim();
  if (
    !title ||
    title.length > 160 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    slug.length > 160 ||
    content.length > 50000
  ) {
    return NextResponse.json({ error: 'Vérifiez les champs.' }, { status: 400 });
  }

  const moduleId =
    body.module_id === undefined || body.module_id === null
      ? null
      : body.module_id;
  if (moduleId !== null && !isValidUuid(moduleId)) {
    return NextResponse.json({ error: 'Module invalide.' }, { status: 400 });
  }
  if (moduleId !== null) {
    const { data: module, error: moduleError } = await client
      .from('modules')
      .select('id')
      .eq('id', moduleId)
      .eq('course_id', body.course_id)
      .maybeSingle();
    if (moduleError) {
      return NextResponse.json(
        { error: 'Vérification du module impossible.' },
        { status: moduleError.code === '42501' ? 403 : 500, headers: privateHeaders },
      );
    }
    if (!module) {
      return NextResponse.json({ error: 'Module invalide pour ce cours.' }, { status: 400 });
    }
  }

  const order =
    Number.isInteger(body.sort_order) && Number(body.sort_order) >= 0
      ? Number(body.sort_order)
      : 0;
  const status = body.status === 'published' ? 'published' : 'draft';

  const { data, error } = await client
    .from('lessons')
    .insert({
      course_id: body.course_id,
      module_id: moduleId,
      title,
      slug,
      content,
      sort_order: order,
      status,
    })
    .select('id')
    .single();

  if (error) {
    return NextResponse.json(
      { error: 'Création impossible. Vérifiez le cours et le slug.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ id: data.id }, { status: 201, headers: privateHeaders });
}
