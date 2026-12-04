# Dépanner le routage

## Objectifs

À la fin de cette leçon, tu sais :

- appliquer une séquence de diagnostic du routage, de l’interface à la route de retour ;
- interpréter les états de voisinage OSPF et localiser un blocage ;
- reconnaître un problème de MTU, d’aire ou de router ID dupliqué ;
- vérifier une route statique absente et une route par défaut manquante ;
- distinguer un problème aller d’un problème retour ;
- utiliser `debug` sans saturer l’équipement ;
- documenter un incident avec des preuves.

## Prérequis

Les trois leçons précédentes : table de routage, routes statiques, OSPF.

---

## 1. La séquence de diagnostic

Un problème de routage se traite dans un ordre fixe :

```
1. Interface      le lien est-il up/up, avec la bonne adresse ?
2. Voisin         le routeur voit-il son voisin (OSPF) ou son prochain saut ?
3. Base           la LSDB est-elle complète et cohérente ?
4. Route          la destination est-elle dans la table ?
5. Retour         le chemin inverse existe-t-il ?
6. Filtrage       une ACL ou un pare-feu bloque-t-il le flux ?
```

Chaque étape produit une preuve. « Le ping ne marche pas » n’est pas un diagnostic.

## 2. Étape 1 : interfaces et adresses

```
R1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     10.0.12.1       YES manual up                    up
GigabitEthernet0/2     unassigned      YES unset  administratively down down
```

```
up/up                    opérationnel
administratively down    shutdown
down/down                câble absent ou port distant éteint
up/down                  couche 1 OK, protocole de liaison en échec
```

Deux pièges fréquents :

- une interface dans le mauvais sous-réseau : le voisin OSPF ne correspond pas ;
- un masque faux : le routeur croit que le voisin est dans un autre réseau.

## 3. Étape 2 : voisinage OSPF

```
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:38    10.0.12.2       GigabitEthernet0/1
```

```
State       Interprétation
DOWN        aucun Hello reçu
INIT        Hello reçu, mais mon router ID absent du Hello
2WAY        voisin bidirectionnel, normal entre non-DR
EXSTART     négociation en cours, souvent MTU différente
EXCHANGE    échange des DBD, souvent MTU différente
LOADING     demande de LSA en cours
FULL        adjacence complète
```

Un voisin bloqué en `INIT` indique un Hello à sens unique : filtre, ACL, ou interface passive d’un
côté. Un voisin bloqué en `EXSTART` ou `EXCHANGE` indique presque toujours une **MTU différente**
entre les deux interfaces.

## 4. Les causes de non-adjacence

```
Cause                     Symptôme
Aire différente           pas de voisin, ou blocage immédiat
Sous-réseau différent     pas de voisin
Masque différent          pas de voisin
Hello/Dead différents     pas de voisin
Authentification          pas de voisin
MTU différente            bloqué en EXSTART / EXCHANGE
Router ID dupliqué        voisin instable, un seul apparaît
Interface passive         aucun Hello envoyé
```

Vérifier la configuration effective :

```
R1# show ip ospf interface GigabitEthernet0/1
GigabitEthernet0/1 is up, line protocol is up
  Internet Address 10.0.12.1/30, Area 0
  Process ID 1, Router ID 1.1.1.1, Network Type POINT_TO_POINT, Cost: 1
  Transmit Delay is 1 sec, State POINT_TO_POINT
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
  Neighbor Count is 1, Adjacent neighbor count is 1
```

La ligne `Hello 10, Dead 40` doit correspondre de l’autre côté. `Area 0` doit être identique.

## 5. Étape 3 : base de données

```
R1# show ip ospf database

            OSPF Router with ID (1.1.1.1) (Process ID 1)

                Router Link States (Area 0)

Link ID         ADV Router      Age         Seq#       Checksum Link count
1.1.1.1         1.1.1.1         120         0x80000003 0x00A1B2 2
2.2.2.2         2.2.2.2         118         0x80000002 0x00C3D4 2
3.3.3.3         3.3.3.3         115         0x80000001 0x00E5F6 2
```

Chaque routeur de la zone doit apparaître. S’il manque un routeur, l’adjacence n’est pas
complète, même si `show ip ospf neighbor` affiche un voisin.

Après une modification, la base peut mettre quelques secondes à converger. Ne pas conclure trop
vite sur une seule capture.

## 6. Étape 4 : la route

```
R1# show ip route 192.168.3.0
% Subnet not in table
```

La destination n’est pas connue. Trois causes :

```
1. Le réseau n’est annoncé par personne (network manquant)
2. Une interface est passive à tort (le réseau n’est pas injecté)
3. La route est filtrée ou absente à cause d’un problème d’adjacence
```

```
R1# show ip route ospf
O    192.168.3.0/24 [110/2] via 10.0.12.2, 00:05:12, GigabitEthernet0/1
```

Si la route apparaît mais n’est pas utilisée, vérifier la concurrence : une route statique de même
préfixe avec une AD plus faible gagne.

## 7. Étape 5 : le chemin de retour

Un ping peut échouer alors que l’aller fonctionne. Le retour manque.

```
R1 → R2 : route vers LAN 2 présente
R2 → R1 : aucune route vers LAN 1
```

Vérifier sur le routeur distant, pas seulement sur la source :

```
R2# show ip route 192.168.1.0
```

En OSPF, un retour manquant vient souvent d’une interface passive mal placée ou d’un `network`
absent. En statique, c’est une route non configurée.

`traceroute` aide à voir où le retour s’arrête, mais l’aller et le retour peuvent emprunter des
chemins différents. Toujours vérifier les deux sens.

## 7 bis. Routage asymétrique

L’aller et le retour peuvent emprunter deux chemins différents. C’est légal en IP, mais coûteux :

```
1. Le retour passe par un pare-feu qui n’a pas vu l’aller → paquet jeté
2. Le NAT traduit une adresse que l’autre chemin ne connaît pas
3. La latence varie, la gigue casse la voix
4. Le diagnostic devient faux : ping OK dans un sens, KO dans l’autre
```

Pour le détecter, comparer `traceroute` depuis les deux extrémités. Si les chemins diffèrent,
aligner les métriques ou les AD. Sur un réseau simple, la cause est presque toujours une route
statique ou une route par défaut placée d’un seul côté.

## 8. Exemple chiffré : MTU différente

Deux routeurs sont reliés, les interfaces sont up, les aires et les masques correspondent, mais
le voisin reste en `EXSTART`.

```
R1# show ip ospf neighbor
2.2.2.2   1   EXSTART/DR   00:00:33   10.0.12.2   Gi0/1
```

```
R1# show interfaces GigabitEthernet0/1 | include MTU
  MTU 1500 bytes, BW 1000000 Kbit/sec
R2# show interfaces GigabitEthernet0/1 | include MTU
  MTU 1400 bytes, BW 1000000 Kbit/sec
```

Les DBD ne passent pas : OSPF exige la même MTU pour échanger les résumés de base. Correctif :
aligner la MTU des deux côtés. `ip ospf mtu-ignore` contourne le problème mais masque une
incohérence qui peut casser d’autres flux.

## 9. Route statique absente

```
R1(config)# ip route 10.0.0.0 255.0.0.0 192.168.5.1
R1# show ip route static
(vide)
```

Trois vérifications :

```
1. Le prochain saut 192.168.5.1 est-il joignable ?
   show ip route 192.168.5.1
2. L’interface de sortie est-elle up/up ?
   show ip interface brief
3. Le masque et le réseau sont-ils corrects ?
   show running-config | include ip route
```

Si aucune route connectée ne couvre `192.168.5.0/24`, la route statique n’est pas installée. Il
faut d’abord corriger l’adressage de l’interface ou le prochain saut.

## 10. Route par défaut et Internet

Un routeur de bordure sans route par défaut jette tout trafic inconnu :

```
R1# show ip route | include 0.0.0.0
(vide)
```

Correctif :

```
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Si les routeurs internes n’ont pas la route par défaut, il faut la propager :

```
R1(config)# router ospf 1
R1(config-router)# default-information originate
```

Vérifier ensuite sur un routeur interne :

```
R2# show ip route | include 0.0.0.0
O*E2 0.0.0.0/0 [110/1] via 10.0.12.1, 00:02:10, GigabitEthernet0/1
```

## 11. Utiliser debug sans casser le routeur

```
R1# debug ip ospf adj
```

Affiche les changements d’adjacence. Très utile, mais coûteux en CPU et en sortie. Toujours :

```
1. activer un timer ou une session courte
2. limiter avec une ACL si possible
3. désactiver dès la capture finie
```

```
R1# undebug all
```

Sur un équipement de production, `show` d’abord, `debug` seulement si nécessaire.

## 12. Scénario complet

**Symptôme.** Le site distant `192.168.30.0/24` est injoignable depuis le siège.

```
1. show ip interface brief        toutes les interfaces up/up
2. show ip ospf neighbor         voisin FULL
3. show ip ospf database         les trois routeurs présents
4. show ip route 192.168.30.0    absent
5. show ip protocols             réseau 192.168.30.0 absent du network
```

Conclusion : l’adjacence est bonne, mais le réseau du site n’est pas injecté dans OSPF. Le
`network` correspondant manque sur le routeur du site.

Correctif :

```
R3(config)# router ospf 1
R3(config-router)# network 192.168.30.0 0.0.0.255 area 0
```

Puis vérifier sur le siège :

```
R1# show ip route 192.168.30.0
O    192.168.30.0/24 [110/2] via 10.0.12.2, 00:00:08, GigabitEthernet0/1
```

La preuve finale est la route présente **et** le ping qui répond dans les deux sens.

## 13. Erreurs fréquentes

1. **« Le voisin est FULL, donc tout est bon. »** Non : la route peut manquer si le réseau n’est
   pas annoncé ou si une interface est passive à tort.
2. **« Un voisin en 2-Way est en panne. »** Non : c’est normal entre deux routeurs non-DR sur un
   segment multi-accès.
3. **« Il suffit de vérifier la source. »** Non : le retour peut manquer. Vérifier la table du
   routeur distant.
4. **« `mtu-ignore` corrige le problème. »** Il contourne un symptôme. La MTU incohérente peut
   casser d’autres flux ; il faut l’aligner.
5. **« `debug all` est le moyen le plus rapide. »** C’est le moyen de saturer le CPU et de perdre
   la sortie utile. Cibler un seul protocole.

## 14. Résumé

- Séquence : interface, voisin, base, route, retour, filtrage.
- `INIT` = Hello à sens unique ; `EXSTART` = souvent MTU différente.
- Une LSDB incomplète signale une adjacence non terminée.
- Une route absente se cherche dans `show ip protocols` et `show ip route`.
- Le retour manque aussi souvent que l’aller.
- Une route par défaut se propage avec `default-information originate`.
- `debug` se cible et se coupe.
- La preuve finale est une route installée et un ping bidirectionnel.

## 15. Vérifie ta compréhension

**1.** Deux routeurs OSPF ont le même préfixe, le même masque, la même aire, mais l’un est en
`EXSTART` depuis plusieurs minutes. Quelle est la cause la plus probable ?

**2.** `show ip ospf neighbor` affiche `FULL`, mais `show ip route 192.168.30.0` ne renvoie rien.
Que vérifies-tu ?

**3.** Un ping vers Internet échoue depuis un routeur interne, alors que la route par défaut
existe sur le routeur de bordure. Que manque-t-il probablement ?

### Réponses

**1.** Une **MTU différente** sur les interfaces. Les DBD ne peuvent pas s’échanger. Aligner la
MTU des deux côtés, plutôt que d’utiliser `mtu-ignore`.

**2.** Si le réseau `192.168.30.0/24` est annoncé : `show ip protocols`, présence du `network`
correspondant, et interface non passive à tort. L’adjacence seule ne prouve pas l’annonce.

**3.** La propagation de la route par défaut dans OSPF : `default-information originate` sur le
routeur de bordure. Sans elle, les routeurs internes n’ont pas de route `0.0.0.0/0`.
