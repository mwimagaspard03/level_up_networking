# Adressage IPv6 et découverte de voisins

## Objectifs

À la fin de cette leçon, tu sais :

- écrire et compacter une adresse IPv6 correctement ;
- distinguer unicast global, link-local, unique local et multicast ;
- expliquer pourquoi IPv6 n’a pas de diffusion ;
- reconnaître les adresses multicast essentielles ;
- configurer une adresse IPv6 sur une interface Cisco ;
- expliquer SLAAC, DHCPv6 et les drapeaux RA ;
- décrire le rôle de NDP et de DAD ;
- vérifier une configuration IPv6 et diagnostiquer une adresse manquante.

## Prérequis

« Anatomie d’une adresse IPv4 », « Découper un réseau en sous-réseaux », « DHCP : bail, relais et
dépannage ».

---

## 1. Pourquoi 128 bits

IPv4 tient sur 32 bits, soit environ 4,3 milliards d’adresses. Elles sont épuisées au niveau
mondial depuis 2011. IPv6 tient sur **128 bits**, soit environ 3,4 × 10³⁸ adresses.

```
IPv4   32 bits   192.168.10.1
IPv6  128 bits   2001:db8:acad:10::1
```

Le gain n’est pas seulement quantitatif. IPv6 simplifie l’en-tête, supprime la diffusion, intègre
la découverte de voisins et permet l’auto-configuration sans serveur.

## 2. Écriture et compaction

Une adresse IPv6 s’écrit en huit groupes de 16 bits, en hexadécimal, séparés par `:`.

```
2001:0db8:0000:0000:0000:0000:0000:0001
```

Deux règles de compaction :

```
1. Supprimer les zéros de tête de chaque groupe
   2001:db8:0:0:0:0:0:1

2. Remplacer une seule suite de groupes nuls par ::
   2001:db8::1
```

`::` ne peut apparaître **qu’une fois** : sinon l’adresse serait ambiguë. `2001::db8::1` est
invalide.

```
2001:0db8:0000:0001:0000:0000:0000:0001  →  2001:db8:0:1::1
fe80:0000:0000:0000:0202:b3ff:fe1e:8329  →  fe80::202:b3ff:fe1e:8329
```

Un préfixe s’écrit `/64`, `/48`, `/128`. Le `/64` est la taille standard d’un réseau local IPv6 :
il laisse 64 bits pour l’identifiant d’interface et permet SLAAC.

```
/48    un site ou une agglomération
/56    un site plus petit, découpé en /64
/64    un réseau local, un VLAN
/127   un lien point à point entre deux routeurs
/128   une seule adresse (loopback, route hôte)
```

Un `/127` sur un lien point à point évite le gaspillage et les problèmes de sous-réseau diffusé,
qui n’existent pas en IPv6. Certains documents recommandent `/126` ou `/64` par prudence ; le `/127`
est la pratique courante sur les liens modernes.

Une adresse **anycast** est une adresse globale attribuée à plusieurs équipements. Le routage livre
au plus proche. Elle ne se distingue pas d’une unicast dans l’écriture : c’est la configuration qui
la définit.

## 3. Les types d’adresses

```
2000::/3      unicast global      adresse publique routable
fe80::/10     link-local          obligatoire sur chaque interface, non routable
fc00::/7      unique local        équivalent des adresses privées (fd00::/8 en pratique)
ff00::/8      multicast           un vers plusieurs
::1/128       loopback            équivalent de 127.0.0.1
::/128        non spécifiée        équivalent de 0.0.0.0
```

```
2001:db8:acad:1::10/64   adresse globale du LAN
fe80::1                  passerelle link-local typique
fd12:3456:789a:1::10     adresse locale persistante
```

**Link-local** est particulière : elle existe automatiquement dès qu’IPv6 est actif sur
l’interface, même sans configuration. Elle sert aux protocoles de contrôle (NDP, OSPFv3) et de
prochain saut. Un routeur peut être joint par son adresse link-local depuis le lien direct.

**Unique local** remplace les adresses privées IPv4 pour les réseaux internes, mais elle n’est pas
obligatoire : beaucoup d’entreprises utilisent directement des adresses globales.

## 4. Pas de diffusion

IPv4 utilise la diffusion pour ARP, DHCP et la découverte. IPv6 la remplace par le multicast et des
groupes bien définis.

```
ff02::1       tous les nœuds du lien
ff02::2       tous les routeurs du lien
ff02::1:ff00:0/104  multicast « solicited-node »
ff02::5       tous les routeurs OSPF
ff02::6       routeurs OSPF DR/BDR
ff02::9       routeurs RIP
ff02::a       routeurs EIGRP
ff02::fb      mDNS
```

Le **solicited-node multicast** est calculé à partir des 24 derniers bits de l’adresse. Une
machine qui veut joindre `2001:db8:1::10` envoie à `ff02::1:ff00:10`. Seules les machines dont
l’adresse se termine par `00:10` écoutent, ce qui évite de réveiller tout le segment.

## 5. L’en-tête IPv6

L’en-tête de base est fixe : **40 octets**, contre 20 à 60 pour IPv4.

```
Version 4 bits | Traffic Class 8 bits | Flow Label 20 bits
Payload Length 16 bits | Next Header 8 bits | Hop Limit 8 bits
Source Address 128 bits
Destination Address 128 bits
```

```
Traffic Class   équivalent de la priorité / QoS
Flow Label      identifie un flux pour la QoS
Next Header     indique l’en-tête suivant (TCP, UDP, ICMPv6, extension)
Hop Limit       équivalent du TTL, décrémenté par chaque routeur
```

Différences notables : pas de checksum d’en-tête (les couches basses gèrent), pas de fragmentation
par les routeurs intermédiaires (le source utilise PMTUD), et des en-têtes d’extension optionnels.

## 6. Configurer IPv6 sur Cisco

```
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
```

```
ipv6 unicast-routing   active le routage IPv6 (obligatoire pour router)
ipv6 address .../64    adresse globale
ipv6 address fe80::1 link-local  fixe la link-local, utile pour les passerelles
```

Sur un hôte ou un routeur client :

```
ipv6 address autoconfig        SLAAC : adresse construite depuis les RA
ipv6 address dhcp              adresse via DHCPv6
ipv6 enable                    active IPv6 et génère une link-local seulement
```

Vérifier :

```
R1# show ipv6 interface brief
GigabitEthernet0/0        [up/up]
    FE80::1
    2001:DB8:ACAD:1::1
GigabitEthernet0/1        [up/up]
    FE80::1
    2001:DB8:ACAD:12::1
```

```
R1# show ipv6 interface GigabitEthernet0/0
  IPv6 is enabled, link-local address is FE80::1
  Global unicast address(es):
    2001:DB8:ACAD:1::1, subnet is 2001:DB8:ACAD:1::/64
  Joined group address(es):
    FF02::1
    FF02::2
    FF02::1:FF00:1
```

Les adresses `FF02::` montrent les groupes multicast rejoints : tous les nœuds, tous les routeurs,
et le solicited-node.

## 7. SLAAC et les drapeaux RA

Un routeur envoie périodiquement des **RA** (*Router Advertisements*) sur `ff02::1`. Ils contiennent
le préfixe du réseau, la route par défaut et des drapeaux.

```
SLAAC pur
  Le poste construit son adresse avec le préfixe du RA
  et un identifiant d’interface (EUI-64 ou aléatoire)

DHCPv6 stateful (drapeau M = 1)
  Le poste demande une adresse complète à un serveur DHCPv6

DHCPv6 stateless (drapeau O = 1)
  Le poste garde SLAAC pour l’adresse
  mais demande DNS et autres options au DHCPv6
```

```
RA : prefix 2001:db8:acad:1::/64, default route via fe80::1
M=0, O=0   SLAAC seul
M=0, O=1   SLAAC + options DHCPv6
M=1        DHCPv6 pour l’adresse
```

SLAAC est le mode par défaut dans la plupart des réseaux. DHCPv6 reste utile pour le contrôle
central, la journalisation et les options avancées.

## 8. NDP : le remplaçant d’ARP

**NDP** (*Neighbor Discovery Protocol*) utilise ICMPv6 et remplace ARP, la découverte de routeurs
et la redirection.

```
Type 133  Router Solicitation (RS)   le poste demande un RA
Type 134  Router Advertisement (RA)  le routeur annonce préfixe et passerelle
Type 135  Neighbor Solicitation (NS) « qui a cette adresse ? »
Type 136  Neighbor Advertisement (NA) « c’est moi, voici ma MAC »
Type 137  Redirect                 « passe par un autre routeur »
```

La résolution d’adresse fonctionne comme ARP mais en multicast :

```
1. PC1 veut joindre 2001:db8:1::20
2. Il envoie une NS à ff02::1:ff00:20
3. PC2 répond par une NA avec sa MAC
4. PC1 met la correspondance dans son cache voisin
```

```
R1# show ipv6 neighbors
IPv6 Address    Age  Link-layer Addr  State  Interface
2001:DB8:1::20  12   00a1.b2c3.d4e5   REACH  Gi0/0
FE80::2         3    00a1.b2c3.d4e6   STALE  Gi0/0
```

## 9. DAD : détection d’adresse dupliquée

Avant d’utiliser une adresse, un poste vérifie qu’elle est libre. C’est **DAD** (*Duplicate Address
Detection*).

```
1. Le poste envoie une NS depuis :: vers le solicited-node de sa propre adresse
2. Si personne ne répond, l’adresse est libre
3. Si une NA arrive, l’adresse est dupliquée et l’interface reste en « duplicate »
```

```
R1# show ipv6 interface GigabitEthernet0/0 | include duplicate
```

DAD prend environ une seconde. Une adresse en état `TENTATIVE` n’est pas encore utilisable.

## 10. EUI-64

L’identifiant d’interface peut être dérivé de la MAC (EUI-64) : on insère `ff:fe` au milieu et on
inverse le bit universel/local.

```
MAC       00:1a:2b:3c:4d:5e
Étape 1   00:1a:2b | ff:fe | 3c:4d:5e
Étape 2   inverser le 7e bit du premier octet : 00 → 02
Résultat  021a:2bff:fe3c:4d5e
Adresse   2001:db8:acad:1:021a:2bff:fe3c:4d5e/64
```

EUI-64 expose la MAC et permet de suivre un appareil. Les systèmes modernes utilisent plutôt un
identifiant aléatoire (RFC 4941) pour la confidentialité.

## 11. Multicast et MAC

Une adresse multicast IPv6 est mappée sur une MAC Ethernet qui commence par `33:33`. Les 32
derniers bits de l’adresse IPv6 sont recopiés dans la MAC.

```
IPv6   ff02::1
MAC    33:33:00:00:00:01

IPv6   ff02::1:ff00:10
MAC    33:33:ff:00:00:10
```

Ce mapping explique pourquoi un switch de couche 2 peut transmettre du multicast IPv6 sans
configuration : la MAC de destination est une MAC multicast ordinaire. Un switch qui ne fait pas de
snooping multicast inonde le groupe, ce qui reste acceptable sur un petit LAN et devient coûteux sur
un grand.

Contrairement à IPv4, il n’y a pas de MAC de diffusion `ff:ff:ff:ff:ff:ff` utilisée par les
protocoles IPv6. La découverte passe par des groupes précis.

## 12. Exemple chiffré : découper un /48

Une entreprise reçoit `2001:db8:acad::/48`. Elle veut un /64 par site et par VLAN.

```
/48 → 16 bits de sous-réseau disponibles
16 bits → 65 536 sous-réseaux /64
```

```
Site 1  VLAN 10   2001:db8:acad:0000::/64  → 2001:db8:acad:0::/64
Site 1  VLAN 20   2001:db8:acad:0001::/64
Site 2  VLAN 10   2001:db8:acad:0100::/64
Site 2  VLAN 20   2001:db8:acad:0101::/64
```

Chaque /64 offre 2⁶⁴ adresses, soit bien plus que nécessaire. Le plan d’adressage se fait sur les
16 bits du milieu : c’est la partie qui identifie le site et le VLAN. Écrire le plan avant de
configurer évite les préfixes choisis au hasard, impossibles à résumer plus tard.

## 13. Erreurs fréquentes

1. **« `::` peut servir deux fois. »** Non, une seule occurrence par adresse. Sinon l’adresse est
   invalide et le routeur la refuse.
2. **« Une adresse link-local est routable. »** Non : `fe80::/10` reste sur le lien. Elle sert de
   prochain saut, pas de destination distante.
3. **« IPv6 utilise encore ARP. »** Non : NDP le remplace, via ICMPv6 et multicast. Bloquer tout
   ICMPv6 casse la résolution d’adresses et la découverte de routeurs.
4. **« SLAAC a besoin d’un serveur. »** Non : le routeur annonce le préfixe dans ses RA, le poste
   construit son adresse seul.
5. **« On peut ignorer IPv6 puisqu’on utilise IPv4. »** Non : les systèmes activent IPv6 par
   défaut. Un réseau non maîtrisé en IPv6 crée des chemins non surveillés.

## 14. Résumé

- IPv6 utilise 128 bits, notés en huit groupes hexadécimaux séparés par `:`.
- `::` remplace une ou plusieurs suites contiguës de groupes nuls, une seule fois par adresse.
- `2000::/3` est global, `fe80::/10` link-local, `fc00::/7` unique local, `ff00::/8` multicast.
- IPv6 n’a pas de diffusion : multicast et anycast remplacent le broadcast.
- L’en-tête IPv6 est fixe, sans somme de contrôle ni fragmentation par les routeurs.
- SLAAC construit l’adresse à partir du préfixe annoncé dans le Router Advertisement.
- NDP remplace ARP et DAD vérifie qu’une adresse n’est pas déjà utilisée.
- Un /64 est requis pour SLAAC ; le plan d’adressage se fait sur les 16 bits du milieu.

## 15. Vérifie ta compréhension

**1.** Compacte `2001:0db8:0000:0000:0001:0000:0000:0001`.

**2.** Un poste a une adresse `fe80::1` et une adresse `2001:db8:1::10`. Laquelle utilise-t-il pour
joindre un serveur sur un autre réseau ?

**3.** Pourquoi ne faut-il jamais bloquer tout ICMPv6 sur un réseau IPv6 ?

### Réponses

**1.** `2001:db8::1:0:0:1` ou `2001:db8:0:0:1::1`. Une seule suite de zéros peut être compactée
en `::`, pas les deux.

**2.** L’adresse **globale** `2001:db8:1::10`. La link-local ne quitte pas le lien ; elle sert à
joindre le routeur voisin, qui relaie ensuite.

**3.** NDP repose sur ICMPv6 (NS, NA, RS, RA), tout comme la découverte de MTU. Bloquer ICMPv6
empêche la résolution d’adresses, la découverte de passerelle et le fonctionnement normal du
réseau.
