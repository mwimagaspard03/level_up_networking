import AuthFrame from '@/src/components/auth/AuthFrame';
import ForgotPasswordForm from '@/src/components/auth/ForgotPasswordForm';
import { noIndexMetadata } from '@/src/lib/seo';

export const metadata = noIndexMetadata(
  'Mot de passe oublié',
  'Récupère l’accès à ton compte NETWORKING LEVEL UP.',
  '/forgot-password',
);

export default function ForgotPasswordPage() {
  return (
    <AuthFrame
      eyebrow="RÉCUPÉRATION SÉCURISÉE"
      title="Mot de passe oublié ?"
      description="Indiquez l’adresse liée à votre compte. La réponse ne révélera pas si un compte existe."
    >
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
