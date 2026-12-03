# TCP/IP et l’encapsulation

## Objectifs

À la fin de cette leçon, tu sais :

- décrire les quatre couches TCP/IP et ce que chacune garantit ;
- lire les champs essentiels d’un en-tête IPv4 ;
- expliquer l’ouverture et la fermeture d’une connexion TCP ;
- choisir TCP ou UDP selon le besoin, avec un exemple réel ;
- identifier un service par son port et expliquer ce qu’est un socket ;
- expliquer la fragmentation et calculer les fragments d’un paquet trop grand ;
- diagnostiquer un problème de transport avec `netstat`, `ping` et `tracert`.

## Prérequis

« Le modèle OSI en 7 couches ». Les notions de MAC, IP, segment et trame doivent être acquises.

---

## 1. Les quatre couches, et ce qu’elles garantissent

```
Couche TCP/IP     Ce qu’elle garantit                     Protocoles
Application       format et sens des données              HTTP, DNS, DHCP, SSH
Transport         livraison de processus à processus      TCP, UDP
Internet          acheminement de machine à machine       IPv4, IPv6, ICMP
Accès réseau      transport sur le support local          Ethernet, Wi-Fi, ARP
```

La règle de lecture est simple : **une couche ne garantit que ce qu’elle annonce**.

- IP garantit de *tenter* la livraison. Il ne garantit ni l’arrivée, ni l’ordre, ni l’unicité.
- TCP garantit un flux ordonné et sans perte, tant que la connexion vit.
- UDP ne garantit rien au-delà du meilleur effort d’IP.

Cette séparation est volontaire. Un flux vidéo préfère perdre une image que d’attendre une
retransmission de 500 ms.

## 2. IP : sans connexion, meilleur effort

IPv4 est un protocole **sans connexion** : chaque paquet est traité indépendamment, sans état
partagé entre le premier et le suivant. Deux paquets consécutifs peuvent emprunter deux chemins
différents et arriver dans le désordre.

Champs d’en-tête à connaître :

```
Version          4 bits   4 pour IPv4
IHL              4 bits   longueur de l’en-tête, en mots de 32 bits (5 = 20 octets)
DSCP / ECN       8 bits   priorité et signal de congestion
Longueur totale  16 bits   en-tête + données, en octets
Identification   16 bits   identifie tous les fragments d’un même datagramme
Flags            3 bits   dont DF (ne pas fragmenter) et MF (fragment suit)
Décalage         13 bits   position du fragment, en unités de 8 octets
TTL               8 bits   décrémenté de 1 à chaque routeur
Protocole         8 bits   6 = TCP, 17 = UDP, 1 = ICMP
Somme de contrôle 16 bits  vérifie l’en-tête seulement
Source           32 bits   adresse d’origine
Destination      32 bits   adresse finale
```

Deux conséquences pratiques :

- **Le TTL n’est pas un temps.** C’est un compteur de sauts, qui empêche une boucle de routage
  de tourner indéfiniment. 64 au départ, 255 maximum.
- **La somme de contrôle ne couvre que l’en-tête IP**, pas les données. Les données sont
  protégées plus haut (TCP) ou en bas (FCS Ethernet).

## 3. TCP : connexion, ordre, retransmission

TCP transforme un flux d’octets en segments numérotés et vérifie qu’ils arrivent.

### Ouverture en trois temps

```
Client                              Serveur
  │──── SYN, seq=x ─────────────────►│
  │◄─── SYN/ACK, seq=y ack=x+1 ──────│
  │──── ACK, ack=y+1 ────────────────►│
  │──── données ─────────────────────►│
```

Chaque côté annonce son numéro de séquence initial (ISN), puis confirme celui de l’autre. Après
ces trois messages, la connexion est **établie** : les deux côtés savent qu’ils peuvent émettre
et recevoir.

Coût : un aller-retour complet (1 RTT) avant le premier octet utile. Sur un lien à 40 ms de
RTT, chaque nouvelle connexion paie 40 ms, avant TLS et avant la requête.

### Numéros de séquence et acquittements

TCP numérote les **octets**, pas les segments. Un ACK de 5001 signifie « j’ai tout reçu jusqu’à
l’octet 5000 inclus ». Le récepteur peut accuser plusieurs segments d’un coup (*acknowledgment
cumulatif*).

Si un segment manque, le récepteur continue d’accuser le dernier octet contigu reçu : l’émetteur
détecte le trou et retransmet après expiration de son temporisateur, ou plus vite si trois
acquittements identiques arrivent (*fast retransmit*).

### Fenêtre et contrôle de flux

Le champ **fenêtre** annonce combien d’octets le récepteur est prêt à recevoir sans accusé. Il
protège la mémoire du récepteur, pas le réseau.

C’est ce champ qui limite le débit sur les liens longs :

```
débit maximal ≈ fenêtre / RTT
```

Un lien à 1 Gb/s avec 40 ms de RTT et une fenêtre de 64 Ko plafonne vers 13 Mb/s. L’option
*window scaling* multiplie la fenêtre annoncée et permet d’atteindre le débit du lien.

### Fermeture

```
Client                              Serveur
  │──── FIN ────────────────────────►│
  │◄─── ACK ─────────────────────────│
  │◄─── FIN ─────────────────────────│
  │──── ACK ─────────────────────────►│
```

Chaque sens se ferme séparément : c’est une fermeture en quatre temps. Un `RST` ferme
immédiatement, sans négociation, et signale souvent un port fermé ou une connexion rejetée.

## 4. UDP : le minimum

L’en-tête UDP tient en **8 octets** : port source, port destination, longueur, somme de contrôle.
Pas de séquence, pas d’accusé, pas de fenêtre, pas de connexion.

UDP convient quand la fraîcheur compte plus que la complétude :

- DNS : une question, une réponse, quelques centaines d’octets ;
- DHCP : le client n’a pas encore d’adresse IP pour établir une connexion ;
- TFTP : chargement simple de firmware ;
- voix et vidéo (RTP) : une image perdue est déjà ancienne ;
- SNMP : supervision périodique.

## 5. Ports et sockets

Un port identifie un **service** sur une machine. Une adresse IP identifie la machine.

```
Plage              Nom                    Usage
0 – 1023           bien connus            services standard, réservés
1024 – 49151       enregistrés            applications déclarées
49152 – 65535      éphémères              port source choisi par le client
```

Ports à connaître par cœur pour le CCNA :

```
20/21  FTP (données / contrôle)      53    DNS          161/162 SNMP
22     SSH                           67/68 DHCP       389     LDAP
23     Telnet                        69    TFTP         443     HTTPS
25     SMTP                          80    HTTP         445     SMB
110    POP3                          143   IMAP         3389    RDP
```

Un **socket** est le couple adresse IP + port. Une connexion TCP est identifiée par un
**quadruplet** :

```
(IP source, port source, IP destination, port destination)
```

C’est pour cela qu’un serveur web peut servir mille clients sur le port 443 : chaque connexion a
un couple source différent. Le port serveur est fixe, le port client est éphémère.

## 6. ARP et ICMP, les utilitaires

**ARP** (*Address Resolution Protocol*) fait le lien entre IP et MAC dans un LAN. Avant
d’envoyer une trame, l’hôte demande « qui a l’adresse 192.168.1.1 ? » en diffusion, et
l’équipement concerné répond avec sa MAC.

```
C:\> arp -a

Interface : 192.168.1.24
  192.168.1.1          00-1a-2b-3c-4d-5e     dynamique
  192.168.1.254        00-1a-2b-3c-4d-6f     dynamique
```

**ICMP** transporte les messages de contrôle d’IP : écho (`ping`), destination inaccessible,
délai dépassé. `ping` n’utilise donc ni TCP ni UDP.

`traceroute` exploite le TTL : il envoie des paquets avec TTL 1, 2, 3… et collecte les réponses
ICMP « Time Exceeded » de chaque routeur.

## 7. Fragmentation et MTU

Chaque support impose une taille maximale de charge utile : la **MTU**. Ethernet : 1500 octets.
Quand un paquet IP est plus grand que la MTU du lien suivant, deux possibilités :

- le routeur fragmente ;
- ou le paquet porte le bit **DF** (*Don’t Fragment*) et le routeur renvoie une erreur ICMP
  « Fragmentation Needed ». C’est la base de la découverte de MTU du chemin.

Les fragments partagent le même champ *Identification* et se réassemblent à destination. Un seul
fragment perdu fait perdre le datagramme entier.

## 8. Exemple chiffré : fragmentation

Un datagramme IP de **3000 octets** au total (en-tête de 20 octets inclus) doit traverser un
lien de MTU **1500**.

```
Données utiles     = 3000 − 20 = 2980 octets
Capacité par fragment = 1500 − 20 = 1480 octets
2980 / 1480 = 2 fragments pleins (2960) + 20 octets restants
```

Résultat : **3 fragments**.

```
Fragment 1 : total 1500, données 1480, offset 0,    MF=1
Fragment 2 : total 1500, données 1480, offset 185,  MF=1
Fragment 3 : total   40, données   20, offset 370,  MF=0
```

L’offset se compte en unités de 8 octets : 1480 / 8 = 185, puis 2960 / 8 = 370. Le dernier
fragment a MF=0, ce qui indique la fin du datagramme.

## 9. Commandes utiles

Voir les connexions et les ports en écoute sous Windows :

```
C:\> netstat -ano

  Proto  Adresse locale        Adresse distante       État        PID
  TCP    0.0.0.0:443           0.0.0.0:0              LISTENING   4212
  TCP    192.168.1.24:52144    93.184.216.34:443      ESTABLISHED 8896
```

`0.0.0.0:443` en écoute signifie que le service accepte les connexions sur toutes les
interfaces, port 443. Une connexion `ESTABLISHED` montre le quadruplet complet.

Vérifier un port précis :

```
C:\> Test-NetConnection example.com -Port 443
TcpTestSucceeded : True
```

Suivre le chemin et repérer où le délai augmente :

```
C:\> tracert -d example.com
  1     1 ms   1 ms   1 ms  192.168.1.1
  2     8 ms   7 ms   8 ms  10.20.0.1
  3     *      *      *     Délai d’attente de la demande dépassé.
```

Les `*` ne signifient pas toujours une panne : certains routeurs ne répondent pas à l’ICMP.

## 10. Erreurs fréquentes

1. **« `ping` utilise TCP ».** Non : `ping` utilise ICMP, directement au-dessus d’IP. Un
   pare-feu peut bloquer ICMP tout en laissant passer TCP 443.
2. **« UDP est moins fiable parce qu’il est mal fait ».** UDP est minimal par conception. La
   fiabilité, quand elle est utile, est ajoutée par l’application (QUIC le fait au-dessus d’UDP).
3. **« Un en-tête TCP fait toujours 20 octets ».** 20 octets est le minimum. Les options
   (window scaling, SACK, horodatage) l’allongent jusqu’à 60 octets.
4. **« Le TTL est exprimé en secondes ».** C’est un nombre de sauts. Un TTL de 64 signifie
   64 routeurs maximum, pas 64 secondes.
5. **« Le port 80 identifie le serveur ».** Le port identifie le service. Le serveur est
   identifié par l’IP. Plusieurs services peuvent tourner sur la même IP.

## 11. Résumé

- TCP/IP : Application, Transport, Internet, Accès réseau.
- IP est sans connexion et sans garantie ; TCP ajoute ordre, accusés et retransmission.
- Ouverture TCP en 3 messages, fermeture en 4 ; coût d’un RTT avant les données.
- `débit ≈ fenêtre / RTT` : la fenêtre limite les liens longs.
- UDP : 8 octets d’en-tête, aucun état, adapté au temps réel.
- Ports : 0–1023 bien connus, 49152+ éphémères ; un socket = IP + port.
- Un paquet trop grand est fragmenté selon la MTU ; l’offset se compte en multiples de 8.
- `ping` = ICMP, `arp -a` = correspondance IP/MAC, `netstat` = ports et connexions.

## 12. Vérifie ta compréhension

**1.** Un datagramme de 3020 octets (en-tête compris) traverse une MTU de 1500. Combien de
fragments, et quelle est la taille du dernier ?

**2.** Pourquoi une requête DNS utilise-t-elle UDP alors qu’une page web utilise TCP ?

**3.** Le RTT est de 30 ms et la fenêtre TCP annoncée vaut 65 535 octets. Quel débit maximal
théorique ?

### Réponses

**1.** Données = 3000 ; 3000 / 1480 = 2 fragments pleins (2960) + 40 restants → **3 fragments**,
le dernier faisant 40 + 20 = **60 octets** au total.

**2.** DNS envoie une question courte et attend une réponse courte : la perte éventuelle se
corrige par une nouvelle requête, sans payer l’ouverture d’une connexion. Le web transfère un
flux long, où l’ordre et l’absence de perte comptent : TCP.

**3.** 65 535 × 8 = 524 280 bits ; 524 280 / 0,030 ≈ **17,5 Mb/s**, quelle que soit la capacité
du lien.
