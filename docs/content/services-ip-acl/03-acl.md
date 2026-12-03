# Listes de contrôle d’accès (ACL)

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer ce qu’une ACL filtre, et ce qu’elle ne filtre pas ;
- calculer un masque générique (wildcard) ;
- écrire une ACL standard et l’appliquer au bon endroit ;
- écrire une ACL étendue avec protocole, source, destination et port ;
- expliquer l’ordre de lecture et le refus implicite final ;
- corriger une ACL nommée sans la réécrire entièrement ;
- protéger l’accès aux lignes VTY ;
- diagnostiquer une ACL qui bloque trop ou pas assez.

## Prérequis

« NAT et PAT », « La table de routage et la décision de routage ». Savoir lire une interface et
un flux TCP.

---

## 1. Le rôle d’une ACL

Une **ACL** (*Access Control List*) est une liste ordonnée de règles qui autorisent ou refusent du
trafic. Sur un routeur Cisco, elle sert à trois choses :

```
filtrer      accepter ou refuser un flux qui traverse une interface
classifier   désigner le trafic « intéressant » pour NAT, QoS, VPN
restreindre  limiter l’accès aux lignes VTY, aux interfaces de gestion
```

Une ACL ne filtre que le trafic qui **traverse** le routeur. Un ping lancé depuis le routeur
lui-même n’est pas bloqué par une ACL appliquée à une interface. C’est une distinction importante
en dépannage : « l’ACL ne marche pas » signifie souvent « le trafic testé ne traverse pas
l’interface où elle est appliquée ».

## 2. Le masque générique

Une ACL n’utilise pas un masque de sous-réseau mais un **masque générique** (*wildcard*), qui
indique les bits à ignorer.

```
0 = ce bit doit correspondre exactement
1 = ce bit peut prendre n’importe quelle valeur
```

C’est l’inverse du masque de sous-réseau.

```
Masque /24      255.255.255.0
Wildcard        0.0.0.255

Masque /25      255.255.255.128
Wildcard        0.0.0.127

Masque /30      255.255.255.252
Wildcard        0.0.0.3
```

Exemples :

```
192.168.10.0 0.0.0.255    tout le réseau 192.168.10.0/24
10.1.0.0 0.0.255.255      tout 10.1.0.0/16
0.0.0.0 255.255.255.255   toutes les adresses (équivalent de any)
192.168.10.5 0.0.0.0      une seule adresse (équivalent de host)
```

Le raccourci `host 192.168.10.5` remplace `192.168.10.5 0.0.0.0`. Le raccourci `any` remplace
`0.0.0.0 255.255.255.255`.

## 3. ACL standard

Une ACL standard filtre uniquement sur l’**adresse source**. Numéros : 1 à 99, et 1300 à 1999.

```
R1(config)# access-list 10 permit 192.168.10.0 0.0.0.255
R1(config)# access-list 10 deny 192.168.20.0 0.0.0.255
R1(config)# access-list 10 permit any
```

```
permit / deny    action
adresse wildcard source
```

Une ACL standard ne sait pas où va le paquet. Appliquée trop près de la source, elle bloque aussi
des flux légitimes vers d’autres destinations. Règle de placement : **près de la destination**.

```
Source ──── R1 ──── R2 ──── Serveur
                        ▲
                   ACL standard ici
```

Appliquée sur R1, elle refuserait aussi le trafic de la source vers d’autres serveurs.

Application sur une interface :

```
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip access-group 10 out
```

`out` signifie « trafic qui sort par cette interface, vu depuis le routeur ». `in` signifie
« trafic qui entre par cette interface ». Le point de vue est toujours celui du routeur, pas celui
du poste.

## 4. ACL étendue

Une ACL étendue filtre sur protocole, source, destination et port. Numéros : 100 à 199, et 2000 à
2699.

```
access-list 100 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443
access-list 100 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 80
access-list 100 deny ip any any
```

```
100          numéro d’ACL étendue
permit       action
tcp          protocole (ip, tcp, udp, icmp, eigrp, ospf…)
192.168.10.0 0.0.0.255   source
host 10.1.1.10           destination unique
eq 443       port destination égal à 443
```

Opérateurs de port :

```
eq 80        égal
neq 23       différent
gt 1023      supérieur
lt 1024      inférieur
range 80 88  entre 80 et 88 inclus
```

Pour autoriser le retour d’une connexion TCP déjà établie, le mot-clé `established` filtre les
paquets avec le drapeau ACK ou RST :

```
access-list 101 permit tcp any 192.168.10.0 0.0.0.255 established
```

À utiliser avec prudence : `established` ne remplace pas un suivi d’état complet.

Règle de placement : **près de la source**, pour bloquer le trafic au plus tôt et éviter de
consommer de la bande passante sur le chemin.

## 5. L’ordre et le refus implicite

Une ACL se lit **de haut en bas**. Le premier critère qui correspond décide, et la lecture
s’arrête. L’ordre est donc décisif.

```
access-list 10 deny 192.168.10.0 0.0.0.255
access-list 10 permit 192.168.10.50 0.0.0.0
```

La seconde ligne ne sert à rien : l’adresse `.50` est déjà refusée par la première. Pour excepter
un poste, il faut le placer **avant** :

```
access-list 10 permit 192.168.10.50 0.0.0.0
access-list 10 deny 192.168.10.0 0.0.0.255
```

À la fin de toute ACL, Cisco ajoute un **refus implicite** de tout le reste :

```
deny ip any any   (implicite, non affiché)
```

Conséquence : une ACL qui ne contient que des `deny` bloque tout. Il faut toujours un `permit`
explicite pour ce qui doit passer.

## 6. ACL nommée

Une ACL nommée est plus lisible et modifiable. Elle permet d’insérer ou de supprimer une ligne
sans réécrire la liste.

```
R1(config)# ip access-list extended WEB-INTERNE
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 80
R1(config-ext-nacl)# deny ip any any
R1(config-ext-nacl)# exit
```

Les lignes reçoivent un numéro de séquence :

```
R1# show access-lists WEB-INTERNE
Extended IP access list WEB-INTERNE
    10 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443
    20 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 80
    30 deny ip any any
```

Suppression d’une ligne :

```
R1(config)# ip access-list extended WEB-INTERNE
R1(config-ext-nacl)# no 20
```

Insertion entre deux lignes :

```
R1(config-ext-nacl)# 15 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 8443
```

Renumérotation, utile quand les numéros sont saturés :

```
R1(config)# ip access-list resequence WEB-INTERNE 10 10
```

Une ACL standard peut aussi être nommée :

```
ip access-list standard GESTION
 permit 192.168.99.0 0.0.0.255
```

## 7. Protéger les lignes VTY

Une ACL appliquée à une interface ne protège pas les lignes d’administration. Pour limiter qui
peut se connecter en SSH ou Telnet, on utilise `access-class` :

```
R1(config)# access-list 20 permit 192.168.99.0 0.0.0.255
R1(config)# access-list 20 deny any
R1(config)# line vty 0 4
R1(config-line)# access-class 20 in
R1(config-line)# transport input ssh
```

```
access-class 20 in   s’applique aux connexions entrantes vers la VTY
transport input ssh  interdit Telnet en clair
```

Sans `access-class`, l’ACL sur l’interface WAN ne protège pas la VTY si le routeur est joignable
par un autre chemin.

## 8. Vérifier une ACL

```
R1# show access-lists
Standard IP access list 10
    10 permit 192.168.10.50
    20 deny 192.168.10.0, wildcard bits 0.0.0.255
    30 permit any (12 matches)
Extended IP access list 100
    10 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443 (48 matches)
    20 deny ip any any
```

La colonne `matches` indique combien de paquets ont touché chaque ligne. C’est la preuve qu’une
règle est atteinte.

```
R1# show ip interface GigabitEthernet0/1
  Outgoing access list is 10
  Inbound  access list is not set
```

```
R1# show running-config | include access-list|access-group
```

Si `matches` reste à zéro sur toutes les lignes, l’ACL ne voit pas le trafic : mauvaise interface,
mauvais sens, ou trafic généré par le routeur lui-même.

## 9. Dépannage

**L’ACL bloque tout.** Le refus implicite final s’applique et aucun `permit` ne correspond.
Vérifier l’ordre et la présence d’un `permit` pour le flux voulu.

**L’ACL ne bloque rien.** Elle est appliquée dans le mauvais sens (`in` au lieu de `out`), sur la
mauvaise interface, ou le trafic ne traverse pas le routeur.

**Un flux passe alors qu’il devrait être refusé.** Une ligne `permit any` trop large se trouve
avant la règle de refus, ou une autre ACL est appliquée sur une interface en amont.

**Le ping fonctionne mais le service non.** L’ACL autorise ICMP mais pas TCP sur le port du
service. Vérifier protocole et port, pas seulement les adresses.

**Le retour est bloqué.** Une ACL étendue unidirectionnelle bloque la réponse. Il faut autoriser
le flux retour, ou utiliser `established` pour TCP.

## 10. Exemple chiffré : politique de laboratoire

Un routeur sépare trois réseaux :

```
ADMIN    192.168.99.0/24   accès complet
COMPTA   192.168.10.0/24   accès au serveur 10.1.1.10 en HTTPS uniquement
INVITES  192.168.50.0/24   accès à Internet uniquement, pas au serveur
```

ACL sur l’interface du réseau invités :

```
access-list 110 deny ip 192.168.50.0 0.0.0.255 192.168.10.0 0.0.0.255
access-list 110 deny ip 192.168.50.0 0.0.0.255 192.168.99.0 0.0.0.255
access-list 110 permit ip 192.168.50.0 0.0.0.255 any
```

```
Ligne 1   invités → comptabilité refusé
Ligne 2   invités → administration refusé
Ligne 3   invités → Internet autorisé
Refus implicite pour tout le reste
```

ACL sur l’interface comptabilité :

```
access-list 120 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443
access-list 120 deny ip 192.168.10.0 0.0.0.255 192.168.99.0 0.0.0.255
access-list 120 permit ip 192.168.10.0 0.0.0.255 any
```

Trois lignes suffisent à exprimer la politique. L’administration reste joignable depuis son propre
réseau, pas depuis les autres.

## 11. Erreurs fréquentes

1. **« Une ACL standard filtre la destination. »** Non : source uniquement. Pour la destination, il
   faut une ACL étendue.
2. **« L’ordre n’a pas d’importance. »** Si : premier match, lecture arrêtée. Une règle `permit any`
   placée en haut rend tout le reste inutile.
3. **« Le refus implicite est visible. »** Non : il n’apparaît pas dans `show access-lists`, mais il
   s’applique. C’est la cause la plus fréquente d’un blocage total.
4. **« Une ACL sur l’interface protège le routeur. »** Non : le trafic destiné au routeur lui-même
   n’est pas filtré par une ACL d’interface. Utiliser `access-class` sur la VTY.
5. **« Modifier une ACL numérotée est simple. »** Non : il faut la supprimer et la réécrire
   entièrement. Les ACL nommées existent pour cela.

## 12. Résumé

- Une ACL est une liste ordonnée ; premier match gagne.
- Refus implicite `deny any` à la fin.
- Wildcard : 0 = correspondre, 1 = ignorer ; inverse du masque.
- Standard (1–99, 1300–1999) : source seulement, près de la destination.
- Étendue (100–199, 2000–2699) : protocole, source, destination, port, près de la source.
- `host` pour une adresse, `any` pour toutes.
- ACL nommée : insertion et suppression ligne par ligne, `resequence`.
- `access-class` protège la VTY ; une ACL d’interface ne le fait pas.
- `show access-lists` et la colonne `matches` prouvent l’application.

## 13. Vérifie ta compréhension

**1.** Quelle est la wildcard qui correspond exactement au réseau `172.16.8.0/21` ?

**2.** Une ACL contient `deny 10.0.0.0 0.0.0.255` puis `permit 10.0.0.10`. Le poste `10.0.0.10`
passe-t-il ?

**3.** Quelle ACL faut-il pour n’autoriser que le HTTPS vers `10.1.1.10` depuis `192.168.10.0/24` ?

### Réponses

**1.** `/21` laisse 11 bits d’hôte : wildcard `0.0.7.255`.

**2.** Non. La première ligne refuse tout le `/24`, y compris `.10`. Il faut placer le `permit` du
poste avant le `deny` du réseau.

**3.** Une ACL étendue :
`access-list 100 permit tcp 192.168.10.0 0.0.0.255 host 10.1.1.10 eq 443`, suivie d’un `deny ip any
any` explicite si la politique doit bloquer le reste.
