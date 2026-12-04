# Audit qualité du contenu — décembre 2026

Périmètre : 13 cours, 49 leçons, 12 quiz, 2 examens blancs (240 questions).
Méthode : contrôle structurel automatique, puis relecture factuelle de chaque leçon et de
chaque question par six relecteurs indépendants. Aucune leçon n’a été réécrite : les
corrections sont ciblées.

## 1. Contrôle automatique

Script : `node scripts/audit-content.mjs`.

| Contrôle | Résultat |
|---|---|
| Blocs obligatoires (objectifs, prérequis, résumé, questions) | 49/49 |
| Exemple chiffré et erreurs fréquentes | 49/49 |
| Volume : 1 800 à 2 500 mots | 49/49, médiane 1 826 |
| Blocs de code ASCII | ≥ 3 par leçon |
| Tableaux Markdown interdits | 0 |
| Images interdites | 0 |
| Quiz : 10 questions, réponses et explications complètes | 12/12 |

Deux formats sont volontairement hors standard :

- `fiches-revision` : fiches de synthèse, sans bloc « erreurs fréquentes » ni exemple chiffré ;
- `examens-blancs/01-pieges-examen.md` : guide de pièges, avec ses propres questions en fin
  de document.

Le script les exclut du contrôle de blocs et le signale ici.

## 2. Corrections factuelles

Trente erreurs ou ambiguïtés corrigées. Les plus significatives :

### Routage et services IP

| Fichier | Erreur | Correction |
|---|---|---|
| `routage-ospf/01-table-routage.md` | « AD 90 devant EIGRP (90) » | À égalité avec EIGRP interne, devant RIP |
| `routage-ospf/03-ospf.md` | Un Hello de timer diffèrent laisse l’état en `Init` | L’état reste `Down` |
| `services-ip-acl/01-dhcp.md` | Pool épuisé → NAK | Pool épuisé → silence ; NAK = requête invalide |
| `services-ip-acl/01-dhcp.md` | `lease 0 8 0` = 8 jours | 0 jour 8 heures = 8 heures |
| `services-ip-acl/01-dhcp.md` | Le relais garde l’IP source du client | Source = interface du relais, reportée en GIADDR |
| `services-ip-acl/02-nat-pat.md` | Pool `.10–.20` avec masque `/28` | `/27` (`255.255.255.224`) couvre les 11 adresses |

### Commutation, Wi-Fi et WAN

| Fichier | Erreur | Correction |
|---|---|---|
| `vlan-trunking-stp/02-trunking-8021q.md` | `trunk` + `access` donne un trunk ou un accès | Pas de trunk, connectivité limitée |
| `wifi-ccna/01-fondamentaux-80211.md` | 802.1X avant l’association | Authentification 802.11 ouverte, puis association, puis EAP |
| `wifi-ccna/02-architecture-wlan.md` | HA active/active possible | Active/standby (SSO) |
| `wifi-ccna/02-architecture-wlan.md` | CAPWAP ne chiffre jamais les données | Canal data DTLS optionnel |
| `wifi-ccna/03-wifi6-densite.md` | Le Wi-Fi n’a pas de QoS native | 802.11e EDCA natif, WMM = certification |
| `securite-reseaux/04-wifi-menaces.md` | WPA3 = AES-GCMP | CCMP-128, GCMP-256 en Enterprise |
| `wan-cloud/01-technologies-wan.md` | Table RTT inversée (10 ms → 5,2 Mb/s) | 10 ms → 52,4 Mb/s ; 100 ms → 5,2 Mb/s |

### IPv6

| Fichier | Erreur | Correction |
|---|---|---|
| `ipv6-automatisation/01-adressage-ipv6.md` | `::` ne remplace qu’un groupe | Une ou plusieurs suites contiguës |
| `ipv6-automatisation/02-routage-ipv6.md` | Route par défaut RA en `S*` | `ND*`, distance administrative 2 |
| `ipv6-automatisation/02-routage-ipv6.md` | Pas d’entrée link-local dans la table | Entrée `L .../128 receive` par adresse |
| `ipv6-automatisation/02-routage-ipv6.md` | `ping ipv6 ... interface Gi0/1` | `ping ipv6 ... Gi0/1` |

### Labs, fiches et examens

| Fichier | Erreur | Correction |
|---|---|---|
| `labs-packet-tracer/01-lab-vlan-intervlan.md` | Ping depuis R1 vers un réseau sans interface | Sous-interface `Gi0/0.99` ajoutée |
| `labs-packet-tracer/02-lab-ospf.md` | Voisin `FULL/BDR` alors que R3 est DR | `FULL/DR` ; état d’interface `BDR` |
| `labs-packet-tracer/02-lab-ospf.md` | EXSTART causé par l’authentification | EXSTART = MTU ou router-id dupliqué |
| `labs-packet-tracer/03-lab-dhcp-nat-acl.md` | PC1 à `.50` alors que le bail donne `.100` | `.100` partout dans le scénario ACL |
| `fiches-revision/01-fondamentaux-ipv4.md` | `/31` = 0 hôte | 2 adresses utilisables (RFC 3021) |
| `fiches-revision/02-commutation-routage.md` | Pas d’ECMP par défaut | Jusqu’à 4 chemins (`maximum-paths 4`) |
| `examens-blancs/01-pieges-examen.md` | ACL appliquée après le NAT en entrée | ACL entrée → routage → NAT → ACL sortie |
| `examens-blancs/exam-1.json` | EXSTART causé par l’authentification | MTU ou router-id dupliqué |
| `fondamentaux-reseaux/04-equipements-reseau.md` | 6 domaines de collision | 7 : le segment hub est un seul domaine |

## 3. Corrections de structure

- Trois leçons IPv6 n’avaient pas de bloc « Résumé ». Ajouté : `01-adressage-ipv6`,
  `03-sdn-api-json`, `04-automatisation-pratique`.
- `routage-ospf/04-depanner-routage.md` : titre « Exemple : MTU différente » renommé
  « Exemple chiffré : MTU différente ».
- Neuf leçons sous 1 800 mots ont reçu un complément utile, pas du remplissage :
  quatre leçons Packet Tracer (sauvegarde `.pkt`, lecture de configuration, bail DHCP,
  ping étendu), `vlan-trunking-stp/02` et `/04` (VLAN natif, compteurs d’erreurs),
  `wan-cloud/03` (ligne dédiée et chiffrement), `securite-reseaux/03` (ports IKE, NAT-T,
  PFS), `ipv4-subnetting/04` (économie d’un `/31`).

## 4. Synchronisation et non-régression

- Contenu local identique à la base : `node scripts/audit-db-sync.mjs` → `SYNC OK`.
- Les 49 leçons ont été republiées ; deux corrections d’évaluation ont été appliquées par
  `scripts/apply-audit-patch.mjs` (quiz Wi-Fi, explication q33 de l’examen 1).
- `tsc --noEmit` propre, `npm test` : 31/31.
- Wording des quiz : une question Wi-Fi était ambiguë hors Amérique du Nord (canaux
  1/5/9 valides en ETSI). L’énoncé précise désormais la région FCC.

## 5. Risques résiduels

- Les sorties CLI sont plausibles et conformes à IOS, mais n’ont pas été exécutées sur du
  matériel réel ni sur toutes les versions de Packet Tracer.
- Les plans de canaux Wi-Fi dépendent de la réglementation locale ; seule la variante FCC
  est traitée explicitement.
- Les coûts cloud ne sont pas chiffrés : aucune valeur tarifaire n’est affirmée.
- La relecture factuelle est humaine et outillée, pas une validation par l’exam engine
  officiel Cisco.

## 6. Rejouer l’audit

```
node scripts/audit-content.mjs
node scripts/audit-db-sync.mjs
```
