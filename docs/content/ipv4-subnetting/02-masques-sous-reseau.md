# Les masques de sous-réseau

## Objectifs

À la fin de cette leçon, tu sais :

- convertir un préfixe CIDR en masque décimal et inversement ;
- calculer l’adresse de réseau, la diffusion et la plage d’hôtes d’une adresse donnée ;
- utiliser la méthode du **bloc** sans passer par le binaire complet ;
- dire combien d’hôtes contient un préfixe donné ;
- expliquer le rôle de la passerelle par défaut ;
- calculer un masque générique (*wildcard*) ;
- repérer les préfixes spéciaux `/31` et `/32`.

## Prérequis

« Anatomie d’une adresse IPv4 » : octets, binaire, ET logique, adresses privées.

---

## 1. Ce que fait exactement un masque

Un masque est un filtre. Il garde les bits qui identifient le réseau et met à zéro ceux qui
identifient l’hôte.

```
Adresse   192.168.1.25   11000000.10101000.00000001.00011001
Masque    255.255.255.0  11111111.11111111.11111111.00000000
ET        192.168.1.0    11000000.10101000.00000001.00000000
```

Sans masque, un hôte ne peut pas répondre à trois questions fondamentales :

1. Cette destination est-elle sur mon réseau ou ailleurs ?
2. Dois-je envoyer la trame directement à la destination ou à ma passerelle ?
3. Où s’arrête la plage d’adresses que je peux attribuer ?

Un masque faux produit toujours le même symptôme : la machine ping son voisin parfois, mais pas
la passerelle, ou l’inverse. Ce n’est pas un problème de câble.

## 2. Préfixe et masque décimal

Le préfixe est le nombre de bits à 1. Le masque décimal s’écrit en reportant ces 1 sur les quatre
octets :

```
/8    255.0.0.0           /24   255.255.255.0
/9    255.128.0.0         /25   255.255.255.128
/16   255.255.0.0         /26   255.255.255.192
/20   255.255.240.0       /27   255.255.255.224
/22   255.255.252.0       /28   255.255.255.240
/23   255.255.254.0       /29   255.255.255.248
                          /30   255.255.255.252
```

Pour retrouver un octet de masque, on additionne les poids des bits à 1 :

```
/26 → 24 bits pleins + 2 bits
      11000000 = 128 + 64 = 192  → 255.255.255.192
/22 → 16 bits pleins + 6 bits dans le troisième octet
      11111100 = 128+64+32+16+8+4 = 252 → 255.255.252.0
```

Un masque valide est toujours une suite continue de 1 suivie d’une suite continue de 0.
`255.255.255.200` est invalide : 200 s’écrit `11001000`, les 0 sont au milieu.

## 3. La méthode du bloc

C’est la méthode la plus rapide au CCNA. Elle évite de convertir 32 bits à chaque question.

Le **bloc** est le nombre d’adresses de chaque sous-réseau. Dans l’octet où s’arrête le préfixe :

```
bloc = 256 − valeur du masque dans cet octet
```

Exemples :

```
/26 → masque .192 → bloc = 256 − 192 = 64
/27 → masque .224 → bloc = 256 − 224 = 32
/28 → masque .240 → bloc = 256 − 240 = 16
/30 → masque .252 → bloc = 256 − 252 = 4
```

Les sous-réseaux commencent à des multiples du bloc : 0, 64, 128, 192 pour un /26.

Cas d’un `/29` : le masque vaut `255.255.255.248`, donc `bloc = 256 − 248 = 8`. Pour
`10.0.0.13/29`, le plus grand multiple de 8 inférieur à 13 est 8 :

```
Réseau 10.0.0.8 · hôtes .9 à .14 · diffusion .15 · 6 hôtes utilisables
```

Le même calcul s’applique à tous les préfixes : seul l’octet où s’arrête le masque change.

```
Adresse de réseau  = plus grand multiple du bloc ≤ adresse
Diffusion          = réseau + bloc − 1
Premier hôte       = réseau + 1
Dernier hôte       = diffusion − 1
Nombre d’hôtes     = bloc − 2
```

## 4. Exemple guidé : `192.168.1.130/26`

```
Préfixe /26 → masque 255.255.255.192 → bloc 64
Multiples de 64 : 0, 64, 128, 192
130 est entre 128 et 191
```

```
Adresse de réseau   192.168.1.128
Premier hôte        192.168.1.129
Dernier hôte        192.168.1.190
Diffusion           192.168.1.191
Hôtes utilisables   64 − 2 = 62
```

Vérification par le binaire :

```
130 = 10000010
/26 garde les 2 premiers bits de l’octet : 10 → réseau .128
Les 6 bits hôte restants vont de 000000 à 111111 → 64 valeurs
```

Les deux méthodes donnent le même résultat. La méthode du bloc est plus rapide ; le binaire sert
à vérifier et à comprendre.

## 5. Découper un /24 en /26

Un /24 contient 256 adresses. Un /26 en contient 64. Il y a donc :

```
256 / 64 = 4 sous-réseaux
```

```
Sous-réseau   Réseau            Premier hôte      Dernier hôte      Diffusion
1             192.168.1.0       192.168.1.1       192.168.1.62      192.168.1.63
2             192.168.1.64      192.168.1.65      192.168.1.126     192.168.1.127
3             192.168.1.128     192.168.1.129     192.168.1.190     192.168.1.191
4             192.168.1.192     192.168.1.193     192.168.1.254     192.168.1.255
```

Chaque sous-réseau perd 2 adresses : celle du réseau et celle de diffusion. Sur 256 adresses
initiales, il reste `4 × 62 = 248` adresses attribuables.

C’est le coût du découpage : plus on découpe, plus on perd d’adresses en adresses techniques.

## 6. Combien d’hôtes dans un préfixe

La formule est directe :

```
adresses totales = 2^(32 − préfixe)
hôtes utilisables = 2^(32 − préfixe) − 2
```

```
Préfixe   Adresses   Hôtes utilisables
/24       256        254
/25       128        126
/26        64         62
/27        32         30
/28        16         14
/29         8          6
/30         4          2
/31         2          0 (ou 2, voir plus bas)
/32         1          0
```

Deux exceptions à connaître :

- **/31** (RFC 3021) : deux adresses, utilisables toutes les deux sur un lien point à point
  moderne. Pas d’adresse de diffusion ni de réseau « perdue ».
- **/32** : une seule adresse, utilisée pour une route vers un hôte précis ou une interface de
  boucle locale.

En dehors de ces cas, `/30` est le plus petit réseau classique : deux hôtes, typiquement les deux
extrémités d’un lien entre routeurs.

## 7. Passerelle par défaut

La **passerelle par défaut** est l’adresse du routeur sur le même réseau que l’hôte. Elle doit
appartenir à la même plage que l’hôte.

```
Hôte        192.168.1.25/24
Passerelle  192.168.1.1/24     ✔ même réseau
Passerelle  192.168.2.1/24     ✘ réseau différent, injoignable
```

Quand la destination est hors du réseau local, l’hôte construit une trame dont la MAC de
destination est celle de la passerelle, mais dont l’IP de destination reste celle du serveur
distant. La passerelle route ensuite le paquet.

Sans passerelle, un hôte ne peut joindre que son propre sous-réseau. Avec une passerelle fausse,
il ne joint rien du tout.

## 8. Masque générique (*wildcard*)

Le masque générique est le **complément** du masque : là où le masque a un 1, le wildcard a un 0.

```
wildcard = 255.255.255.255 − masque
```

```
Masque /24  255.255.255.0    → wildcard 0.0.0.255
Masque /26  255.255.255.192  → wildcard 0.0.0.63
Masque /25  255.255.255.128  → wildcard 0.0.0.127
```

On le rencontre dans les ACL et dans OSPF. Il ne sert pas à configurer une interface. Retiens
seulement la règle : **inverser les bits**, pas soustraire les octets au hasard.

## 9. Vérifier un masque sur un équipement

Sur un poste Windows, le masque apparaît avec l’adresse :

```
C:\> ipconfig

Carte Ethernet Ethernet :
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.1.25
   Masque de sous-réseau. . . . . . . . . .: 255.255.255.192
   Passerelle par défaut. . . . . . . . . .: 192.168.1.1
```

Ici l’hôte est en `/26`. Sa passerelle doit être dans `192.168.1.0/26`, par exemple
`192.168.1.1`. Une passerelle `192.168.1.65` serait dans un autre sous-réseau et serait
injoignable sans route.

Sur un routeur Cisco, deux commandes donnent le masque et l’état :

```
Router# show ip interface GigabitEthernet0/0
GigabitEthernet0/0 is up, line protocol is up
  Internet address is 192.168.1.1/24
  Broadcast address is 255.255.255.255
```

```
Router# show ip route
Codes: C - connected, S - static, O - OSPF

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
```

La route `C` est créée automatiquement à partir de l’adresse et du masque de l’interface. Si le
masque est faux, la route l’est aussi : le routeur croit couvrir un réseau qui ne lui appartient
pas.

## 10. Exemple chiffré : un /22

`172.16.4.130/22`.

```
/22 → masque 255.255.252.0
Octet concerné : le troisième (252)
bloc = 256 − 252 = 4
Multiples de 4 : 0, 4, 8, 12, …
4 est un multiple → réseau 172.16.4.0
```

```
Adresse de réseau   172.16.4.0
Premier hôte        172.16.4.1
Dernier hôte        172.16.7.254
Diffusion           172.16.7.255
Adresses totales    2^(32−22) = 2^10 = 1 024
Hôtes utilisables   1 024 − 2 = 1 022
```

Le bloc de 4 s’applique au troisième octet : le réseau couvre `172.16.4.x` à `172.16.7.x`. C’est
ce que beaucoup ratent : le bloc ne se limite pas à l’octet où on le calcule, il s’étend sur les
octets suivants.

## 11. Erreurs fréquentes

1. **« /26 donne 64 hôtes. »** Non, 64 **adresses**, donc 62 hôtes. Les deux adresses perdues
   sont le réseau et la diffusion.
2. **« L’adresse .255 est toujours la diffusion. »** Seulement si le réseau se termine sur un
   multiple de 256. Dans un /26, `.63`, `.127`, `.191` et `.255` sont des diffusions.
3. **« Un masque /24 et un /25, c’est presque pareil. »** Non : le /25 coupe le réseau en deux
   et change la passerelle valide. Une machine en /25 avec une passerelle en /24 ne sort plus.
4. **« On peut mettre la passerelle n’importe où. »** Elle doit être dans le même sous-réseau
   que l’hôte, sinon l’hôte ne peut pas l’atteindre au niveau 2.
5. **« Le wildcard est le masque inversé octet par octet. »** Non, c’est le complément **bit à
   bit**. Pour /26 : `0.0.0.63`, pas `0.0.0.192`.

## 12. Résumé

- Masque = suite de 1 (réseau) puis de 0 (hôte).
- Préfixe et masque décimal sont deux écritures du même filtre.
- Méthode du bloc : `bloc = 256 − octet du masque`.
- Réseau = multiple du bloc ; diffusion = réseau + bloc − 1.
- Hôtes utilisables = `2^(32−préfixe) − 2`, sauf /31 et /32.
- Un /24 découpé en /26 donne 4 sous-réseaux de 62 hôtes.
- La passerelle doit être dans le même sous-réseau que l’hôte.
- Wildcard = complément bit à bit du masque.

## 13. Vérifie ta compréhension

**1.** Donne réseau, premier hôte, dernier hôte et diffusion pour `10.1.1.200/27`.

**2.** Combien de sous-réseaux /28 contient un /24, et combien d’hôtes chacun ?

**3.** Un hôte est en `192.168.1.70/26` avec la passerelle `192.168.1.1`. Peut-il sortir de son
réseau ?

### Réponses

**1.** /27 → bloc 32. Multiples : 0, 32, 64, 96, 128, 160, 192, 224. 200 est dans `192–223` :
réseau `10.1.1.192`, premier hôte `.193`, dernier hôte `.222`, diffusion `.223`.

**2.** Un /24 fait 256 adresses, un /28 en fait 16 : `256 / 16 = 16` sous-réseaux, chacun avec
`16 − 2 = 14` hôtes.

**3.** Non. `192.168.1.70/26` est dans le sous-réseau `192.168.1.64/26` (64 à 127). La passerelle
`192.168.1.1` est dans `192.168.1.0/26`, un autre sous-réseau : l’hôte ne peut pas l’atteindre
directement. Il faut une passerelle entre `.65` et `.126`, par exemple `.65`.
