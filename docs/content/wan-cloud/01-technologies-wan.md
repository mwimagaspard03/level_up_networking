# Technologies WAN : de la ligne dédiée au broadband

## Objectifs

À la fin de cette leçon, tu sais :

- distinguer LAN, MAN et WAN ;
- comparer ligne dédiée, MPLS, Ethernet WAN et accès large bande ;
- expliquer le rôle du CPE, du demarc et du dernier kilomètre ;
- décrire les encapsulations WAN classiques et leur usage ;
- expliquer ce que change le passage au tout-IP ;
- choisir un type d’accès selon le besoin ;
- calculer un débit utile et une fenêtre TCP sur un lien long ;
- reconnaître les causes classiques d’une liaison WAN lente.

## Prérequis

« Routage et OSPF », « NAT et PAT », « La table de routage et la décision de routage ».

---

## 1. LAN, MAN, WAN

```
LAN    un bâtiment, une entreprise, un seul domaine administratif
MAN    une ville, plusieurs sites proches
WAN    plusieurs villes ou pays, opérateur tiers
```

Un WAN relie des sites distants. L’entreprise ne possède pas le câble : elle loue un service à un
opérateur. Cette location change tout le raisonnement : la panne n’est pas toujours dans
l’équipement local, et le SLA devient un document technique.

```
SLA   engagement de disponibilité, de latence, de gigue et de délai de rétablissement
```

```
Disponibilité 99,9 %     environ 8,8 heures d’indisponibilité par an
Disponibilité 99,99 %    environ 53 minutes par an
Disponibilité 99,999 %   environ 5 minutes par an
```

Le prix suit la disponibilité et la garantie de débit. Un lien « jusqu’à 1 Gb/s » et un lien « 1 Gb/s
garanti » n’ont pas le même coût ni le même usage.

## 2. Le dernier kilomètre

```
Siège ──── boucle locale ──── opérateur ──── boucle locale ──── Site
              (dernier km)                      (dernier km)
```

```
Demarc        point de démarcation, limite de responsabilité
CPE           équipement chez le client (routeur, modem)
Boucle locale liaison entre le site et le central de l’opérateur
Backbone      réseau central de l’opérateur
```

Le **demarc** est la frontière : d’un côté, l’opérateur est responsable ; de l’autre, l’entreprise.
Un technicien qui se déplace sans savoir où est le demarc perd du temps. Sur un site, la première
question d’un incident WAN est : « le lien est-il synchronisé au demarc ? »

```
LED CD / LOS sur le modem
  CD allumée     porteuse détectée, lien physique actif
  LOS éteinte    pas de perte de signal
  LOS allumée    fibre coupée ou signal absent
```

## 3. Ligne dédiée

Une **ligne dédiée** (*leased line*) offre un débit garanti et symétrique entre deux points.

```
Avantages    débit garanti, latence stable, pas de partage
Limites      coût élevé, délai de mise en service long, pas de maillage facile
Usage        sites critiques, interconnexion de datacenters
```

Un maillage complet de lignes dédiées coûte cher : chaque site doit être relié à chaque autre. Pour
n sites, il faut n(n−1)/2 liens. À 10 sites, 45 liens. C’est pourquoi les architectures étoilées et
les services opérateur existent.

```
Maillage complet   10 sites → 45 liens
Étoile             10 sites → 9 liens, mais siège critique
MPLS               un lien par site, l’opérateur gère le maillage
```

## 4. MPLS

**MPLS** (*Multiprotocol Label Switching*) fait circuler les paquets dans le réseau de l’opérateur
avec des étiquettes, pas seulement des adresses IP.

```
IP classique   chaque routeur lit la destination et consulte sa table
MPLS           le routeur d’entrée pose une étiquette, les suivants commutent sur l’étiquette
```

```
CE    Customer Edge, routeur chez le client
PE    Provider Edge, routeur d’entrée de l’opérateur
P     routeur interne de l’opérateur
```

```
Avantages
  un seul lien par site, l’opérateur gère le maillage
  QoS de bout en bout
  trafic séparé par VRF (VPN de couche 3)
  latence prévisible
```

```
Limites
  coût, délai de provisionnement
  dépendance à l’opérateur
  visibilité limitée sur le backbone
```

MPLS reste courant pour les sièges et les sites critiques. Il ne remplace pas Internet : il
l’accompagne souvent, avec une sortie Internet locale ou centralisée.

## 5. Ethernet WAN

**Ethernet WAN** (Metro Ethernet) étend Ethernet au-delà du bâtiment.

```
EoMPLS     Ethernet sur MPLS
VPLS       LAN privé virtuel de couche 2
EVPN       Ethernet VPN, plus moderne, souvent avec VXLAN
```

```
Avantages
  interface Ethernet standard
  débits élevés (100 Mb/s à 10 Gb/s et plus)
  migration simple depuis le LAN
```

```
Attention
  un service de couche 2 ne route pas : l’entreprise doit router
  les boucles STP traversent le WAN si rien ne les arrête
```

Un lien Ethernet WAN se comporte comme un câble très long. Les protocoles de couche 2 traversent,
ce qui peut propager une tempête d’un site à l’autre. Prévoir un filtrage des BPDU et une
segmentation correcte.

## 6. Accès large bande

```
Fibre (FTTH/FTTO)   débit élevé, symétrique en FTTO, latence faible
xDSL                sur paire téléphonique, débit dépendant de la distance
Câble (DOCSIS)      sur réseau TV, débit montant souvent plus faible
4G/5G               secours ou site isolé, latence variable
Satellite           zone isolée, latence élevée (GEO ≈ 600 ms aller-retour)
```

```
GEO satellite   ≈ 35 786 km d’altitude, latence d’environ 600 ms
LEO satellite   ≈ 550 km, latence de 20 à 60 ms (Starlink et similaires)
```

Le satellite GEO est presque inutilisable pour la voix ou les applications interactives. Le LEO
change la donne pour les zones isolées, avec une latence acceptable mais variable.

## 7. Encapsulations WAN historiques

```
HDLC      protocole Cisco, propriétaire, un seul protocole
PPP       standard, authentification PAP/CHAP, multi-protocole
Frame Relay  relais de trames, PVC, quasi disparu
ATM       cellules fixes, quasi disparu
MPLS      étiquettes, courant chez les opérateurs
```

```
R1(config)# interface Serial0/1/0
R1(config-if)# encapsulation ppp
R1(config-if)# ppp authentication chap
```

PPP reste utile sur des liens série ou des accès historiques. Sur fibre et Ethernet, l’encapsulation
est implicite : on configure une adresse IP et une route.

## 8. Débit utile et fenêtre TCP

Un lien long et rapide peut être limité par la fenêtre TCP, pas par le débit.

```
Débit max = fenêtre / RTT
```

```
Fenêtre 64 Ko, RTT 100 ms
Débit max ≈ 65 536 × 8 / 0,1 ≈ 5,2 Mb/s
```

```
Fenêtre 1 Mo, RTT 100 ms
Débit max ≈ 1 048 576 × 8 / 0,1 ≈ 83,9 Mb/s
```

Un lien à 1 Gb/s avec un RTT de 100 ms et une fenêtre de 64 Ko ne dépasse pas 5 Mb/s par flux. Ce
n’est pas une panne : c’est la fenêtre. TCP window scaling et des flux parallèles corrigent le
problème.

```
RTT 10 ms    52,4 Mb/s avec 64 Ko
RTT 100 ms   5,2 Mb/s avec 64 Ko
```

Le même lien, deux RTT différents, deux débits. Un utilisateur qui se plaint d’un transfert lent vers
un site lointain décrit souvent un problème de fenêtre, pas de bande passante.

## 9. Exemple chiffré : coût d’un maillage

Une entreprise a 8 sites. Elle compare un maillage de lignes dédiées à un service MPLS.

```
Liens dédiés = 8 × 7 / 2 = 28 liens
Coût unitaire = 900 €/mois
Total = 25 200 €/mois

MPLS = 8 accès + abonnement
Accès = 8 × 700 = 5 600 €/mois
Abonnement = 3 000 €/mois
Total = 8 600 €/mois
```

Le maillage dédié coûte presque trois fois plus et demande 28 commandes. MPLS n’est pas seulement
plus simple : il change l’ordre de grandeur du budget. En contrepartie, l’entreprise perd la
visibilité directe sur le backbone.

## 9 bis. Mesurer un lien WAN

Un lien se juge sur quatre nombres, pas sur un seul test de débit.

```
Débit      capacité réelle, montante et descendante
Latence    temps aller-retour (RTT)
Gigue      variation de la latence
Perte      pourcentage de paquets perdus
```

```
R1# ping 203.0.113.2 repeat 100 size 1400
Success rate is 99 percent (99/100), round-trip min/avg/max = 18/21/47 ms
```

```
R1# traceroute 203.0.113.2
```

Sur un routeur, une sonde IP SLA donne des mesures continues, exploitables par `track` et par la
supervision.

```
R1(config)# ip sla 20
R1(config-ip-sla)# udp-jitter 203.0.113.2 16384
R1(config-ip-sla)# frequency 60
R1(config)# ip sla schedule 20 life forever start-time now

R1# show ip sla statistics 20
Round Trip Time (RTT) Latest 21 ms
Packet Loss Values  Latest 0 %
```

Un `ping` manuel mesure un instant. Une sonde mesure une tendance. La différence compte : un lien
qui perd 1 % des paquets en permanence est pire qu’un lien qui perd 5 % pendant dix secondes.

```
Test de débit     iperf3 entre deux sites
Test de latence   ping répété, jitter
Test de perte     sonde longue, compteurs d’interface
```

Un lien qui satisfait le débit mais pas la gigue reste inadapté à la voix. Les quatre mesures se
lisent ensemble : un débit élevé sur un lien qui perd des paquets ne sert à rien.

## 10. Erreurs fréquentes

1. **« Le WAN est juste un LAN plus long. »** Non : il traverse un opérateur, avec un SLA, une
   latence et des responsabilités séparées.
2. **« Un débit annoncé est un débit garanti. »** Non : « jusqu’à » signifie partagé. Vérifier le
   débit garanti et le taux de contention.
3. **« MPLS remplace Internet. »** Non : il complète. Beaucoup d’entreprises gardent une sortie
   Internet locale ou un secours.
4. **« Un lien lent est un lien saturé. »** Pas toujours : la fenêtre TCP et le RTT limitent le
   débit d’un flux unique.
5. **« Un service Ethernet WAN est transparent et sans risque. »** Non : il transporte la couche 2,
   donc aussi les boucles et les tempêtes si rien ne les filtre.

## 11. Résumé

- LAN local, MAN métropolitain, WAN inter-sites via un opérateur.
- Demarc et CPE séparent les responsabilités.
- Ligne dédiée : garantie, chère. MPLS : maillage géré, QoS, coût maîtrisé.
- Ethernet WAN transporte de la couche 2 : attention aux boucles.
- Fibre, xDSL, câble, 4G/5G, satellite : chaque accès a sa latence et son débit.
- PPP et HDLC sont historiques ; le tout-IP domine.
- Débit TCP ≈ fenêtre / RTT.
- Un maillage complet explose en coût ; l’étoile et MPLS le contiennent.

## 12. Vérifie ta compréhension

**1.** Un transfert plafonne à 5 Mb/s sur un lien à 1 Gb/s avec 100 ms de RTT. Quelle est la cause ?

**2.** Pourquoi un maillage complet de lignes dédiées devient-il impraticable ?

**3.** Que signifie « jusqu’à 1 Gb/s » sur un accès grand public ?

### Réponses

**1.** La **fenêtre TCP** : 64 Ko sur 100 ms de RTT plafonnent à environ 5,2 Mb/s. Il faut activer
TCP window scaling ou paralléliser les flux.

**2.** Parce que le nombre de liens croît en n(n−1)/2. À 10 sites, 45 liens à commander et à payer.
MPLS ou une étoile réduisent le nombre de liens.

**3.** Un débit **maximal théorique**, partagé avec les autres abonnés et non garanti. Le débit réel
dépend de la contention et de la distance.
