import type { Metadata } from 'next';

export const DEFAULT_OG_IMAGE = {
  url: '/og-default.png',
  width: 1200,
  height: 630,
  alt: 'NETWORKING LEVEL UP — Apprendre les réseaux, gratuitement',
};

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
};

/** Métadonnées communes : canonique, Open Graph et carte Twitter. */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  noIndex = false,
}: PageMetadataOptions): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      title,
      description,
      url: path,
      siteName: 'NETWORKING LEVEL UP',
      locale: 'fr_FR',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Métadonnées d'une page privée ou personnalisée. */
export function noIndexMetadata(
  title: string,
  description: string,
  path?: string,
): Metadata {
  return {
    title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      title,
      description,
      ...(path ? { url: path } : {}),
      siteName: 'NETWORKING LEVEL UP',
      locale: 'fr_FR',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
    robots: { index: false, follow: false },
  };
}
