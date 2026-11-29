-- ==========================================================================
-- NETWORKING LEVEL UP — Contenu de démarrage
-- 3 cours publiés, 12 leçons et 3 quiz auto-corrigés.
-- À exécuter dans le SQL Editor de Supabase, APRÈS les migrations.
-- Idempotent : peut être relancé sans créer de doublons.
-- ==========================================================================

DO $seed$
DECLARE
  v_course uuid;
  v_assessment uuid;
BEGIN
  -- ========================================================================
  -- COURS 1 — Fondamentaux réseau
  -- ========================================================================
  INSERT INTO public.courses (title, slug, description, category, status)
  VALUES (
    'Les bases des réseaux informatiques',
    'fondamentaux-reseaux',
    'Modèle OSI, TCP/IP, équipements et premiers schémas : le socle indispensable pour comprendre comment les machines communiquent.',
    'networking_fundamentals',
    'published'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course FROM public.courses WHERE slug = 'fondamentaux-reseaux';

  INSERT INTO public.lessons (course_id, title, slug, content, sort_order, status)
  VALUES
    (v_course, 'Qu’est-ce qu’un réseau ?', 'quest-ce-qu-un-reseau',
$txt$Un réseau informatique est un ensemble de machines reliées entre elles pour échanger des données. On distingue les réseaux locaux (LAN), qui couvrent un bâtiment, des réseaux étendus (WAN), qui relient des sites distants.

Chaque machine possède une adresse qui permet de l’identifier : l’adresse MAC au niveau matériel, l’adresse IP au niveau logique. Pour communiquer, les machines suivent des règles communes appelées protocoles.

À retenir : un réseau sert à transporter de l’information, et les protocoles garantissent que cette information arrive au bon endroit, dans le bon format.$txt$, 1, 'published'),
    (v_course, 'Le modèle OSI en 7 couches', 'modele-osi',
$txt$Le modèle OSI découpe la communication réseau en sept couches, de la plus concrète (câbles, signaux) à la plus abstraite (applications). Ce découpage permet de raisonner couche par couche.

Les sept couches sont : physique, liaison de données, réseau, transport, session, présentation et application. En pratique, on retient surtout les couches basses (physique, liaison, réseau) et la couche transport.

Chaque couche rend un service à la couche du dessus sans en connaître les détails. C’est ce qui permet à des technologies très différentes de cohabiter.$txt$, 2, 'published'),
    (v_course, 'TCP/IP et l’encapsulation', 'tcp-ip-encapsulation',
$txt$Le modèle TCP/IP est le modèle réellement utilisé sur Internet. Il regroupe les couches OSI en quatre niveaux : accès réseau, Internet, transport et application.

L’encapsulation consiste à ajouter un en-tête à chaque niveau : les données de l’application sont emballées dans un segment TCP, puis dans un paquet IP, puis dans une trame Ethernet. À la réception, chaque couche retire son en-tête : c’est la décapsulation.

TCP garantit la livraison et l’ordre des données ; UDP privilégie la vitesse. Le choix dépend de l’usage : un transfert de fichier privilégie TCP, une visioconférence peut utiliser UDP.$txt$, 3, 'published'),
    (v_course, 'Les équipements réseau', 'equipements-reseau',
$txt$Le hub répète les signaux sur tous ses ports : simple, mais peu efficace. Le switch apprend les adresses MAC et n’envoie chaque trame qu’au bon port.

Le routeur relie des réseaux différents et choisit un chemin grâce à sa table de routage. Le pare-feu filtre le trafic selon des règles. Le point d’accès Wi-Fi relie les appareils sans fil au réseau filaire.

À retenir : plus on monte dans le modèle OSI, plus l’équipement est « intelligent ». Le hub travaille au niveau physique, le switch au niveau liaison, le routeur au niveau réseau.$txt$, 4, 'published')
  ON CONFLICT (course_id, slug) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — Fondamentaux réseau'
  ) THEN
    INSERT INTO public.assessments (course_id, title, instructions, questions, status)
    VALUES (
      v_course,
      'Quiz — Fondamentaux réseau',
      'Choisis la bonne réponse ou saisis le terme attendu.',
      $json$[
        {"id":"q1","prompt":"Combien de couches compte le modèle OSI ?","type":"single_choice","options":[{"id":"a","text":"4"},{"id":"b","text":"5"},{"id":"c","text":"7"},{"id":"d","text":"8"}]},
        {"id":"q2","prompt":"Quel équipement relie plusieurs réseaux entre eux ?","type":"single_choice","options":[{"id":"a","text":"Le switch"},{"id":"b","text":"Le routeur"},{"id":"c","text":"Le hub"},{"id":"d","text":"Le répéteur"}]},
        {"id":"q3","prompt":"Quel protocole attribue automatiquement une adresse IP ?","type":"short_answer"}
      ]$json$::jsonb,
      'published'
    );

    SELECT id INTO v_assessment
    FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — Fondamentaux réseau'
    ORDER BY created_at DESC LIMIT 1;

    INSERT INTO public.assessment_answer_keys (assessment_id, answers)
    VALUES (v_assessment, $json${"q1":"c","q2":"b","q3":"DHCP"}$json$::jsonb)
    ON CONFLICT (assessment_id) DO NOTHING;
  END IF;

  -- ========================================================================
  -- COURS 2 — IPv4 et subnetting
  -- ========================================================================
  INSERT INTO public.courses (title, slug, description, category, status)
  VALUES (
    'IPv4 & subnetting pas à pas',
    'ipv4-subnetting',
    'Adressage, masques, découpage en sous-réseaux et exercices corrigés pour maîtriser IPv4 sans stress.',
    'ipv4_subnetting',
    'published'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course FROM public.courses WHERE slug = 'ipv4-subnetting';

  INSERT INTO public.lessons (course_id, title, slug, content, sort_order, status)
  VALUES
    (v_course, 'Anatomie d’une adresse IPv4', 'anatomie-adresse-ipv4',
$txt$Une adresse IPv4 est un nombre de 32 bits, écrit sous la forme de quatre octets séparés par des points : 192.168.1.10. Chaque octet va de 0 à 255.

L’adresse se compose d’une partie réseau et d’une partie hôte. Le masque indique où se trouve la frontière entre les deux. Par exemple, avec le masque 255.255.255.0, les trois premiers octets désignent le réseau et le dernier l’hôte.

Deux adresses sont réservées dans chaque réseau : la première identifie le réseau, la dernière est l’adresse de diffusion (broadcast). Elles ne peuvent pas être attribuées à une machine.$txt$, 1, 'published'),
    (v_course, 'Les masques de sous-réseau', 'masques-sous-reseau',
$txt$Le masque de sous-réseau est une suite de 1 suivie de 0. En notation CIDR, /24 correspond à 255.255.255.0, soit 24 bits à 1.

Le nombre d’adresses d’un réseau se calcule avec la formule 2^(32 - préfixe). Un /24 contient donc 256 adresses, dont 254 utilisables pour des hôtes.

Les préfixes courants sont /8, /16 et /24. Plus le préfixe est grand, plus le réseau est petit. Choisir le bon masque, c’est trouver le bon équilibre entre nombre d’hôtes et gaspillage d’adresses.$txt$, 2, 'published'),
    (v_course, 'Découper un réseau en sous-réseaux', 'decoupage-sous-reseaux',
$txt$Découper un réseau consiste à emprunter des bits à la partie hôte pour créer plusieurs sous-réseaux. Chaque bit emprunté double le nombre de sous-réseaux.

Exemple : un /24 découpé en /26 donne 4 sous-réseaux de 64 adresses chacun. Chaque sous-réseau possède sa propre adresse réseau et sa propre adresse de diffusion.

Méthode : écrire le préfixe, calculer le nombre de sous-réseaux (2^bits empruntés), puis lister les plages par pas de 2^(32 - nouveau préfixe).$txt$, 3, 'published'),
    (v_course, 'Calculer les plages d’hôtes', 'plages-hotes',
$txt$Pour trouver la plage d’un sous-réseau, on part de l’adresse réseau et on ajoute la taille du bloc. Avec un /26, le bloc fait 64 adresses.

Le premier sous-réseau commence à 0, le deuxième à 64, le troisième à 128, le quatrième à 192. Pour chacun, la première adresse est le réseau, la dernière est le broadcast.

Exemple avec 192.168.1.0/26 : réseau 192.168.1.0, hôtes de .1 à .62, broadcast .63. Le sous-réseau suivant commence à 192.168.1.64.$txt$, 4, 'published')
  ON CONFLICT (course_id, slug) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — IPv4 et subnetting'
  ) THEN
    INSERT INTO public.assessments (course_id, title, instructions, questions, status)
    VALUES (
      v_course,
      'Quiz — IPv4 et subnetting',
      'Vérifie ta compréhension de l’adressage et du découpage.',
      $json$[
        {"id":"q1","prompt":"Combien de bits compte une adresse IPv4 ?","type":"single_choice","options":[{"id":"a","text":"16"},{"id":"b","text":"32"},{"id":"c","text":"64"},{"id":"d","text":"128"}]},
        {"id":"q2","prompt":"Quel est le masque par défaut d’un réseau de classe C ?","type":"single_choice","options":[{"id":"a","text":"255.0.0.0"},{"id":"b","text":"255.255.0.0"},{"id":"c","text":"255.255.255.0"},{"id":"d","text":"255.255.255.255"}]},
        {"id":"q3","prompt":"Combien d’adresses hôtes utilisables contient un /30 ?","type":"short_answer"}
      ]$json$::jsonb,
      'published'
    );

    SELECT id INTO v_assessment
    FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — IPv4 et subnetting'
    ORDER BY created_at DESC LIMIT 1;

    INSERT INTO public.assessment_answer_keys (assessment_id, answers)
    VALUES (v_assessment, $json${"q1":"b","q2":"c","q3":"2"}$json$::jsonb)
    ON CONFLICT (assessment_id) DO NOTHING;
  END IF;

  -- ========================================================================
  -- COURS 3 — Packet Tracer
  -- ========================================================================
  INSERT INTO public.courses (title, slug, description, category, status)
  VALUES (
    'Premiers pas avec Packet Tracer',
    'packet-tracer-premiers-pas',
    'Construis ton premier réseau, configure les équipements et teste la connectivité dans un laboratoire simulé.',
    'packet_tracer',
    'published'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course FROM public.courses WHERE slug = 'packet-tracer-premiers-pas';

  INSERT INTO public.lessons (course_id, title, slug, content, sort_order, status)
  VALUES
    (v_course, 'Installer et découvrir Packet Tracer', 'decouvrir-packet-tracer',
$txt$Packet Tracer est un simulateur réseau gratuit proposé par Cisco. Il permet de construire des réseaux avec des routeurs, des switches et des PC virtuels, sans matériel.

L’interface se compose d’une zone de travail, d’une palette d’équipements et d’une zone de scénarios. Deux modes coexistent : le mode temps réel, qui simule le fonctionnement normal, et le mode simulation, qui permet d’observer les paquets.

Commence par un réseau simple : deux PC reliés à un switch. C’est suffisant pour comprendre le câblage et l’adressage.$txt$, 1, 'published'),
    (v_course, 'Construire un réseau simple', 'construire-reseau-simple',
$txt$Place deux PC et un switch sur la zone de travail. Relie chaque PC au switch avec un câble droit : le voyant du lien doit passer au vert.

Un câble croisé sert à relier directement deux équipements de même type, par exemple deux PC ou deux switches. Un câble droit relie des équipements de types différents.

Vérifie le câblage avant de configurer les adresses : un lien rouge signale un problème de câble ou d’interface éteinte.$txt$, 2, 'published'),
    (v_course, 'Configurer les adresses IP', 'configurer-adresses-ip',
$txt$Clique sur un PC, ouvre l’onglet « Desktop » puis « IP Configuration ». Saisis une adresse IP, un masque de sous-réseau et, si nécessaire, une passerelle.

Dans un même réseau, les machines doivent partager le même préfixe et avoir des adresses différentes. Exemple : 192.168.1.10/24 et 192.168.1.11/24.

La passerelle par défaut est l’adresse du routeur qui permet de sortir du réseau local. Elle n’est pas nécessaire tant que les machines restent dans le même sous-réseau.$txt$, 3, 'published'),
    (v_course, 'Tester la connectivité', 'tester-connectivite',
$txt$Ouvre l’invite de commandes d’un PC et lance la commande ping suivie de l’adresse de l’autre machine. Une réponse confirme que les deux machines communiquent.

Si le ping échoue, vérifie l’adressage, le masque, le câblage et l’état des interfaces. Commence toujours par le plus simple : le lien physique.

Le mode simulation permet de suivre le paquet étape par étape et de comprendre où il est bloqué. C’est l’outil idéal pour apprendre sans matériel.$txt$, 4, 'published')
  ON CONFLICT (course_id, slug) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — Packet Tracer'
  ) THEN
    INSERT INTO public.assessments (course_id, title, instructions, questions, status)
    VALUES (
      v_course,
      'Quiz — Packet Tracer',
      'Valide les bases du laboratoire simulé.',
      $json$[
        {"id":"q1","prompt":"Quel mode permet d’observer les paquets étape par étape ?","type":"single_choice","options":[{"id":"a","text":"Le mode temps réel"},{"id":"b","text":"Le mode simulation"},{"id":"c","text":"Le mode physique"},{"id":"d","text":"Le mode logique"}]},
        {"id":"q2","prompt":"Quelle commande teste la connectivité entre deux machines ?","type":"short_answer"},
        {"id":"q3","prompt":"Quel câble relie directement deux ordinateurs ?","type":"single_choice","options":[{"id":"a","text":"Un câble droit"},{"id":"b","text":"Un câble croisé"},{"id":"c","text":"Un câble console"},{"id":"d","text":"Un câble série"}]}
      ]$json$::jsonb,
      'published'
    );

    SELECT id INTO v_assessment
    FROM public.assessments
    WHERE course_id = v_course AND title = 'Quiz — Packet Tracer'
    ORDER BY created_at DESC LIMIT 1;

    INSERT INTO public.assessment_answer_keys (assessment_id, answers)
    VALUES (v_assessment, $json${"q1":"b","q2":"ping","q3":"b"}$json$::jsonb)
    ON CONFLICT (assessment_id) DO NOTHING;
  END IF;
END
$seed$;
