export const CATEGORY_LABELS: Record<string, string> = {
  networking_fundamentals: 'Fondamentaux réseau',
  ipv4_subnetting: 'IPv4 & subnetting',
  ip_services: 'Services IP',
  ipv6: 'IPv6',
  security: 'Sécurité',
  wireless: 'Wi-Fi',
  wan: 'WAN & cloud',
  revision: 'Révision',
  switching: 'Commutation',
  routing: 'Routage',
  packet_tracer: 'Packet Tracer',
};

export function categoryLabel(category: string | null | undefined): string {
  if (!category) return 'Réseaux informatiques';
  return CATEGORY_LABELS[category] ?? 'Réseaux informatiques';
}

export const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

export type CourseLevel = 'debutant' | 'intermediaire' | 'avance' | 'tous';

const CATEGORY_LEVELS: Record<string, CourseLevel> = {
  networking_fundamentals: 'debutant',
  ipv4_subnetting: 'debutant',
  packet_tracer: 'debutant',
  switching: 'intermediaire',
  routing: 'intermediaire',
  ip_services: 'intermediaire',
  ipv6: 'intermediaire',
  security: 'intermediaire',
  wireless: 'intermediaire',
  wan: 'avance',
  revision: 'tous',
};

export const LEVEL_LABELS: Record<CourseLevel, string> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  avance: 'Avancé',
  tous: 'Tous niveaux',
};

export function courseLevel(category: string | null | undefined): CourseLevel {
  if (!category) return 'tous';
  return CATEGORY_LEVELS[category] ?? 'tous';
}

export function levelLabel(category: string | null | undefined): string {
  return LEVEL_LABELS[courseLevel(category)];
}
