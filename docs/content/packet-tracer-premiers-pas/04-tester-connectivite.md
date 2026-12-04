# Tester la connectivité

## Objectifs

À la fin de cette leçon, tu sais :

- utiliser `ping` et `traceroute` et interpréter leurs sorties ;
- lire une table ARP, une table MAC et une table de routage ;
- vérifier une interface avec `show interfaces` et repérer les erreurs ;
- suivre un PDU en mode simulation et nommer la couche qui échoue ;
- appliquer une méthode de dépannage ordonnée ;
- distinguer un problème local, un problème de routage et un problème applicatif ;
- documenter un diagnostic reproductible.

## Prérequis

« Construire un réseau simple » et « Configurer les adresses IP ». Le laboratoire à deux LAN et
un routeur sert de support.

---

## 1. La méthode avant les commandes

Un dépannage commence par une question : **qu’est-ce qui marche encore ?**

```
1. Reproduire    quel hôte, quelle destination, quel service ?
2. Localiser     même sous-réseau ou réseau distant ?
3. Isoler        couche 1, 2, 3, 4 ou 7 ?
4. Corriger      une seule cause à la fois
5. Vérifier      la même commande qu’au départ
6. Documenter    cause, correctif, preuve
```

Sans méthode, on change trois réglages à la fois et on ne sait plus lequel a corrigé le problème.

## 2. Ping : le test de base

`ping` envoie un écho ICMP et attend une réponse. Il teste la couche 3 et, indirectement, les
couches 1 et 2 en dessous.

```
C:\> ping 192.168.1.20

Pinging 192.168.1.20 with 32 bytes of data:
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
```

```
!!!!!              toutes les réponses reçues
.!!!!              première perte, souvent ARP, puis succès
.....              aucune réponse : destination muette ou filtrée
U.U.U              destination inaccessible, souvent aucune route
Destination host unreachable   un routeur répond qu’il ne sait pas joindre
Request timed out  aucun retour dans le délai
```

Le **TTL** renseigne sur le nombre de routeurs traversés : `128` au départ Windows, `64` au
départ Linux, diminué de 1 par routeur. Un TTL de 127 pour une destination distante indique un
seul routeur sur le chemin.

Ping depuis une source précise sur un routeur Cisco :

```
R1# ping 192.168.2.10 source 192.168.1.1
!!!!!
```

Cela vérifie le chemin **depuis cette interface**, pas depuis l’interface de sortie choisie par
défaut. Utile quand un routeur a plusieurs chemins.

Le ping accepte aussi la taille et le nombre de paquets :

```
R1# ping 192.168.2.10 repeat 100 size 1500 df-bit
```

`size 1500` envoie 1500 octets de charge utile ICMP, au-delà de la MTU d’un lien classique.
`df-bit` interdit la fragmentation : si un routeur doit fragmenter, il renvoie un message ICMP
« fragmentation needed ». Un petit ping qui passe et un grand ping qui échoue indiquent un problème
de MTU, pas de routage. `repeat 100` détecte une perte intermittente qu’un ping de cinq paquets
manque.

## 3. Traceroute : où le chemin s’arrête

`traceroute` envoie des paquets avec un TTL croissant. Chaque routeur qui voit le TTL tomber à
zéro renvoie un message ICMP « Time Exceeded ».

```
C:\> tracert 192.168.2.10

Détermination de l’itinéraire vers 192.168.2.10
  1     1 ms     1 ms     1 ms  192.168.1.1
  2     1 ms     1 ms     1 ms  192.168.2.10
```

```
C:\> tracert 203.0.113.10
  1     1 ms     1 ms     1 ms  192.168.1.1
  2     *        *        *     Délai d’attente de la demande dépassé.
  3    12 ms    11 ms    12 ms  203.0.113.10
```

Les `*` ne signifient pas toujours une panne : certains routeurs bloquent l’ICMP ou répondent
avec une priorité basse. Si la destination finale répond, le chemin est fonctionnel.

Sur Cisco :

```
R1# traceroute 192.168.2.10
Type escape sequence to abort.
Tracing the route to 192.168.2.10
  1 192.168.2.10 0 msec 0 msec 0 msec
```

## 4. ARP et table MAC

**ARP** associe une adresse IP à une adresse MAC dans le LAN.

```
C:\> arp -a

Interface : 192.168.1.10
  192.168.1.1          00-1a-2b-3c-4d-5e     dynamique
  192.168.1.20         00-1a-2b-3c-4d-6f     dynamique
```

Une entrée absente pour la passerelle explique un ping qui échoue : la trame n’a pas de
destination MAC.

Sur un switch, la table MAC indique sur quel port se trouve chaque adresse :

```
SW1# show mac address-table
          Mac Address Table
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
   1    0011.2233.4455    DYNAMIC     Fa0/1
   1    00aa.bbcc.ddee    DYNAMIC     Fa0/2
   1    0055.6677.8899    DYNAMIC     Gi0/1
```

Si l’adresse d’un hôte apparaît sur le mauvais port, un câble est mal branché ou une boucle
existe. La table MAC ne traverse pas les routeurs : elle est locale au switch.

## 5. Table de routage

```
R1# show ip route
Codes: C - connected, S - static, O - OSPF, D - EIGRP

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
C    192.168.2.0/24 is directly connected, GigabitEthernet0/1
S    10.0.0.0/8 [1/0] via 192.168.1.254
```

```
C   réseau directement connecté
S   route statique
O   apprise par OSPF
D   apprise par EIGRP
```

Une destination absente de la table est jetée. Le routeur ne « devine » pas : sans route, pas de
paquet. C’est la première chose à vérifier quand un ping traverse un routeur mais échoue plus
loin.

## 6. Interfaces et erreurs

```
R1# show interfaces GigabitEthernet0/0
GigabitEthernet0/0 is up, line protocol is up
  Hardware is iGbE, address is 0001.6455.1111
  Internet address is 192.168.1.1/24
  MTU 1500 bytes, BW 1000000 Kbit/sec
  Full-duplex, 1000Mb/s
  5 minute input rate 0 bits/sec, 0 packets/sec
  1234 packets input, 0 input errors, 0 CRC, 0 frame, 0 overrun
  987 packets output, 0 output errors, 0 collisions
```

```
input errors     erreurs de trame, câble ou duplex
CRC              trame corrompue, souvent câble ou interférence
collisions       half-duplex ou duplex mal négocié
overrun          tampon saturé, rafale de trafic
```

Un compteur d’erreurs qui augmente est plus parlant qu’une valeur absolue. Relève-le deux fois à
quelques minutes d’intervalle :

```
R1# show interfaces counters errors
Port        Align-Err    FCS-Err   Xmit-Err    Rcv-Err
Gi0/0               0          0          0          0
```

Un **duplex mismatch** (un côté full, l’autre half) provoque des collisions et des performances
effondrées. En pratique, on laisse les deux côtés en `auto` ou on force les deux côtés à la même
valeur.

## 7. Voisins et topologie

```
SW1# show cdp neighbors
Capability Codes: R - Router, S - Switch, H - Host
Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
R1               Gi0/1             150            R      2911      Gi0/0
PC2              Fa0/2             120            H      PC        Eth0
```

```
SW1# show cdp neighbors detail
Device ID: R1
Entry address(es): 192.168.1.1
Platform: Cisco 2911
Interface: GigabitEthernet0/1, Port ID (outgoing port): GigabitEthernet0/0
```

CDP est propriétaire Cisco ; LLDP est l’équivalent standard. `show lldp neighbors` fonctionne si
LLDP est activé. Ces commandes donnent la cartographie réelle du câblage, souvent différente du
schéma théorique.

## 8. Simulation : voir la couche qui échoue

En mode simulation, un PDU bloqué se voit à l’étape où il s’arrête.

```
PC1 → SW1 → R1 → SW2 → PC2
```

Si le PDU s’arrête à R1, ouvre l’inspecteur :

```
At Device: R1
  In Layers:  Ethernet → IPv4
  Out Layers: (aucune)
```

Cause probable : pas de route vers `192.168.2.0/24`, interface de sortie down, ou adresse de
destination introuvable. L’inspecteur évite des heures de supposition.

Filtre les protocoles affichés (ARP, ICMP, TCP) pour ne pas noyer la liste. Un échange réussi
montre le PDU à chaque équipement, avec les en-têtes réécrits à chaque saut.

## 9. Scénario de dépannage complet

**Symptôme.** PC1 `192.168.1.10/24` ne joint pas PC3 `192.168.2.10/24`. Le lien PC1-SW1 est
vert.

```
Étape 1 — PC1 joint-il sa passerelle ?
C:\> ping 192.168.1.1
Si non → câble, VLAN, adresse ou interface du routeur.
Si oui → passer à l’étape 2.

Étape 2 — R1 connaît-il le réseau de PC3 ?
R1# show ip route
Chercher 192.168.2.0/24. Absent → configurer l’interface G0/1.
Présent → passer à l’étape 3.

Étape 3 — PC3 joint-il sa passerelle ?
Depuis PC3 : ping 192.168.2.1
Si non → problème local côté PC3 (adresse, masque, câble).

Étape 4 — Le retour est-il possible ?
R1# ping 192.168.2.10 source 192.168.1.1
Si oui, le routage fonctionne dans les deux sens.
Si non, vérifier le masque de PC3 et sa passerelle.

Étape 5 — Un filtrage ?
Vérifier les ACL sur R1, le pare-feu de PC3, et que le ping n’est pas bloqué.
```

Chaque étape élimine une couche. On ne passe pas à la suivante tant que la précédente n’est pas
prouvée.

## 10. Exemple chiffré : compter les sauts

PC1 `192.168.1.10` envoie un ping vers `192.168.2.10`. Le TTL initial est 128.

```
PC1 → R1 : TTL 128, R1 décrémente à 127
R1 → PC3 : TTL 127
PC3 répond avec TTL 128 (sa propre pile)
PC1 reçoit la réponse avec TTL 127
```

Le TTL de la **réponse** ne renseigne pas sur le chemin aller. Pour connaître le nombre de sauts,
on lit le TTL du paquet reçu à la destination, ou on utilise `traceroute`.

Avec trois routeurs sur le chemin, un ping depuis Windows afficherait `TTL=125` à l’arrivée :
`128 − 3`.

## 11. Erreurs fréquentes

1. **« Un ping qui échoue signifie que le réseau est coupé. »** Non : un pare-feu peut bloquer
   ICMP alors que le service HTTP fonctionne. Teste le port, pas seulement le ping.
2. **« Les `*` de traceroute sont des pannes. »** Souvent, un routeur ne répond pas à l’ICMP. Si
   la destination finale répond, le chemin est bon.
3. **« La table MAC donne le chemin complet. »** Non : elle est locale à un switch et ne traverse
   pas les routeurs.
4. **« Changer le câble suffit. »** Un câble ne corrige ni un masque faux ni une passerelle
   absente. La couche 1 se vérifie en premier, pas en dernier.
5. **« `show running-config` montre ce qui sera rechargé. »** Non : c’est `show startup-config`.
   La running-config est perdue au redémarrage sans `write memory`.

## 12. Résumé

- Méthode : reproduire, localiser, isoler, corriger, vérifier, documenter.
- `ping` teste la couche 3 ; le TTL indique le nombre de routeurs.
- `traceroute` révèle le saut où le chemin s’arrête.
- `arp -a` et `show mac address-table` relient IP, MAC et port.
- `show ip route` prouve qu’une destination est connue.
- Les compteurs d’erreurs d’interface se lisent en évolution.
- CDP/LLDP donnent la topologie réelle.
- En simulation, l’inspecteur montre la couche qui bloque.

## 13. Vérifie ta compréhension

**1.** Un ping depuis PC1 vers `192.168.2.10` affiche `TTL=126`. Combien de routeurs le paquet
a-t-il traversés ?

**2.** PC1 joint `192.168.1.1` mais pas `192.168.2.10`. Où cherches-tu en premier ?

**3.** `tracert` affiche `* * *` au saut 2, puis une réponse au saut 3. Le réseau est-il coupé ?

### Réponses

**1.** `128 − 126 = 2` routeurs, en supposant un TTL initial de 128.

**2.** Sur R1 : `show ip route` doit contenir `192.168.2.0/24`. Si la route manque, l’interface
`G0/1` est down ou mal adressée. Vérifier aussi la passerelle de PC3.

**3.** Non. Le routeur du saut 2 ne répond probablement pas à l’ICMP. Le saut 3 répond : le
chemin est fonctionnel.
