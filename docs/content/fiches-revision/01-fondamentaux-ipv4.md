# Fiche 1 : fondamentaux, IPv4 et subnetting

## Objectifs

À la fin de cette fiche, tu sais :

- réciter l’encapsulation et les couches utiles au CCNA ;
- convertir binaire, décimal et hexadécimal sans hésiter ;
- calculer un réseau, une plage et une diffusion en moins d’une minute ;
- choisir un masque selon le besoin en hôtes ;
- expliquer TCP, UDP et les ports à connaître ;
- lire une capture ARP ou ICMP ;
- repérer les pièges classiques de l’adressage.

## Prérequis

Aucun. Cette fiche sert de référence rapide après avoir suivi les cours correspondants.

---

## 1. Modèles et encapsulation

```
OSI                          TCP/IP
7 application                application
6 présentation
5 session
4 transport                  transport
3 réseau                     Internet
2 liaison de données         accès réseau
1 physique
```

```
Données
  → segment (TCP) ou datagramme (UDP)
  → paquet (IP)
  → trame (Ethernet)
  → bits
```

```
PDU          nom de l’unité à chaque couche
Encapsulation  chaque couche ajoute son en-tête
Décapsulation  l’inverse à la réception
```

```
Couche 2   adresse MAC, trame, switch
Couche 3   adresse IP, paquet, routeur
Couche 4   port, segment, pare-feu à état
```

Un switch ne modifie pas l’adresse IP. Un routeur change l’en-tête de couche 2 à chaque saut, pas
l’adresse IP source et destination (sauf NAT).

## 2. Câbles et duplex

```
Droit          PC/serveur → switch
Croisé         switch → switch, PC → PC (historique, auto-MDIX aujourd’hui)
Fibre          monomode longue distance, multimode courte distance
Console        câble rollover, 9600 8N1
```

```
10BASE-T     100 m maximum
100BASE-TX   100 m
1000BASE-T   100 m
```

```
Half-duplex   une direction à la fois, collisions possibles
Full-duplex   émission et réception simultanées, pas de collision
```

```
Duplex mismatch   erreurs FCS, collisions tardives, débit faible
Autonégociation    doit être identique des deux côtés, ou forcée des deux côtés
```

Un côté forcé et l’autre en auto produit souvent un demi-duplex. C’est une cause classique de
performance dégradée sans lien down.

## 3. Binaire et masques

```
128 64 32 16 8 4 2 1
  1  1  1  1 1 1 1 1  = 255
  1  1  1  0 0 0 0 0  = 224
  1  1  1  1 1 1 1 0  = 254
  1  1  1  1 1 0 0 0  = 248
```

```
/24   255.255.255.0     256 adresses, 254 hôtes
/25   255.255.255.128   128 adresses, 126 hôtes
/26   255.255.255.192   64 adresses, 62 hôtes
/27   255.255.255.224   32 adresses, 30 hôtes
/28   255.255.255.240   16 adresses, 14 hôtes
/29   255.255.255.248   8 adresses, 6 hôtes
/30   255.255.255.252   4 adresses, 2 hôtes
/31   255.255.255.254   2 adresses utilisables (RFC 3021, point à point)
/32   255.255.255.255   1 adresse
```

```
Hôtes = 2^(32 − préfixe) − 2
Bloc   = 256 − dernier octet du masque
```

```
/26 : bloc 64, réseaux 0, 64, 128, 192
/27 : bloc 32, réseaux 0, 32, 64, 96, 128, 160, 192, 224
/28 : bloc 16
/29 : bloc 8
/30 : bloc 4
```

## 4. Calcul rapide d’un sous-réseau

Méthode en quatre questions :

```
1. Quel est le bloc du masque ?
2. Dans quel bloc tombe l’adresse ?
3. Le réseau est le début du bloc.
4. La diffusion est la fin du bloc, la plage utile est entre les deux.
```

Exemple : `192.168.10.77/26`.

```
/26 → bloc 64
77 tombe entre 64 et 127
réseau      192.168.10.64
premier hôte 192.168.10.65
dernier hôte 192.168.10.126
diffusion   192.168.10.127
```

Exemple : `10.20.30.200/28`.

```
/28 → bloc 16
200 / 16 = 12,5 → bloc 12, début 192
réseau      10.20.30.192
plage       10.20.30.193 à 10.20.30.206
diffusion   10.20.30.207
```

```
Vérification rapide
  réseau ≤ adresse ≤ diffusion
  diffusion = réseau + bloc − 1
```

## 5. VLSM

Le VLSM attribue des masques différents selon le besoin. On commence par le plus grand.

```
Besoin
  LAN A   100 hôtes   → /25 (126)
  LAN B    50 hôtes   → /26 (62)
  LAN C    20 hôtes   → /27 (30)
  Liens WAN  2 hôtes  → /30
```

```
192.168.1.0/24
  A  192.168.1.0/25      .1 à .126
  B  192.168.1.128/26    .129 à .190
  C  192.168.1.192/27    .193 à .222
  W1 192.168.1.224/30    .225 et .226
  W2 192.168.1.228/30    .229 et .230
  reste .232 à .255
```

```
Piège : réserver la croissance
Un /25 pour 100 hôtes laisse 26 places, pas de marge.
Un /24 serait plus prudent si la salle doit doubler.
```

Le VLSM se planifie avec la croissance. Un découpage qui colle exactement au besoin du jour oblige à
renuméroter dès qu’un service grossit. La marge se met sur les réseaux qui vont grandir, pas sur les
liens point à point.

```
Ordre de découpage
1. classer les besoins du plus grand au plus petit
2. attribuer les blocs dans l’ordre
3. laisser un bloc libre à la fin
4. documenter avant de configurer
```

Un bloc libre en fin de plage vaut mieux que des trous entre les réseaux : il permet d’ajouter un
VLAN sans toucher à l’existant. La documentation du plan fait partie de la configuration : un plan
non écrit est un plan qui sera reconstitué de mémoire, souvent faux.

## 6. Adresses privées et spéciales

```
10.0.0.0/8          privé
172.16.0.0/12       privé
192.168.0.0/16      privé
127.0.0.0/8         loopback
169.254.0.0/16      lien local (APIPA)
0.0.0.0/8           réseau courant / non spécifié
224.0.0.0/4         multicast
240.0.0.0/4         réservé
```

```
APIPA 169.254.x.x   le client n’a pas reçu de DHCP
Loopback 127.0.0.1  teste la pile locale
```

```
Multicast IPv4 connus
224.0.0.1   tous les hôtes du lien
224.0.0.2   tous les routeurs du lien
224.0.0.5   OSPF tous les routeurs
224.0.0.6   OSPF DR/BDR
224.0.0.9   RIPv2
224.0.0.10  EIGRP
```

## 7. TCP, UDP et ports

```
TCP    orienté connexion, acquittements, retransmission, fenêtre
UDP    sans connexion, pas de garantie, plus léger
```

```
20/21  FTP données / contrôle
22     SSH
23     Telnet
25     SMTP
53     DNS (UDP et TCP)
67/68  DHCP serveur / client
69     TFTP
80     HTTP
110    POP3
123    NTP
143    IMAP
161    SNMP
162    SNMP trap
389    LDAP
443    HTTPS
514    Syslog
636    LDAPS
830    NETCONF
1812   RADIUS authentification
1813   RADIUS accounting
4500   IPsec NAT-T
5246   CAPWAP contrôle
5247   CAPWAP données
```

```
Three-way handshake
SYN → SYN-ACK → ACK
```

```
Fenêtre TCP
Débit ≈ fenêtre / RTT
64 Ko sur 100 ms ≈ 5,2 Mb/s
```

## 8. ARP et ICMP

```
ARP request   diffusion « qui a 192.168.1.1 ? »
ARP reply     unicast « c’est moi, voici ma MAC »
Cache ARP     correspondance IP → MAC temporaire
```

```
PC1> arp -a
Interface: 192.168.1.10
  192.168.1.1     00-1a-2b-3c-4d-5e   dynamic
```

```
ICMP type 0    echo reply
ICMP type 3    destination unreachable
ICMP type 8    echo request
ICMP type 11   time exceeded
```

`ping` teste l’ICMP, pas un port TCP. Un serveur qui répond au ping peut refuser le port 443, et
inversement.

## 8 bis. Plan d’adressage et documentation

Un plan d’adressage se documente avant la configuration. Sans document, personne ne sait pourquoi un
`/26` existe à cet endroit.

```
Pour chaque réseau
  VLAN ou usage
  préfixe et masque
  adresse réseau, passerelle
  plage DHCP
  adresses réservées (serveurs, imprimantes, switches)
  site et bâtiment
```

```
Exemple
VLAN 10  SERVICES  192.168.10.0/24  GW .1  DHCP .100-.199  réservé .2-.99
VLAN 20  GUEST     192.168.20.0/24  GW .1  DHCP .100-.199  réservé .2-.99
VLAN 99  GESTION   192.168.99.0/24  GW .1  statique seulement
```

```
Règles utiles
  une plage DHCP par VLAN, sans chevauchement avec les réservations
  les équipements réseau en statique, hors plage DHCP
  les serveurs en statique, documentés
  une boucle /32 par routeur pour l’identification
```

```
Réservations courantes
  .1 à .9       passerelles et équipements réseau
  .10 à .49     serveurs
  .50 à .99     imprimantes, caméras
  .100 à .199   DHCP
  .200 à .254   réserve de croissance
```

```
Documenter aussi
  le plan VLAN et les trunks
  les plages NAT publiées
  les réseaux IPv6
  les liens WAN et leurs débits
```

Un plan qui ne laisse pas de réserve oblige à renuméroter au premier ajout. La renumérotation coûte
plus cher que la marge perdue au départ.

```
Vérification
  aucune adresse réseau ou diffusion attribuée
  aucun chevauchement entre VLAN
  cohérence entre plan, DHCP et configuration
```

## 9. Commandes de vérification

```
show ip interface brief        adresses et état
show interfaces                erreurs, duplex, vitesse
show ip route                  table de routage
show arp                       cache ARP
show mac address-table         MAC apprises par VLAN
show running-config            configuration active
show version                   modèle, IOS, uptime
show cdp neighbors detail      voisin et adresse
```

```
R1# show ip interface brief
Interface   IP-Address      OK? Method Status Protocol
Gi0/0       192.168.1.1     YES manual up     up
Gi0/1       unassigned      YES unset  up     up
```

`up/up` signifie couche 1 et couche 2 opérationnelles. Une interface `up/down` a un problème de
protocole ou de couche 2, pas forcément de câble.

## 10. Exemple chiffré : découpage complet

Une entreprise reçoit `172.16.0.0/22`. Elle veut quatre réseaux de taille égale.

```
/22 → 4 sous-réseaux /24
172.16.0.0/24
172.16.1.0/24
172.16.2.0/24
172.16.3.0/24
```

```
Chaque /24 : 254 hôtes
Total utile : 1 016 adresses
```

Si un réseau a besoin de 500 hôtes, un /24 ne suffit pas. Il faudrait un /23, et le découpage
changerait. Le besoin précède le découpage, jamais l’inverse.

## 11. Pièges classiques

1. **« Le premier et le dernier sont utilisables. »** Non : adresse réseau et diffusion ne sont pas
   attribuables, sauf /31 et /32.
2. **« Un /24 a 256 hôtes. »** Non : 254 utilisables.
3. **« Deux interfaces peuvent partager la même adresse. »** Non : conflit, ARP instable, coupures.
4. **« Le masque se choisit après l’adresse. »** Non : le besoin en hôtes décide du masque.
5. **« Un ping qui échoue prouve que la machine est éteinte. »** Non : un pare-feu peut bloquer
   ICMP alors que le service fonctionne.
6. **« Le DNS et la passerelle sont la même chose. »** Non : la passerelle route, le DNS résout.

## 12. Résumé

- Encapsulation : données, segment, paquet, trame, bits.
- Switch couche 2, routeur couche 3.
- Hôtes = 2^(32−préfixe) − 2 ; bloc = 256 − dernier octet.
- VLSM : du plus grand besoin au plus petit.
- Privé : 10/8, 172.16/12, 192.168/16.
- TCP fiable, UDP léger ; connaître les ports courants.
- ARP résout IP → MAC ; ICMP teste la joignabilité.
- `up/up` est la première preuve de couche 1 et 2.
- Un plan d’adressage documenté évite la renumérotation.
- La marge de croissance se planifie, pas au moment de l’urgence.
- Une adresse se vérifie avant d’être appliquée.

## 13. Vérifie ta compréhension

**1.** Donne réseau, plage et diffusion pour `192.168.5.130/26`.

**2.** Combien d’hôtes utiles dans un `/28` ?

**3.** Un PC a `169.254.8.12`. Que signifie cette adresse ?

### Réponses

**1.** Bloc 64, l’adresse tombe entre 128 et 191 : réseau `192.168.5.128`, plage `.129` à `.190`,
diffusion `.191`.

**2.** 2⁴ − 2 = **14 hôtes** utiles.

**3.** C’est une adresse **APIPA** : le PC n’a pas reçu de réponse DHCP. Vérifier le lien, le VLAN et
le serveur ou relais DHCP.
