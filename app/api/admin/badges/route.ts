import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, readJsonObject } from '@/src/lib/auth/request';

const privateHeaders = { 'Cache-Control': 'private, no-store' };
const isStaff = (role: string | undefined) => role === 'OWNER' || role === 'ADMIN';

export async function GET(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  const { client, profile } = await getRequestIdentity();
  if (!profile || !isStaff(profile.role)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });

  const { data, error } = await client.from('badges').select('*').order('name');
  if (error) return NextResponse.json({ error: 'Chargement des badges impossible.' }, { status: 500, headers: privateHeaders });
  return NextResponse.json({ badges: data ?? [] }, { headers: privateHeaders });
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: 'Origine invalide.' }, { status: 403 });
  const { client, profile } = await getRequestIdentity();
  if (!profile || !isStaff(profile.role)) return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });

  const body = await readJsonObject(request);
  if (!body || typeof body.slug !== 'string' || typeof body.name !== 'string' || typeof body.icon !== 'string') {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  }

  const slug = body.slug.trim().toLowerCase();
  const name = body.name.trim();
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const icon = body.icon.trim();
  const xpReward = Number.isInteger(body.xp_reward) ? Number(body.xp_reward) : 0;

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80 || name.length < 1 || name.length > 80 || xpReward < 0) {
    return NextResponse.json({ error: 'Vérifiez le slug, le nom et les points d’XP.' }, { status: 400 });
  }

  const { data, error } = await client
    .from('badges')
    .insert({ slug, name, description, icon, xp_reward: xpReward })
    .select('id')
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.code === '23505' ? 'Ce slug de badge existe déjà.' : 'Création impossible.' },
      { status: 400, headers: privateHeaders },
    );
  }

  return NextResponse.json({ id: data.id }, { status: 201, headers: privateHeaders });
}
