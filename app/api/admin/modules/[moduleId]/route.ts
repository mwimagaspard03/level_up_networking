import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, isValidUuid, readJsonObject } from '@/src/lib/auth/request';

const privateHeaders = { 'Cache-Control': 'private, no-store' };

type RouteContext = { params: Promise<{ moduleId: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  }

  const { moduleId } = await params;
  if (!isValidUuid(moduleId)) {
    return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || !['OWNER', 'ADMIN'].includes(profile.role)) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body) {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const patch: Record<string, string | number> = {};
  if (typeof body.title === 'string') {
    const title = body.title.trim();
    if (!title || title.length > 160) {
      return NextResponse.json({ error: 'Titre invalide.' }, { status: 400 });
    }
    patch.title = title;
  }
  if (Number.isInteger(body.sort_order) && Number(body.sort_order) >= 0) {
    patch.sort_order = Number(body.sort_order);
  }
  if (!Object.keys(patch).length) {
    return NextResponse.json({ error: 'Aucun champ valide.' }, { status: 400 });
  }

  const { error } = await client.from('modules').update(patch).eq('id', moduleId);
  if (error) {
    return NextResponse.json(
      { error: 'Modification impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  }

  const { moduleId } = await params;
  if (!isValidUuid(moduleId)) {
    return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || !['OWNER', 'ADMIN'].includes(profile.role)) {
    return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
  }

  const { error } = await client.from('modules').delete().eq('id', moduleId);
  if (error) {
    return NextResponse.json(
      { error: 'Suppression impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}
