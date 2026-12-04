# OSPF en une zone

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer le fonctionnement d’un protocole à état de liens ;
- décrire le rôle des paquets Hello et des états de voisinage ;
- configurer OSPF en zone 0 sur plusieurs routeurs ;
- expliquer l’élection du routeur DR et du BDR ;
- calculer le coût OSPF d’un chemin et prévoir la route choisie ;
- vérifier les voisins, la base de données et les routes apprises ;
- propager une route par défaut dans OSPF.

## Prérequis

« Routes statiques et route par défaut », « La table de routage et la décision de routage ».
Savoir configurer une interface et lire `show ip route`.

---

## 1. Pourquoi un protocole dynamique

Une route statique ne s’adapte pas. Sur un réseau de dix routeurs, chaque lien ajouté demande une
mise à jour manuelle sur plusieurs équipements, et une panne ne déclenche rien.

Un **protocole de routage dynamique** échange des informations entre routeurs, construit une
carte du réseau et recalcule les chemins quand la topologie change.

```
Statique                        Dynamique
Simple, prévisible              Adaptatif
Aucun trafic de contrôle        Trafic et CPU
Administration manuelle         Configuration par réseau
Petit réseau                    Réseau qui évolue
```

**OSPF** (*Open Shortest Path First*) est un protocole à état de liens, standard, sans classe,
avec une distance administrative de **110**.

## 2. Le principe de l’état de liens

Chaque routeur OSPF décrit son voisinage dans un **LSA** (*Link-State Advertisement*). Les LSA
circulent dans une **zone** et forment une base identique sur tous les routeurs : la **LSDB**
(*Link-State Database*).

```
1. Chaque routeur découvre ses voisins par Hello
2. Il décrit ses liens dans des LSA
3. Les LSA se propagent dans la zone
4. Chaque routeur calcule le plus court chemin avec Dijkstra (SPF)
5. Le résultat alimente la table de routage
```

Chaque routeur calcule par lui-même, à partir de la même carte. Il n’y a pas de « routeur qui
annonce sa table » comme avec RIP : OSPF annonce la topologie, pas les routes.

## 3. Les zones

OSPF découpe le réseau en **zones**. La zone **0** (backbone) est obligatoire. Les autres zones
doivent s’y raccorder par un **ABR** (*Area Border Router*).

```
        Zone 1                Zone 0                Zone 2
   [R1]────[R2]──────────[R3]──────────[R4]────[R5]
                 ABR                  ABR
```

Pourquoi des zones :

- limiter la propagation des LSA ;
- réduire le calcul SPF ;
- isoler les changements de topologie.

Pour le CCNA, une seule zone 0 suffit souvent. Le principe reste : tous les routeurs d’une même
zone partagent la même LSDB.

## 4. Les paquets OSPF

```
Hello      découvrir et maintenir les voisins
DBD        résumer la base de données
LSR        demander un LSA manquant
LSU        transporter les LSA
LSAck      accuser réception
```

Les Hello sont envoyés périodiquement. Sur un réseau Ethernet :

```
multicast 224.0.0.5        tous les routeurs OSPF
multicast 224.0.0.6        DR et BDR
Hello toutes les 10 s
Dead interval 40 s
```

Deux routeurs ne deviennent voisins que si plusieurs paramètres correspondent :

```
même zone
même sous-réseau et même masque
même hello et dead interval
même authentification
même MTU (pour l’échange DBD)
```

Un désaccord sur un seul de ces points bloque l’adjacence. C’est la première chose à vérifier
quand « OSPF ne marche pas ».

## 5. Les états de voisinage

```
Down       aucun Hello reçu
Init       Hello reçu, mais mon identifiant absent
2-Way      Hello bidirectionnel, voisin établi
ExStart    négociation du maître et de l’esclave
Exchange   échange des DBD
Loading    demande des LSA manquants
Full       bases synchronisées, adjacence complète
```

Sur un segment multi-accès, tous les routeurs deviennent voisins au sens `2-Way`, mais seuls les
routeurs élus **DR** et **BDR** atteignent `Full` avec tous les autres. Un état `2-Way` entre deux
routeurs non-DR est donc **normal**.

## 6. Routeur ID et élection DR

Le **router ID** identifie le routeur dans OSPF. Ordre de sélection :

```
1. router-id configuré manuellement
2. plus haute adresse IP de loopback
3. plus haute adresse IP d’une interface active
```

Il est fixé au démarrage du processus. Changer une adresse ne change pas le router ID tant que
OSPF n’est pas relancé.

Sur un segment partagé (Ethernet), OSPF élit un **DR** (*Designated Router*) et un **BDR**
(*Backup Designated Router*). Ils centralisent les échanges de LSA.

```
priorité OSPF 0–255, défaut 1
plus haute priorité gagne
à priorité égale, plus haut router ID
priorité 0 = ne jamais être DR
```

L’élection n’est **pas préemptive** : un routeur plus prioritaire qui arrive après ne remplace pas
le DR en place. Il faut relancer le processus OSPF ou redémarrer pour forcer une nouvelle
élection.

## 7. Le coût OSPF

OSPF choisit le chemin de **coût total le plus faible**. Le coût d’une interface se calcule ainsi :

```
coût = bande passante de référence / bande passante de l’interface
référence par défaut : 100 Mb/s
```

```
Interface        Calcul          Coût
10 Mb/s          100 / 10        10
100 Mb/s         100 / 100        1
1 Gb/s           100 / 1000       1  (arrondi entier)
Série 1,544 Mb/s 100 / 1,544     64
Loopback         —                1
```

Avec la référence par défaut, un lien à 1 Gb/s et un lien à 100 Mb/s ont le même coût 1. C’est
une limite connue. Pour la corriger :

```
R1(config)# router ospf 1
R1(config-router)# auto-cost reference-bandwidth 1000
```

Avec 1 000 Mb/s : 1 Gb/s = 1, 100 Mb/s = 10, 10 Mb/s = 100. La commande doit être identique sur
tous les routeurs, sinon les calculs divergent.

## 8. Configuration en zone 0

```
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# passive-interface GigabitEthernet0/0
R1(config-router)# exit
```

```
router ospf 1                  numéro de processus local, sans effet sur les voisins
router-id 1.1.1.1              identifiant stable
network ... 0.0.0.255 area 0   active OSPF sur les interfaces correspondantes
passive-interface ...          n’envoie pas de Hello, mais annonce le réseau
```

Le `network` utilise un **masque générique** (wildcard), pas un masque de sous-réseau :

```
192.168.1.0 0.0.0.255   correspond à 192.168.1.0/24
10.0.12.0 0.0.0.3       correspond à 10.0.12.0/30
```

Sur R2 :

```
R2(config)# router ospf 1
R2(config-router)# router-id 2.2.2.2
R2(config-router)# network 10.0.12.0 0.0.0.3 area 0
R2(config-router)# network 10.0.23.0 0.0.0.3 area 0
```

## 9. Vérifier OSPF

```
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:38    10.0.12.2       GigabitEthernet0/1
```

```
Neighbor ID    router ID du voisin
Pri            priorité du voisin
State          FULL/DR, FULL/BDR, 2WAY/DROTHER
Dead Time      temps restant avant de déclarer le voisin mort
Address        adresse du voisin sur le lien
```

```
R1# show ip ospf interface brief
Interface    PID   Area    IP Address/Mask      Cost  State  Nbrs F/C
Gi0/0        1     0       192.168.1.1/24       1     DR     0/0
Gi0/1        1     0       10.0.12.1/30         1     P2P    1/1
```

```
Cost 1        coût de l’interface
State DR      désigné sur ce segment
Nbrs F/C      1 voisin Full sur 1 voisin connu
```

```
R1# show ip route ospf
O    10.0.23.0/30 [110/2] via 10.0.12.2, 00:05:12, GigabitEthernet0/1
O    192.168.3.0/24 [110/2] via 10.0.12.2, 00:05:12, GigabitEthernet0/1
```

```
O            route OSPF
[110/2]      AD 110, coût 2
```

```
R1# show ip protocols
Routing Protocol is "ospf 1"
  Router ID 1.1.1.1
  Number of areas in this router is 1. 1 normal 0 stub 0 nssa
  Routing for Networks:
    10.0.12.0 0.0.0.3 area 0
    192.168.1.0 0.0.0.255 area 0
  Passive Interface(s):
    GigabitEthernet0/0
```

## 10. Exemple chiffré : choix du chemin

```
        [R1]──── 1 Gb/s ────[R2]
          \                    /
       100 Mb/s             1 Gb/s
            \                /
             ─────[R3]──────
```

R3 veut joindre le LAN de R1 (`192.168.1.0/24`). Deux chemins :

```
R3 → R2 → R1 : 1 + 1 = coût 2
R3 → R1     : 100 Mb/s = coût 1
```

Avec la référence 100 Mb/s, le lien direct à 100 Mb/s a un coût 1, inférieur au chemin à deux
sauts. R3 choisit le lien direct, même s’il est plus lent en débit réel.

Après `auto-cost reference-bandwidth 1000` sur tous les routeurs :

```
R3 → R2 → R1 : 1 + 1 = coût 2     (1 Gb/s = 1)
R3 → R1     : 100 Mb/s = coût 10
```

Le chemin par R2 devient meilleur. C’est pourquoi la référence doit être réglée avant de conclure
qu’OSPF « choisit mal ».

## 11. Propager une route par défaut

Un routeur de bordure connaît Internet par une route statique. Pour l’annoncer dans OSPF :

```
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# router ospf 1
R1(config-router)# default-information originate
```

Le mot-clé `always` force l’annonce même si le routeur n’a pas lui-même de route par défaut :

```
R1(config-router)# default-information originate always
```

À utiliser avec prudence : sans route par défaut réelle, les autres routeurs envoient leur trafic
vers un trou.

## 12. Erreurs fréquentes

1. **« Tous les voisins doivent être Full. »** Non : sur un segment multi-accès, seuls DR et BDR
   sont Full avec tous. Les autres restent 2-Way entre eux.
2. **« OSPF choisit toujours le lien le plus rapide. »** Il choisit le coût le plus faible, calculé
   avec la référence. Un 100 Mb/s peut avoir un coût inférieur à deux liens 1 Gb/s.
3. **« Changer le router ID prend effet immédiatement. »** Non : il faut relancer le processus
   (`clear ip ospf process`) pour le recalculer.
4. **« Le mot-clé network accepte un masque classique. »** Non : c’est un masque générique.
   `network 192.168.1.0 255.255.255.0` est une erreur fréquente.
5. **« Une interface passive n’est pas annoncée. »** Faux : elle n’envoie pas de Hello, mais son
   réseau est bien annoncé. C’est le réglage correct pour un LAN sans voisin OSPF.

## 13. Résumé

- OSPF est un protocole à état de liens, AD 110, sans classe.
- Chaque routeur construit la même LSDB et calcule SPF localement.
- Zone 0 = backbone ; les autres zones s’y raccordent via un ABR.
- Hello 10 s / dead 40 s sur Ethernet, multicast 224.0.0.5.
- DR/BDR : plus haute priorité puis plus haut router ID, élection non préemptive.
- Coût = référence / bande passante ; 1 Gb/s = 1 avec la référence 100 Mb/s.
- `network` utilise un masque générique.
- `passive-interface` coupe les Hello sans retirer le réseau.
- `default-information originate` propage la route par défaut.

## 14. Vérifie ta compréhension

**1.** Deux routeurs sont dans la même zone, même sous-réseau, mais l’un a un hello de 10 s et
l’autre de 30 s. Que se passe-t-il ?

**2.** Trois routeurs sur un LAN ont les priorités 1, 1 et 200. Qui est DR, qui est BDR ?

**3.** Un routeur a un lien 1 Gb/s et un chemin à deux liens 1 Gb/s vers la même destination.
Quel chemin OSPF choisit-il avec la référence par défaut ?

### Réponses

**1.** Ils ne deviennent pas voisins. Les temporisateurs Hello et Dead doivent correspondre
exactement. Un Hello dont le timer diffère est rejeté : l’état du voisin reste `Down`.

**2.** Le routeur de priorité 200 est **DR**. Parmi les deux autres, le plus haut router ID devient
**BDR**. L’élection n’est pas préemptive : un routeur plus prioritaire arrivé après ne remplace
pas le DR en place.

**3.** Le lien direct a un coût 1 ; le chemin à deux liens a un coût 2. OSPF choisit le **lien
direct**, même si les deux liens cumulés offriraient plus de débit.
