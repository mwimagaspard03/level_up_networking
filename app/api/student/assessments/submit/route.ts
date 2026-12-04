import { NextRequest, NextResponse } from 'next/server';
import { getRequestIdentity } from '@/src/lib/auth/server';
import { hasSameOrigin, isValidUuid, readJsonObject } from '@/src/lib/auth/request';

export const runtime = 'nodejs';

const privateHeaders = { 'Cache-Control': 'private, no-store' };

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: privateHeaders });
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return json({ error: 'Origine invalide.' }, 403);
  }

  const { client, profile } = await getRequestIdentity();
  if (!profile || profile.role !== 'STUDENT') {
    return json({ error: 'Réservé aux étudiants.' }, 403);
  }

  const body = await readJsonObject(request);
  if (
    !body ||
    !isValidUuid(body.assessment_id) ||
    typeof body.answers !== 'object' ||
    body.answers === null ||
    Array.isArray(body.answers)
  ) {
    return json({ error: 'Données invalides.' }, 400);
  }

  // Seules des réponses texte, de taille bornée, sont transmises au serveur.
  const answers: Record<string, string> = {};
  for (const [key, value] of Object.entries(
    body.answers as Record<string, unknown>,
  )) {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(key)) {
      return json({ error: 'Réponses invalides.' }, 400);
    }
    if (typeof value !== 'string' || value.length > 1000) {
      return json({ error: 'Réponses invalides.' }, 400);
    }
    answers[key] = value;
  }

  // Un examen chronométré peut être remis sans réponse : le score vaut alors 0.
  // Les quiz classiques imposent une réponse via le formulaire côté client.

  const { data, error } = await client.rpc('submit_quiz', {
    p_assessment_id: body.assessment_id,
    p_answers: answers,
  });

  if (error) {
    const message = error.message ?? '';

    if (
      error.code === 'PGRST202' ||
      message.includes('Could not find the function')
    ) {
      return json(
        {
          error:
            'La correction automatique n’est pas encore activée sur cet environnement.',
        },
        501,
      );
    }
    if (message.includes('Inscription requise')) {
      return json(
        { error: 'Inscris-toi au cours pour passer ce quiz.' },
        403,
      );
    }
    if (message.includes('Authentification')) {
      return json({ error: 'Connexion requise.' }, 401);
    }
    if (message.includes('introuvable')) {
      return json({ error: 'Ce quiz n’est pas disponible.' }, 404);
    }

    return json({ error: 'Le quiz n’a pas pu être corrigé. Réessaie.' }, 400);
  }

  return json((data ?? {}) as Record<string, unknown>);
}
