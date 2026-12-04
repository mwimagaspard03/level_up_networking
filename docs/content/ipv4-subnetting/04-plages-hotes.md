# Calculer les plages d’hôtes

## Objectifs

À la fin de cette leçon, tu sais :

- calculer la plage d’hôtes d’un sous-réseau sans erreur ;
- distinguer adresse de réseau, adresses d’hôtes et adresse de diffusion ;
- retrouver une plage à partir d’un préfixe et d’une adresse quelconque ;
- vérifier qu’une adresse est attribuable avant de la configurer ;
- dimensionner une plage DHCP ou un pool d’adresses ;
- traiter les cas `/30`, `/31` et `/32` ;
- repérer les adresses qui provoquent un conflit.

## Prérequis

« Les masques de sous-réseau » et « Découper un réseau en sous-réseaux ». La méthode du bloc et
la formule `2^(32−p) − 2` doivent être acquises.

---

## 1. Les trois types d’adresses d’un sous-réseau

Dans chaque sous-réseau, les adresses se répartissent en trois catégories.

```
Adresse de réseau     tous les bits hôte à 0     identifie le sous-réseau
Adresses d’hôtes      bits hôte intermédiaires   attribuables aux machines
Adresse de diffusion  tous les bits hôte à 1     joint tous les hôtes du sous-réseau
```

Exemple `192.168.1.0/24` :

```
192.168.1.0      réseau
192.168.1.1      premier hôte
…
192.168.1.254    dernier hôte
192.168.1.255    diffusion
```

Une machine ne peut pas utiliser l’adresse de réseau ni celle de diffusion. Les configurer
provoque un conflit ou un comportement imprévisible : la pile IP ne sait pas si l’adresse désigne
une machine ou un groupe.

## 2. La formule de la plage

Pour un préfixe `/p` :

```
taille du bloc     = 2^(32 − p)
adresse réseau     = plus grand multiple de la taille ≤ adresse
diffusion          = réseau + taille − 1
premier hôte       = réseau + 1
dernier hôte       = diffusion − 1
hôtes utilisables  = taille − 2
```

La seule difficulté est de trouver le réseau. La méthode du bloc le donne directement :

```
bloc = 256 − valeur du masque dans l’octet où s’arrête le préfixe
```

## 3. Exemple pas à pas : `172.16.35.200/20`

```
/20 → masque 255.255.240.0
Octet concerné : le troisième (240)
bloc = 256 − 240 = 16
Multiples de 16 : 0, 16, 32, 48, …
35 est entre 32 et 47 → réseau 172.16.32.0
```

```
Adresse de réseau   172.16.32.0
Premier hôte        172.16.32.1
Dernier hôte        172.16.47.254
Diffusion           172.16.47.255
Adresses totales    2^12 = 4 096
Hôtes utilisables   4 094
```

Le bloc de 16 dans le troisième octet signifie que le réseau couvre 16 valeurs de cet octet :
32 à 47. Le quatrième octet va de 0 à 255 dans chacune. C’est la source d’erreur principale :
on croit que la plage s’arrête à `172.16.32.255`.

## 4. Tableau de référence d’un /24

Le /24 est le cas le plus fréquent en laboratoire. Voici les découpages courants.

```
/25 → 2 blocs de 128 · 126 hôtes
.0      réseau      .1   – .126     hôtes      .127 diffusion
.128    réseau      .129 – .254     hôtes      .255 diffusion

/26 → 4 blocs de 64 · 62 hôtes
.0      réseau      .1   – .62      hôtes      .63  diffusion
.64     réseau      .65  – .126     hôtes      .127 diffusion
.128    réseau      .129 – .190     hôtes      .191 diffusion
.192    réseau      .193 – .254     hôtes      .255 diffusion

/27 → 8 blocs de 32 · 30 hôtes
.0      réseau      .1   – .30      hôtes      .31  diffusion
.32     réseau      .33  – .62      hôtes      .63  diffusion
.64     réseau      .65  – .94      hôtes      .95  diffusion
.96     réseau      .97  – .126     hôtes      .127 diffusion
.128    réseau      .129 – .158     hôtes      .159 diffusion
.160    réseau      .161 – .190     hôtes      .191 diffusion
.192    réseau      .193 – .222     hôtes      .223 diffusion
.224    réseau      .225 – .254     hôtes      .255 diffusion

/28 → 16 blocs de 16 · 14 hôtes
.0      réseau      .1   – .14      hôtes      .15  diffusion
.16     réseau      .17  – .30      hôtes      .31  diffusion
.32     réseau      .33  – .46      hôtes      .47  diffusion
…

/29 → 32 blocs de 8 · 6 hôtes
.0      réseau      .1   – .6       hôtes      .7   diffusion
.8      réseau      .9   – .14      hôtes      .15  diffusion
.16     réseau      .17  – .22      hôtes      .23  diffusion
…

/30 → 64 blocs de 4 · 2 hôtes
.0      réseau      .1   – .2       hôtes      .3   diffusion
.4      réseau      .5   – .6       hôtes      .7   diffusion
.8      réseau      .9   – .10      hôtes      .11  diffusion
…
```

Deux constantes à mémoriser :

- la diffusion est toujours **réseau + bloc − 1** ;
- le dernier hôte est toujours **diffusion − 1**.

## 5. Vérifier une adresse avant de l’attribuer

Une adresse est attribuable si elle est comprise entre le premier et le dernier hôte du
sous-réseau. Trois tests rapides :

**1.** Est-elle un multiple du bloc ? Si oui, c’est peut-être une adresse de réseau.

**2.** Est-elle juste avant un multiple du bloc ? Si oui, c’est peut-être une diffusion.

**3.** Est-elle déjà utilisée ? Un `ping` ou un scan ARP le révèle, mais seul un inventaire fiable
évite les doublons.

Exemple : `10.0.0.130/26`.

```
/26 → bloc 64 · multiples 0, 64, 128, 192
130 est dans le bloc .128
Réseau .128 · diffusion .191 · hôtes .129 – .190
130 est un hôte valide ✔
```

Contre-exemple : `10.0.0.128/26` est l’adresse de réseau, pas un hôte.

## 6. Plage DHCP et passerelle

Un serveur DHCP distribue une plage d’adresses à l’intérieur d’un sous-réseau. Il faut exclure :

- l’adresse de réseau ;
- l’adresse de diffusion ;
- l’adresse de la passerelle ;
- les adresses des serveurs et équipements configurés en fixe.

Exemple `192.168.10.0/24` :

```
Passerelle        192.168.10.1
Serveur DNS       192.168.10.10
Imprimante        192.168.10.20
Plage DHCP        192.168.10.100 – 192.168.10.200
Réservé plus tard 192.168.10.201 – 192.168.10.254
```

La plage DHCP ne doit jamais inclure la passerelle : un bail attribué à un poste sur l’adresse
de la passerelle coupe le réseau pour tout le monde.

Sur un routeur Cisco, la configuration correspondante :

```
Router(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.99
Router(config)# ip dhcp pool LAN
Router(dhcp-config)# network 192.168.10.0 255.255.255.0
Router(dhcp-config)# default-router 192.168.10.1
Router(dhcp-config)# dns-server 192.168.10.10
```

`excluded-address` retire les adresses fixes de la plage distribuable. Le pool ne distribue que
les adresses restantes.

## 7. Les cas `/30`, `/31`, `/32`

**`/30`** — 4 adresses, 2 hôtes. C’est le préfixe classique d’un lien entre deux routeurs.

```
10.0.0.4/30 → réseau .4 · hôtes .5 et .6 · diffusion .7
```

**`/31`** — 2 adresses, les deux utilisables sur un lien point à point (RFC 3021). Pas de
réseau ni de diffusion « perdus ». Certains équipements anciens le refusent. Sur un réseau de
50 liens série, un /31 économise 100 adresses par rapport à un /30 : le gain est réel à l’échelle
d’un opérateur, marginal sur un site unique.

**`/32`** — 1 adresse. Utilisé pour une route vers un hôte précis ou une interface de boucle
locale. On ne peut pas y placer deux machines.

```
Router(config)# interface Loopback0
Router(config-if)# ip address 10.255.255.1 255.255.255.255
```

Une interface de boucle locale reste `up` même si un câble tombe : elle sert d’identifiant stable
au routeur, notamment pour OSPF et BGP.

## 8. Exemple chiffré : dimensionner un site

Un site doit accueillir 120 postes, 8 serveurs et 6 imprimantes. Il faut aussi une passerelle.

```
Besoins fixes : 8 serveurs + 6 imprimantes + 1 passerelle = 15
Besoins DHCP : 120
Total hôtes  : 135
```

Quel préfixe ?

```
/24 → 254 hôtes ✔
/25 → 126 hôtes ✘ (insuffisant)
```

Un `/24` suffit, avec de la marge. Si le site doit être découpé en deux VLAN de 70 postes chacun,
un `/25` par VLAN suffit : 126 hôtes chacun.

```
VLAN 10 : 192.168.10.0/25   hôtes .1 – .126
VLAN 20 : 192.168.10.128/25 hôtes .129 – .254
```

Chaque VLAN a sa passerelle : `.1` pour le VLAN 10, `.129` pour le VLAN 20. La passerelle doit
être dans le même `/25` que les hôtes qu’elle sert.

## 9. Vérifier sur une machine

Sur Windows, l’adresse et le masque permettent de déduire la plage :

```
C:\> ipconfig

Carte Ethernet Ethernet :
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.10.37
   Masque de sous-réseau. . . . . . . . . .: 255.255.255.224
   Passerelle par défaut. . . . . . . . . .: 192.168.10.33
```

```
/27 → bloc 32
37 est dans le bloc .32 → réseau .32, diffusion .63, hôtes .33 – .62
Passerelle .33 ✔ dans la plage
```

Tester la passerelle et un voisin :

```
C:\> ping 192.168.10.33
C:\> ping 192.168.10.62
```

Si la passerelle répond mais qu’un hôte d’un autre sous-réseau ne répond pas, le problème est au
niveau du routage, pas du masque local.

Sur un switch, la table des adresses confirme le masque configuré :

```
Switch# show ip interface brief
Interface              IP-Address      OK? Method Status   Protocol
Vlan10                 192.168.10.33   YES manual up       up
```

## 10. Erreurs fréquentes

1. **« .254 est toujours le dernier hôte. »** Seulement dans un /24. Dans un /26, le dernier
   hôte est `.62`, `.126`, `.190` ou `.254` selon le bloc.
2. **« La passerelle peut être l’adresse de réseau. »** Non. Une adresse de réseau n’est pas
   attribuable, même à un routeur.
3. **« Un /30 offre 4 hôtes. »** Non, 2. Les deux autres adresses sont le réseau et la diffusion.
4. **« Une adresse dans la plage DHCP peut être fixe. »** Non : le serveur peut la distribuer à
   un autre poste et créer un conflit. Les adresses fixes se placent hors de la plage DHCP.
5. **« Le masque se déduit de l’adresse. »** Non. C’est le masque qui définit le réseau. La même
   adresse dans deux masques différents appartient à deux réseaux différents.

## 11. Résumé

- Trois catégories : réseau, hôtes, diffusion.
- Plage utile = réseau + 1 à diffusion − 1.
- Diffusion = réseau + bloc − 1 ; hôtes = bloc − 2.
- Le bloc s’étend sur les octets suivants, pas seulement sur l’octet calculé.
- Une adresse fixe se place hors de la plage DHCP.
- `/30` = 2 hôtes, `/31` = 2 hôtes sans réseau ni diffusion, `/32` = 1 adresse.
- La passerelle doit être dans le même sous-réseau que les hôtes.

## 12. Vérifie ta compréhension

**1.** Donne la plage d’hôtes complète de `192.168.7.100/28`.

**2.** Un sous-réseau doit contenir 60 hôtes. Quel préfixe choisir, et combien d’adresses
gaspille-t-on ?

**3.** `10.10.10.255/23` est-elle une adresse de diffusion ? Justifie.

### Réponses

**1.** /28 → bloc 16. 100 est dans `96–111` : réseau `192.168.7.96`, premier hôte `.97`,
dernier hôte `.110`, diffusion `.111`.

**2.** `/26` donne 62 hôtes, suffisant. Il reste `64 − 62 = 2` adresses non attribuables
(réseau et diffusion). Un `/27` ne donnerait que 30 hôtes, insuffisant.

**3.** Non. `/23` a un bloc de 2 dans le troisième octet : le réseau est `10.10.10.0/23`, qui
couvre `10.10.10.0` à `10.10.11.255`. La diffusion est `10.10.11.255`. `10.10.10.255` est un
hôte valide, car le troisième octet peut encore augmenter.
