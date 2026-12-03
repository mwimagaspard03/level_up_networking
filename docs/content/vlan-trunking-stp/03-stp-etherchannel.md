# STP et EtherChannel

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi une boucle de commutation détruit un LAN ;
- décrire l’élection du pont racine et le calcul des rôles de port ;
- lire un `show spanning-tree` et nommer le port bloqué ;
- accélérer la convergence avec PortFast, BPDU Guard et RSTP ;
- agréger plusieurs liens avec EtherChannel ;
- choisir entre LACP, PAgP et mode statique ;
- vérifier qu’un EtherChannel est actif et sans boucle.

## Prérequis

« VLAN et segmentation logique » et « Trunking 802.1Q ». Savoir configurer un trunk.

---

## 1. Le problème : la boucle

Deux switches reliés par deux câbles forment une boucle physique. Une trame de diffusion partie
d’un poste revient par l’autre lien, repart, et ainsi de suite.

```
        ┌──────────────┐
        │              │
     [SW1]──────────[SW2]
        │              │
        └──────────────┘
```

Trois dégâts simultanés :

**Tempête de diffusion.** Chaque diffusion est dupliquée à l’infini. Les liens saturent en
quelques secondes, les switchs deviennent injoignables.

**Instabilité de la table MAC.** La même MAC est vue alternativement sur deux ports. Le switch
réécrit sans cesse son entrée et ne sait plus où envoyer.

**Trames dupliquées.** Les applications reçoivent plusieurs copies, les protocoles perdent leurs
repères.

La réponse est **STP** (*Spanning Tree Protocol*, IEEE 802.1D) : il bloque logiquement certains
liens pour obtenir une topologie sans boucle, tout en gardant les câbles comme secours.

## 2. Le pont racine

STP élit un switch de référence : le **pont racine** (*root bridge*). Tous les chemins sont
calculés à partir de lui.

Chaque switch possède un **bridge ID** :

```
bridge ID = priorité (2 octets) + adresse MAC (6 octets)
priorité par défaut : 32768, par pas de 4096
```

Élection : le **plus petit** bridge ID gagne. D’abord la priorité, puis la MAC en cas d’égalité.

```
SW1 : priorité 32768, MAC 0001.1111.1111
SW2 : priorité 32768, MAC 0001.2222.2222
SW3 : priorité 28672, MAC 0001.3333.3333
```

SW3 gagne : sa priorité 28672 est inférieure à 32768, malgré une MAC plus grande.

Pour forcer un switch à devenir racine :

```
SW1(config)# spanning-tree vlan 10 root primary
SW2(config)# spanning-tree vlan 10 root secondary
```

`root primary` abaisse la priorité à 24576 si nécessaire ; `root secondary` la place à 28672.
La commande évite de calculer la priorité à la main.

## 3. Coût et rôles de port

Chaque lien a un **coût** lié à son débit. Cisco utilise la méthode courte :

```
Débit        Coût STP
10 Mb/s      100
100 Mb/s      19
1 Gb/s         4
10 Gb/s        2
```

Le coût d’un chemin est la somme des coûts des liens traversés.

```
            [SW1] racine
           /      \
      1 Gb/s      1 Gb/s
         /          \
      [SW2]───────[SW3]
           1 Gb/s
```

Depuis SW3, deux chemins vers la racine :

```
direct       SW3 → SW1            coût 4
via SW2      SW3 → SW2 → SW1      coût 8
```

Rôles :

```
Port racine (root)        un par switch non racine, meilleur coût vers la racine
Port désigné (designated) un par segment, le meilleur coût du segment
Port bloqué (alternate)   les autres, en secours
```

Sur SW3, le port direct vers SW1 est **root port**. Le port vers SW2 est **bloqué** : il offre un
chemin plus coûteux. Si le lien direct tombe, STP recalcule et débloque le second.

## 4. Les états 802.1D

Un port traverse plusieurs états avant de transmettre :

```
Blocking    20 s (max age)   ne transmet pas, écoute les BPDU
Listening   15 s             participe à l’élection, n’apprend pas les MAC
Learning    15 s             apprend les MAC, ne transmet pas encore
Forwarding                  transmet normalement
```

Une convergence classique prend donc **30 à 50 secondes**. Pendant ce temps, le trafic est coupé.
C’est long pour un poste qui vient de démarrer.

Les temporisateurs par défaut :

```
Hello       2 s    fréquence d’envoi des BPDU
Max Age    20 s    délai avant de considérer un voisin perdu
Forward    15 s    durée des états listening et learning
```

Ces valeurs sont accordées sur toute la topologie : c’est le pont racine qui les impose. Les
modifier à la main est rarement utile et souvent dangereux. Si la convergence paraît lente, le
bon levier est RSTP ou PortFast, pas la réduction arbitraire des temporisateurs.

## 5. RSTP et PVST+

**RSTP** (802.1w) remplace 802.1D. Il conserve l’élection du racine mais converge en quelques
secondes grâce à la négociation *proposal/agreement*.

```
États RSTP : discarding, learning, forwarding
Rôles      : root, designated, alternate, backup
```

**PVST+** est l’implémentation Cisco de STP par VLAN : un arbre par VLAN. Deux VLAN peuvent avoir
deux racines différentes, ce qui permet d’équilibrer la charge.

```
SW1 root pour VLAN 10
SW2 root pour VLAN 20
```

**MSTP** (802.1s) regroupe plusieurs VLAN dans une instance et réduit le nombre d’arbres. Utile
sur de grands réseaux.

Vérifier la version active :

```
SW1# show spanning-tree summary
Switch is in rapid-pvst mode
```

## 6. Accélérer les ports d’accès

Un port relié à un PC ne doit pas attendre 30 secondes. **PortFast** le fait passer directement
en forwarding.

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# spanning-tree portfast
```

Ou globalement sur tous les ports d’accès :

```
SW1(config)# spanning-tree portfast default
```

PortFast ne doit **jamais** être activé sur un port relié à un switch ou à un autre équipement
STP : cela créerait une boucle avant que STP ne réagisse.

Deux garde-fous :

```
spanning-tree bpduguard enable    désactive le port s’il reçoit un BPDU
spanning-tree guard root          empêche un switch voisin de devenir racine
```

**BPDU Guard** protège les ports d’accès : si quelqu’un branche un switch sur un port PortFast,
le port passe en `err-disabled` au lieu de créer une boucle.

## 7. EtherChannel

Agréger plusieurs liens entre deux switches augmente le débit et évite que STP bloque les liens
redondants.

```
[SW1] ═══════════ [SW2]
      deux liens agrégés
```

STP voit l’agrégat comme **un seul lien logique**. Les deux câbles sont actifs, aucun n’est bloqué.

Trois modes :

```
LACP (802.3ad)   active / passive      standard, interopérable
PAgP             desirable / auto      propriétaire Cisco
Statique         on                    aucun protocole, les deux côtés forcés
```

Configuration LACP :

```
SW1(config)# interface range GigabitEthernet0/1-2
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# exit
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,30
```

Le `port-channel` porte la configuration logique ; les ports physiques héritent. Configurer le
trunk sur l’interface physique avant l’agrégation peut être écrasé.

L’autre côté doit utiliser un mode compatible :

```
active   ↔ active    OK
active   ↔ passive   OK
passive  ↔ passive   NON
desirable ↔ auto     OK
auto     ↔ auto      NON
```

## 8. Contraintes d’un EtherChannel

Tous les liens doivent être identiques :

```
même débit
même duplex
même mode (access ou trunk)
même VLAN natif
même liste de VLAN autorisés
```

Un lien mal aligné reste hors de l’agrégat. `show etherchannel summary` montre alors un port en
`stand-alone` ou `suspended`.

Répartition : le switch choisit un lien par **flux**, selon une fonction de hachage (MAC source,
MAC destination, IP source, IP destination, ports). Un seul flux très lourd n’utilise qu’un lien :
l’agrégat n’accélère pas un transfert unique, il multiplie les flux simultanés.

## 9. Vérifier STP et EtherChannel

```
SW1# show spanning-tree
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     0001.1111.1111
             This bridge is the root
  Bridge ID  Priority    24586
             Address     0001.1111.1111

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- ----
Gi0/1            Desg FWD 4         128.1    P2p
Gi0/2            Desg FWD 4         128.2    P2p
```

```
Root ID ... This bridge is the root   ce switch est racine
Role Desg / Root / Altn                rôle du port
Sts FWD / BLK / LRN / DIS              état
Cost 4                                 coût du lien
```

```
SW1# show spanning-tree vlan 10
```

```
SW1# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        U - in use      f - failed to allocate aggregator

Number of channel-groups in use: 1
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------------
1      Po1(SU)         LACP      Gi0/1(P)  Gi0/2(P)
```

`Po1(SU)` : port-channel actif et en use. `Gi0/1(P)` et `Gi0/2(P)` : les deux liens sont dans
l’agrégat. Un `(I)` signale un lien isolé, donc mal configuré.

## 10. Exemple chiffré : convergence et débit

Un LAN a deux switches reliés par deux liens à 1 Gb/s, en EtherChannel LACP.

```
Sans EtherChannel : STP bloque un lien, débit utile = 1 Gb/s
Avec EtherChannel : les deux liens actifs, débit agrégé = 2 Gb/s
```

Mais un seul transfert de fichier entre deux machines reste limité à **1 Gb/s** : il emprunte un
seul lien. Deux transferts simultanés peuvent se répartir et approcher 2 Gb/s.

Temps de convergence :

```
802.1D classique : 30 à 50 s
RSTP + PortFast  : moins de 2 s sur un port d’accès
```

Sur un poste qui démarre, la différence est visible : 30 secondes sans réseau, ou connexion
immédiate.

## 11. Erreurs fréquentes

1. **« STP supprime les câbles redondants. »** Non : il les bloque logiquement et les garde comme
   secours. Le câble reste branché.
2. **« Le switch le plus rapide devient racine. »** Non : c’est le plus petit bridge ID
   (priorité puis MAC). La vitesse n’entre pas dans l’élection.
3. **« PortFast peut être mis partout. »** Non, jamais vers un switch : la boucle se forme avant
   que STP ne bloque. BPDU Guard est le garde-fou.
4. **« EtherChannel additionne la bande passante pour un seul flux. »** Non, la répartition se
   fait par flux. Un flux unique reste sur un lien.
5. **« Tous les ports d’un EtherChannel sont actifs dès la configuration. »** Non : les paramètres
   doivent être identiques. Un port mal aligné reste suspendu.

## 12. Résumé

- Une boucle crée tempête de diffusion et instabilité MAC.
- STP élit un pont racine : plus petit bridge ID.
- Root port = meilleur coût vers la racine ; les autres ports sont bloqués.
- 802.1D converge en 30–50 s ; RSTP en quelques secondes.
- PortFast accélère les ports d’accès, BPDU Guard les protège.
- EtherChannel agrège des liens identiques et évite le blocage STP.
- LACP active/passive, PAgP desirable/auto, statique on.
- `show spanning-tree` et `show etherchannel summary` prouvent l’état réel.

## 13. Vérifie ta compréhension

**1.** SW1 a la priorité 32768 et la MAC `0001.1111.1111`. SW2 a la priorité 32768 et la MAC
`0001.0000.0001`. Qui est racine ?

**2.** Deux liens à 1 Gb/s sont agrégés en EtherChannel. Un seul transfert atteint-il 2 Gb/s ?

**3.** Un port d’accès reçoit un BPDU. Que fait BPDU Guard s’il est activé ?

### Réponses

**1.** **SW2**. À priorité égale, la plus petite adresse MAC gagne : `0001.0000.0001` est
inférieure à `0001.1111.1111`.

**2.** Non. Le flux unique emprunte un seul lien, donc 1 Gb/s. L’agrégat profite à plusieurs flux
simultanés.

**3.** Il passe le port en `err-disabled`. Le port est coupé pour éviter la boucle, et il faut
le réactiver manuellement (`shutdown` puis `no shutdown`) après avoir retiré la cause.
