import type { Metadata } from 'next';
import { noIndexMetadata } from '@/src/lib/seo';

export const metadata: Metadata = noIndexMetadata(
  'Finaliser le compte',
  'Finalise la création de ton compte NETWORKING LEVEL UP.',
  '/auth/complete-account',
);

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
