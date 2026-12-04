# La table de routage et la décision de routage

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer comment un routeur choisit une route pour un paquet ;
- appliquer la règle du plus long préfixe avant toute autre ;
- lire une entrée `[distance administrative / métrique]` ;
- classer les sources de routes par distance administrative ;
- expliquer le rôle de la métrique dans un même protocole ;
- distinguer route connectée, route statique et route apprise ;
- vérifier la décision réelle avec `show ip route` et `show ip cef`.

## Prérequis

« Les masques de sous-réseau », « Découper un réseau en sous-réseaux » et « Construire un réseau
simple ». Savoir lire une table de routage à deux entrées.

---

## 1. Ce que fait un routeur, concrètement

Un routeur reçoit une trame, retire l’en-tête de liaison, lit l’adresse IP de destination, puis
répond à une seule question : **par où envoyer ce paquet ?**

Pour cela il consulte sa **table de routage** (*RIB*, Routing Information Base). Chaque entrée
contient :

```
réseau de destination + préfixe
interface de sortie ou prochain saut
source de la route (connectée, statique, OSPF…)
distance administrative
métrique
```

Si aucune entrée ne correspond, le paquet est détruit. Un routeur ne « cherche » pas : il jette.

## 2. La règle d’or : le plus long préfixe

Quand plusieurs routes correspondent à une destination, le routeur choisit celle dont le
**préfixe est le plus long**, c’est-à-dire la plus spécifique. Cette règle passe **avant** la
distance administrative et la métrique.

```
Routes présentes :
  10.0.0.0/8        via 192.168.1.1
  10.1.0.0/16       via 192.168.1.2
  10.1.2.0/24       directement connecté

Paquet vers 10.1.2.55  → /24  (le plus spécifique)
Paquet vers 10.1.9.55  → /16
Paquet vers 10.9.0.1   → /8
```

Même si la route /8 avait une meilleure distance administrative, elle perdrait : la
spécificité se juge d’abord.

C’est ce qui permet à une route par défaut `0.0.0.0/0` de cohabiter avec des routes précises :
elle ne sert que lorsqu’aucune autre ne correspond.

## 3. Distance administrative

La **distance administrative** (*AD*) mesure la confiance accordée à la source d’une route. Plus
elle est basse, plus la source est fiable.

```
Source                         AD par défaut
Connectée                       0
Statique                        1
eBGP                            20
EIGRP                           90
OSPF                            110
IS-IS                           115
RIP                             120
iBGP                            200
```

Elle ne s’applique qu’entre routes **du même préfixe**. Deux routes `/24` identiques viennent de
deux sources ? La plus petite AD gagne.

```
O    10.1.0.0/24 [110/2] via 192.168.1.2
S    10.1.0.0/24 [1/0]   via 192.168.1.3
```

Le routeur installe la statique : AD 1 < 110. La route OSPF reste en base mais n’est pas utilisée.

## 3 bis. Modifier une distance administrative

L’AD par défaut peut être changée. C’est le mécanisme utilisé pour préférer un protocole à un autre
sans toucher aux routes :

```
R1(config)# router ospf 1
R1(config-router)# distance 90
```

OSPF passe alors à une AD de 90, à égalité avec EIGRP interne (90) et devant RIP (120). Sur une route
statique, la valeur se place en fin de commande :

```
ip route 10.0.0.0 255.0.0.0 192.168.1.2 90
```

Cette modification est **locale au routeur**. Elle ne se propage pas : chaque routeur décide avec
ses propres distances. C’est pourquoi une AD changée sur un seul équipement produit des chemins
asymétriques difficiles à diagnostiquer. À réserver aux cas documentés, par exemple préférer une
route statique à une route OSPF.

## 4. Métrique

La **métrique** départage deux routes apprises par **le même protocole**. Chaque protocole a la
sienne :

```
RIP       nombre de sauts (maximum 15)
OSPF      coût cumulé des liens
EIGRP     bande passante et délai
BGP       attributs de chemin
```

Exemple OSPF :

```
O    10.2.0.0/24 [110/2] via 192.168.1.2
O    10.2.0.0/24 [110/5] via 192.168.1.3
```

Les deux routes ont la même AD (110). La métrique 2 est meilleure : la première est installée.

La métrique n’a aucun sens entre protocoles différents : un coût OSPF de 2 n’est pas comparable à
un nombre de sauts RIP de 2. C’est pourquoi l’AD existe.

## 5. Lire une table de routage

```
R1# show ip route
Codes: C - connected, S - static, O - OSPF, D - EIGRP, R - RIP
       * - candidate default

Gateway of last resort is 203.0.113.1 to network 0.0.0.0

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
L    192.168.1.1/32 is directly connected, GigabitEthernet0/0
O    10.10.10.0/24 [110/2] via 192.168.1.2, 00:12:44, GigabitEthernet0/0
S    172.16.0.0/16 [1/0] via 192.168.1.254
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

```
C    connecté, créé par l’interface
L    adresse locale /32 de l’interface
O    appris par OSPF
S    statique
S*   statique par défaut
[110/2]  distance administrative 110, métrique 2
via ...  prochain saut
00:12:44 temps depuis l’apprentissage
```

La route `L` sur `/32` est l’adresse de l’interface elle-même. Elle sert au routeur à se joindre
localement ; elle ne représente pas un réseau.

## 6. Route par défaut

La route par défaut est `0.0.0.0/0`. Elle correspond à « tout le reste » et ne gagne que si
aucune route plus spécifique ne correspond.

```
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

Elle est indispensable en bordure : le routeur n’a pas besoin de connaître les millions de
réseaux d’Internet, seulement son fournisseur d’accès.

Sur un routeur, la passerelle « de dernier recours » affichée est la route par défaut active :

```
Gateway of last resort is 203.0.113.1 to network 0.0.0.0
```

Sans cette ligne, un paquet vers une destination inconnue est jeté.

## 7. La résolution récursive

Une route statique pointe souvent vers un **prochain saut**, pas vers une interface :

```
S    10.0.0.0/8 [1/0] via 192.168.1.254
```

Pour envoyer le paquet, le routeur doit d’abord savoir comment joindre `192.168.1.254`. Il
consulte à nouveau sa table : le prochain saut doit être **résoluble** par une route connectée.

```
C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
```

Si cette route connectée disparaît (interface down), la route statique est retirée à son tour.
C’est la **résolution récursive** : une route dépend d’une autre pour être utilisable.

Sur un lien point à point, on peut pointer directement vers l’interface de sortie :

```
S    10.0.0.0/8 [1/0] via GigabitEthernet0/1
```

## 8. CEF : la table utilisée en pratique

La RIB est la table logique. Le **CEF** (*Cisco Express Forwarding*) construit une table de
transfert (*FIB*) optimisée pour le matériel, avec les décisions déjà calculées.

```
R1# show ip cef 10.1.2.55
10.1.2.55/32, nexthop 192.168.1.2 GigabitEthernet0/0
```

```
R1# show ip cef summary
IPv4 CEF is enabled for distributed and running
  12 prefixes (12/0 fwd/non-fwd)
```

En cas de doute sur la décision réelle, `show ip cef <adresse>` est plus fiable qu’une lecture
manuelle de la RIB. C’est cette table que le matériel consulte.

## 9. Exemple chiffré : quatre routes concurrentes

Un routeur possède :

```
C    10.1.2.0/24      connecté
S    10.1.0.0/16      [1/0]  via 192.168.1.2
O    10.0.0.0/8       [110/3] via 192.168.1.3
S    0.0.0.0/0        [1/0]  via 203.0.113.1
```

Destination `10.1.2.77` :

```
10.1.2.0/24 correspond  → 24 bits
10.1.0.0/16 correspond  → 16 bits
10.0.0.0/8  correspond  → 8 bits
0.0.0.0/0   correspond  → 0 bit

Le plus long est /24 → route connectée
```

Destination `10.1.9.9` :

```
/24 ne correspond pas (10.1.9 ≠ 10.1.2)
/16 correspond → route statique
```

Destination `8.8.8.8` :

```
seule 0.0.0.0/0 correspond → route par défaut
```

## 9 bis. Ce qui se passe saut par saut

La table ne décrit qu’un saut. Sur le câble, chaque routeur répète la même opération :

```
1. La trame arrive, la MAC de destination est celle du routeur
2. Le routeur retire l’en-tête de liaison et lit l’IP de destination
3. Il décrémente le TTL. TTL à 0 → message ICMP « time exceeded »
4. Il cherche la route la plus spécifique dans le CEF
5. Il réécrit la MAC de destination avec celle du prochain saut (résolue par ARP)
6. Il recalcule le checksum d’en-tête et renvoie la trame
```

L’adresse IP de source **ne change pas** : elle représente toujours la machine d’origine. Seules
les adresses MAC sont réécrites à chaque saut. C’est pourquoi un `traceroute` peut voir le chemin :
chaque routeur qui laisse expirer un TTL répond avec sa propre adresse IP.

Le TTL initial dépend du système : 64 sur Linux et les équipements réseau, 128 sur Windows. Une
valeur de départ inhabituelle peut signaler un NAT ou un tunnel.

## 10. Vérifier une décision

```
show ip route                  table complète
show ip route 10.1.2.55        entrée utilisée pour cette destination
show ip route summary          nombre de routes par source
show ip protocols              protocoles actifs et distances
show ip cef 10.1.2.55          décision de transfert
```

```
R1# show ip route 10.1.2.55
Routing entry for 10.1.2.0/24
  Known via "connected", distance 0, metric 0
  Routing Descriptor Blocks:
  * directly connected, via GigabitEthernet0/1
```

La ligne `Known via` et `distance` répondent directement à la question « pourquoi cette route ? ».

## 11. Erreurs fréquentes

1. **« La route avec la plus petite distance administrative gagne toujours. »** Non : le plus
   long préfixe gagne d’abord. L’AD ne départage que des préfixes identiques.
2. **« Une route par défaut est prioritaire. »** Non : c’est la moins spécifique. Elle ne sert
   que si aucune autre route ne correspond.
3. **« Une route statique est toujours active. »** Non : si le prochain saut n’est pas joignable,
   la route est retirée de la table.
4. **« La métrique compare OSPF et RIP. »** Non : chaque protocole a sa métrique. L’AD compare
   les sources, la métrique compare les chemins d’une même source.
5. **« La table de routage est la seule table utilisée. »** Le transfert réel s’appuie sur le CEF.
   Une entrée RIB peut ne pas être la décision effective si le CEF n’est pas reconstruit.

## 12. Résumé

- Le routeur choisit par le plus long préfixe, puis l’AD, puis la métrique.
- AD : connectée 0, statique 1, OSPF 110, RIP 120.
- La métrique ne compare que des routes du même protocole.
- La route par défaut `0.0.0.0/0` est la moins spécifique.
- Une route statique dépend d’une route connectée pour résoudre son prochain saut.
- `show ip route <ip>` et `show ip cef <ip>` prouvent la décision.
- Sans route correspondante, le paquet est jeté.

## 13. Vérifie ta compréhension

**1.** La table contient `10.0.0.0/8 [110/2]` et `10.5.0.0/16 [1/0]`. Vers quelle route part un
paquet destiné à `10.5.9.9` ?

**2.** Un routeur n’a qu’une route `192.168.1.0/24` connectée. Que fait-il d’un paquet vers
`8.8.8.8` ?

**3.** Une route statique `10.0.0.0/8 via 192.168.1.254` existe, mais l’interface
`192.168.1.1/24` tombe. Que devient la route statique ?

### Réponses

**1.** `10.5.9.9` correspond aux deux, mais `/16` est plus spécifique que `/8`. Il part par la
route statique `10.5.0.0/16`, malgré son AD plus faible.

**2.** Il le jette. Aucune route ne correspond et il n’y a pas de route par défaut. Le routeur ne
peut pas inventer un chemin vers Internet.

**3.** Elle est retirée de la table. Son prochain saut `192.168.1.254` n’est plus joignable : la
résolution récursive échoue.
