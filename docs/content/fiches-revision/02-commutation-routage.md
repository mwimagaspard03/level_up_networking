# Fiche 2 : commutation et routage

## Objectifs

À la fin de cette fiche, tu sais :

- configurer VLAN, trunk et routage inter-VLAN ;
- expliquer STP, RSTP et les protections de topologie ;
- configurer un EtherChannel LACP ;
- choisir entre route statique, OSPF et route par défaut ;
- lire une table de routage et une table OSPF ;
- expliquer HSRP et VRRP ;
- diagnostiquer une boucle, un trunk ou une adjacence.

## Prérequis

Fiche 1, plus les cours « VLAN et trunking », « STP et EtherChannel », « Routage et OSPF ».

---

## 1. VLAN et ports

```
VLAN           domaine de diffusion logique
Port access    un VLAN, un poste
Port trunk     plusieurs VLAN, 802.1Q, switch ou routeur
VLAN natif     trames non étiquetées sur un trunk
```

```
SW1(config)# vlan 10
SW1(config-vlan)# name SERVICES
SW1(config)# interface Fa0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
```

```
SW1(config)# interface Gi0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
```

```
show vlan brief
show interfaces trunk
show interfaces switchport
show mac address-table
```

```
Piège : allowed vlan add 99 ajoute, allowed vlan 99 remplace
Piège : VLAN natif différent = trafic perdu silencieusement
```

## 2. Routage inter-VLAN

```
Router-on-a-stick
R1(config)# interface Gi0/0.10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.0
```

```
SVI sur un switch de couche 3
SW1(config)# interface Vlan10
SW1(config-if)# ip address 192.168.10.1 255.255.255.0
SW1(config)# ip routing
```

```
Router-on-a-stick   un lien trunk, sous-interfaces, débit agrégé limité
SVI                 commutation et routage sur le même équipement
```

Un switch de couche 3 doit avoir `ip routing` activé, sinon les SVI existent mais ne routent pas.

## 3. STP

```
Objectif       éviter les boucles de couche 2
Élection       bridge ID = priorité + MAC, plus petit gagne
Chemins        un port racine, des ports désignés, des ports bloqués
```

```
Rôles de port
Root port       meilleur chemin vers la racine, un par switch non racine
Designated port vers le segment, transmet
Blocked         ne transmet pas les données, écoute les BPDU
```

```
États STP classique
Blocking → Listening → Learning → Forwarding
```

```
Timers classiques
Hello 2 s
Forward delay 15 s
Max age 20 s
Convergence 30 à 50 s
```

```
RSTP 802.1w
Discarding, Learning, Forwarding
Convergence en secondes, pas en dizaines de secondes
```

```
SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# spanning-tree vlan 10 root primary
SW1(config)# spanning-tree vlan 10 root secondary
```

```
root primary   priorité 24576
root secondary priorité 28672
```

## 4. Protections STP

```
PortFast        port d’accès passe directement en forwarding
BPDU Guard      désactive un port PortFast qui reçoit un BPDU
Root Guard      empêche un port de devenir racine
Loop Guard      empêche un port bloqué de passer en forwarding sans BPDU
```

```
SW1(config-if)# spanning-tree portfast
SW1(config-if)# spanning-tree bpduguard enable
SW1(config-if)# spanning-tree guard root
```

```
Un port d’accès avec BPDU Guard qui reçoit un BPDU passe en err-disabled
Cause : un switch pirate ou un câble mal branché
```

## 5. EtherChannel

```
LACP    standard, 802.3ad, active/active ou active/passive
PAgP    Cisco, desirable/auto
Static  on/on, sans négociation
```

```
SW1(config)# interface range Gi0/1-2
SW1(config-if-range)# channel-group 1 mode active
SW1(config)# interface Port-channel1
SW1(config-if)# switchport mode trunk
```

```
show etherchannel summary
show etherchannel port-channel
show lacp neighbor
```

```
Mêmes paramètres obligatoires
  vitesse, duplex, mode trunk/access, VLAN autorisés, VLAN natif
```

```
Piège : un côté trunk, l’autre access → EtherChannel suspendu
Piège : un lien down dans le bundle → trafic réparti sur le reste
```

## 6. Table de routage

```
C    connecté
L    adresse locale /32
S    statique
S*   statique par défaut
O    OSPF
D    EIGRP
R    RIP
```

```
Distance administrative
Connecté        0
Statique        1
EIGRP           90
OSPF            110
RIP             120
```

```
R1# show ip route
C    192.168.1.0/24 is directly connected, Gi0/0
S    192.168.2.0/24 [1/0] via 10.0.12.2
O    192.168.3.0/24 [110/2] via 10.0.12.2
S*   0.0.0.0/0 [1/0] via 203.0.113.2
```

```
[AD/métrique]   plus petite AD gagne
Même AD         plus petite métrique gagne
Même coût       jusqu’à 4 chemins installés (maximum-paths 4), ECMP actif
```

## 7. Routes statiques

```
ip route 192.168.2.0 255.255.255.0 10.0.12.2
ip route 0.0.0.0 0.0.0.0 203.0.113.2
ip route 192.168.2.0 255.255.255.0 Gi0/1 10.0.12.2
```

```
Route flottante
ip route 0.0.0.0 0.0.0.0 203.0.113.2 10
ip route 0.0.0.0 0.0.0.0 198.51.100.2 20
```

```
Sans track, la route principale reste installée si le lien est up mais mort
```

```
ip sla 1
 icmp-echo 203.0.113.1 source-interface Gi0/1
 frequency 10
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
ip route 0.0.0.0 0.0.0.0 203.0.113.1 10 track 1
```

## 8. OSPF

```
Processus local, numéro sans importance globale
Aire 0 = backbone
Router-id 32 bits au format IPv4
Hello 10 s, Dead 40 s sur Ethernet
Coût = bande passante de référence / bande passante
```

```
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# passive-interface Gi0/0
```

```
États de voisinage
DOWN → INIT → 2-WAY → EXSTART → EXCHANGE → LOADING → FULL
```

```
2-WAY normal sur un segment avec DR/BDR
FULL obligatoire entre deux routeurs d’un lien point à point
```

```
show ip ospf neighbor
show ip ospf interface brief
show ip ospf database
show ip route ospf
show ip protocols
```

```
LSA
Type 1  Router LSA
Type 2  Network LSA (DR)
Type 3  Summary LSA
Type 4  ASBR Summary
Type 5  External LSA
```

```
Piège : MTU différent → blocage en EXSTART
Piège : aire différente → pas d’adjacence
Piège : ACL bloquant 224.0.0.5/6 → Hello perdus
Piège : router-id dupliqué → adjacence instable
```

```
Coût avec référence 100 Mb/s
1 Gb/s → 1
100 Mb/s → 1
10 Mb/s → 10
```

```
auto-cost reference-bandwidth 1000
```

## 9. FHRP

```
HSRP   Cisco, actif/standby, adresse virtuelle, priorité 100
VRRP   standard, maître/backup, RFC 5798
GLBP   Cisco, répartition de charge
```

```
R1(config)# interface Gi0/0
R1(config-if)# standby 10 ip 192.168.10.1
R1(config-if)# standby 10 priority 110
R1(config-if)# standby 10 preempt
```

```
show standby brief
show vrrp brief
```

```
Sans preempt, le routeur qui a pris le relais le garde
Avec preempt, le routeur prioritaire reprend quand il revient
```

## 9 bis. Dépanner une boucle de couche 2

Une boucle sature le switch en quelques secondes. Les symptômes sont visibles avant les journaux.

```
Symptômes
  CPU à 100 %
  voyants de tous les ports qui clignotent ensemble
  réseau très lent puis coupé
  table MAC qui change de port en boucle
  broadcasts en tempête
```

```
Étapes
1. Identifier le switch saturé
2. Débrancher ou couper les liens redondants un par un
3. Vérifier que le CPU redescend
4. Chercher le lien qui n’est pas dans STP
5. Corriger la topologie, puis réactiver
```

```
SW1# show processes cpu sorted
SW1# show interfaces | include broadcast
SW1# show mac address-table | include Dynamic
SW1# show spanning-tree vlan 10
```

```
show interfaces | include broadcast
  broadcast de plusieurs milliers par seconde = tempête
```

```
Causes fréquentes
  câble reliant deux ports du même switch
  switch non managé branché sur deux prises
  EtherChannel mal formé, un lien hors bundle
  PortFast sur un port relié à un switch
```

Une boucle non STP peut aussi venir d’un équipement qui ne participe pas à STP : petit switch
domestique, répéteur, machine avec deux cartes en pont. Le remède est la détection et la
segmentation, pas seulement l’attente.

```
Prévention
  BPDU Guard sur les ports d’accès
  PortFast uniquement vers des postes
  topologie redondante maîtrisée
  surveillance du broadcast
```

Une boucle peut aussi apparaître après un changement anodin : un câble déplacé, un port réactivé, un
switch de test branché. La surveillance du broadcast et du CPU attrape le problème avant les
utilisateurs, à condition que les seuils soient définis.

## 10. Diagnostic

```
Boucle de couche 2
  CPU switch à 100 %, MAC qui flappent, broadcast en tempête
  vérifier STP, câbles redondants, BPDU Guard

Trunk ne transporte pas un VLAN
  show interfaces trunk, allowed vlan, VLAN natif

Inter-VLAN ne ping pas
  sous-interface, passerelle des PC, ip routing sur switch L3

OSPF pas d’adjacence
  ping direct, aire, MTU, authentification, ACL, router-id

Route absente
  network OSPF, passive-interface, filtre, AD
```

## 11. Exemple chiffré : coût OSPF

```
Référence 100 Mb/s
Chemin A : deux liens 1 Gb/s → coût 2
Chemin B : un lien 100 Mb/s → coût 1
```

Avec la référence par défaut, le chemin B est préféré alors qu’il est plus lent en pratique. Passer
la référence à 1 Gb/s donne :

```
1 Gb/s → 1
100 Mb/s → 10
Chemin A → 2, chemin B → 10
```

Le chemin A est enfin choisi. La référence par défaut date d’une époque où 100 Mb/s était rapide.

## 12. Pièges classiques

1. **« STP converge en 2 secondes. »** Non : STP classique met 30 à 50 s. RSTP converge en secondes.
2. **« Un EtherChannel double la bande passante d’un flux. »** Non : il répartit par flux, un seul
   flux reste sur un lien.
3. **« OSPF choisit toujours le chemin le plus rapide. »** Non : il choisit le coût le plus faible,
   qui dépend de la référence.
4. **« Une route statique est toujours préférée à OSPF. »** Oui par AD, sauf si sa distance est
   augmentée.
5. **« HSRP et VRRP sont identiques. »** Non : HSRP est Cisco, VRRP est un standard.
6. **« Une interface up/up garantit le routage. »** Non : il faut une route et un prochain saut
   valides.

## 13. Résumé

- VLAN : un domaine de diffusion, un sous-réseau, une passerelle.
- Trunk 802.1Q, VLAN natif identique aux deux extrémités.
- STP évite les boucles ; RSTP converge plus vite.
- BPDU Guard, Root Guard et Loop Guard protègent la topologie.
- EtherChannel : paramètres identiques des deux côtés.
- AD : connecté 0, statique 1, OSPF 110.
- OSPF : aires, router-id, coût, états jusqu’à FULL.
- HSRP/VRRP : passerelle virtuelle, priorité, preempt.
- Une boucle se diagnostique au CPU et au broadcast.
- La prévention reste BPDU Guard et PortFast maîtrisé.
- Un changement de câble se documente.

## 14. Vérifie ta compréhension

**1.** Deux switches ont un EtherChannel, un côté trunk et l’autre access. Que se passe-t-il ?

**2.** Pourquoi un voisin OSPF reste-t-il en EXSTART ?

**3.** Quel est le rôle de `standby 10 preempt` ?

### Réponses

**1.** Le bundle est **suspendu** : les paramètres doivent être identiques. Corriger le mode des deux
côtés.

**2.** Souvent un **MTU différent** ou un **router-id dupliqué**. Vérifier aussi les ACL sur
les multicast OSPF. Une authentification différente bloque plus tôt, en `INIT` ou `DOWN`.

**3.** Il permet au routeur de **reprendre le rôle actif** dès qu’il redevient le plus prioritaire.
Sans preempt, le routeur de secours garde le rôle.
