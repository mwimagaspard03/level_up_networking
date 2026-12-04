# Déployer et dépanner un WLAN

## Objectifs

À la fin de cette leçon, tu sais :

- mener un déploiement Wi-Fi de la conception à la validation ;
- choisir les canaux, puissances et débits à désactiver ;
- vérifier une association client étape par étape ;
- diagnostiquer un client qui ne voit pas le SSID ;
- diagnostiquer un client associé sans adresse IP ;
- diagnostiquer un débit faible ou des coupures ;
- lire les compteurs d’un contrôleur ;
- produire une preuve de bon fonctionnement avant de livrer.

## Prérequis

« Wi-Fi 6, densité et plan radio », « Architecture WLAN : autonome, contrôleur et CAPWAP »,
« DHCP : bail, relais et dépannage ».

---

## 1. Les étapes d’un déploiement

```
1. Recueillir le besoin      nombre d’utilisateurs, usage, zones
2. Concevoir le RF           densité, canaux, puissances, bandes
3. Concevoir le réseau       VLAN, DHCP, routage, sécurité
4. Déployer                  AP, câblage, PoE, contrôleur
5. Valider                   survey, tests clients, charge
6. Surveiller                statistiques, alertes, mises à jour
```

```
PoE  802.3af (15,4 W), 802.3at (30 W), 802.3bt (60/90 W)
     un AP Wi-Fi 6E demande souvent 802.3at
```

Un AP Wi-Fi 6E avec radio 6 GHz consomme plus qu’un AP Wi-Fi 5. Un switch PoE juste dimensionné
provoque des redémarrages d’AP en charge : vérifier le budget PoE total, pas seulement par port.

## 2. Concevoir le RF

```
Zone ouverte 1 AP / 150 à 250 m²
Bureau cloisonné 1 AP / 100 à 150 m²
Salle de réunion 1 AP / 50 places
Entrepôt 1 AP / 500 à 800 m², antennes directionnelles
```

```
Puissance 5 GHz   12 à 17 dBm selon la densité
Puissance 2,4 GHz 6 à 11 dBm, bande de secours
Largeur 5 GHz     40 MHz en général, 80 MHz si le spectre le permet
Largeur 2,4 GHz   20 MHz obligatoire
```

Désactiver les débits 802.11b (1, 2, 5,5, 11 Mb/s) oblige les anciens clients à monter en
modulation, ou à ne pas se connecter. C’est un choix : soit on assume de couper les vieux appareils,
soit on accepte leur impact. Le pire est de les laisser sans le savoir.

```
Débits à désactiver par défaut   1, 2, 5,5, 11 Mb/s
Exceptions                       objets industriels anciens, scanners
```

## 3. Concevoir le réseau

```
SSID            VLAN        Sous-réseau        Politique
CORPORATE       10          192.168.10.0/24    802.1X, accès interne
INVITES         50          192.168.50.0/24    PSK ou portail, Internet
IOT             60          192.168.60.0/24    PSK, serveurs métier
VOIX            40          192.168.40.0/24    802.1X, QoS voix
```

```
DHCP relay sur le VLAN de l’AP ou sur la passerelle
Un pool par VLAN, taille adaptée au nombre de clients
Bail court (2 à 8 h) pour un réseau dense et mobile
Option 43 si les AP doivent joindre le contrôleur
```

Un pool trop petit produit des clients sans adresse en fin de journée. Sur un SSID invité avec 500
passages par jour, un bail de 24 h épuise un pool de 254 adresses. Bail court et pool large.

## 4. Vérifier l’association, étape par étape

```
1. Le client voit-il le SSID ?           scan, beacons
2. L’association aboutit-elle ?          trames auth/assoc
3. La sécurité passe-t-elle ?            handshake WPA2/WPA3 ou 802.1X
4. Le client obtient-il une IP ?         DHCP
5. La passerelle répond-elle ?           ping
6. Le DNS résout-il ?                    nslookup
7. L’accès distant fonctionne-t-il ?     test applicatif
```

```
Échec à l’étape 1   AP muet, SSID masqué, mauvaise bande, puissance
Échec à l’étape 2   capacité, ACL, MAC filter, saturation
Échec à l’étape 3   clé, certificat, RADIUS, mode 802.1X
Échec à l’étape 4   VLAN, DHCP relay, pool épuisé
Échec aux étapes 5-7 routage, ACL, DNS, politique
```

Cette grille évite le réflexe « c’est le Wi-Fi ». Un client associé sans IP a un problème DHCP, pas
un problème radio.

## 5. Le client ne voit pas le SSID

```
Causes fréquentes
  AP en mode discovery, non joint au contrôleur
  SSID désactivé sur l’AP ou sur le WLC
  SSID masqué (beacon sans nom)
  bande désactivée (client 2,4 GHz sur un réseau 5 GHz seulement)
  puissance trop basse ou AP en panne
  client trop loin, ou enfermé dans une cage de Faraday
```

```
Vérifications
  show ap summary                  état des AP sur le WLC
  show ap config general           SSID et bandes actives
  show ap join stats               AP joint ou non
  scan sur un autre client         le SSID existe-t-il ailleurs ?
```

Un SSID masqué n’est pas une panne : le client doit le saisir manuellement. Le confondre avec une
absence de réseau fait perdre du temps.

## 6. Le client s’associe mais n’a pas d’IP

```
Vérifications
  1. Le VLAN du SSID est-il correct sur le WLC et sur le switch ?
  2. Le trunk porte-t-il ce VLAN ?
  3. Le DHCP relay pointe-t-il vers le bon serveur ?
  4. Le pool a-t-il des adresses libres ?
  5. Une ACL bloque-t-elle UDP 67/68 ?
  6. Le client a-t-il une adresse statique incorrecte ?
```

```
WLC# show client detail <mac>
  VLAN
  IP address
  Policy
  Authentication
```

Si le WLC affiche le client avec l’IP `0.0.0.0`, le DHCP n’a pas abouti. Si le WLC affiche une IP
mais que le client ne l’a pas, le client ignore la réponse (pare-feu local, adresse statique).

## 7. Débit faible ou coupures

```
Symptômes                Causes probables
Débit faible partout     puissance basse, canal saturé, client ancien
Débit faible par zone    co-canal, interférence, AP mal placé
Coupures régulières      DFS radar, itinérance ratée, DHCP, roaming 802.1X
Coupures sur la voix     roaming lent, QoS absente, couverture insuffisante
Latence élevée           congestion, retransmissions, client éloigné
```

```
Vérifications
  show ap auto-rf show *            canaux et puissances choisis
  show ap dot11 5ghz channel        plan de canaux
  show ap dot11 5ghz summary        charge par AP
  show client detail <mac>          RSSI, SNR, débit, retransmissions
  analyseur spectral               interférences non Wi-Fi
```

```
RSSI client   -67 dBm minimum pour la voix
SNR           25 dB minimum
Retransmissions  au-delà de 20 %, le canal est mauvais
```

Un client avec un RSSI de -55 dBm et un SNR de 15 dB est proche d’un brouilleur. Le signal est bon,
la qualité ne l’est pas.

## 8. Itinérance qui échoue

```
Symptômes
  le client reste sur un AP lointain
  la coupure dure plus d’une seconde
  la visio se coupe en changeant de salle
  le client se réassocie en boucle
```

```
Causes
  puissance trop élevée : le client ne voit pas de raison de changer
  seuil de roaming client trop bas
  802.11r absent alors que 802.1X est utilisé
  VLAN différent entre AP : itinérance L3
  contrôleur qui ne synchronise pas la clé
```

```
Parades
  réduire la puissance des AP
  activer 802.11k et 802.11v
  activer 802.11r si tous les clients le supportent
  garder le même VLAN sur une zone de mobilité
  tester avec le modèle de client réel
```

802.11r accélère la réassociation, mais certains anciens clients le gèrent mal. Le tester sur le
parc réel avant de l’activer partout.

## 9. Lire les compteurs

```
WLC# show ap summary
AP Name    Slots  AP Model     Ethernet MAC     Location
AP-01      2      9130AXI      00a1.b2c3.d4e5  Etage1
AP-02      2      9130AXI      00a1.b2c3.d4e6  Etage1

WLC# show client summary
MAC Address        AP Name   Status   Protocol  SSID
00aa.bbcc.ddee     AP-01     Run      11ax-5    CORPORATE
```

```
Status Run          client associé et authentifié
Status Excluded     refusé (policy, RADIUS, MAC filter)
Protocol 11ax-5     Wi-Fi 6 en 5 GHz
```

Un client `Excluded` n’est pas un problème radio : il a été refusé. Chercher la politique, pas la
couverture.

## 9 bis. Surveillance continue

La validation du jour de livraison ne vaut que pour ce jour. Un WLAN se surveille.

```
Indicateurs à suivre
  nombre de clients par AP
  RSSI et SNR moyens
  taux de retransmission
  canaux en co-canal
  AP hors ligne
  échecs d’association et d’authentification
  temps d’itinérance
```

```
Alertes utiles
  AP injoignable depuis 5 minutes
  plus de 80 clients actifs sur un AP
  retransmissions au-delà de 20 %
  échecs 802.1X en hausse
```

Une alerte sans propriétaire ne sert à rien. Chaque alerte doit avoir une action associée et un
destinataire. Un tableau de bord que personne ne regarde ne remplace pas une revue mensuelle.

Les mises à jour du contrôleur et des AP changent le comportement radio : un plan de canaux validé
peut devenir mauvais après une mise à jour qui modifie l’auto-RF. Revalider après chaque changement
majeur.

## 10. Exemple chiffré : pool DHCP épuisé

Un SSID invité, pool `192.168.50.0/24`, 254 adresses utiles. Bail de 24 h. 600 visiteurs par jour.

```
Adresses nécessaires ≈ 600 par jour
Adresses disponibles 254
Déficit ≈ 346
```

Avec un bail de 2 h et un roulement régulier, 254 adresses servent environ 3 000 passages par jour.
La solution n’est pas d’agrandir le pool au hasard, mais d’aligner le bail sur la durée réelle de
présence.

```
Bail 24 h   254 adresses pour 254 visiteurs simultanés max
Bail 2 h    254 adresses pour un roulement rapide
```

## 11. Erreurs fréquentes

1. **« Le Wi-Fi est en cause dès qu’un client n’a pas Internet. »** Non : associer, obtenir une IP,
   router et résoudre sont quatre étapes distinctes.
2. **« Un signal fort garantit un bon débit. »** Non : le SNR et les retransmissions comptent. Un
   signal fort proche d’un brouilleur donne un mauvais débit.
3. **« Activer 802.11r partout est sans risque. »** Non : certains clients le gèrent mal. Tester le
   parc réel.
4. **« Le pool DHCP est secondaire. »** Non : un pool épuisé ressemble à une panne Wi-Fi.
5. **« Un survey prédictif suffit. »** Non : les murs, le métal et les interférences ne sont pas dans
   le logiciel. Valider sur site.

## 12. Résumé

- Déploiement : besoin, RF, réseau, matériel, validation, surveillance.
- PoE : vérifier le budget total, pas seulement le port.
- 2,4 GHz en 20 MHz, 5 GHz en 40 ou 80 MHz selon le spectre.
- Désactiver les débits 11b quand le parc le permet.
- Un SSID par usage, un VLAN, un pool DHCP dimensionné au roulement.
- Diagnostic par étapes : SSID, association, sécurité, DHCP, routage, DNS, application.
- RSSI -67 dBm, SNR 25 dB, retransmissions sous 20 %.
- Itinérance : puissance basse, 802.11k/v/r, même VLAN.
- Un client `Excluded` est refusé, pas mal couvert.

## 13. Vérifie ta compréhension

**1.** Un client voit le SSID, s’associe, mais reste à `0.0.0.0`. Quelle est la cause la plus
probable ?

**2.** Pourquoi un RSSI de -55 dBm avec un SNR de 15 dB donne-t-il un mauvais débit ?

**3.** Un SSID invité tombe en panne chaque après-midi. Quelle vérification fait-on en premier ?

### Réponses

**1.** Le **DHCP** : VLAN incorrect, trunk sans le VLAN, relais absent, pool épuisé ou ACL bloquant
UDP 67/68. L’association et la sécurité ont réussi.

**2.** Parce que le **bruit** est élevé : un signal fort proche d’une source d’interférence donne un
SNR faible, donc des retransmissions et un débit réduit.

**3.** Le **pool DHCP** et la durée du bail. Un pool de 254 adresses avec un bail de 24 h s’épuise
avec les visiteurs de la journée.
