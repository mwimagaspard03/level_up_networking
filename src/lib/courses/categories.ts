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
