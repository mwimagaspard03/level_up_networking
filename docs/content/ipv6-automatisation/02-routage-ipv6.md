# Routage IPv6 et coexistence avec IPv4

## Objectifs

À la fin de cette leçon, tu sais :

- configurer une route statique IPv6, y compris avec un prochain saut link-local ;
- configurer OSPFv3 en zone 0 et vérifier les voisins ;
- expliquer ce que change l’absence de diffusion pour le routage ;
- lire une table de routage IPv6 ;
- mettre en place une double pile IPv4/IPv6 ;
- choisir entre tunnel, NAT64 et double pile ;
- expliquer le rôle de l’ICMPv6 et du MTU dans le diagnostic ;
- dépanner une route IPv6 absente.

## Prérequis

« Adressage IPv6 et découverte de voisins », « OSPF en une zone », « La table de routage et la
décision de routage ».

---

## 1. Activer le routage

Sur un routeur Cisco, IPv6 est souvent désactivé pour le routage par défaut. Sans la commande
globale, les adresses existent mais aucun paquet n’est transmis entre interfaces.

```
R1(config)# ipv6 unicast-routing
```

```
R1# show ipv6 interface brief
GigabitEthernet0/0   [up/up]
    FE80::1
    2001:DB8:1::1
```

Une interface avec une adresse globale et `up/up` ne suffit pas : sans `ipv6 unicast-routing`, le
routeur se comporte comme un hôte. C’est la première vérification quand « IPv6 ne route pas ».

## 2. Route statique IPv6

La syntaxe reprend celle d’IPv4 :

```
R1(config)# ipv6 route 2001:db8:2::/64 2001:db8:12::2
R1(config)# ipv6 route ::/0 2001:db8:12::2
```

```
2001:db8:2::/64   destination et préfixe
2001:db8:12::2    prochain saut global
::/0              route par défaut
```

Une route par défaut s’affiche avec un astérisque :

```
R1# show ipv6 route
Codes: C - Connected, L - Local, S - Static, O - OSPF
       * - candidate default

S*  ::/0 [1/0]
     via 2001:DB8:12::2
```

Avec un prochain saut **link-local**, l’interface de sortie est obligatoire : une link-local n’est
pas unique sur le routeur.

```
R1(config)# ipv6 route 2001:db8:2::/64 fe80::2 GigabitEthernet0/1
```

Sans `GigabitEthernet0/1`, le routeur ne sait pas sur quel lien envoyer le paquet. C’est une erreur
fréquente, car la commande est acceptée mais la route reste inutilisable.

## 3. La route par défaut vient aussi des RA

Un routeur qui reçoit des RA sur une interface installe une route par défaut automatiquement :

```
R1# show ipv6 route
ND*  ::/0 [2/0]
     via FE80::2, GigabitEthernet0/1
```

Le code `ND` signifie « Neighbor Discovery » : la route vient d’un RA, avec une distance
administrative de 2. Une route par défaut statique porterait `S*` et la distance 1.

Cette route disparaît si les RA cessent. Elle ne dépend pas d’une configuration locale. En
diagnostic, vérifier `show ipv6 routers` pour voir les RA reçus :

```
R1# show ipv6 routers
Router FE80::2 on GigabitEthernet0/1, last update 12 sec
  Hops 64, Lifetime 1800 sec
  Reachable time 0 ms, Retrans timer 0 ms
  Default router preference: medium
```

## 4. OSPFv3

OSPFv3 route IPv6. Il conserve les concepts d’OSPFv2 : zones, DR/BDR, coût, état de liens, mais
utilise des adresses link-local pour les voisins et le multicast `ff02::5` / `ff02::6`.

```
R1(config)# ipv6 router ospf 1
R1(config-rtr)# router-id 1.1.1.1
R1(config-rtr)# passive-interface GigabitEthernet0/0
R1(config-rtr)# exit
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ipv6 ospf 1 area 0
R1(config-if)# exit
```

```
ipv6 router ospf 1        processus local
router-id 1.1.1.1         identifiant 32 bits, format IPv4 (obligatoire en pratique)
ipv6 ospf 1 area 0        active OSPFv3 sur l’interface
passive-interface         annonce le réseau sans envoyer de Hello
```

Le `router-id` reste au format IPv4. Sans configuration explicite, OSPFv3 le choisit parmi les
adresses IPv4 actives ; sur un routeur purement IPv6, il faut le fixer à la main.

Vérifier :

```
R1# show ipv6 ospf neighbor
Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
2.2.2.2           1   FULL/BDR        00:00:31    2               GigabitEthernet0/1
```

```
R1# show ipv6 route ospf
O   2001:DB8:2::/64 [110/2]
     via FE80::2, GigabitEthernet0/1
```

```
O            route OSPFv3
[110/2]      AD 110, coût 2
via FE80::2  voisin exprimé en link-local
```

Les voisins OSPFv3 apparaissent en link-local : c’est normal, leur adresse globale n’est pas
nécessaire pour l’adjacence.

## 5. Lire une table de routage IPv6

```
R1# show ipv6 route
IPv6 Routing Table - default - 6 entries

C   2001:DB8:1::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L   2001:DB8:1::1/128 [0/0]
     via GigabitEthernet0/0, receive
L   FE80::1/128 [0/0]
     via GigabitEthernet0/0, receive
O   2001:DB8:2::/64 [110/2]
     via FE80::2, GigabitEthernet0/1
S*  ::/0 [1/0]
     via 2001:DB8:12::2
```

```
C    réseau connecté
L    adresse locale /128 de l’interface (une par adresse)
O    appris par OSPFv3
S*   route par défaut statique
```

Une adresse d’interface crée deux entrées : le réseau `C` et l’adresse `L` en `/128`. La route `L`
sert à recevoir le trafic destiné au routeur lui-même.

Il n’y a pas d’entrée pour le réseau `FE80::/64` : chaque adresse link-local apparaît en `/128`
avec le code `L` et le type `receive`, traitée localement sur son lien.

## 6. Double pile

La coexistence la plus simple : IPv4 et IPv6 actifs en même temps sur les mêmes interfaces.

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# ipv6 address 2001:db8:1::1/64
```

```
R1# show ip interface brief
GigabitEthernet0/0   192.168.1.1    YES manual up   up
R1# show ipv6 interface brief
GigabitEthernet0/0   [up/up]
    FE80::1
    2001:DB8:1::1
```

Chaque application choisit la famille selon le nom résolu : `A` pour IPv4, `AAAA` pour IPv6. Le
système préfère IPv6 quand les deux sont disponibles (RFC 6724), avec bascule vers IPv4 en cas
d’échec.

La double pile est la stratégie recommandée : pas de traduction, pas de tunnel, un seul réseau
logique par famille.

## 7. Tunnels

Un tunnel transporte IPv6 dans IPv4 (ou l’inverse) quand un équipement intermédiaire ne supporte
qu’une famille.

```
6in4          IPv6 encapsulé dans IPv4, protocole 41
GRE           tunnel générique, supporte IPv6 et multicast
ISATAP        obsolète, IPv6 dans IPv4 pour des hôtes
Teredo        obsolète, traverse NAT
6to4          obsolète, préfixe 2002::/16
```

```
R1(config)# interface Tunnel0
R1(config-if)# ipv6 address 2001:db8:ffff::1/64
R1(config-if)# tunnel source 203.0.113.1
R1(config-if)# tunnel destination 198.51.100.2
R1(config-if)# tunnel mode ipv6ip
```

Un tunnel ajoute un en-tête, réduit le MTU utile et complique le diagnostic. Il se justifie pour
une transition ponctuelle, pas comme architecture durable.

## 8. NAT64 et DNS64

Quand un réseau IPv6-only doit joindre un serveur IPv4-only, **NAT64** traduit les adresses.

```
Client IPv6  ──►  NAT64  ──►  Serveur IPv4
```

**DNS64** synthétise un enregistrement AAAA à partir de l’A du serveur, avec un préfixe dédié
(`64:ff9b::/96` en standard). Le client voit une adresse IPv6, le NAT64 la traduit vers IPv4.

```
Avantages       réseau interne entièrement IPv6
Limites         applications qui embarquent des adresses, IPsec, certains ALG
```

NAT66 (traduction IPv6 vers IPv6) existe mais reste rare : l’espace d’adressage est suffisant, la
traduction n’est pas nécessaire.

Le choix se résume ainsi : double pile quand c’est possible, tunnel pour un lien isolé, NAT64
uniquement pour un réseau volontairement IPv6-only. Chaque mécanisme de transition ajoute une
couche à diagnostiquer ; il se documente et se surveille comme un composant à part entière.

## 9. MTU et ICMPv6

En IPv6, les routeurs **ne fragmentent pas**. Un paquet trop gros pour un lien est rejeté, et le
routeur renvoie un message ICMPv6 « Packet Too Big » (type 2). La source ajuste alors sa taille :
c’est **PMTUD**.

```
MTU minimale IPv6 : 1280 octets
Un tunnel réduit la MTU utile
Bloquer ICMPv6 type 2 casse la découverte de MTU
```

Symptôme classique : les petites requêtes passent (ping, DNS), les gros transferts échouent. Le
pare-feu bloque ICMPv6 type 2 et la source continue d’envoyer des paquets trop gros.

Il faut autoriser au minimum, dans un filtrage IPv6 :

```
ICMPv6 types 1, 2, 3, 4       destination unreachable, packet too big, time exceeded, parameter problem
ICMPv6 types 133 à 137        ND : RS, RA, NS, NA, redirect
```

## 10. Exemple chiffré : coût d’un tunnel

Un lien a une MTU de 1500 octets. Un tunnel 6in4 ajoute un en-tête IPv4 de 20 octets.

```
MTU tunnel = 1500 − 20 = 1480 octets
MSS TCP    = 1480 − 40 (IPv6) − 20 (TCP) = 1420 octets
```

Sans réglage, la source envoie des paquets de 1500 octets qui sont rejetés. Il faut soit réduire la
MTU de l’interface tunnel, soit laisser PMTUD faire son travail en autorisant ICMPv6.

```
interface Tunnel0
 ipv6 mtu 1480
```

Le coût réel d’un tunnel n’est pas seulement les 20 octets : c’est le diagnostic, la MTU, et les
protocoles qui ne passent pas.

## 10 bis. Dépanner IPv6

```
show ipv6 interface brief        adresses et état des interfaces
show ipv6 route                  routes installées
show ipv6 neighbors              cache NDP
show ipv6 routers                RA reçus sur le lien
show ipv6 ospf neighbor          adjacences OSPFv3
ping ipv6 2001:db8:2::10         test ICMPv6
traceroute ipv6 2001:db8:2::10   chemin suivi
```

```
R1# show ipv6 route 2001:db8:2::10
Routing entry for 2001:DB8:2::/64
  Known via "ospf 1", distance 110, metric 2, type intra area
  Last update from FE80::2 on GigabitEthernet0/1, 00:00:12 ago
```

```
R1# ping ipv6 2001:db8:2::1
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 2001:DB8:2::1, timeout is 2 seconds:
!!!!!
```

Un ping vers une adresse link-local exige l’interface de sortie :

```
ping ipv6 fe80::2 GigabitEthernet0/1
```

Un échec alors que la route existe pointe vers NDP, une ACLv6 ou un filtrage ICMPv6. Vérifier d’abord
`show ipv6 neighbors` : une entrée absente signifie que la résolution n’a pas abouti.

## 11. Erreurs fréquentes

1. **« IPv6 route sans `ipv6 unicast-routing`. »** Non : le routeur se comporte comme un hôte. La
   commande globale est obligatoire.
2. **« Une route vers une link-local se configure seule. »** Non : l’interface de sortie est
   obligatoire, car la link-local n’est pas unique.
3. **« OSPFv3 a besoin d’adresses globales entre voisins. »** Non : l’adjacence se fait en
   link-local. L’adresse globale sert aux réseaux annoncés.
4. **« On peut bloquer tout ICMPv6 comme ICMPv4. »** Non : ND et PMTUD en dépendent. Le réseau
   cesse de fonctionner par intermittence.
5. **« NAT64 est la solution par défaut. »** Non : la double pile est plus simple et préserve le
   bout en bout. NAT64 sert aux réseaux IPv6-only.

## 12. Résumé

- `ipv6 unicast-routing` active le routage IPv6.
- Route statique : `ipv6 route préfixe prochain-saut`, `::/0` pour le défaut.
- Prochain saut link-local : interface de sortie obligatoire.
- Les RA installent une route par défaut automatiquement.
- OSPFv3 : `ipv6 router ospf`, `ipv6 ospf 1 area 0`, voisins en link-local.
- Double pile = stratégie recommandée ; tunnel et NAT64 = transition.
- IPv6 ne fragmente pas chez les routeurs : PMTUD dépend d’ICMPv6.
- MTU minimale 1280 octets ; un tunnel la réduit.

## 13. Vérifie ta compréhension

**1.** Écris une route par défaut IPv6 vers `2001:db8:12::2`.

**2.** Pourquoi une route statique IPv6 vers `fe80::2` doit-elle préciser l’interface de sortie ?

**3.** Les pings de 100 octets passent, les transferts de fichiers échouent. Quelle est la cause la
plus probable ?

### Réponses

**1.** `ipv6 route ::/0 2001:db8:12::2`.

**2.** Parce qu’une adresse link-local n’est valable que sur un lien et peut être identique sur
plusieurs interfaces. Sans interface de sortie, le routeur ne sait pas où envoyer le paquet.

**3.** Un problème de **MTU / PMTUD** : les gros paquets sont rejetés et le message ICMPv6 « Packet
Too Big » est filtré. Autoriser ICMPv6 type 2, ou réduire la MTU du lien ou du tunnel.
