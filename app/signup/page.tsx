import AuthFrame from '@/src/components/auth/AuthFrame';
import SignupForm from '@/src/components/auth/SignupForm';
import { pageMetadata } from '@/src/lib/seo';

export const metadata = pageMetadata({
  title: 'Créer un compte',
  description:
    'Crée ton compte gratuit, choisis ton premier parcours et commence à gagner de l’XP dès aujourd’hui.',
  path: '/signup',
});

export default function SignupPage() {
  return (
    <AuthFrame
      eyebrow="INSCRIPTION GRATUITE"
      title="Créer mon compte"
      description="Rejoins la plateforme, choisis ton premier parcours et commence à gagner de l’XP dès aujourd’hui."
    >
      <SignupForm />
    </AuthFrame>
  );
}
