# Routes statiques et route par défaut

## Objectifs

À la fin de cette leçon, tu sais :

- écrire une route statique vers un réseau, un hôte ou une route par défaut ;
- choisir entre prochain saut, interface de sortie, ou les deux ;
- agréger plusieurs réseaux en une route résumé ;
- créer une route statique flottante de secours ;
- configurer une route statique IPv6 ;
- vérifier et dépanner une route statique absente de la table ;
- expliquer pourquoi une route statique ne suffit pas sans route de retour.

## Prérequis

« La table de routage et la décision de routage ». Savoir lire `[AD/métrique]` et appliquer le
plus long préfixe.

---

## 1. Quand utiliser une route statique

Une route statique est écrite à la main. Elle ne s’adapte pas aux pannes, mais elle est simple,
prévisible et peu coûteuse.

```
Usage typique
Petit réseau avec peu de routeurs
Lien vers un fournisseur d’accès (route par défaut)
Route de secours (flottante)
Destination unique ou temporaire
Réseau sans protocole de routage dynamique
```

Sur un grand réseau, les routes statiques deviennent ingérables : chaque ajout de réseau doit
être répercuté sur tous les routeurs. C’est le rôle d’OSPF.

## 2. Syntaxe

```
ip route <réseau> <masque> <prochain-saut | interface> [distance administrative]
```

Exemples :

```
ip route 10.0.0.0 255.0.0.0 192.168.1.2
ip route 10.0.0.0 255.0.0.0 GigabitEthernet0/1
ip route 10.0.0.0 255.0.0.0 GigabitEthernet0/1 192.168.1.2
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

```
10.0.0.0 255.0.0.0        destination et masque
192.168.1.2              prochain saut
GigabitEthernet0/1       interface de sortie
0.0.0.0 0.0.0.0          route par défaut
```

La route est installée seulement si le prochain saut est joignable. Une faute de frappe dans
l’adresse du prochain saut rend la route inactive.

## 3. Prochain saut ou interface de sortie

**Prochain saut** — le plus courant sur Ethernet :

```
ip route 10.0.0.0 255.0.0.0 192.168.1.2
```

Le routeur résout `192.168.1.2` par ARP et construit la trame avec la MAC du voisin. C’est
robuste : si le lien change, l’ARP trouve le nouveau voisin.

**Interface de sortie seule** :

```
ip route 10.0.0.0 255.0.0.0 GigabitEthernet0/1
```

Le routeur doit résoudre la destination finale par ARP sur cette interface. Sur un lien
point à point, cela fonctionne. Sur un LAN Ethernet, cela peut provoquer une entrée ARP par
destination et saturer la table : à éviter.

**Les deux** :

```
ip route 10.0.0.0 255.0.0.0 GigabitEthernet0/1 192.168.1.2
```

Le prochain saut est explicite et l’interface évite une résolution récursive. C’est la forme la
plus déterministe, utile quand le prochain saut est sur un lien direct.

## 4. Route par défaut

```
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Elle s’affiche `S*` dans la table :

```
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

Le `*` signifie « route candidate par défaut ». Le routeur l’utilise quand aucune route plus
précise ne correspond.

Sur un routeur de bordure, c’est la seule route nécessaire vers Internet :

```
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Il n’a pas besoin des 900 000 routes d’Internet. Le fournisseur s’en charge.

## 5. Route résumé

Quatre réseaux contigus peuvent être annoncés en une seule route.

```
172.16.0.0/24
172.16.1.0/24
172.16.2.0/24
172.16.3.0/24
```

Les deux premiers octets sont communs. Le troisième varie de 0 à 3, soit 2 bits :

```
masque = 24 − 2 = /22
réseau = 172.16.0.0/22   (255.255.252.0)
```

```
ip route 172.16.0.0 255.255.252.0 192.168.1.2
```

Une seule entrée remplace quatre. Vérification : le bloc doit commencer à un multiple de sa
taille. `172.16.0.0/22` couvre `172.16.0.0` à `172.16.3.255`.

Si les réseaux ne sont pas contigus, un résumé unique créerait des trous : il faut alors plusieurs
routes ou un protocole dynamique.

## 5 bis. Résumé et route par défaut ensemble

Un routeur de bordure utilise souvent les deux :

```
ip route 0.0.0.0 0.0.0.0 203.0.113.1          Internet
ip route 172.16.0.0 255.255.0.0 10.0.12.2      siège distant
```

Le trafic vers `172.16.5.20` prend la route `/16`, plus spécifique. Tout le reste part vers le
fournisseur. La route par défaut n’écrase jamais un résumé : elle ne s’applique qu’en dernier
recours. C’est exactement l’ordre voulu.

L’inverse est faux : un résumé trop large, par exemple `172.16.0.0/12`, attire aussi le trafic de
réseaux qui ne sont pas à vous. Un résumé se calcule sur des blocs contigus et alignés, jamais
« au plus large ». Un résumé mal calculé ne se voit pas dans `show ip route` : la table paraît
correcte, et pourtant des paquets partent vers un voisin qui ne les connaît pas.

## 6. Route statique flottante

Une route flottante est une route de secours, avec une distance administrative plus élevée que la
route principale.

```
ip route 10.0.0.0 255.0.0.0 192.168.1.2          AD 1 par défaut
ip route 10.0.0.0 255.0.0.0 192.168.2.2 200      secours, AD 200
```

Tant que la première est active, la seconde reste invisible dans la table. Si le lien principal
tombe, la route à AD 200 est installée.

```
R1# show ip route 10.0.0.0
Routing entry for 10.0.0.0/8
  Known via "static", distance 200, metric 0
```

Une route flottante ne bascule que si la route principale disparaît. Elle ne teste pas la qualité
du lien : si le lien est up mais le voisin mort, elle ne prend pas le relais sans mécanisme de
suivi (*tracking*, IP SLA).

## 7. IPv6

Le principe est identique :

```
ipv6 route 2001:db8:2::/64 2001:db8:1::2
ipv6 route ::/0 2001:db8:1::1
```

```
ipv6 unicast-routing
```

`ipv6 unicast-routing` est obligatoire pour que le routeur transmette des paquets IPv6. Sans
elle, les routes peuvent exister mais aucun paquet n’est routé.

## 7 bis. Route hôte et route nommée

Une route vers une seule machine utilise le masque `/32` :

```
ip route 10.1.2.55 255.255.255.255 192.168.1.2
```

Le routeur l’affiche `10.1.2.55/32`. Elle gagne contre toute route de réseau plus large, par la
règle du plus long préfixe. Usage typique : détourner un serveur précis vers un autre lien.

Une route peut porter un nom, utile quand plusieurs chemins existent :

```
ip route 10.0.0.0 255.0.0.0 192.168.1.2 name LIEN-PRINCIPAL
ip route 10.0.0.0 255.0.0.0 192.168.2.2 200 name LIEN-SECOURS
```

```
R1# show ip route 10.0.0.0
  Known via "static", distance 1, metric 0, name LIEN-PRINCIPAL
```

Le nom apparaît dans `show ip route`. Il ne change pas le routage ; il documente la décision.

## 7 ter. Vérifier de bout en bout

Une route présente dans la table ne prouve pas que le trafic passe. Trois commandes répondent à
trois questions différentes :

```
show ip route 10.0.0.5        quelle route est choisie ?
ping 10.0.0.5                 la destination répond-elle ?
traceroute 10.0.0.5           par où passe le paquet, et où il s’arrête ?
```

`traceroute` affiche chaque saut avec son temps de réponse. Un saut qui répond `* * *` puis un
saut suivant qui répond signale souvent un routeur qui filtre l’ICMP, pas une panne. Ce sont les
trois derniers sauts qui comptent.

Un ping qui échoue alors que la route existe peut venir d’une ACL, d’un pare-feu ou d’une route de
retour absente. La table ne voit que l’aller.

## 8. Vérifier une route statique

```
R1# show ip route static
Codes: S - static

S    10.0.0.0/8 [1/0] via 192.168.1.2
S*   0.0.0.0/0 [1/0] via 203.0.113.1
```

```
R1# show running-config | include ip route
ip route 10.0.0.0 255.0.0.0 192.168.1.2
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Une route configurée mais absente de `show ip route` a un problème de prochain saut. Vérifier :

```
show ip interface brief        l’interface du prochain saut est-elle up ?
show ip route <next-hop>       le prochain saut est-il joignable ?
ping <next-hop>                répond-il ?
```

## 9. Le retour compte autant que l’aller

Une route statique ne configure qu’un sens. Si R1 ajoute une route vers le réseau de R2 mais que
R2 n’a pas de route vers le réseau de R1, le ping échoue.

```
R1 ─────────── R2 ─────────── LAN 2
LAN 1

Sur R1 : ip route 192.168.2.0 255.255.255.0 10.0.0.2
Sur R2 : ip route 192.168.1.0 255.255.255.0 10.0.0.1
```

Les deux sens sont nécessaires. Un ping qui part mais ne revient pas est le symptôme classique
d’une route de retour manquante.

## 10. Exemple chiffré : trois routeurs

```
[LAN 1]──R1────R2────R3──[LAN 3]
        .1    .2  .2    .1
```

```
Réseaux :
LAN 1   192.168.1.0/24
R1-R2   10.0.12.0/30
R2-R3   10.0.23.0/30
LAN 3   192.168.3.0/24
```

Sur R1, pour joindre le LAN 3 :

```
ip route 192.168.3.0 255.255.255.0 10.0.12.2
```

Sur R3, pour joindre le LAN 1 :

```
ip route 192.168.1.0 255.255.255.0 10.0.23.2
```

R2 doit connaître les deux LAN :

```
ip route 192.168.1.0 255.255.255.0 10.0.12.1
ip route 192.168.3.0 255.255.255.0 10.0.23.3
```

Trois routeurs, six routes statiques, deux sens vérifiés. Sans la route de retour sur R3, le ping
de LAN 1 vers LAN 3 échoue même si l’aller fonctionne.

## 11. Erreurs fréquentes

1. **« Une route statique suffit dans un sens. »** Non : le retour doit exister. La moitié des
   pannes de routage statique sont des routes de retour manquantes.
2. **« Le prochain saut peut être n’importe quelle adresse. »** Il doit être joignable par une
   route connectée ou une autre route valide. Sinon la route est inactive.
3. **« Une route flottante teste le lien. »** Elle ne bascule que si la route principale
   disparaît. Un lien up mais muet ne déclenche rien sans IP SLA.
4. **« Un résumé est toujours plus propre. »** Un résumé mal aligné couvre des réseaux qui ne
   vous appartiennent pas et attire leur trafic. Vérifier l’alignement avant d’annoncer.
5. **« La route par défaut est installée partout. »** Sur un routeur interne, elle peut créer une
   boucle ou un chemin asymétrique. Elle se place en bordure, pas au cœur.

## 12. Résumé

- `ip route réseau masque prochain-saut [AD]`.
- Sur Ethernet, préférer le prochain saut ; sur point à point, l’interface peut suffire.
- `0.0.0.0/0` est la route par défaut, affichée `S*`.
- Un résumé regroupe des réseaux contigus et alignés.
- Une route flottante a une AD plus élevée et sert de secours.
- IPv6 : `ipv6 route`, avec `ipv6 unicast-routing` activé.
- Toujours configurer le chemin de retour.
- `show ip route static` et `show running-config | include ip route` vérifient.

## 13. Vérifie ta compréhension

**1.** Écris la route résumé de `10.1.4.0/24`, `10.1.5.0/24`, `10.1.6.0/24` et `10.1.7.0/24`.

**2.** R1 a une route vers LAN 2, R2 n’a pas de route vers LAN 1. Le ping de LAN 1 vers LAN 2
réussit-il ?

**3.** Une route statique pointe vers `192.168.5.1`, mais aucune interface n’est dans
`192.168.5.0/24`. Que se passe-t-il ?

### Réponses

**1.** Les quatre réseaux sont contigus et alignés : `10.1.4.0/22` (masque `255.255.252.0`),
qui couvre `10.1.4.0` à `10.1.7.255`.

**2.** Non. L’aller peut partir, mais R2 ne sait pas renvoyer la réponse vers LAN 1. Le ping
échoue. Il faut une route de retour sur R2.

**3.** La route n’est pas installée : le prochain saut n’est pas joignable, la résolution
récursive échoue. `show ip route` ne l’affiche pas.
