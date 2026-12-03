# Découper un réseau en sous-réseaux

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi on découpe un réseau en sous-réseaux ;
- calculer le nombre de sous-réseaux et d’hôtes selon les bits empruntés ;
- découper un réseau en sous-réseaux de taille égale (FLSM) ;
- concevoir un plan d’adressage VLSM à partir de besoins exprimés ;
- vérifier qu’aucune plage ne se chevauche ;
- éviter le gaspillage d’adresses et les erreurs de passerelle ;
- choisir le préfixe adapté à un lien point à point.

## Prérequis

« Anatomie d’une adresse IPv4 » et « Les masques de sous-réseau ». La méthode du bloc doit être
acquise.

---

## 1. Pourquoi découper

Un réseau plat, par exemple `192.168.1.0/24` avec 200 machines, fonctionne. Il pose pourtant
quatre problèmes.

**Diffusion.** Une trame de diffusion sort sur tous les ports du même VLAN. Avec 200 machines,
chaque poste traite les diffusions de tous les autres.

**Sécurité.** Toutes les machines sont dans le même domaine de diffusion. Un poste compromis
peut analyser le trafic de ses voisins plus facilement.

**Organisation.** Comptabilité, invités et serveurs n’ont pas les mêmes règles d’accès. Sans
découpage, on ne peut pas appliquer de politique par service.

**Géographie.** Deux bâtiments reliés par un lien loué n’ont pas besoin d’un seul réseau plat :
un sous-réseau par site simplifie le routage et le diagnostic.

Découper, c’est transformer un bloc d’adresses en plusieurs réseaux IP distincts. Chaque
sous-réseau devient un domaine de diffusion et une entrée de routage.

## 2. Emprunter des bits

Un préfixe `/p` réserve `p` bits au réseau et `32 − p` bits à l’hôte. Pour créer des
sous-réseaux, on **emprunte** `n` bits à la partie hôte :

```
nouveau préfixe = p + n
bits réseau     = p + n
bits hôte       = 32 − p − n
```

```
sous-réseaux   = 2^n
hôtes utiles   = 2^(32 − p − n) − 2
```

Exemple : `192.168.10.0/24`, on emprunte 2 bits.

```
n = 2  → 2^2 = 4 sous-réseaux
hôtes  = 2^6 − 2 = 64 − 2 = 62
nouveau préfixe = /26
```

Chaque sous-réseau a donc 64 adresses, dont 62 attribuables.

## 3. Découpage à taille égale (FLSM)

FLSM (*Fixed Length Subnet Mask*) : tous les sous-réseaux ont le même masque. C’est simple, mais
gaspilleur quand les besoins sont inégaux.

`192.168.10.0/24` découpé en quatre `/26` :

```
Sous-réseau   Réseau             Plage d’hôtes              Diffusion
1             192.168.10.0       192.168.10.1    – .62      192.168.10.63
2             192.168.10.64      192.168.10.65   – .126     192.168.10.127
3             192.168.10.128     192.168.10.129  – .190     192.168.10.191
4             192.168.10.192     192.168.10.193  – .254     192.168.10.255
```

Le quatrième octet porte toute la découpe : le bloc vaut 64.

Autre exemple : `172.16.0.0/16` découpé en 16 sous-réseaux.

```
n = 4        → 2^4 = 16 sous-réseaux
nouveau /20  → hôtes = 2^12 − 2 = 4 094
bloc dans le troisième octet = 256 − 240 = 16
```

```
Sous-réseau 1   172.16.0.0/20     hôtes 172.16.0.1   – 172.16.15.254
Sous-réseau 2   172.16.16.0/20    hôtes 172.16.16.1  – 172.16.31.254
Sous-réseau 3   172.16.32.0/20    hôtes 172.16.32.1  – 172.16.47.254
…
Sous-réseau 16  172.16.240.0/20   hôtes 172.16.240.1 – 172.16.255.254
```

La diffusion du premier est `172.16.15.255`, pas `172.16.0.255`. Le bloc de 16 s’étend sur tout
le troisième octet, puis sur le quatrième.

## 4. Choisir le bon nombre de bits

On part du besoin, pas du masque. Deux questions :

1. Combien de sous-réseaux faut-il ?
2. Combien d’hôtes dans le plus grand sous-réseau ?

Exemple : une entreprise a un `/24` et veut 6 sous-réseaux, dont un de 40 machines.

```
6 sous-réseaux → 2^2 = 4 (trop peu), 2^3 = 8 (suffisant) → n = 3 → /27
/27 → 30 hôtes par sous-réseau
```

30 hôtes ne suffisent pas pour 40. Il faut donc emprunter moins de bits :

```
/26 → 4 sous-réseaux, 62 hôtes → assez d’hôtes, mais pas assez de sous-réseaux
```

Le besoin est incompatible avec un `/24` : il faut un bloc plus grand, par exemple un `/23`
(512 adresses), ou revoir le découpage. C’est un calcul à faire **avant** de configurer.

Règle : le nombre d’hôtes impose le préfixe maximal ; le nombre de sous-réseaux impose le
préfixe minimal. Si les deux se contredisent, le bloc d’origine est trop petit.

## 5. VLSM : des sous-réseaux de tailles différentes

VLSM (*Variable Length Subnet Mask*) attribue à chaque segment le préfixe dont il a besoin.
C’est la norme en entreprise : un lien entre deux routeurs n’a pas besoin de 254 adresses.

Méthode :

1. Lister les besoins, du plus grand au plus petit.
2. Choisir pour chacun le plus petit préfixe qui couvre le besoin.
3. Allouer les blocs dans l’ordre, en partant du début du réseau.
4. Vérifier que chaque bloc commence à un multiple de sa taille.

Exemple : `192.168.1.0/24` à répartir.

```
Besoin               Préfixe   Adresses   Hôtes utiles
100 postes           /25       128        126
50 postes            /26        64         62
20 postes            /27        32         30
Lien routeur-routeur /30         4          2
```

Allocation :

```
Service      Réseau             Hôtes                       Diffusion
100 postes   192.168.1.0/25     192.168.1.1   – .126        192.168.1.127
50 postes    192.168.1.128/26   192.168.1.129 – .190        192.168.1.191
20 postes    192.168.1.192/27   192.168.1.193 – .222        192.168.1.223
Lien WAN     192.168.1.224/30   192.168.1.225 – .226        192.168.1.227
Libre        192.168.1.228 – .255
```

Vérification : chaque réseau commence à un multiple de sa taille.

```
.0   multiple de 128 ✔
.128 multiple de 64  ✔
.192 multiple de 32  ✔
.224 multiple de 4   ✔
```

Un bloc mal aligné chevauche le précédent. Par exemple `192.168.1.200/27` serait invalide :
200 n’est pas un multiple de 32 ; le vrai réseau serait `192.168.1.192/27`, déjà pris.

## 6. VLSM sur un bloc plus grand

`10.0.0.0/16` pour quatre sites :

```
Site A : 500 hôtes → /23 (510)
Site B : 200 hôtes → /24 (254)
Site C :  50 hôtes → /26 (62)
Lien A-B :  2 hôtes → /30 (2)
```

Allocation :

```
Site A    10.0.0.0/23      10.0.0.1    – 10.0.1.254      diffusion 10.0.1.255
Site B    10.0.2.0/24      10.0.2.1    – 10.0.2.254      diffusion 10.0.2.255
Site C    10.0.3.0/26      10.0.3.1    – 10.0.3.62       diffusion 10.0.3.63
Lien      10.0.3.64/30     10.0.3.65   – 10.0.3.66       diffusion 10.0.3.67
```

Le `/23` du site A couvre deux valeurs du troisième octet : `10.0.0.x` et `10.0.1.x`. Le site B
commence donc à `10.0.2.0`, pas à `10.0.1.0` : ce serait un chevauchement.

## 7. Le cas du lien point à point

Un lien entre deux routeurs ne transporte que deux adresses. Le préfixe adapté est `/30` :

```
10.0.3.64/30 → réseau .64, hôtes .65 et .66, diffusion .67
```

Certains ingénieurs utilisent `/31` (RFC 3021) pour économiser deux adresses. Les deux extrémités
utilisent alors `.64` et `.65`, sans adresse de réseau ni de diffusion. Cela fonctionne sur les
liaisons point à point modernes, mais tous les équipements ne le supportent pas. En examen,
`/30` reste la réponse attendue sauf mention contraire.

Ne jamais mettre un `/24` sur un lien entre deux routeurs : 252 adresses perdues, et un domaine
de diffusion inutile.

## 8. VLSM exige un protocole sans classe

Un protocole de routage **avec classe** (RIPv1, IGRP) ne transporte pas le masque dans ses mises
à jour. Il suppose que chaque réseau a le masque de sa classe historique. Il ne peut donc pas
annoncer un `/26` ou un `/30`.

Un protocole **sans classe** (RIPv2, OSPF, EIGRP, BGP) transporte le masque. C’est une condition
nécessaire au VLSM.

Conséquence pratique : si un réseau VLSM « ne route pas » alors que les interfaces sont correctes,
vérifie d’abord que le protocole de routage envoie bien les masques.

## 9. Vérifier un plan d’adressage

Trois contrôles suffisent.

**1. Alignement.** Chaque réseau commence à un multiple de la taille de son bloc.

**2. Non-chevauchement.** La diffusion d’un bloc est strictement inférieure au réseau du suivant.

**3. Passerelle.** Chaque passerelle appartient au même sous-réseau que les hôtes qu’elle sert.

```
Bloc A  .0   /25 → diffusion .127
Bloc B  .128 /26 → commence .128 > .127 ✔
```

Un tableur ou un script fait ce contrôle mieux qu’un humain. Sur un projet réel, on documente le
plan avant de configurer.

## 10. Exemple chiffré : découpage en 8

`192.168.20.0/24` en 8 sous-réseaux égaux.

```
n = 3 → 2^3 = 8 sous-réseaux
/27 → 32 adresses, 30 hôtes
bloc = 32
```

```
N°   Réseau             Premier hôte       Dernier hôte       Diffusion
1    192.168.20.0       192.168.20.1       .30                .31
2    192.168.20.32      192.168.20.33      .62                .63
3    192.168.20.64      192.168.20.65      .94                .95
4    192.168.20.96      192.168.20.97      .126               .127
5    192.168.20.128     192.168.20.129     .158               .159
6    192.168.20.160     192.168.20.161     .190               .191
7    192.168.20.192     192.168.20.193     .222               .223
8    192.168.20.224     192.168.20.225     .254               .255
```

Total utilisable : `8 × 30 = 240` adresses. Les 16 adresses perdues sont les 8 réseaux et les
8 diffusions.

## 11. Erreurs fréquentes

1. **« On peut choisir n’importe où commence un sous-réseau. »** Non : il doit être aligné sur
   la taille du bloc. `192.168.1.10/26` n’est pas un réseau, c’est une adresse dans
   `192.168.1.0/26`.
2. **« Le sous-réseau zéro est interdit. »** Cette règle date des anciens protocoles avec
   classe. Aujourd’hui, `192.168.1.0/26` est parfaitement valide et couramment utilisé.
3. **« VLSM économise des adresses, donc on peut dépasser le bloc. »** Non. VLSM répartit un
   bloc existant. La somme des tailles doit tenir dans le bloc d’origine.
4. **« Un /30 a 4 hôtes. »** Non, 4 adresses, dont 2 utilisables. Le réseau et la diffusion sont
   réservés.
5. **« Changer le masque d’une interface ne change que cette interface. »** Faux : cela change
   la route connectée, la passerelle valide et le comportement de tous les hôtes du segment.

## 12. Résumé

- Découper = créer plusieurs réseaux IP, chacun avec son domaine de diffusion.
- `n` bits empruntés donnent `2^n` sous-réseaux et `2^(32−p−n) − 2` hôtes.
- FLSM : même masque partout, simple mais gaspilleur.
- VLSM : un préfixe par besoin, du plus grand au plus petit.
- Chaque bloc doit être aligné sur sa taille et ne pas chevaucher le précédent.
- Un lien routeur-routeur se dimensionne en `/30`, ou `/31` si supporté.
- VLSM exige un protocole de routage sans classe.

## 13. Vérifie ta compréhension

**1.** `192.168.5.0/24` est découpé en 4 sous-réseaux égaux. Donne le préfixe, le nombre d’hôtes
par sous-réseau et la diffusion du troisième.

**2.** Un site a besoin de 300 hôtes. Quel est le plus petit préfixe qui convient ?

**3.** `10.0.0.0/16` doit accueillir un site de 500 postes puis un site de 200 postes. Donne les
deux réseaux sans chevauchement.

### Réponses

**1.** 4 sous-réseaux → 2 bits → `/26`. Chacun a `2^6 − 2 = 62` hôtes. Troisième sous-réseau :
`192.168.5.128/26`, diffusion `192.168.5.191`.

**2.** `2^9 − 2 = 510` hôtes pour un `/23` ; `2^8 − 2 = 254` pour un `/24`, insuffisant. Le plus
petit préfixe est donc **/23**.

**3.** Site A : `10.0.0.0/23` (510 hôtes, diffusion `10.0.1.255`). Site B : `10.0.2.0/24`
(254 hôtes). Le site B ne peut pas commencer à `10.0.1.0` : cette plage est déjà couverte par le
`/23` du site A.
