# Wi-Fi 6, densité et plan radio

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer ce qu’apportent OFDMA, BSS Coloring, TWT et MU-MIMO ;
- distinguer Wi-Fi 6, 6E et 7 sur les points utiles ;
- calculer une densité d’AP à partir du nombre de clients ;
- construire un plan de canaux et de puissance ;
- expliquer le co-canal et le choix de puissance ;
- décrire la QoS WMM et le traitement de la voix ;
- expliquer le rôle d’un site survey ;
- diagnostiquer une salle saturée malgré un bon signal.

## Prérequis

« Fondamentaux du Wi-Fi 802.11 », « Architecture WLAN : autonome, contrôleur et CAPWAP ».

---

## 1. Le problème que Wi-Fi 6 résout

Wi-Fi 5 (802.11ac) augmente le débit d’un client seul. En salle de réunion, cinquante clients se
partagent le canal et le débit s’effondre. Wi-Fi 6 (802.11ax) attaque ce problème d’**efficacité**,
pas de débit maximal.

```
Wi-Fi 5   plus de débit par client
Wi-Fi 6   plus de clients servis en même temps
```

```
OFDMA          découpe le canal en sous-porteuses attribuées à plusieurs clients
MU-MIMO        plusieurs flux vers plusieurs clients simultanément
BSS Coloring    marque les trames par BSS pour réduire les collisions entre AP
TWT            réveil programmé des objets connectés
1024-QAM       modulation plus dense, débit accru à signal élevé
```

## 2. OFDMA

En Wi-Fi 5, un client occupe tout le canal pendant son tour. Même une petite trame de télémétrie
bloque le canal entier.

```
Wi-Fi 5   un client → tout le canal → temps d’antenne entier
Wi-Fi 6   un client → quelques sous-porteuses → les autres utilisent le reste
```

```
RU (Resource Unit)   groupe de sous-porteuses attribué à un client
Un symbole OFDMA peut servir plusieurs RU en parallèle
```

OFDMA est surtout utile en **liaison montante** (*uplink*), là où les petits paquets se multiplient :
accusés, requêtes, objets connectés. Le gain se voit en densité, pas sur un test de débit isolé.

## 3. BSS Coloring

Deux AP sur le même canal s’entendent. Une trame de l’AP voisin est traitée comme une collision, même
si le client est loin et le signal faible.

**BSS Coloring** ajoute un identifiant de couleur dans l’en-tête. Un client qui entend une trame
d’une autre couleur peut l’ignorer plus tôt.

```
Même couleur   collision probable, on attend
Couleur différente   trame d’un autre BSS, on peut émettre
```

Le gain est réel en intérieur dense, où les AP se recouvrent. Il ne remplace pas un bon plan de
canaux : deux AP sur le même canal restent en co-canal.

## 4. TWT

**TWT** (*Target Wake Time*) permet à un objet connecté de convenir d’une fenêtre de réveil avec
l’AP.

```
Sans TWT   la radio écoute en permanence, la batterie se vide
Avec TWT   la radio dort, se réveille à l’heure convenue
```

C’est décisif pour les capteurs, les serrures, les traceurs. Sur un parc de 500 objets, la durée de
vie des piles passe de mois à années.

## 5. Wi-Fi 6E et Wi-Fi 7

```
Wi-Fi 6    2,4 / 5 GHz, 802.11ax
Wi-Fi 6E   2,4 / 5 / 6 GHz, spectre 6 GHz en plus
Wi-Fi 7    802.11be, canaux 320 MHz, MLO, 4096-QAM
```

Le **6 GHz** apporte un spectre large et peu encombré. Il ne traverse pas bien les murs : il sert aux
salles denses, pas à la couverture d’un bâtiment entier.

**MLO** (*Multi-Link Operation*) du Wi-Fi 7 permet à un client d’utiliser plusieurs liens en
parallèle, sur plusieurs bandes. Le gain est en latence et en robustesse, pas seulement en débit.

```
6 GHz   beaucoup de canaux, portée courte, idéal en salle
5 GHz   compromis couverture / débit
2,4 GHz couverture, débit faible, objets connectés
```

Un déploiement 6E sans clients 6E n’apporte rien. Vérifier le parc réel avant de dimensionner.

## 6. Calculer la densité

La couverture ne se dimensionne pas au nombre d’AP par mètre carré, mais au nombre de clients.

```
Utilisateurs      120 dans une salle
Débit visé        10 Mb/s utiles par utilisateur
Débit utile/AP    250 Mb/s (réaliste, pas théorique)
AP nécessaires    120 × 10 / 250 ≈ 4,8 → 5 AP
```

```
Règle pratique   30 à 50 clients actifs par AP
Salle de réunion 1 AP par 50 places, plus un AP de secours
Open space       1 AP pour 150 à 250 m² selon les murs
```

Un AP qui annonce 1,7 Gb/s ne sert pas 1,7 Gb/s. Le débit utile est partagé, réduit par les
retransmissions, les clients lents et la signalisation. Compter 25 à 40 % du débit théorique est
réaliste.

## 7. Plan de canaux et de puissance

```
2,4 GHz   canaux 1, 6, 11 uniquement
5 GHz     canaux non chevauchants de 20 ou 40 MHz
6 GHz     canaux larges possibles, portée courte
```

```
Puissance   assez pour couvrir, pas assez pour déborder
            5 GHz : puissance plus basse, plus d’AP
            2,4 GHz : puissance basse, la bande est un secours
```

Un AP trop puissant crée deux problèmes : il déborde sur la zone du voisin (co-canal) et le client
reste accroché trop longtemps (sticky client). La bonne puissance est celle qui couvre la zone avec
un chevauchement de 15 à 20 % seulement.

```
Couverture correcte    -67 dBm pour la voix
                       -72 dBm pour les données
Bruit                  inférieur à -90 dBm
SNR                    supérieur à 25 dB
```

Le RSSI seul ne suffit pas : un signal fort avec un SNR faible donne un mauvais débit. Le SNR est le
rapport entre le signal et le bruit de fond.

## 8. QoS et voix

Le Wi-Fi dispose d’une QoS native avec 802.11e et ses quatre catégories EDCA. **WMM** en est la
certification Wi-Fi Alliance.

```
Voix (AC_VO)        priorité la plus haute, petits paquets réguliers
Vidéo (AC_VI)       haute, débit soutenu
Best effort (AC_BE) trafic courant
Background (AC_BK)  sauvegardes, mises à jour
```

```
802.11e   base de la QoS Wi-Fi
WMM       profil Wi-Fi Alliance
DSCP      marquage de couche 3, traduit vers WMM
```

La voix exige : moins de 150 ms de latence, moins de 1 % de perte, une gigue faible. Un AP saturé
par des téléchargements dégrade la voix même si le signal est bon. La QoS priorise, elle n’augmente
pas la capacité.

```
Recommandations voix
  un SSID dédié, VLAN dédié
  WMM activé
  limite de clients par AP
  roaming assisté (802.11k/v/r)
  pas de 2,4 GHz pour la voix
```

## 8 bis. Interférences non Wi-Fi

Le spectre 2,4 GHz est partagé avec des appareils qui ignorent 802.11.

```
Four à micro-ondes    2,4 GHz, émission large pendant le fonctionnement
Caméra analogique     2,4 GHz, porteuse continue
Téléphone DECT         1,9 GHz, hors bande Wi-Fi mais proche
Bluetooth             2,4 GHz, sauts de fréquence
Capteur sans fil      2,4 GHz, trames courtes et régulières
```

Un micro-ondes qui fuit dégrade un canal entier pendant ses minutes d’usage. Un analyseur spectral
le voit comme une énergie large, pas comme un réseau Wi-Fi. Un scanner Wi-Fi classique ne le détecte
pas : il ne voit que les beacons.

```
Interférence Wi-Fi       autre SSID, co-canal, canal adjacent
Interférence non Wi-Fi   micro-ondes, caméra, brouilleur
```

Le diagnostic diffère : pour le co-canal, on change de canal ou on baisse la puissance ; pour un
brouilleur, on déplace l’AP ou on supprime la source. Confondre les deux fait tourner en rond. Un
spectrogramme montre l’occupation dans le temps : une bande pleine et continue n’est pas un réseau
Wi-Fi, c’est une source qui émet sans respecter CSMA/CA.

## 9. Site survey

Un **site survey** vérifie la couverture et les interférences sur place.

```
Survey passif    on écoute le spectre existant (interférences, canaux voisins)
Survey actif     on mesure le signal et le débit avec un client
Survey prédictif logiciel de simulation sur plan de bâtiment
```

```
Points de mesure   tous les 5 à 10 m
Hauteur            celle du client réel, pas du plafond
Heures             plusieurs moments de la journée
```

Un plan sur papier ne voit ni les murs porteurs, ni les baies vitrées, ni le four à micro-ondes de
la cuisine. Le survey prédictif donne une intention, le survey sur site donne la vérité.

## 10. Exemple chiffré : effet d’un client lent

Un AP sert 20 clients. 19 sont en Wi-Fi 6 à 600 Mb/s effectifs, 1 est en Wi-Fi 4 à 54 Mb/s.

```
Temps d’antenne du client lent ≈ 54 / (54 + 19 × 600) ≈ 0,5 %
```

Le calcul paraît rassurant, mais le client lent émet de petites trames et occupe le canal plus
longtemps que son débit ne le suggère. En pratique, un seul client à faible modulation peut coûter
10 à 20 % du temps d’antenne.

```
Solution   désactiver les anciens débits (11b) si le parc le permet
           séparer les objets connectés sur un SSID dédié
           limiter le nombre de clients par AP
```

## 11. Erreurs fréquentes

1. **« Wi-Fi 6 double le débit. »** Non : il améliore l’efficacité en densité. Un client seul gagne
   peu.
2. **« Plus de puissance améliore la couverture. »** Non : elle crée du co-canal et bloque
   l’itinérance. La puissance se règle avec la densité.
3. **« Le 6 GHz remplace le 5 GHz. »** Non : sa portée est courte. Il complète en zone dense.
4. **« Le RSSI suffit pour valider. »** Non : le SNR et le taux de retransmission comptent autant.
5. **« La QoS augmente la capacité. »** Non : elle priorise. Si le canal est saturé, la voix souffre
   quand même.

## 12. Résumé

- Wi-Fi 6 vise l’efficacité en densité : OFDMA, MU-MIMO, BSS Coloring, TWT.
- Wi-Fi 6E ajoute le 6 GHz, courte portée, idéal en salle dense.
- Wi-Fi 7 ajoute MLO et des canaux plus larges.
- Densité : 30 à 50 clients actifs par AP, débit utile 25 à 40 % du théorique.
- 2,4 GHz : 1, 6, 11. Puissance basse, chevauchement 15 à 20 %.
- SNR > 25 dB, bruit < -90 dBm.
- WMM : quatre catégories, la voix en priorité haute.
- Un site survey valide la réalité, pas le plan théorique.

## 13. Vérifie ta compréhension

**1.** Quel mécanisme Wi-Fi 6 améliore le plus les petits paquets de nombreux clients ?

**2.** Une salle de 120 utilisateurs à 10 Mb/s utiles chacun : combien d’AP à 250 Mb/s utiles ?

**3.** Pourquoi un AP très puissant dégrade-t-il l’itinérance ?

### Réponses

**1.** **OFDMA** : il découpe le canal en sous-porteuses attribuées à plusieurs clients dans le même
symbole. C’est l’uplink qui en profite le plus.

**2.** 120 × 10 / 250 = 4,8, soit **5 AP** au minimum, avec une marge pour la redondance.

**3.** Parce que le client reste accroché à l’AP lointain dont le signal reste fort, au lieu de passer
à l’AP voisin. Le chevauchement excessif bloque l’itinérance et crée du co-canal.
