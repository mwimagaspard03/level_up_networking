export type CourseOutline = {
  objectives: string[];
  prerequisites: string;
  audience: string;
};

/**
 * Objectifs et prérequis rédigés par cours.
 * Les leçons gardent leurs objectifs propres ; cette fiche donne le cap du
 * parcours complet, ce qu'un programme de leçons ne montre pas.
 */
export const COURSE_OUTLINES: Record<string, CourseOutline> = {
  'fondamentaux-reseaux': {
    objectives: [
      'Nommer les quatre familles de composants d’un réseau et leur rôle.',
      'Situer chaque échange dans les couches du modèle OSI et de TCP/IP.',
      'Décrire l’encapsulation et nommer la PDU de chaque couche.',
      'Distinguer LAN, MAN et WAN par la portée et la propriété.',
      'Choisir un équipement selon le besoin : hub, switch, routeur, pare-feu.',
    ],
    prerequisites:
      'Aucun. Ce parcours est le point d’entrée : savoir utiliser un ordinateur suffit.',
    audience: 'Débutant qui découvre les réseaux ou prépare sa première leçon CCNA.',
  },
  'ipv4-subnetting': {
    objectives: [
      'Lire une adresse IPv4 et son masque sans hésitation.',
      'Calculer l’adresse réseau, la diffusion et la plage d’hôtes d’un bloc.',
      'Découper un réseau en sous-réseaux de tailles adaptées au besoin.',
      'Vérifier un plan d’adressage et repérer les adresses non attribuables.',
    ],
    prerequisites:
      'Avoir suivi « Les bases des réseaux informatiques », ou connaître le modèle OSI et TCP/IP.',
    audience: 'Étudiant qui bloque sur les masques et veut calculer sans calculateur.',
  },
  'packet-tracer-premiers-pas': {
    objectives: [
      'Installer Packet Tracer et manipuler l’espace de travail.',
      'Construire une topologie simple avec postes, switch et routeur.',
      'Configurer les adresses IP et vérifier la connectivité.',
      'Lire les PDU et comprendre le chemin d’un paquet dans la simulation.',
    ],
    prerequisites:
      'Aucun prérequis réseau. Savoir installer un logiciel et naviguer dans une interface.',
    audience: 'Débutant qui veut pratiquer sans matériel physique.',
  },
  'vlan-trunking-stp': {
    objectives: [
      'Créer des VLAN et segmenter un réseau commuté.',
      'Configurer un trunk 802.1Q et le routage inter-VLAN.',
      'Expliquer STP, RSTP et les protections de port.',
      'Agréger des liens avec EtherChannel et dépanner un réseau commuté.',
    ],
    prerequisites:
      'Fondamentaux réseau et adressage IPv4. Savoir configurer une interface sur un switch.',
    audience: 'Technicien qui administre un réseau local et prépare le domaine commutation.',
  },
  'routage-ospf': {
    objectives: [
      'Lire une table de routage et expliquer la décision de routage.',
      'Configurer des routes statiques et une route par défaut.',
      'Monter une adjacence OSPF en une zone et vérifier les voisins.',
      'Diagnostiquer une route absente ou un voisinage bloqué.',
    ],
    prerequisites:
      'Fondamentaux réseau, IPv4 et subnetting. Le parcours commutation aide pour les liens.',
    audience: 'Étudiant qui passe du réseau local au routage entre réseaux.',
  },
  'services-ip-acl': {
    objectives: [
      'Expliquer un bail DHCP et configurer un relais inter-VLAN.',
      'Configurer NAT et PAT, puis vérifier les traductions.',
      'Écrire des ACL standard et étendues au bon endroit.',
      'Situer DNS, NTP, Syslog, SNMP et les mécanismes de redondance.',
    ],
    prerequisites:
      'Fondamentaux, IPv4 et routage. Savoir lire une table de routage.',
    audience: 'Candidat CCNA qui veut couvrir les services IP du programme.',
  },
  'ipv6-automatisation': {
    objectives: [
      'Construire un plan d’adressage IPv6 et utiliser NDP.',
      'Router IPv6 et faire coexister IPv4 et IPv6.',
      'Expliquer SDN, les API REST et les formats JSON.',
      'Automatiser une configuration avec Python et Ansible.',
    ],
    prerequisites:
      'Fondamentaux, IPv4 et routage. Une première exposition à un langage de script aide.',
    audience: 'Administrateur qui prépare les domaines IPv6 et automatisation.',
  },
  'securite-reseaux': {
    objectives: [
      'Protéger la couche 2 : port-security, DHCP snooping, DAI.',
      'Mettre en place AAA, 802.1X et le durcissement des accès.',
      'Comparer VPN, chiffrement et IPsec.',
      'Sécuriser un WLAN et appliquer une défense en profondeur.',
    ],
    prerequisites:
      'Fondamentaux, commutation et routage. Savoir configurer un switch et un routeur.',
    audience: 'Technicien sécurité ou candidat CCNA qui vise le domaine sécurité.',
  },
  'wifi-ccna': {
    objectives: [
      'Expliquer les fondamentaux 802.11 et les bandes de fréquence.',
      'Comparer WLAN autonome, contrôleur et CAPWAP.',
      'Planifier un réseau Wi-Fi 6 dense et choisir les canaux.',
      'Déployer puis dépanner un WLAN avec les bonnes commandes.',
    ],
    prerequisites: 'Fondamentaux réseau. Aucune expérience radio n’est nécessaire.',
    audience: 'Technicien qui déploie du Wi-Fi et prépare le domaine sans fil.',
  },
  'wan-cloud': {
    objectives: [
      'Comparer les technologies WAN, de la ligne dédiée au broadband.',
      'Expliquer SD-WAN, la redondance et la qualité de service.',
      'Situer les modèles cloud et les options de connectivité.',
      'Distinguer virtualisation, conteneurs et architectures de centre de données.',
    ],
    prerequisites:
      'Fondamentaux et routage. Comprendre une route par défaut et un lien opérateur.',
    audience: 'Administrateur qui relie un site à Internet ou au cloud.',
  },
  'labs-packet-tracer': {
    objectives: [
      'Monter un réseau VLAN avec trunk et routage inter-VLAN.',
      'Faire converger OSPF sur trois routeurs.',
      'Configurer DHCP, NAT et ACL dans un scénario complet.',
      'Mettre en œuvre IPv6, SSH et port-security.',
    ],
    prerequisites:
      'Avoir suivi les parcours fondamentaux, IPv4, commutation, routage et services IP.',
    audience: 'Étudiant qui veut pratiquer les configurations du programme CCNA.',
  },
  'fiches-revision': {
    objectives: [
      'Réviser les fondamentaux, IPv4 et le subnetting en fiches courtes.',
      'Revoir commutation et routage avant un examen.',
      'Mémoriser les services IP et les réflexes de sécurité.',
      'Couvrir IPv6, automatisation et architecture en une passe.',
    ],
    prerequisites:
      'Avoir suivi les parcours correspondants, ou posséder un niveau CCNA équivalent.',
    audience: 'Candidat proche de l’examen qui veut réviser efficacement.',
  },
  'examens-blancs': {
    objectives: [
      'Passer deux examens de 60 questions dans les conditions du jour J.',
      'Identifier les formulations piégeuses de l’examen 200-301.',
      'Mesurer ton score par rapport au seuil de réussite.',
      'Cibler les domaines à revoir avant l’épreuve réelle.',
    ],
    prerequisites:
      'Avoir terminé les parcours du programme, ou disposer d’un niveau CCNA solide.',
    audience: 'Candidat prêt à s’auto-évaluer avant l’examen officiel.',
  },
};

export function courseOutline(slug: string): CourseOutline | null {
  return COURSE_OUTLINES[slug] ?? null;
}

const OBJECTIVES_HEADING = /^##\s+Objectifs\s*$/im;

/**
 * Extrait la liste « Objectifs » d'une leçon au format markdown.
 * Sert au programme détaillé de la page cours : l'élève voit ce qu'il saura
 * faire avant d'ouvrir la leçon, sans charger le contenu complet.
 */
export function lessonObjectives(content: string | null | undefined): string[] {
  if (!content) return [];
  const match = OBJECTIVES_HEADING.exec(content);
  if (!match || match.index === undefined) return [];

  const rest = content.slice(match.index + match[0].length);
  const stop = rest.search(/^#{2,6}\s|^---\s*$/m);
  const block = stop === -1 ? rest : rest.slice(0, stop);

  return block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) =>
      line
        .replace(/^[-*]\s+/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/`(.+?)`/g, '$1')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 6);
}
