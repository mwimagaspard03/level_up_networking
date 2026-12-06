import type { Metadata } from 'next';
import { noIndexMetadata } from '@/src/lib/seo';

export const metadata: Metadata = noIndexMetadata(
  'Mon compte',
  'Sécurité et paramètres de ton compte NETWORKING LEVEL UP.',
  '/account/security',
);

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
