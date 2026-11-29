import { NextResponse, type NextRequest } from 'next/server';
import {
  authCallbackUrl,
  hasSameOrigin,
  isValidEmail,
  readJsonObject,
} from '@/src/lib/auth/request';
import { createSupabaseServerClient } from '@/src/lib/supabase/server';

export const runtime = 'nodejs';

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return json({ message: 'Origine de requête refusée.' }, 403);
  }

  const body = await readJsonObject(request);
  const email = body?.email;
  const password = body?.password;
  const displayName =
    typeof body?.displayName === 'string' ? body.displayName.trim() : '';

  if (
    !isValidEmail(email) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128 ||
    displayName.length < 1 ||
    displayName.length > 80
  ) {
    return json(
      {
        message:
          'Vérifiez les champs saisis. Le mot de passe doit contenir au moins 8 caractères.',
      },
      400,
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: authCallbackUrl('/dashboard'),
      },
    });

    if (error) {
      return json(
        {
          message:
            'Inscription impossible pour le moment. Vérifiez vos informations ou connectez-vous si vous avez déjà un compte.',
        },
        400,
      );
    }

    if (data.session && data.user) {
      await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', data.user.id);

      return json({ ok: true, needsConfirmation: false });
    }

    return json({ ok: true, needsConfirmation: true });
  } catch {
    return json(
      { message: 'Le service d’inscription n’est pas encore configuré.' },
      503,
    );
  }
}
