import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, isValidUuid, readJsonObject } from '@/src/lib/auth/request';

const privateHeaders = { 'Cache-Control': 'private, no-store' };
const isStaff = (role: string | undefined) => role === 'OWNER' || role === 'ADMIN';

type RouteContext = { params: Promise<{ badgeId: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  const { badgeId } = await params;
  if (!isValidUuid(badgeId)) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  const { client, profile } = await getRequestIdentity();
  if (!profile || !isStaff(profile.role)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });

  const body = await readJsonObject(request);
  if (!body || typeof body.name !== 'string' || typeof body.icon !== 'string') {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const name = body.name.trim();
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const icon = body.icon.trim();
  const xpReward = Number.isInteger(body.xp_reward) ? Number(body.xp_reward) : 0;

  if (name.length < 1 || name.length > 80 || xpReward < 0) {
    return NextResponse.json({ error: 'Vérifiez le nom et les points d’XP.' }, { status: 400 });
  }

  const { error } = await client
    .from('badges')
    .update({ name, description, icon, xp_reward: xpReward })
    .eq('id', badgeId);

  if (error) return NextResponse.json({ error: 'Modification impossible.' }, { status: 400, headers: privateHeaders });
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  const { badgeId } = await params;
  if (!isValidUuid(badgeId)) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
  const { client, profile } = await getRequestIdentity();
  if (!profile || !isStaff(profile.role)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });

  const { error } = await client.from('badges').delete().eq('id', badgeId);
  if (error) return NextResponse.json({ error: 'Suppression impossible.' }, { status: 400, headers: privateHeaders });
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}
