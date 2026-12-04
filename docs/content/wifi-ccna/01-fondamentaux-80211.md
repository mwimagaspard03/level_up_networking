# Fondamentaux du Wi-Fi 802.11

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi le Wi-Fi est un média partagé et half-duplex ;
- choisir des canaux non chevauchants en 2,4 GHz, 5 GHz et 6 GHz ;
- relier largeur de canal, modulation et débit réel ;
- situer les standards 802.11a/b/g/n/ac/ax ;
- expliquer CSMA/CA et le rôle de l’ACK ;
- distinguer SSID, BSSID, BSS et ESS ;
- décrire les étapes d’association d’un client ;
- expliquer comment un client choisit son point d’accès en itinérance.

## Prérequis

« VLAN et segmentation logique », « Sécurité Wi-Fi et défense en profondeur ». Savoir ce qu’est un
domaine de diffusion.

---

## 1. Un média partagé et half-duplex

Sur un câble, chaque port a son propre lien. En Wi-Fi, toutes les stations d’un canal se partagent
le même espace radio.

```
Une seule station émet à la fois sur un canal
Les autres attendent
Le débit est partagé entre tous les clients actifs
```

Trois conséquences :

- le débit annoncé est un maximum théorique, jamais atteint par un client seul ;
- deux clients qui téléchargent en même temps se partagent le temps d’antenne (*airtime*) ;
- une station lente ou éloignée occupe le canal plus longtemps et pénalise les autres.

Le Wi-Fi est **half-duplex** : une radio ne peut pas émettre et recevoir en même temps sur le même
canal. Les équipements récents ajoutent parfois plusieurs radios, mais le principe reste.

## 2. Bandes et canaux

```
2,4 GHz   2400–2483,5 MHz    portée plus grande, plus d’interférences
5 GHz     5150–5850 MHz      plus de canaux, moins d’interférences
6 GHz     5925–7125 MHz     Wi-Fi 6E, spectre large, peu encombré
```

En 2,4 GHz, les canaux se chevauchent. Seuls **1, 6 et 11** ne se recouvrent pas (en Amérique du
Nord). En Europe, on dispose de 13 canaux, mais le plan à trois canaux reste la base.

```
2,4 GHz : 1   6   11
5 GHz   : 36 40 44 48 | 52 56 60 64 | 100 … 144 | 149 153 157 161 165
6 GHz   : nombreux canaux de 20 MHz, selon la région
```

En 5 GHz, les canaux 52 à 64 et 100 à 144 sont **DFS** (*Dynamic Frequency Selection*) : ils sont
partagés avec les radars météo et aériens. Un AP doit détecter un radar et changer de canal, ce qui
provoque une coupure temporaire.

```
UNII-1    36–48      intérieur, sans DFS
UNII-2    52–64      DFS
UNII-2e   100–144    DFS
UNII-3    149–165    intérieur/extérieur selon la régulation
```

## 3. Largeur de canal

Un canal peut être élargi pour augmenter le débit :

```
20 MHz    base, le plus robuste
40 MHz    deux canaux de 20 MHz
80 MHz    quatre canaux
160 MHz   huit canaux (Wi-Fi 6)
```

```
Débit théorique ≈ largeur × bits par symbole × nombre de flux
```

Élargir un canal double le débit maximal mais consomme deux fois plus de spectre. En 2,4 GHz, un
canal 40 MHz occupe presque toute la bande : à éviter. En 5 GHz, le 80 MHz est courant en entreprise,
le 160 MHz rare à cause du manque de canaux libres.

```
2,4 GHz   20 MHz uniquement en pratique
5 GHz     20 ou 40 MHz en densité, 80 MHz si le spectre le permet
6 GHz     80 ou 160 MHz possible grâce au spectre disponible
```

## 4. Les standards

```
802.11a    5 GHz, 54 Mb/s
802.11b    2,4 GHz, 11 Mb/s
802.11g    2,4 GHz, 54 Mb/s
802.11n    Wi-Fi 4, 2,4 et 5 GHz, MIMO, 40 MHz
802.11ac   Wi-Fi 5, 5 GHz, MU-MIMO, 80/160 MHz
802.11ax   Wi-Fi 6 / 6E, OFDMA, 2,4/5/6 GHz
802.11be   Wi-Fi 7, canaux très larges, MLO
```

```
MIMO       plusieurs antennes en émission et réception
MU-MIMO    plusieurs clients servis simultanément
OFDMA      sous-porteuses attribuées à plusieurs clients dans le même symbole
```

Un client Wi-Fi 4 sur un AP Wi-Fi 6 fonctionne, mais sans les gains d’OFDMA. Le débit dépend toujours
du maillon le plus faible : la radio du client.

## 5. CSMA/CA

Le Wi-Fi n’écoute pas pendant qu’il émet. Il utilise **CSMA/CA** (*Carrier Sense Multiple Access
with Collision Avoidance*).

```
1. La station écoute le canal
2. Si le canal est libre pendant un temps donné, elle émet
3. Si le canal est occupé, elle attend un délai aléatoire (backoff)
4. Le récepteur renvoie un ACK
5. Sans ACK, la station considère une collision et réessaie
```

```
DIFS    délai avant émission
SIFS    délai court avant un ACK
backoff  temps aléatoire pour éviter les collisions simultanées
```

L’ACK est obligatoire : sans lui, la trame est considérée perdue. C’est pourquoi une mauvaise
couverture augmente les retransmissions et réduit le débit de tout le canal.

**RTS/CTS** est optionnel : il réserve le canal pour une trame longue. Il aide en cas de nœud caché,
mais ajoute du trafic.

## 6. SSID, BSSID, BSS et ESS

```
SSID    nom du réseau, jusqu’à 32 caractères
BSSID   adresse MAC de la radio de l’AP
BSS     un AP et ses clients (Basic Service Set)
ESS     plusieurs AP avec le même SSID (Extended Service Set)
```

```
SSID   "ENTREPRISE"
BSSID  00:a1:b2:c3:d4:e5
BSS    cet AP + ses clients
ESS    les 12 AP du site qui diffusent le même SSID
```

Deux AP avec le même SSID mais des BSSID différents forment un ESS. Le client peut passer de l’un à
l’autre sans changer de réseau IP, à condition que le VLAN et la sécurité soient identiques.

Un SSID peut être diffusé ou masqué. Le masquage ne protège pas : le nom apparaît dans les trames
d’association.

## 7. Association d’un client

```
1. Scan           le client écoute les beacons ou envoie des probe requests
2. Authentification 802.11 ouverte (le plus courant)
3. Association    le client demande à rejoindre le BSS
4. 802.1X puis sécurité  EAP après association, handshake WPA2/WPA3
5. DHCP           le client obtient une adresse IP
6. Résolution     DNS, puis accès aux services
```

```
Beacon        envoyé périodiquement par l’AP, contient SSID et capacités
Probe request  le client demande « qui est là ? »
Probe response l’AP répond avec ses paramètres
```

Un client qui voit un SSID mais ne s’associe pas peut échouer à l’étape 2 (sécurité) ou 3
(capacités). Un client associé sans adresse IP échoue à l’étape 5 (DHCP).

## 8. Itinérance

C’est le **client** qui décide de changer d’AP, pas l’infrastructure. Il compare la puissance et la
qualité du signal.

```
1. Le signal de l’AP actuel baisse
2. Le client scanne les canaux
3. Il choisit un AP avec un meilleur signal et les mêmes paramètres
4. Il se réassocie, refait le handshake de sécurité
5. Il garde son adresse IP si le VLAN est le même
```

```
Problème classique : le client reste collé à un AP lointain
Cause : seuil de roaming trop bas côté client, puissance d’AP trop élevée
```

Trois extensions aident :

```
802.11k   l’AP fournit la liste des voisins
802.11v   l’AP peut suggérer un meilleur AP
802.11r   réassociation rapide, sans refaire tout le handshake
```

Sans 802.11r, une itinérance avec 802.1X peut prendre une seconde et couper la voix. Avec, la
coupure descend sous 50 ms sur les équipements compatibles.

## 9. Exemple chiffré : temps d’antenne

Un AP Wi-Fi 5 diffuse à 867 Mb/s en 80 MHz avec un client 2 flux. Un deuxième client Wi-Fi 4 se
connecte à 144 Mb/s.

```
Si le client rapide occupe 50 % du temps d’antenne : 433 Mb/s utiles
Si le client lent occupe 50 % : 72 Mb/s utiles
Total ≈ 505 Mb/s, pas 1 011 Mb/s
```

Le temps d’antenne est partagé, pas le débit. Un seul client ancien peut diviser la performance
ressentie. C’est pourquoi la densité et le mélange de clients comptent plus que le débit annoncé de
l’AP.

## 10. Erreurs fréquentes

1. **« Plus de puissance = meilleur Wi-Fi. »** Non : un AP trop puissant empêche l’itinérance et
   crée du co-canal. La puissance se règle avec la densité.
2. **« Le débit annoncé est le débit utilisateur. »** Non : c’est un maximum théorique, partagé et
   réduit par les retransmissions.
3. **« 40 MHz en 2,4 GHz améliore les performances. »** Non : il chevauche presque toute la bande et
   crée des interférences. On reste en 20 MHz.
4. **« Un SSID caché est plus sûr. »** Non : il complique la connexion et n’empêche pas la découverte.
5. **« Le client se connecte toujours au meilleur AP. »** Non : c’est lui qui décide, avec ses
   propres seuils. L’infrastructure peut seulement l’aider (802.11k/v/r).

## 11. Antennes et propagation

Un AP d’intérieur utilise généralement des antennes **omnidirectionnelles** : le signal se diffuse
autour de l’AP. Une antenne **directionnelle** concentre l’énergie dans un cône et allonge la portée
dans cette direction.

```
Omnidirectionnelle   couverture circulaire, plafond de salle
Directionnelle       couverture en cône, couloir, entrepôt, pont
```

```
2,4 GHz   traverse mieux les murs, portée plus grande
5 GHz     plus atténué par les murs, portée plus courte
6 GHz     très atténué, usage en salle
```

Le métal, le béton armé et les vitres teintées atténuent fortement le signal. Un mur porteur peut
coûter 10 à 20 dB, ce qui divise la portée par deux ou plus. C’est pourquoi un plan théorique sans
mesure se trompe souvent d’un facteur important.

La **puissance isotrope rayonnée équivalente** (EIRP) combine la puissance d’émission et le gain
d’antenne. Deux AP avec la même EIRP mais des antennes différentes n’ont pas la même couverture.
Augmenter la puissance ne remplace pas un bon emplacement : un AP au plafond, dégagé, couvre mieux
qu’un AP derrière une cloison métallique.

## 12. Résumé

- Le Wi-Fi est un média partagé, half-duplex, avec ACK obligatoire.
- 2,4 GHz : canaux 1, 6, 11. 5 GHz : plus de canaux, certains DFS.
- Largeur 20/40/80/160 MHz : débit contre spectre.
- 802.11n = Wi-Fi 4, ac = Wi-Fi 5, ax = Wi-Fi 6/6E.
- CSMA/CA écoute, attend, émet, attend l’ACK.
- SSID = nom, BSSID = MAC de la radio, ESS = plusieurs AP.
- Association : scan, auth, association, sécurité, DHCP.
- L’itinérance est décidée par le client ; 802.11k/v/r l’aide.

## 13. Vérifie ta compréhension

**1.** Quels trois canaux 2,4 GHz ne se chevauchent pas ?

**2.** Un client est associé mais n’a pas d’adresse IP. Quelle étape a échoué ?

**3.** Pourquoi un client Wi-Fi 4 peut-il dégrader un AP Wi-Fi 6 ?

### Réponses

**1.** **1, 6 et 11**. Ils sont espacés de 5 canaux, soit 25 MHz, ce qui évite le recouvrement des
canaux de 20 MHz.

**2.** L’étape **DHCP**. L’association et la sécurité ont réussi, mais le client n’a pas obtenu de
bail : vérifier le VLAN, le relais DHCP et le pool.

**3.** Parce que le temps d’antenne est partagé. Un client lent occupe le canal plus longtemps pour
transmettre la même quantité de données, au détriment des autres.
