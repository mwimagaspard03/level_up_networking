import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, isValidUuid, readJsonObject } from '@/src/lib/auth/request';

const privateHeaders = { 'Cache-Control': 'private, no-store' };

type RouteContext = { params: Promise<{ lessonId: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: 'Origine invalide.' }, { status: 403 });
  }

  const { lessonId } = await params;
  if (!isValidUuid(lessonId)) {
    return NextResponse.json({ message: 'Identifiant invalide.' }, { status: 400 });
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || !['OWNER', 'ADMIN'].includes(profile.role)) {
    return NextResponse.json({ message: 'Accès refusé.' }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body) {
    return NextResponse.json({ message: 'Données invalides.' }, { status: 400 });
  }

  const patch: Record<string, string | number | null> = {};
  if (typeof body.title === 'string' && body.title.trim() && body.title.length <= 160) {
    patch.title = body.title.trim();
  }
  if (
    typeof body.slug === 'string' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug) &&
    body.slug.length <= 160
  ) {
    patch.slug = body.slug;
  }
  if (typeof body.content === 'string' && body.content.length <= 50000) {
    patch.content = body.content;
  }
  if (Number.isInteger(body.sort_order) && Number(body.sort_order) >= 0) {
    patch.sort_order = Number(body.sort_order);
  }
  if (body.status === 'draft' || body.status === 'published') {
    patch.status = body.status;
  }
  if (body.module_id === null) {
    patch.module_id = null;
  } else if (body.module_id !== undefined) {
    if (!isValidUuid(body.module_id)) {
      return NextResponse.json({ message: 'Module invalide.' }, { status: 400 });
    }
    const { data: lesson, error: lessonError } = await client
      .from('lessons')
      .select('course_id')
      .eq('id', lessonId)
      .maybeSingle();
    if (lessonError) {
      return NextResponse.json(
        { message: 'Vérification de la leçon impossible.' },
        { status: lessonError.code === '42501' ? 403 : 500, headers: privateHeaders },
      );
    }
    if (!lesson) {
      return NextResponse.json({ message: 'Leçon introuvable.' }, { status: 404 });
    }
    const { data: module, error: moduleError } = await client
      .from('modules')
      .select('id')
      .eq('id', body.module_id)
      .eq('course_id', lesson.course_id)
      .maybeSingle();
    if (moduleError) {
      return NextResponse.json(
        { message: 'Vérification du module impossible.' },
        { status: moduleError.code === '42501' ? 403 : 500, headers: privateHeaders },
      );
    }
    if (!module) {
      return NextResponse.json({ message: 'Module invalide pour ce cours.' }, { status: 400 });
    }
    patch.module_id = body.module_id;
  }

  if (!Object.keys(patch).length) {
    return NextResponse.json({ message: 'Aucun champ valide.' }, { status: 400 });
  }

  const { error } = await client.from('lessons').update(patch).eq('id', lessonId);
  if (error) {
    return NextResponse.json(
      { message: 'Modification impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: 'Origine invalide.' }, { status: 403 });
  }

  const { lessonId } = await params;
  if (!isValidUuid(lessonId)) {
    return NextResponse.json({ message: 'Identifiant invalide.' }, { status: 400 });
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || !['OWNER', 'ADMIN'].includes(profile.role)) {
    return NextResponse.json({ message: 'Accès refusé.' }, { status: 403 });
  }

  const { error } = await client.from('lessons').delete().eq('id', lessonId);
  if (error) {
    return NextResponse.json(
      { message: 'Suppression impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}
