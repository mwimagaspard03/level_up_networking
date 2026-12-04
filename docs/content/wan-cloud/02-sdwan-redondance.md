# SD-WAN, redondance et qualité de service

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer ce qu’un SD-WAN apporte par rapport à un routeur WAN classique ;
- décrire le rôle du contrôleur et du plan de données dans un SD-WAN ;
- mettre en place une redondance de lien avec suivi d’état ;
- distinguer redondance active/active et active/standby ;
- expliquer le rôle d’un FHRP (HSRP, VRRP) dans un site ;
- décrire les files QoS et le marquage DSCP ;
- calculer une bande passante utile pour la voix ;
- diagnostiquer une bascule qui ne se fait pas.

## Prérequis

« Technologies WAN : de la ligne dédiée au broadband », « Routage et OSPF ».

---

## 1. Pourquoi le WAN classique ne suffit plus

Un routeur WAN classique choisit une route et l’applique. Il ne sait pas que le lien MPLS est saturé
alors que la fibre Internet est libre, ni qu’une application de visioconférence souffre plus qu’un
téléchargement.

```
Routeur classique   route par destination, métrique statique
SD-WAN              choix par application, par qualité de lien, en temps réel
```

```
Besoins typiques
  sortie Internet locale pour le SaaS
  secours automatique sur un second lien
  priorité à la voix et à la visio
  politique par application, pas par adresse
  administration centralisée
```

## 2. Architecture SD-WAN

```
        Contrôleur (cloud ou datacenter)
              │
     ┌────────┴────────┐
   Site A            Site B
  routeur SD-WAN    routeur SD-WAN
   /        \          /       \
MPLS      Internet   MPLS    Internet
```

```
Plan de contrôle   contrôleur : politique, topologie, distribution des routes
Plan de données    routeurs de site : encapsulation, choix de lien, chiffrement
```

Le contrôleur ne transporte pas le trafic. Il pousse la politique et les clés. Si le contrôleur
tombe, les routeurs continuent avec la dernière politique connue. Cette autonomie locale est un
critère de choix : un contrôleur cloud dont le site perd la connectivité ne doit pas arrêter le
site. La politique déjà appliquée reste en vigueur jusqu’au retour du contrôleur.

```
Overlay   tunnels entre sites, souvent IPsec ou VXLAN
Underlay  les liens réels : MPLS, Internet, 4G/5G
```

## 3. Choix de lien et sondes

Le SD-WAN mesure la qualité de chaque lien : latence, gigue, perte, débit disponible.

```
Sonde active     paquets de test réguliers entre sites
Sonde passive    analyse du trafic réel
```

```
Politique possible
  voix        → lien de latence minimale, sinon MPLS
  SaaS        → sortie Internet locale
  sauvegarde  → lien le moins cher
  secours     → bascule si perte > 2 % pendant 10 s
```

Sans sonde, la politique est aveugle. Un lien « up » peut perdre 30 % des paquets : l’interface est
active, le service est mort. La surveillance doit porter sur la qualité, pas seulement sur l’état de
la porteuse.

## 4. Redondance de lien

```
Active/standby   un lien actif, l’autre en secours
Active/active    les deux liens portent du trafic
```

```
Avantages standby   simplicité, coût
Limites standby     capacité de secours inutilisée
Avantages active    capacité cumulée, bascule plus fine
Limites active      politique de répartition à concevoir
```

En active/active, il faut décider comment répartir : par application, par flux, par utilisateur. Une
répartition par flux est simple mais peut désordonner une session ; une répartition par application
demande une classification fiable. Le mode actif/actif n’est pas « deux liens qui servent tout » : il
faut une politique explicite, sinon un lien sature pendant que l’autre dort.

Sur un routeur Cisco, la redondance se configure avec des routes flottantes et un suivi d’objet.

```
R1(config)# ip sla 1
R1(config-ip-sla)# icmp-echo 203.0.113.1 source-interface GigabitEthernet0/1
R1(config-ip-sla)# frequency 10
R1(config-ip-sla)# exit
R1(config)# ip sla schedule 1 life forever start-time now
R1(config)# track 1 ip sla 1 reachability
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1 10 track 1
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 20
```

```
ip sla           sonde de disponibilité
track            objet qui suit l’état de la sonde
route distance 10  route principale
route distance 20  route de secours
```

Sans `track`, la route principale reste installée même si le lien est mort : le trafic part dans un
trou noir. C’est l’erreur la plus fréquente d’une redondance « configurée mais inutile ».

## 5. FHRP : redondance de passerelle

Dans un LAN, les postes ont une seule passerelle par défaut. Si le routeur tombe, le LAN est isolé.
Un **FHRP** (*First Hop Redundancy Protocol*) donne une adresse virtuelle partagée.

```
HSRP   Cisco, actif/standby, adresse virtuelle, priorité
VRRP   standard, maître/backup, RFC 5798
GLBP   Cisco, répartition de charge
```

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.10.2 255.255.255.0
R1(config-if)# standby 10 ip 192.168.10.1
R1(config-if)# standby 10 priority 110
R1(config-if)# standby 10 preempt
```

```
standby 10 ip       adresse virtuelle, passerelle des postes
priority 110        plus haut = actif (défaut 100)
preempt             reprend le rôle quand il redevient meilleur
```

Les postes utilisent `192.168.10.1`, qui n’existe sur aucune interface physique. Le routeur actif
répond à l’ARP pour cette adresse.

```
R1# show standby brief
Interface   Grp  Pri P State    Active          Standby
Gi0/0       10   110 P Active   local           192.168.10.3
```

Sans `preempt`, le routeur qui a pris le relais le garde même après le retour du routeur principal.
Ce n’est pas forcément un problème, mais ce n’est pas ce que la plupart des plans documentent.

## 6. QoS : les trois étapes

```
1. Classification   reconnaître le trafic (ACL, NBAR, DSCP)
2. Marquage         poser une étiquette (DSCP, CoS)
3. Traitement       file d’attente, priorité, police, forme
```

```
DSCP
  EF (46)      voix
  AF41 (34)    visioconférence
  AF31 (26)    signalisation
  AF21 (18)    transactionnel
  default (0)  best effort
```

```
CoS   3 bits, couche 2, 802.1p, utilisé sur les trunks
DSCP  6 bits, couche 3, transporté de bout en bout
```

Le marquage doit être fait au plus près de la source, puis respecté par tous les équipements. Un
paquet voix marqué EF puis remis en best effort par un switch intermédiaire perd sa priorité.

## 7. Files d’attente

```
LLQ      Low Latency Queue, priorité stricte pour la voix
CBWFQ    classes avec garantie de bande passante
Policing limite le débit, jette ou remarque l’excès
Shaping  retarde l’excès, lisse le débit
```

```
Policing   agit sur l’entrée, jette le surplus
Shaping    agit sur la sortie, met en tampon
```

Une file LLQ qui reçoit plus de trafic que prévu affame les autres classes. Il faut une limite
(*police*) sur la voix : sans elle, un flux voix mal configuré consomme toute la priorité.

## 8. Calcul de bande passante voix

```
Codec G.711   64 kb/s de charge utile
Avec en-têtes  ≈ 80 kb/s par appel sur Ethernet
Codec G.729   ≈ 26 kb/s par appel
```

```
100 appels simultanés en G.711
100 × 80 = 8 000 kb/s = 8 Mb/s rien que pour la voix
```

```
Règle de dimensionnement
  voix = appels simultanés × débit par appel
  ajouter 20 à 30 % de marge pour la signalisation et les pics
```

La voix ne tolère ni perte ni gigue. Réserver la bande passante ne suffit pas : il faut aussi
prioriser et limiter la taille des files. Une file trop longue ajoute de la latence.

## 9. Exemple chiffré : bascule SD-WAN

Un site a deux liens : MPLS 100 Mb/s, latence 20 ms ; Internet 500 Mb/s, latence 40 ms. La politique
voix exige moins de 30 ms et moins de 1 % de perte.

```
MPLS conforme          voix sur MPLS
Internet non conforme  voix bascule sur MPLS même si l’Internet est plus rapide
```

Le débit ne décide pas : la latence et la perte décident. C’est le renversement principal du
SD-WAN par rapport au routage classique, où la métrique est souvent statique.

```
Sans sonde      la voix reste sur Internet, mauvaise qualité
Avec sonde      bascule automatique, qualité conservée
```

La sonde doit elle-même être redondante : si elle passe par le lien qu’elle surveille, sa perte
signale une panne réelle ; si elle passe par un troisième chemin, elle ne voit rien.

## 9 bis. Vérifier une bascule

Une redondance non testée est une hypothèse. Le test se prépare et se fait en fenêtre de maintenance.

```
1. Relever l’état initial        show ip route, show standby brief
2. Couper le lien principal      shutdown sur l’interface
3. Vérifier la bascule           route de secours installée, trafic qui passe
4. Mesurer le temps de bascule   quelques secondes à quelques minutes
5. Rétablir                      no shutdown
6. Vérifier le retour            preempt ou non selon le plan
```

```
R1# show ip route 0.0.0.0
S*   0.0.0.0/0 [10/0] via 203.0.113.1
```

Après la coupure, la route doit passer en distance 20, ou l’interface de secours doit apparaître.
Si la route principale reste affichée alors que le lien est mort, `track` ne fonctionne pas.

```
R1# show track
Track 1
  IP SLA 1 reachability
  Reachability is Up
```

Un `track` qui reste `Up` alors que le lien est coupé pointe vers une sonde mal configurée : mauvaise
source, mauvaise destination, ou fréquence trop lente.

## 10. Erreurs fréquentes

1. **« SD-WAN supprime le besoin de MPLS. »** Non : il permet de le compléter ou de le réduire. La
   qualité reste un critère.
2. **« Un lien actif est un lien utilisable. »** Non : une interface up peut perdre 30 % des paquets.
   La sonde mesure la qualité.
3. **« La route de secours suffit. »** Non : sans `track`, elle ne prend jamais le relais quand le
   lien principal est mort.
4. **« HSRP et VRRP sont identiques. »** Non : HSRP est Cisco, VRRP est un standard. Les deux
   fonctionnent, mais les commandes et certains comportements diffèrent.
5. **« La QoS crée de la bande passante. »** Non : elle répartit et priorise. Si le lien est saturé,
   elle ne fait que choisir qui souffre.

## 11. Résumé

- SD-WAN choisit un lien par application et par qualité mesurée.
- Contrôleur pour la politique, routeurs pour le trafic.
- Overlay sur un underlay MPLS/Internet/4G.
- Redondance : route flottante + `track`, sinon la bascule ne se fait pas.
- FHRP : adresse virtuelle partagée, priorité et `preempt`.
- QoS : classification, marquage DSCP, files LLQ/CBWFQ.
- Voix : environ 80 kb/s par appel en G.711, priorité stricte avec limite.
- Le débit ne suffit pas : latence, gigue et perte décident.

## 12. Vérifie ta compréhension

**1.** Pourquoi une route de secours sans `track` ne sert-elle à rien ?

**2.** Quel protocole donne une passerelle virtuelle aux postes d’un LAN ?

**3.** Un lien Internet à 500 Mb/s a 40 ms de latence, le MPLS à 100 Mb/s a 20 ms. Où passe la voix ?

### Réponses

**1.** Parce que la route principale reste installée tant que l’interface est up, même si le lien ne
transporte plus rien. Le trafic part dans un trou noir.

**2.** Un **FHRP** : HSRP (Cisco) ou VRRP (standard). Les postes utilisent une adresse virtuelle,
portée par le routeur actif.

**3.** Sur le **MPLS**, si la politique exige moins de 30 ms. Le SD-WAN choisit la qualité, pas le
débit brut.
