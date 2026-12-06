import type { Metadata } from 'next';
import { noIndexMetadata } from '@/src/lib/seo';

export const metadata: Metadata = noIndexMetadata(
  'Tableau de bord',
  'Espace personnel NETWORKING LEVEL UP : progression, parcours et gestion.',
  '/dashboard',
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
