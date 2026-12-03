# Les équipements réseau

## Objectifs

À la fin de cette leçon, tu sais :

- placer chaque équipement sur la bonne couche OSI et dire ce qu’il lit dans la trame ;
- expliquer comment un switch apprend les adresses MAC et décide où transmettre ;
- distinguer domaine de collision et domaine de diffusion ;
- expliquer pourquoi un routeur est nécessaire entre deux réseaux IP ;
- comparer hub, switch, switch multicouche et routeur sur un même schéma ;
- citer le rôle du pare-feu, du point d’accès et du contrôleur sans fil ;
- compter les domaines de collision et de diffusion d’une topologie.

## Prérequis

« Le modèle OSI en 7 couches » et « TCP/IP et l’encapsulation ».

---

## 1. La règle de lecture

Un équipement se caractérise par **ce qu’il lit** dans ce qu’il reçoit :

```
Équipement        Couche   Lit                          Décide sur
Répéteur / hub    1        rien                         aucun choix
Switch            2        MAC de destination           table CAM
Routeur           3        IP de destination            table de routage
Pare-feu          3–7      IP, port, état de connexion  politique
Point d’accès     1–2      MAC, SSID                    association
```

Un équipement qui ne lit rien ne peut pas filtrer. Un hub répète tout, partout : c’est sa
définition, pas un défaut de réglage.

## 2. Hub et répéteur : couche 1

Le hub est un répéteur multiport. Il reçoit un signal sur un port et le régénère sur tous les
autres.

Conséquences directes :

- tous les ports forment **un seul domaine de collision** ;
- le mode est **half-duplex** : une seule station peut émettre à la fois ;
- les collisions sont gérées par **CSMA/CD** : écouter, émettre, détecter, attendre un délai
  aléatoire, réémettre ;
- la bande passante est **partagée** : 100 Mb/s sur un hub à 8 ports, c’est 100 Mb/s pour tous,
  pas 800 Mb/s.

Le hub est obsolète dans les LAN, mais le concept reste au programme : savoir pourquoi il est
mauvais prouve que tu as compris la commutation.

## 3. Switch : couche 2

Le switch apprend et filtre. Il lit l’adresse MAC de destination de chaque trame.

### Apprentissage

À chaque trame reçue, le switch enregistre le couple **MAC source → port d’arrivée** dans sa
table CAM (*Content Addressable Memory*), avec le VLAN.

```
Switch# show mac address-table
          Mac Address Table
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
   1    0011.2233.4455    DYNAMIC     Fa0/1
   1    00aa.bbcc.ddee    DYNAMIC     Fa0/4
   1    0055.6677.8899    DYNAMIC     Gi0/1
```

Une entrée `DYNAMIC` expire après inactivité (300 secondes par défaut chez Cisco) et sera
réapprise au prochain trafic.

### Les trois décisions

```
MAC destination connue, port différent   → transmettre sur ce port (forward)
MAC destination connue, port d’arrivée   → ne pas transmettre (filter)
MAC destination inconnue                 → diffuser sur tous les ports du VLAN (flood)
MAC de diffusion ff:ff:ff:ff:ff:ff       → diffuser sur tous les ports du VLAN
```

Le *flooding* d’une trame inconnue est normal. Si la table est pleine de diffusions, c’est le
signe d’un problème : boucle de commutation, attaque, ou réseau mal segmenté.

### Modes de commutation

- **Store-and-forward** : la trame entière est reçue, le FCS vérifié, puis transmise. Latence
  plus élevée, mais aucune trame corrompue n’est propagée. Mode par défaut.
- **Cut-through** : le switch commence à transmettre après les 6 premiers octets (la MAC de
  destination). Latence très faible, mais il propage aussi les trames corrompues.

### Full-duplex et micro-segmentation

Un switch moderne travaille en **full-duplex** : chaque port émet et reçoit simultanément. Il
n’y a donc plus de collision sur un port de switch, et CSMA/CD devient inutile.

Chaque port est un **domaine de collision distinct**. C’est la micro-segmentation : remplacer un
support partagé par un lien dédié par machine.

Mais tous les ports du même VLAN partagent le même **domaine de diffusion** : une trame de
diffusion sort sur tous les ports du VLAN. Un switch ne découpe donc **pas** les domaines de
diffusion ; seuls un routeur ou un VLAN le font.

### Boucles et STP

Deux switches reliés par deux câbles forment une boucle. Une trame de diffusion ferait le tour
indéfiniment et saturerait le réseau : c’est la *broadcast storm*.

**STP** (*Spanning Tree Protocol*, 802.1D) bloque logiquement un des liens pour obtenir une
topologie sans boucle, tout en gardant le câble comme secours. Le port bloqué passe en
*forwarding* si le lien actif tombe.

## 4. Routeur : couche 3

Le routeur relie des réseaux IP différents. Il ouvre la trame, lit le paquet IP, consulte sa
table de routage, puis construit une nouvelle trame.

```
Router# show ip route
Codes: C - connected, S - static, O - OSPF

C    192.168.10.0/24 is directly connected, GigabitEthernet0/0
C    192.168.20.0/24 is directly connected, GigabitEthernet0/1
S    10.0.0.0/8 [1/0] via 192.168.10.254
O    172.16.0.0/16 [110/2] via 192.168.20.1, 00:12:44, GigabitEthernet0/1
```

Ce qu’un routeur apporte, et qu’un switch ne peut pas donner :

- **frontière de diffusion** : une diffusion ne traverse pas un routeur ;
- **frontière de sous-réseau** : chaque interface a sa propre adresse et son masque ;
- **décision par destination logique** : il choisit un chemin, pas seulement un port ;
- **filtrage** : ACL, NAT, translation d’adresses.

La **passerelle par défaut** d’un hôte est l’adresse du routeur sur son réseau. Sans elle,
l’hôte sait joindre son propre réseau mais rien d’autre.

En bordure de site, le routeur est souvent précédé d’un **modem** ou d’un **ONT** :

- le modem adapte le signal à la technologie de l’opérateur (ADSL, câble, fibre) ;
- l’ONT (*Optical Network Terminal*) termine la fibre et rend un port Ethernet classique.

Ces deux équipements appartiennent à la couche 1 ou 2. Ils ne routent pas et ne filtrent pas :
le routeur reste le point de décision.

## 5. Switch multicouche

Un switch *Layer 3* sait router entre ses VLAN sans passer par un routeur externe, grâce aux
**SVI** (*Switch Virtual Interfaces*) : une interface logique par VLAN.

```
Switch(config)# interface vlan 10
Switch(config-if)# ip address 192.168.10.1 255.255.255.0
Switch(config-if)# no shutdown
```

Différence de comportement : un switch L3 route à très haut débit entre VLAN, mais il reste
moins riche qu’un routeur pour les fonctions WAN, le NAT avancé et les politiques complexes. En
entreprise, on le trouve au cœur du LAN, le routeur en bordure.

## 6. Pare-feu, IDS et IPS

**Pare-feu à états** (*stateful*) : il mémorise les connexions ouvertes. Une réponse à une
connexion sortante est acceptée automatiquement, une connexion entrante non sollicitée est
refusée par défaut.

**IDS** (*Intrusion Detection System*) : analyse une copie du trafic, détecte, alerte. Il
n’est pas dans le chemin : il ne bloque rien.

**IPS** (*Intrusion Prevention System*) : placé en ligne, il peut bloquer. Le prix est la
latence et le risque de faux positif qui coupe un flux légitime.

## 7. Sans-fil : point d’accès et contrôleur

Un **point d’accès** (AP) relie un réseau sans fil au réseau filaire. Il fonctionne comme un
hub radio : le support est partagé, le half-duplex est la règle, et le débit annoncé est un
maximum théorique.

Un **contrôleur** (WLC) centralise la configuration de dizaines d’AP : SSID, canaux, sécurité,
itinérance. Le protocole CAPWAP transporte le trafic de gestion, et parfois les données
(*centralized* ou *local mode*).

Point important pour le CCNA : deux AP voisins sur le même canal se perturbent. Le choix des
canaux est une décision d’ingénierie, pas un réglage automatique fiable.

## 8. Exemple chiffré : compter les domaines

Topologie : routeur R1 avec deux interfaces, deux switches, un hub.

```
            R1 (G0/0)                    R1 (G0/1)
                │                            │
              [SW1]                        [SW2]
          ┌─────┼─────┐                   ┌──┴──┐
         PC-A  PC-B  [Hub]               PC-F  PC-G
                    ┌──┴──┐
                  PC-D  PC-E
```

**Domaines de diffusion :** chaque interface de routeur en crée un.

```
R1 G0/0 : SW1 + PC-A + PC-B + hub + PC-D + PC-E  → 1
R1 G0/1 : SW2 + PC-F + PC-G                      → 1
Total : 2
```

**Domaines de collision :** chaque port de switch en crée un ; le hub et ses hôtes n’en forment
qu’un seul.

```
SW1 : PC-A (1), PC-B (1), lien vers hub (1)      → 3
Hub : PC-D + PC-E + son lien                      → 1
SW2 : PC-F (1), PC-G (1)                          → 2
Total : 6
```

Sur un switch, 24 ports actifs en full-duplex donnent 24 domaines de collision et **un seul**
domaine de diffusion par VLAN. C’est le chiffre qui distingue vraiment switch et hub.

**Sur-souscription d’un uplink.** Un switch de 24 ports à 1 Gb/s relié par un uplink à
10 Gb/s :

```
capacité d’accès = 24 Gb/s
capacité uplink  = 10 Gb/s
ratio = 24 / 10 = 2,4:1
```

Tous les postes ne parlent pas en même temps : un ratio de 2:1 à 4:1 est courant en accès. Sur
un lien de cœur, on vise 1:1.

## 9. Erreurs fréquentes

1. **« Un switch sépare les domaines de diffusion ».** Non. Il sépare les domaines de
   collision. Les diffusions traversent tous ses ports du même VLAN. Seul un routeur, ou un
   découpage en VLAN routés, crée une frontière.
2. **« Un hub est un switch économique ».** Le hub est en couche 1, en half-duplex, avec un
   domaine de collision unique. Le switch apprend, filtre et travaille en full-duplex.
3. **« Le switch connaît toutes les MAC au démarrage ».** Il apprend à l’usage, à partir des
   adresses source, et oublie les entrées inactives.
4. **« Deux VLAN peuvent se parler sans routeur ».** Non. Deux VLAN sont deux réseaux IP
   distincts : il faut un routeur ou un switch multicouche.
5. **« Un pare-feu bloque tout ce qui entre ».** Un pare-feu à états laisse entrer les réponses
   aux connexions sortantes. C’est le sens de « à états ».

## 10. Résumé

- Hub = couche 1, un domaine de collision, half-duplex.
- Switch = couche 2, apprentissage MAC, un domaine de collision par port.
- Un domaine de diffusion par VLAN ; le routeur en crée un par interface.
- Store-and-forward vérifie le FCS, cut-through transmet plus vite mais propage les erreurs.
- STP bloque un lien redondant pour éviter les boucles.
- Routeur = couche 3, frontière de diffusion et de sous-réseau, passerelle par défaut.
- Switch multicouche = routage entre VLAN via SVI.
- Pare-feu à états, IDS passif, IPS en ligne.
- AP = support partagé ; le contrôleur centralise.

## 11. Vérifie ta compréhension

**1.** Un switch de 48 ports en full-duplex, un seul VLAN : combien de domaines de collision et
de diffusion ?

**2.** Deux PC du même switch, dans deux VLAN différents, ne peuvent pas se ping. Est-ce une
panne ?

**3.** Pourquoi un hub à 8 ports à 100 Mb/s ne fournit-il pas 800 Mb/s au total ?

### Réponses

**1.** **48 domaines de collision** (un par port) et **1 domaine de diffusion** (un seul VLAN).

**2.** Non. Deux VLAN sont deux réseaux IP distincts : sans routeur ou SVI, ils ne communiquent
pas. C’est le comportement attendu, pas une panne.

**3.** Parce que le support est partagé : les 8 ports se partagent les 100 Mb/s et ne peuvent
pas émettre simultanément. Le hub répète un seul signal à la fois.
