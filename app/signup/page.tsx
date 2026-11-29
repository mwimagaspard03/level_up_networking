import AuthFrame from '@/src/components/auth/AuthFrame';
import SignupForm from '@/src/components/auth/SignupForm';

export const metadata = {
  title: 'Créer un compte — NETWORKING LEVEL UP',
};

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
