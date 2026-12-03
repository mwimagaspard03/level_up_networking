# Anatomie d’une adresse IPv4

## Objectifs

À la fin de cette leçon, tu sais :

- décomposer une adresse IPv4 en 4 octets et en 32 bits ;
- convertir un octet décimal en binaire et revenir au décimal sans calculatrice ;
- distinguer la partie réseau et la partie hôte d’une adresse ;
- reconnaître les adresses privées, publiques, de boucle locale et de diffusion ;
- expliquer la différence entre un réseau de classe et une notation CIDR ;
- dire si deux adresses appartiennent au même réseau, masque en main ;
- nommer les adresses qu’on ne peut jamais attribuer à un hôte.

## Prérequis

« Qu’est-ce qu’un réseau ? » et « Le modèle OSI en 7 couches ». Savoir qu’un paquet IP
circule de réseau en réseau grâce aux routeurs.

---

## 1. Une adresse, c’est 32 bits

Une adresse IPv4 est un nombre de **32 bits**. On l’écrit en quatre groupes de 8 bits
(*octets*), séparés par des points :

```
192 . 168 . 1 . 25
```

Chaque octet va de 0 à 255. Il y a donc 256 valeurs possibles par octet, et :

```
256 × 256 × 256 × 256 = 2^32 = 4 294 967 296 adresses
```

C’est tout l’espace d’adressage IPv4. Il est épuisé depuis 2011 au niveau mondial, ce qui a
rendu NAT et IPv6 nécessaires.

Une adresse n’a aucun sens seule. Elle prend son sens avec un **masque**, qui dit où finit la
partie réseau et où commence la partie hôte :

```
192.168.1.25 / 255.255.255.0
```

Sans masque, impossible de savoir si `192.168.1.25` est un hôte du réseau `192.168.1.0/24` ou
une adresse d’un réseau beaucoup plus grand. Une adresse IP est toujours un couple
**adresse + préfixe**.

## 2. Compter en binaire

Chaque bit vaut une puissance de 2. Dans un octet, les poids vont de 128 à 1 :

```
Position   8    7    6    5    4    3    2    1
Poids     128   64   32   16    8    4    2    1
```

Pour convertir un octet décimal en binaire, on soustrait les poids de gauche à droite :

```
192 = 128 + 64                → 1100 0000
168 = 128 + 32 + 8            → 1010 1000
10  = 8 + 2                   → 0000 1010
25  = 16 + 8 + 1              → 0001 1001
```

L’adresse `192.168.1.25` s’écrit donc :

```
11000000 . 10101000 . 00000001 . 00011001
```

Dans l’autre sens, on additionne les poids des bits à 1 :

```
10101100 = 128 + 32 + 8 + 4 = 172
```

Deux réflexes à acquérir :

- **Tous les bits à 1** dans un octet donnent 255 ; tous à 0 donnent 0.
- Un octet dont le bit de poids 128 est à 0 vaut **moins de 128** ; à 1, il vaut **128 ou plus**.

Ce second réflexe suffit à situer une adresse dans un sous-réseau sans conversion complète.

## 3. Partie réseau, partie hôte

Le masque est une suite de bits à 1 suivie de bits à 0. Les 1 désignent la partie réseau, les 0
la partie hôte.

```
Adresse   192.168.1.25   → 11000000.10101000.00000001.00011001
Masque    255.255.255.0  → 11111111.11111111.11111111.00000000
                            └──────── réseau ────────┘└─ hôte ─┘
```

Ici, les 24 premiers bits identifient le réseau, les 8 derniers identifient l’hôte. On note ce
masque `/24`.

Le nombre de bits à 1 s’appelle le **préfixe**. Les notations sont équivalentes :

```
/8   255.0.0.0
/16  255.255.0.0
/24  255.255.255.0
/25  255.255.255.128
/26  255.255.255.192
/27  255.255.255.224
/28  255.255.255.240
/30  255.255.255.252
```

Un masque n’est **jamais** une suite de 1 entrecoupée de 0. `255.255.255.127` n’existe pas :
127 s’écrit `01111111`, les 0 sont au milieu. Les équipements rejettent un masque non contigu.

## 4. Le ET logique, ou comment trouver le réseau

Pour savoir à quel réseau appartient une adresse, on fait un **ET logique** bit à bit entre
l’adresse et le masque. Règle : `1 ET 1 = 1`, tout le reste donne 0.

```
Adresse  192.168.1.25  → 11000000.10101000.00000001.00011001
Masque   255.255.255.0 → 11111111.11111111.11111111.00000000
ET       192.168.1.0   → 11000000.10101000.00000001.00000000
```

Le résultat est l’**adresse de réseau** : `192.168.1.0`. C’est l’identifiant du réseau, pas une
adresse d’hôte.

Autre exemple avec un préfixe plus court :

```
Adresse  10.20.30.40   → 00001010.00010100.00011110.00101000
Masque   255.0.0.0     → 11111111.00000000.00000000.00000000
ET       10.0.0.0      → 00001010.00000000.00000000.00000000
```

`10.20.30.40/8` appartient au réseau `10.0.0.0/8`. Les octets 20, 30 et 40 font partie de
l’hôte : l’hôte peut prendre n’importe quelle valeur de `10.0.0.1` à `10.255.255.254`.

## 5. Classes et CIDR

Avant 1993, l’adressage était **par classes**. La classe se déduisait des premiers bits :

```
Classe  Premier octet   Masque par défaut  Usage
A       1 – 126         /8                 très grands réseaux
B       128 – 191       /16                réseaux moyens
C       192 – 223       /24                petits réseaux
D       224 – 239       aucun              multicast
E       240 – 255       aucun              expérimental
```

Deux octets sont réservés :

- `0.x.x.x` : adresse « ce réseau », jamais attribuée ;
- `127.x.x.x` : boucle locale (*loopback*), `127.0.0.1` désigne la machine elle-même.

Le système par classes gaspillait massivement : une entreprise qui avait besoin de 300 adresses
recevait un /16, soit 65 534 adresses. **CIDR** (*Classless Inter-Domain Routing*, 1993) a
supprimé la classe comme règle de routage : seul le préfixe compte. `192.168.1.0/26` est
parfaitement valide, même si 192 est une ancienne classe C.

Encore aujourd’hui, on parle de « classe A » pour `10.0.0.0/8` par habitude. Ce n’est qu’un nom
historique : le masque réel est celui qui est configuré.

## 6. Adresses privées et publiques

Les adresses **publiques** sont uniques sur Internet et routables globalement. Elles sont
attribuées par des registres régionaux (RIPE, ARIN, APNIC…).

Les adresses **privées** ne sont pas routables sur Internet. La RFC 1918 en définit trois blocs :

```
10.0.0.0/8         10.0.0.0    – 10.255.255.255      16 777 216 adresses
172.16.0.0/12      172.16.0.0  – 172.31.255.255       1 048 576 adresses
192.168.0.0/16     192.168.0.0 – 192.168.255.255         65 536 adresses
```

`172.16.0.0/12` est le piège classique : il couvre 172.16 à 172.31, pas seulement 172.16.
`172.32.0.1` est publique.

Un routeur Internet jette un paquet dont la destination est privée. Pour sortir, un réseau privé
utilise **NAT** : le routeur remplace l’adresse privée par son adresse publique. C’est pour cela
que des millions de réseaux peuvent réutiliser `192.168.1.0/24` sans conflit.

## 7. Adresses spéciales à ne jamais attribuer

```
0.0.0.0/8           « ce réseau », réservé
127.0.0.0/8         boucle locale
169.254.0.0/16      lien local (APIPA), attribué quand DHCP échoue
224.0.0.0/4         multicast
240.0.0.0/4         réservé, expérimental
255.255.255.255     diffusion limitée au réseau local
192.0.2.0/24        documentation (exemples)
198.51.100.0/24     documentation
203.0.113.0/24      documentation
```

Deux conséquences pratiques :

- Une machine qui affiche `169.254.x.x` n’a **pas** obtenu de bail DHCP. Elle peut parler aux
  machines du même lien, pas au-delà.
- `192.0.2.x` dans un cours est une adresse d’exemple : elle ne doit pas être configurée en
  production.

Dans chaque réseau, deux adresses sont aussi réservées : l’adresse de réseau (tous les bits
hôte à 0) et l’adresse de diffusion (tous les bits hôte à 1). On les détaille dans la leçon sur
les masques.

## 8. Lire une adresse en 10 secondes

Trois questions suffisent pour situer une adresse.

**1. Quel est le préfixe ?** Le nombre après la barre oblique. `/24` signifie 24 bits réseau.

**2. Quel octet est concerné ?** Un préfixe multiple de 8 tombe sur une frontière d’octet.
`/24` : les trois premiers octets sont le réseau. `/26` : le troisième octet est entier, le
quatrième est partagé entre réseau et hôte.

**3. Cette adresse est-elle un hôte valide ?** Si tous les bits hôte sont à 0, c’est le réseau.
S’ils sont tous à 1, c’est la diffusion. Sinon, c’est un hôte.

Exemple : `192.168.1.64/26`.

```
Masque /26 = 255.255.255.192
Bloc de 64 adresses : .0, .64, .128, .192
.64 est le début d’un bloc → adresse de réseau, pas un hôte
Premier hôte : .65 · Dernier hôte : .126 · Diffusion : .127
```

## 9. Configuration réelle

Sur un poste Windows, l’adresse, le masque et la passerelle :

```
C:\> ipconfig

Carte Ethernet Ethernet :
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.1.25
   Masque de sous-réseau. . . . . . . . . .: 255.255.255.0
   Passerelle par défaut. . . . . . . . . .: 192.168.1.1
```

Sur une interface de routeur Cisco :

```
Router(config)# interface GigabitEthernet0/0
Router(config-if)# ip address 192.168.1.1 255.255.255.0
Router(config-if)# no shutdown
Router# show ip interface brief
Interface              IP-Address      OK? Method Status   Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up       up
```

`manual` signifie que l’adresse est configurée à la main ; `DHCP` signifie qu’elle a été
obtenue automatiquement. `up/up` signifie que la couche 1 et la couche 2 fonctionnent.

## 10. Exemple chiffré

**Question 1.** `172.20.5.130/16` : réseau, premier hôte, dernier hôte, diffusion ?

```
Masque /16 = 255.255.0.0
ET logique → réseau 172.20.0.0
Bits hôte = les deux derniers octets
Premier hôte  172.20.0.1
Dernier hôte  172.20.255.254
Diffusion     172.20.255.255
```

Nombre d’hôtes : `2^16 − 2 = 65 534`.

**Question 2.** `10.10.10.10/8` et `10.20.30.40/8` sont-ils dans le même réseau ?

Oui : le masque /8 ne garde que le premier octet, qui vaut 10 dans les deux cas. Le réseau est
`10.0.0.0/8` pour les deux.

**Question 3.** `192.168.1.200/26` est-il un hôte valide ?

```
/26 → blocs de 64 : .0, .64, .128, .192
200 est entre 192 et 255 → sous-réseau .192
Diffusion .255, premier hôte .193, dernier hôte .254
200 est entre .193 et .254 → hôte valide
```

**Question 4.** Combien d’adresses dans `172.16.0.0/12` ?

```
2^(32−12) = 2^20 = 1 048 576 adresses
Hôtes utilisables : 2^20 − 2 = 1 048 574
```

## 11. Erreurs fréquentes

1. **« 192.168.1.0 est une adresse comme une autre. »** Non : dans un /24, c’est l’adresse de
   réseau. Un hôte configuré avec cette adresse provoque un conflit ou un comportement
   imprévisible.
2. **« Une adresse qui commence par 172 est privée. »** Seulement `172.16` à `172.31`.
   `172.32.0.1` est publique.
3. **« Le masque est facultatif si on connaît l’adresse. »** Faux. Sans masque, la machine ne
   sait pas où s’arrête son réseau ni quand passer par la passerelle.
4. **« 127.0.0.1 est l’adresse de ma carte réseau. »** Non : c’est la boucle locale, une
   interface virtuelle interne. L’adresse de la carte est celle affichée par `ipconfig`.
5. **« Les classes définissent encore le masque. »** Non. Depuis CIDR, seul le préfixe
   configuré compte. La classe n’est qu’un vocabulaire historique.

## 12. Résumé

- IPv4 = 32 bits = 4 octets, 4,29 milliards d’adresses.
- Une adresse se lit toujours avec son préfixe : `adresse/préfixe`.
- Le masque sépare partie réseau (bits à 1) et partie hôte (bits à 0).
- L’adresse de réseau s’obtient par un ET logique entre adresse et masque.
- CIDR a remplacé les classes : seul le préfixe compte.
- Privé : `10/8`, `172.16/12`, `192.168/16`. Le reste est public, sauf blocs réservés.
- `127/8` = boucle locale, `169.254/16` = DHCP en échec.
- Une adresse dont tous les bits hôte sont à 0 ou à 1 n’est pas attribuable.

## 13. Vérifie ta compréhension

**1.** Écris `172.16.4.9` en binaire, octet par octet.

**2.** `192.168.10.63/26` est-il un hôte valide ? Si oui, donne son réseau et sa diffusion.

**3.** `172.31.255.254` est-elle privée ou publique ? Justifie.

### Réponses

**1.** `172 = 10101100`, `16 = 00010000`, `4 = 00000100`, `9 = 00001001`, soit
`10101100.00010000.00000100.00001001`.

**2.** Non. /26 découpe en blocs de 64 : `.0`, `.64`… 63 appartient au bloc `.0`, dont la
diffusion est justement `.63`. Ce n’est donc pas un hôte valide : la plage utilisable est
`.1` à `.62`. Piège classique.

**3.** Privée. La plage `172.16.0.0/12` va de `172.16.0.0` à `172.31.255.255` ; `172.31.255.254`
est le dernier hôte de cette plage (le `.255` est la diffusion).
