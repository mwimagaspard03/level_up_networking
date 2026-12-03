# Qu’est-ce qu’un réseau ?

## Objectifs

À la fin de cette leçon, tu sais :

- définir un réseau et nommer ses quatre familles de composants ;
- distinguer LAN, MAN et WAN par la portée **et** par la propriété ;
- comparer les topologies physique en étoile, maillée, en bus et en anneau ;
- expliquer la différence entre client-serveur et pair-à-pair ;
- décrire l’encapsulation et nommer la PDU de chaque couche ;
- calculer un temps de transfert et distinguer débit, latence et goodput.

## Prérequis

Aucun. Cette leçon est le point d’entrée du parcours.

---

## 1. Définition

Un réseau est un ensemble d’équipements interconnectés qui échangent des données par un
support commun, selon des règles partagées appelées protocoles.

Trois mots portent la définition :

- **interconnectés** : il existe un chemin physique ou radio entre les équipements ;
- **échangent** : le but est de transporter une information, pas seulement de brancher un câble ;
- **règles** : sans protocole commun, deux machines peuvent se voir sans se comprendre.

Un câble seul ne fait pas un réseau. Deux ordinateurs reliés par un câble mais configurés dans
des réseaux IP différents ne communiquent pas : le support existe, la règle manque.

## 2. Pourquoi un réseau

Quatre raisons reviennent dans tous les projets :

1. **Partager** une ressource coûteuse : imprimante, stockage, licence, connexion Internet.
2. **Communiquer** : messagerie, visioconférence, téléphonie.
3. **Centraliser** : une sauvegarde, une authentification, une politique de sécurité.
4. **Redonder** : continuer à fonctionner quand un lien ou un équipement tombe.

La redondance est la raison la moins visible et la plus chère. Elle explique la majorité des
choix de topologie que tu verras en entreprise.

## 3. Les quatre familles de composants

Un réseau se décrit toujours avec les mêmes quatre familles.

**Hôtes** (*end devices*) — l’équipement qui produit ou consomme la donnée : ordinateur,
serveur, téléphone IP, caméra, imprimante réseau. Chaque hôte possède au moins une adresse
qui l’identifie.

**Périphériques intermédiaires** — l’équipement qui transporte la donnée sans la produire :
switch, routeur, point d’accès sans fil, pare-feu, modem. Ils décident *où* envoyer la trame
ou le paquet.

**Supports** — le chemin physique : paire torsadée cuivre (catégorie 5e, 6), fibre optique
monomode ou multimode, ondes radio. Le support fixe le débit maximal et la distance maximale.

**Services** — les fonctions fournies aux hôtes : attribution d’adresses (DHCP), résolution de
noms (DNS), page web (HTTP), messagerie (SMTP). Un service tourne sur un hôte ; il n’est pas
un équipement.

Confondre ces familles est la première source d’erreur en diagnostic. Un « problème réseau »
est presque toujours l’une des quatre : un hôte mal configuré, un intermédiaire saturé, un
support coupé ou un service arrêté.

## 4. LAN, MAN, WAN

La portée géographique sert à décrire, la **propriété** sert à décider.

```
Type   Portée typique        Propriétaire du matériel     Exemple
LAN    un bâtiment           l’organisation               réseau d’une école
MAN    une ville             souvent un opérateur         fibre entre deux campus
WAN    plusieurs sites       un opérateur                 siège + agences
```

- **LAN** (*Local Area Network*) : un seul site, débits élevés (1 Gb/s et plus), latence faible,
  administré par l’organisation.
- **MAN** (*Metropolitan Area Network*) : interconnexion de plusieurs sites proches. Le matériel
  appartient souvent à un opérateur, ce qui change le modèle de responsabilité.
- **WAN** (*Wide Area Network*) : interconnexion de sites distants. Le lien loué, MPLS ou
  Internet appartient à un tiers.

Deux réseaux peuvent être à 50 m l’un de l’autre et former un WAN s’ils sont reliés par un lien
opérateur. La distance ne définit rien : c’est qui possède et qui administre le lien.

Un **internetwork** est l’interconnexion de plusieurs réseaux. Le mot « Internet » en est la
version mondiale. C’est le rôle du routeur : relier des réseaux différents, pas des machines
d’un même réseau.

## 5. Topologies physiques

La topologie physique décrit comment les câbles sont posés. Elle ne dit rien du chemin logique
que prend la donnée.

### Étoile

Tous les hôtes sont reliés à un équipement central, presque toujours un switch.

```
        PC1        PC2
          \         /
           \       /
            [Switch]
           /       \
        PC3        Serveur
```

- Avantage : la panne d’un câble n’isole qu’un hôte ; le diagnostic est local.
- Inconvénient : le central est un point unique de défaillance. S’il tombe, tout le monde tombe.
- C’est la topologie par défaut des LAN modernes, souvent étendue en hiérarchie de switches.

### Maillée

Chaque site est relié à plusieurs autres sites. Une maille **complète** relie chaque nœud à tous
les autres.

```
   Site A ───── Site B
     │  \      /  │
     │   \    /   │
     │    \  /    │
   Site D ───── Site C
```

Nombre de liens d’une maille complète à `n` nœuds :

```
liens = n × (n − 1) / 2
```

Pour 5 sites : 5 × 4 / 2 = 10 liens. Pour 10 sites : 45 liens. Le coût croît au carré.

- Avantage : redondance maximale, aucune coupure simple n’isole un site.
- Inconvénient : coût du matériel et des liens, complexité de routage.
- En pratique on utilise une maille **partielle** : seuls les sites critiques sont redondés.

### Bus

Tous les hôtes partagent un même câble. Historique, aujourd’hui disparu des LAN : une coupure
du câble coupe tout le segment, et les hôtes se disputent le support (collisions).

### Anneau

Les équipements forment une boucle fermée. Chaque trame parcourt l’anneau dans un sens. Les
anneaux modernes existent encore dans les réseaux opérateur, pas dans le LAN d’entreprise.

### Physique et logique

La topologie **physique** est le câblage. La topologie **logique** est le chemin de la donnée :
un LAN câblé en étoile peut être découpé logiquement en plusieurs VLAN, où deux machines du
même switch ne se parlent plus directement. Ne déduis jamais la logique du câblage.

## 6. Client-serveur et pair-à-pair

Deux modèles d’organisation des rôles.

**Client-serveur** : un hôte fournit le service, les autres le consomment. Le rôle est
asymétrique et centralisé.

- Avantages : contrôle d’accès central, sauvegarde unique, mise à jour unique.
- Inconvénients : le serveur est un point de défaillance et une cible ; coût de licence.

**Pair-à-pair** (*peer-to-peer*) : chaque hôte peut être client et serveur. Pas d’autorité
centrale.

- Avantages : simple, pas d’administration, résistant à la perte d’un pair.
- Inconvénients : sécurité et cohérence difficiles à garantir, sauvegarde dispersée.

La plupart des réseaux réels sont **hybrides** : annuaire central, échanges directs entre postes.

## 7. Comment la donnée circule : l’encapsulation

Une application n’envoie jamais « un fichier » sur le câble. Elle envoie une suite d’octets,
emballée couche par couche. Chaque couche ajoute son en-tête, et parfois une queue.

```
Application   données
Transport     [TCP] données                       → segment
Réseau        [IP] [TCP] données                  → paquet
Liaison       [Ethernet] [IP] [TCP] données [FCS] → trame
Physique      bits sur le support
```

Le nom de l’unité change à chaque couche : c’est une **PDU** (*Protocol Data Unit*).

```
Couche        PDU          Adresse utilisée
Transport     segment      numéro de port
Réseau        paquet       adresse IP
Liaison       trame        adresse MAC
Physique      bit          aucun adressage
```

À la réception, l’opération inverse s’appelle la **décapsulation** : chaque couche lit son
en-tête, le retire, et passe le reste à la couche du dessus.

Cette mécanique explique pourquoi un switch n’a pas besoin de connaître l’adresse IP : il lit
l’en-tête de trame et l’adresse MAC, rien de plus. Un routeur, lui, ouvre la trame et lit
l’adresse IP.

## 8. Ce qui compte vraiment : débit, latence, perte

**Bande passante** : capacité théorique maximale du lien, en bits par seconde (b/s).
**Débit** : ce qui passe réellement, mesuré.
**Goodput** : la part utile pour l’application, en-têtes et retransmissions exclus.
**Latence** : le délai. Elle se décompose en quatre termes :

```
latence = propagation + sérialisation + mise en file + traitement
```

- *propagation* : distance / vitesse du signal (≈ 200 000 km/s dans la fibre) ;
- *sérialisation* : taille de la trame / débit du lien ;
- *mise en file* : attente dans le tampon d’un équipement saturé ;
- *traitement* : temps de décision de l’équipement.

**Gigue** : variation de la latence d’un paquet à l’autre. Elle casse la voix et la vidéo plus
que la latence moyenne.

**Perte de paquets** : le pourcentage qui n’arrive pas. TCP la détecte et retransmet, ce qui
coûte du temps ; UDP ne la corrige pas.

Un lien très large mais très long reste lent pour une petite requête : la bande passante ne
réduit pas la latence. C’est l’erreur de raisonnement la plus fréquente.

## 9. Exemple chiffré

**Question 1 — temps de transfert.** Un fichier de 100 Mo traverse un lien à 100 Mb/s, sans
autre trafic. Combien de temps au minimum ?

On convertit d’abord les octets en bits, c’est l’étape que tout le monde saute :

```
100 Mo = 100 × 8 = 800 Mbit
800 Mbit / 100 Mbit/s = 8 s
```

Réponse : **8 secondes** au minimum. En pratique un peu plus : en-têtes, acquittements,
démarrage lent de TCP.

**Question 2 — latence de propagation.** Deux sites distants de 1 000 km, fibre, signal à
200 000 km/s.

```
1 000 km / 200 000 km/s = 0,005 s = 5 ms
```

Réponse : **5 ms** pour un trajet. Un aller-retour (RTT) vaut donc environ 10 ms, avant tout
traitement.

**Question 3 — pourquoi un gros tuyau ne suffit pas.** Un lien à 1 Gb/s avec un RTT de 40 ms.
La fenêtre TCP est de 64 Ko. Débit maximal possible :

```
64 Ko = 64 × 1 024 × 8 = 524 288 bits
524 288 bits / 0,040 s ≈ 13,1 Mbit/s
```

On obtient **≈ 13 Mb/s sur un lien à 1 Gb/s** : le lien attend les acquittements plus qu’il ne
transmet. C’est pour cela qu’un transfert lointain est lent malgré la fibre. La solution est une
fenêtre plus grande, pas un câble plus gros.

## 10. Vérifier sur une machine

Deux commandes suffisent pour situer le problème.

Sur un poste Windows, l’adresse et la passerelle :

```
C:\> ipconfig

Carte Ethernet Ethernet :
   Adresse IPv4 . . . . . . . . . . : 192.168.1.24
   Masque de sous-réseau . . . . . : 255.255.255.0
   Passerelle par défaut . . . . . : 192.168.1.1
```

Sur un switch Cisco, l’état des interfaces :

```
Switch> enable
Switch# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up
FastEthernet0/2        unassigned      YES unset  administratively down down
```

`up/up` signifie : le câble est détecté et le protocole de liaison fonctionne.
`administratively down` signifie : l’interface a été désactivée par configuration
(`shutdown`), pas par une panne.

## 11. Erreurs fréquentes

1. **Confondre Mb/s et Mo/s.** 100 Mb/s ne transporte pas 100 Mo par seconde, mais 12,5 Mo/s.
   Le facteur 8 est la cause de la moitié des malentendus sur les débits.
2. **Croire qu’un switch supprime les domaines de collision.** Non : chaque port de switch est
   un domaine de collision distinct, mais tous les ports du même VLAN partagent un domaine de
   diffusion.
3. **Confondre topologie physique et logique.** Un câblage en étoile peut cacher un découpage
   logique en plusieurs réseaux qui ne communiquent pas sans routeur.
4. **Croire qu’un hub et un switch sont interchangeables.** Le hub répète le signal sur tous les
   ports, le switch apprend les adresses MAC et ne transmet qu’au bon port.

## 12. Résumé

- Un réseau = équipements interconnectés + support + protocoles.
- Quatre familles : hôtes, intermédiaires, supports, services.
- LAN, MAN, WAN se distinguent par la portée **et** la propriété du lien.
- Étoile = défaut du LAN ; maille = redondance coûteuse, `n(n−1)/2` liens.
- Physique ≠ logique.
- Client-serveur centralise, pair-à-pair disperse, le réel est hybride.
- Encapsulation : données → segment → paquet → trame → bits.
- Débit ≠ latence. Une grosse bande passante ne raccourcit pas un aller-retour.
- `up/up` et `administratively down` ne veulent pas dire la même chose.

## 13. Vérifie ta compréhension

**1.** Deux ordinateurs sont reliés par un câble neuf et se pingent sans succès. Le câble est-il
forcément en cause ? Justifie en une phrase.

**2.** Un client affiche 100 Mb/s de bande passante et télécharge à 2 Mo/s. Est-ce anormal ?

**3.** Combien de liens faut-il pour mailler complètement 6 sites ?

### Réponses

**1.** Non. Le support peut être bon et la règle absente : adresses IP dans des réseaux
différents, masque incorrect, pare-feu local ou interface désactivée. Le diagnostic commence par
`ipconfig`, pas par le câble.

**2.** Non. 100 Mb/s = 12,5 Mo/s théoriques ; 2 Mo/s peut s’expliquer par le serveur distant, la
latence, la congestion ou la limite de l’application. Il faut mesurer le débit réel, pas la
capacité du lien.

**3.** 6 × 5 / 2 = **15 liens**.
