# Le modèle OSI en 7 couches

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi un modèle en couches existe ;
- nommer les 7 couches OSI, leur PDU et leur rôle en une phrase ;
- placer un protocole et un équipement sur la bonne couche ;
- décrire une encapsulation complète de l’application jusqu’au bit ;
- suivre un paquet de bout en bout et dire quelle adresse change à chaque saut ;
- choisir une méthode de dépannage par couche (bas-haut, haut-bas, diviser pour régner).

## Prérequis

Avoir lu « Qu’est-ce qu’un réseau ? » : hôtes, intermédiaires, supports, services.

---

## 1. Pourquoi des couches

Un réseau doit faire cohabiter des technologies hétérogènes : Wi-Fi, fibre, cuivre, LTE.
Sans découpage, changer le support obligerait à réécrire le navigateur.

Le modèle en couches répond à trois problèmes :

1. **Décomposition** : chaque couche traite un problème unique et peut être conçue seule.
2. **Interopérabilité** : deux implémentations différentes respectent la même interface.
3. **Évolution indépendante** : on remplace la couche physique sans toucher au transport.

Chaque couche rend un service à la couche du dessus et utilise celui du dessous. Elle ne
connaît pas les détails internes de ses voisines : c’est le principe d’**abstraction**.

Le modèle OSI (*Open Systems Interconnection*) est une **référence**, pas un protocole. Aucune
pile réelle n’implémente exactement sept couches distinctes. Il sert à nommer, comparer et
diagnostiquer.

## 2. Les sept couches

```
N°  Couche          PDU        Rôle en une phrase
7   Application     données    Ce que l’utilisateur utilise (HTTP, DNS, SSH)
6   Présentation    données    Format, encodage, chiffrement, compression
5   Session         données    Ouverture, maintien et fermeture du dialogue
4   Transport       segment    Fiabilité, ports, découpage et réassemblage
3   Réseau          paquet     Adressage logique et routage entre réseaux
2   Liaison         trame      Adressage physique, accès au support, erreurs locales
1   Physique        bit        Signal, connecteur, encodage, débit
```

### Couche 7 — Application

Point de contact avec le logiciel : protocoles applicatifs et leurs commandes. HTTP, HTTPS,
DNS, DHCP, SMTP, IMAP, SSH, FTP vivent ici.

Attention : l’application *utilisateur* (un navigateur) n’est pas la couche 7. La couche 7 est
le protocole que l’application parle.

### Couche 6 — Présentation

Traduit les données dans un format compréhensible par les deux extrémités : jeux de caractères
(UTF-8, ASCII), sérialisation (JSON, ASN.1), compression (gzip), chiffrement (TLS).

En pratique, TLS couvre les couches 5 à 7 : il ouvre une session, négocie un chiffrement et
présente les données. C’est un exemple de protocole qui ne rentre pas proprement dans une case.

### Couche 5 — Session

Gère le dialogue : établir, synchroniser, reprendre, terminer. En pratique, cette couche est
souvent absorbée par l’application ou par TCP.

### Couche 4 — Transport

Découpe le flux en segments, identifie le service destinataire par un **numéro de port**, et
choisit le niveau de fiabilité :

- **TCP** : connexion, accusés de réception, retransmission, ordre garanti ;
- **UDP** : sans connexion, sans garantie, en-tête minimal.

La couche 4 assure une communication **de processus à processus**, pas de machine à machine.
Sur une même machine, le navigateur et le client de messagerie utilisent tous deux l’IP, mais
des ports différents.

### Couche 3 — Réseau

Adresse logique (IP) et décision de route : quel chemin prendre pour atteindre un réseau
distant. C’est la couche du routeur, d’ICMP et, indirectement, d’ARP.

Caractéristiques d’IP : sans connexion, sans garantie (*best effort*), sans ordre. IP ne
retransmet jamais un paquet perdu : ce travail revient à TCP, ou à personne avec UDP.

### Couche 2 — Liaison

Organise les bits en **trames**, identifie l’équipement voisin par une **adresse MAC**, détecte
les erreurs de transmission avec le FCS et gère l’accès au support partagé.

Deux sous-couches :

- **LLC** (*Logical Link Control*) : interface avec la couche 3, identifie le protocole encapsulé ;
- **MAC** (*Media Access Control*) : accès au support, adressage physique.

C’est la couche du switch et de la carte réseau. Le FCS détecte une trame corrompue, il ne la
corrige pas : la trame est jetée.

### Couche 1 — Physique

Transforme les bits en signal électrique, lumineux ou radio. Définit les connecteurs, les
broches, les niveaux, l’encodage et le débit nominal du support.

Le hub, le répéteur, le câble et le connecteur RJ45 appartiennent à cette couche. Un hub ne lit
aucune adresse : il régénère le signal sur tous ses ports.

## 3. Le modèle TCP/IP

Le modèle utilisé réellement par Internet comporte quatre couches :

```
OSI (7)                        TCP/IP (4)
7 Application  ┐
6 Présentation ├─────────────► Application
5 Session      ┘
4 Transport    ──────────────► Transport
3 Réseau       ──────────────► Internet
2 Liaison      ┐
1 Physique     ┴─────────────► Accès réseau
```

On rencontre aussi une variante à cinq couches (Physique, Liaison, Réseau, Transport,
Application) qui garde la précision d’OSI sans séparer les couches 5 à 7.

Pour l’examen, retiens les deux correspondances : OSI sert à **nommer**, TCP/IP sert à
**implémenter**. Une question qui parle de « couche Internet » parle de la couche 3.

## 4. Encapsulation complète

Une requête HTTP vers `example.com` traversant un réseau Ethernet :

```
7  HTTP GET /index.html
4  [TCP src=49152 dst=80 seq=1 ack=1 window=64240] HTTP GET …
3  [IP src=192.168.1.24 dst=93.184.216.34 ttl=64 proto=6] [TCP] …
2  [Eth dst=aa:bb:cc:00:11:22 src=11:22:33:44:55:66 type=0x0800] [IP] … [FCS]
1  1010110100101… sur le câble
```

Chaque couche ajoute son en-tête devant les données de la couche supérieure. La couche 2 ajoute
aussi une queue : le FCS, calculé sur la trame entière.

Tailles à connaître pour le CCNA :

```
En-tête Ethernet II      14 octets   (dst 6 + src 6 + type 2)
Trame Ethernet minimale  64 octets   hors préambule
Trame Ethernet maximale  1518 octets hors préambule (MTU 1500)
En-tête IPv4             20 octets minimum, 60 maximum
En-tête TCP              20 octets minimum, 60 maximum
MSS TCP                  1460 octets avec MTU 1500
```

Le **MSS** (*Maximum Segment Size*) est la charge utile maximale d’un segment TCP sans
fragmentation IP :

```
MSS = MTU − en-tête IP − en-tête TCP
MSS = 1500 − 20 − 20 = 1460 octets
```

## 5. Suivre un paquet de bout en bout

Topologie : PC → switch → routeur R1 → routeur R2 → serveur.

```
[PC]──[SW]──[R1]────[R2]──[Serveur]
  A    L2     L3      L3       B
```

Ce qui se passe à chaque étape :

1. **PC** : construit la trame avec la MAC du routeur R1 comme destination, car la destination
   IP est hors de son réseau. Il ne connaît pas la MAC du serveur, seulement celle de sa
   passerelle.
2. **Switch** : lit la MAC de destination, consulte sa table CAM, transmet sur le bon port. Il
   ne modifie ni l’IP ni la trame.
3. **R1** : reçoit la trame, vérifie le FCS, retire l’en-tête de trame, lit l’IP de destination,
   consulte sa table de routage, décrémente le TTL, réécrit une **nouvelle** trame avec la MAC
   de R2.
4. **R2** : même opération, nouvelle trame vers le serveur.
5. **Serveur** : décapsule trame → paquet → segment → requête HTTP.

Deux règles à retenir :

- **Les adresses MAC changent à chaque saut. Les adresses IP ne changent pas** (hors NAT).
- **Le TTL diminue d’une unité par routeur**. À zéro, le paquet est détruit et un message ICMP
  « Time Exceeded » est renvoyé. C’est le mécanisme utilisé par `traceroute`.

## 6. Dépanner par couche

Trois stratégies, à choisir selon l’indice de départ.

**Bas en haut** : on vérifie le câble, puis la liaison, puis l’IP… Adapté quand le problème est
manifestement physique (aucun lien).

**Haut en bas** : on part de l’application (le site répond-il ?) et on descend. Adapté quand
l’utilisateur signale « le site ne marche pas » sans autre indice.

**Diviser pour régner** : on teste d’abord la couche 3 (`ping`), puis on va vers le haut ou le
bas selon le résultat. C’est la méthode la plus rapide en pratique.

```
Symptôme                      Couche probable   Première vérification
Aucun lien, LED éteinte       1                 câble, port, show interfaces
Lien up, ping IP échoue       3                 adresse, masque, passerelle
Ping IP OK, ping nom échoue   7                 DNS
Ping OK, service KO           4                 port, pare-feu, netstat
```

## 7. Exemple chiffré : efficacité d’une trame

Un flux TCP de 10 Mo traverse un lien Ethernet à 1 Gb/s, MTU 1500, sans perte ni autre trafic.
Quel temps pour la charge utile seule ?

```
MSS = 1460 octets utiles par trame
Trame sur le fil = 1518 octets (hors préambule)
Efficacité = 1460 / 1518 ≈ 96,2 %
```

Le débit utile maximal est donc :

```
1 Gb/s × 0,962 ≈ 962 Mb/s
10 Mo = 80 Mbit
80 / 962 ≈ 0,083 s
```

Réponse : **≈ 83 ms** de transmission, hors latence, acquittements et démarrage lent de TCP.
La différence entre 1 Gb/s annoncé et 962 Mb/s utiles vient uniquement des en-têtes.

## 8. Commandes utiles

Vérifier les couches 1 et 2 sur un switch :

```
Switch# show interfaces status
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1                        connected    1          a-full  a-100 10/100BaseTX
Fa0/2                        notconnect   1            auto   auto 10/100BaseTX
```

`connected` signifie que la couche 1 est établie. `notconnect` signifie qu’aucun lien n’est
détecté : câble absent, port distant éteint ou mauvaise paire.

Vérifier la couche 3 sur un routeur :

```
Router# show ip route
Codes: C - connected, S - static, O - OSPF

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
S    10.0.0.0/8 [1/0] via 192.168.1.254
```

Une route `C` confirme que l’interface est configurée et active. Sans route vers la destination,
le paquet est jeté, quelle que soit la qualité du câble.

Tester un port applicatif depuis un poste Windows :

```
C:\> Test-NetConnection example.com -Port 443
TcpTestSucceeded : True
```

Un `ping` réussi avec un `TcpTestSucceeded : False` localise le problème au-dessus de la
couche 3 : service arrêté, pare-feu ou mauvais port.

## 9. Erreurs fréquentes

1. **« Le switch est en couche 3 ».** Un switch classique est en couche 2. Un switch
   multicouche (*Layer 3 switch*) sait router, mais seulement s’il est configuré pour cela.
2. **« Le hub est un switch pas cher ».** Le hub est en couche 1 : il répète le signal, ne lit
   aucune MAC et ne découpe pas les domaines de collision.
3. **« ARP est en couche 2 ».** ARP est encapsulé dans Ethernet mais résout une adresse IP : il
   se situe à la frontière des couches 2 et 3.
4. **« TCP garantit que le paquet arrive ».** TCP garantit un flux ordonné et sans perte **tant
   que la connexion existe**. Si le lien tombe, la connexion échoue après expiration des délais.

## 10. Résumé

- OSI est un modèle de référence en 7 couches, TCP/IP le modèle implémenté en 4.
- Chaque couche ajoute son en-tête : données → segment → paquet → trame → bits.
- La couche 2 utilise les MAC, la couche 3 les IP, la couche 4 les ports.
- Les MAC changent à chaque saut, les IP restent, le TTL diminue de 1 par routeur.
- Le MSS vaut 1460 octets avec MTU 1500 ; l’efficacité d’une trame plafonne vers 96 %.
- Un diagnostic se fait par couche, pas au hasard.

## 11. Vérifie ta compréhension

**1.** Un `ping` vers 8.8.8.8 réussit mais `ping google.com` échoue. Quelle couche est en cause,
et pourquoi ?

**2.** Un paquet part avec TTL 64 et traverse 6 routeurs. Que vaut le TTL à l’arrivée ?

**3.** Pourquoi un switch n’a-t-il pas besoin de l’adresse IP de destination pour commuter une
trame ?

### Réponses

**1.** La couche 7, via le service DNS. L’adresse IP est joignable (couche 3 OK), mais la
résolution de nom échoue : serveur DNS absent, mal configuré ou filtré.

**2.** 64 − 6 = **58**. Chaque routeur décrémente le TTL avant de transmettre.

**3.** Parce qu’il commute sur l’adresse MAC de destination, contenue dans l’en-tête de trame
(couche 2). Il ne décapsule pas jusqu’au paquet IP.
