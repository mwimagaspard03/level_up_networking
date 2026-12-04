# Architecture WLAN : autonome, contrôleur et CAPWAP

## Objectifs

À la fin de cette leçon, tu sais :

- distinguer un AP autonome d’une architecture centralisée ;
- décrire le rôle d’un contrôleur WLAN (WLC) ;
- expliquer CAPWAP, ses deux canaux et ce qu’il transporte ;
- comparer les modes de déploiement local, FlexConnect et cloud ;
- situer les modes d’AP et leur usage ;
- expliquer la découpe d’une trame 802.11 entre MAC et données ;
- décrire l’itinérance de couche 2 et de couche 3 ;
- choisir une architecture selon la taille du site.

## Prérequis

« Fondamentaux du Wi-Fi 802.11 », « VLAN et segmentation logique », « Routage et OSPF ».

---

## 1. L’AP autonome

Un **AP autonome** contient toute la logique : radio, pont vers le LAN, SSID, VLAN, sécurité.

```
Client ──radio── AP autonome ──câble── Switch ── LAN
                 SSID, VLAN, WPA2, DHCP relay
```

Chaque AP se configure seul. Pour 3 AP sur une PME, c’est simple : une interface web, trois
configurations identiques, et le réseau fonctionne.

Pour 80 AP, la même méthode devient un piège. Chaque changement de clé Wi-Fi se réplique à la main.
Un SSID ajouté sur 79 AP et oublié sur le 80e crée un trou silencieux. L’itinérance fonctionne parce
que les AP partagent le même VLAN, mais personne ne sait si une configuration a dérivé.

```
Avantages    pas de contrôleur, coût faible, panne isolée
Limites      configuration manuelle, pas de vue globale, pas d’itinérance assistée
```

## 2. Le contrôleur WLAN

Un **WLC** (*Wireless LAN Controller*) centralise la configuration et la gestion des AP.

```
        WLC
       / | \
     AP  AP  AP
```

Le contrôleur pousse une configuration unique : SSID, VLAN, sécurité, puissance, canaux. Il voit
tous les AP, toutes les associations, toutes les erreurs radio. Un changement s’applique partout.

```
Ce que fait le WLC
  configure les AP (SSID, VLAN, sécurité)
  gère la puissance et les canaux
  assiste l’itinérance
  applique la QoS
  fournit les statistiques et les alarmes
  point d’entrée unique pour l’administration
```

```
Ce qu’il ne fait pas
  remplacer le switch d’accès
  remplacer le routeur
  créer de la couverture là où il n’y a pas d’AP
```

## 3. CAPWAP

Entre le contrôleur et les AP, le protocole est **CAPWAP** (*Control And Provisioning of Wireless
Access Points*, RFC 5415). Il utilise UDP et deux canaux.

```
CAPWAP control   UDP 5246   configuration, gestion, joignabilité
CAPWAP data      UDP 5247   trafic des clients (en mode local)
```

```
1. L’AP démarre et obtient une adresse (DHCP)
2. Il découvre le WLC : DHCP option 43, DNS, broadcast, ou adresse statique
3. Il établit le canal de contrôle en DTLS (chiffré)
4. Le WLC lui pousse sa configuration
5. Le canal de données transporte le trafic client
```

``` 
DHCP option 43   indique l’adresse du WLC à l’AP
DNS              nom du contrôleur, souvent résolu par l’AP
DTLS             chiffre le canal de contrôle (port 5246)
```

L’**option 43** est la méthode la plus courante en entreprise : le serveur DHCP renvoie l’adresse du
contrôleur dans l’option, l’AP la lit et s’y connecte sans configuration locale.

```
option 43 hex 0104c0a8630a
              │    └── 192.168.99.10
              └── type 1, longueur 4
```

Un AP qui ne joint pas le contrôleur reste en mode « discovery » et ne diffuse aucun SSID. C’est la
première cause d’un AP neuf qui « ne fonctionne pas » alors qu’il est alimenté et câblé.

## 4. Split MAC

En mode local, la trame 802.11 est découpée entre deux entités.

```
Temps réel (AP)              Gestion (WLC)
  acquittement 802.11          authentification 802.1X
  retransmission               politique QoS
  priorité, fragmentation      association, itinérance
  chiffrement matériel         configuration
```

Cette découpe s’appelle **split MAC**. L’AP traite ce qui doit être immédiat (ACK, retransmission),
le contrôleur traite ce qui demande une vue globale (authentification, politique).

Conséquence : le trafic client remonte au contrôleur par le tunnel CAPWAP data. Tous les clients
d’un AP passent par le WLC, ce qui centralise la politique mais concentre le débit.

```
Client ──AP──tunnel CAPWAP──WLC──LAN
```

Un WLC qui tombe coupe le trafic des AP en mode local, même si les AP restent allumés. C’est pourquoi
les architectures sérieuses prévoient une redondance de contrôleur.

## 5. FlexConnect

**FlexConnect** (anciennement HREAP) permet à un AP de commuter localement le trafic client, sans le
remonter au WLC.

```
Mode local      trafic client tunnelisé vers le WLC
Mode FlexConnect trafic client commuté localement sur le switch d’accès
```

```
Avantages FlexConnect
  pas de tunnel pour les données
  survit à une panne de WLC (mode autonome de secours)
  adapté aux petits sites distants
```

```
Limites
  politique moins centralisée
  itinérance de couche 3 limitée
  fonctions avancées dépendantes du WLC
```

Un site distant avec un seul AP et un lien WAN lent n’a aucun intérêt à renvoyer tout le trafic
client vers un contrôleur central. FlexConnect garde le trafic local et n’utilise le WAN que pour la
gestion.

## 6. Modes d’AP

Un AP piloté par un contrôleur peut prendre plusieurs rôles.

```
Local            mode normal, tunnel vers le WLC
FlexConnect      commutation locale, secours si WLC absent
Monitor          écoute passive, détection d’intrusion (WIPS)
Sniffer          capture vers un analyseur
Rogue detector   détecte les AP non autorisés
Bridge           relie deux bâtiments en pont sans fil
SE-Connect       analyse spectrale
```

```
Monitor  ne diffuse aucun SSID, voit les interférences et les menaces
Sniffer  envoie les trames capturées à un outil comme Wireshark
Bridge   deux sites sans câble, antenne directionnelle
```

Un AP en mode Monitor est utile pour la sécurité : il ne sert aucun client, il observe. Un AP en
mode Sniffer sert au dépannage ponctuel, pas en permanence.

## 7. Itinérance de couche 2 et de couche 3

**Itinérance L2.** Le client passe d’un AP à un autre dans le même VLAN.

```
Avant   AP1, VLAN 10, IP 192.168.10.50
Après   AP2, VLAN 10, IP 192.168.10.50
```

L’adresse IP ne change pas. Les sessions TCP survivent. C’est l’itinérance normale dans un bâtiment.

**Itinérance L3.** Le client change de sous-réseau.

```
Avant   AP1, VLAN 10, IP 192.168.10.50
Après   AP2, VLAN 20, IP 192.168.20.50
```

L’adresse change. Les sessions TCP cassent, sauf mécanisme dédié (mobilité centralisée, tunnel). En
pratique, on évite l’itinérance L3 entre étages d’un même bâtiment : un VLAN par bâtiment, pas un
VLAN par AP.

```
Bonne pratique   un VLAN par zone de mobilité, pas par AP
```

Un client qui traverse un campus en changeant de sous-réseau à chaque étage perd ses visios et ses
transferts. Le découpage VLAN doit suivre les déplacements réels des utilisateurs.

## 8. Architecture cloud et sans contrôleur

```
Contrôleur physique   appliance dédiée, site unique ou campus
Contrôleur virtualisé  VM sur hyperviseur, souvent en datacenter
Cloud                 Meraki, Aruba Central, gestion par Internet
Sans contrôleur       AP autonomes, ou contrôleur embarqué dans un switch
```

Le cloud déplace la gestion hors du site : un changement se pousse depuis un portail. Avantage pour
les multi-sites, risque en cas de coupure Internet. Les fonctions de couche 2 restent locales, mais
la configuration peut devenir inaccessible.

```
Choix fréquent
  PME               AP autonomes ou cloud simple
  campus            WLC redondant, mode local
  site distant      FlexConnect
  multi-sites       cloud ou contrôleur central
```

## 9. Exemple chiffré : concentration du trafic

Un WLC de 1 Gb/s gère 50 AP. Chaque AP sert 20 clients à 5 Mb/s moyens.

```
Charge totale = 50 × 20 × 5 = 5 000 Mb/s = 5 Gb/s
Capacité du WLC = 1 Gb/s
```

Le WLC est un goulot d’étranglement. Deux réponses : répartir sur plusieurs contrôleurs, ou passer
en FlexConnect pour commuter le trafic localement. Le débit agrégé des AP dépasse presque toujours
celui du contrôleur ; c’est le nombre d’AP par contrôleur qui se dimensionne, pas la couverture.

## 10. Redondance du contrôleur

Un WLC unique est un point de défaillance. Trois modèles existent.

```
N+1        un contrôleur de secours pour plusieurs contrôleurs actifs
1+1        deux contrôleurs, l’un veille sur l’autre
HA         paire active/standby (SSO), état synchronisé
```

```
Synchronisation   SSID, politiques, clés, bases clients
Bascule           quelques secondes à quelques minutes selon le modèle
```

En mode local, un AP dont le contrôleur tombe perd le trafic client. En FlexConnect, l’AP peut
basculer en mode autonome et continuer à servir les clients avec la dernière configuration connue.
C’est un argument décisif pour les sites distants dont le lien WAN est fragile.

Un contrôleur de secours doit être découvert par les AP comme le contrôleur principal : mêmes
options DHCP, même nom DNS, ou liste ordonnée. Un secours configuré mais non découvrable ne sert à
rien le jour de la panne.

## 11. Erreurs fréquentes

1. **« Un AP neuf fonctionne dès qu’il est branché. »** Non : il doit joindre un contrôleur. Sans
   découverte (option 43, DNS), il reste en attente et ne diffuse rien.
2. **« CAPWAP chiffre les données client. »** Le canal de contrôle est toujours en DTLS. Le canal
   de données peut aussi être chiffré en DTLS, mais le trafic client reste protégé par
   WPA2/WPA3, pas par CAPWAP seul.
3. **« FlexConnect est toujours meilleur. »** Non : il simplifie le site distant, mais réduit la
   centralisation de la politique et complique l’itinérance L3.
4. **« L’itinérance est décidée par le contrôleur. »** Non : c’est le client qui décide. Le
   contrôleur peut seulement l’aider (802.11k/v/r, liste de voisins).
5. **« Un VLAN par AP, c’est plus simple. »** Non : cela casse la mobilité. Un VLAN par zone de
   mobilité, avec un DHCP relay correctement configuré.

## 12. Résumé

- AP autonome : simple, mais ingérable à grande échelle.
- WLC : configuration centralisée, vue globale, itinérance assistée.
- CAPWAP : UDP 5246 (contrôle, DTLS) et 5247 (données).
- DHCP option 43 ou DNS pour la découverte du contrôleur.
- Split MAC : temps réel dans l’AP, gestion dans le WLC.
- FlexConnect : commutation locale, secours si le WLC tombe.
- Modes d’AP : local, monitor, sniffer, bridge, rogue detector.
- Itinérance L2 garde l’IP ; L3 la change et casse les sessions.
- Un VLAN par zone de mobilité, pas par AP.

## 13. Vérifie ta compréhension

**1.** Un AP est alimenté, câblé, mais ne diffuse aucun SSID. Quelle est la première vérification ?

**2.** Pourquoi un site distant avec un lien WAN lent utilise-t-il FlexConnect ?

**3.** Un client change d’étage et perd sa visio. Quelle est la cause la plus probable ?

### Réponses

**1.** La **découverte du contrôleur**. Vérifier que l’AP a une adresse, que l’option 43 ou le DNS
pointe vers le WLC, et que les ports UDP 5246/5247 ne sont pas filtrés.

**2.** En mode local, tout le trafic client remonte au WLC par le WAN. FlexConnect commute le trafic
sur place et n’utilise le WAN que pour la gestion.

**3.** Une **itinérance de couche 3** : l’étage est dans un autre VLAN, l’adresse IP change et la
session TCP casse. Réduire le nombre de VLAN par bâtiment, ou prévoir une mobilité centralisée.
