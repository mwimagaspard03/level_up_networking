# Lab 2 : OSPF sur trois routeurs

## Objectifs

À la fin de ce laboratoire, tu sais :

- câbler et adresser un triangle de trois routeurs ;
- activer OSPF en zone 0 avec des router-id explicites ;
- configurer les interfaces passives ;
- vérifier les adjacences et les routes apprises ;
- tester une panne de lien et observer la convergence ;
- diagnostiquer une adjacence qui reste bloquée ;
- distinguer un problème de couche 2 d’un problème OSPF.

## Prérequis

« Routage et OSPF », « La table de routage et la décision de routage », « Lab 1 : VLAN, trunk et
routage inter-VLAN ».

---

## 1. Topologie

```
        R1
       /  \
   Gi0/1  Gi0/2
     /      \
   R2──────R3
      Gi0/2
```

```
R1  Gi0/0  LAN 1   192.168.1.0/24
R1  Gi0/1  lien R2 10.0.12.0/30
R1  Gi0/2  lien R3 10.0.13.0/30
R2  Gi0/0  LAN 2   192.168.2.0/24
R2  Gi0/1  lien R1 10.0.12.0/30
R2  Gi0/2  lien R3 10.0.23.0/30
R3  Gi0/0  LAN 3   192.168.3.0/24
R3  Gi0/1  lien R1 10.0.13.0/30
R3  Gi0/2  lien R2 10.0.23.0/30
```

```
Liens /30
R1 .1  R2 .2   sur 10.0.12.0/30
R1 .1  R3 .2   sur 10.0.13.0/30
R2 .1  R3 .2   sur 10.0.23.0/30
```

## 2. Adressage

```
R1  Gi0/0  192.168.1.1/24
R1  Gi0/1  10.0.12.1/30
R1  Gi0/2  10.0.13.1/30
R1  loopback0 1.1.1.1/32

R2  Gi0/0  192.168.2.1/24
R2  Gi0/1  10.0.12.2/30
R2  Gi0/2  10.0.23.1/30
R2  loopback0 2.2.2.2/32

R3  Gi0/0  192.168.3.1/24
R3  Gi0/1  10.0.13.2/30
R3  Gi0/2  10.0.23.2/30
R3  loopback0 3.3.3.3/32
```

Les loopbacks servent de router-id stables et de destination de test. Elles ne tombent pas quand un
lien physique flappe.

## 3. Étape 1 : adresser les interfaces

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface GigabitEthernet0/1
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# interface GigabitEthernet0/2
R1(config-if)# ip address 10.0.13.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# interface Loopback0
R1(config-if)# ip address 1.1.1.1 255.255.255.255
```

```
/30 = 255.255.255.252, deux adresses utiles
/32 = 255.255.255.255, une seule adresse
```

Répète sur R2 et R3 avec les adresses du plan. Avant OSPF, vérifie que chaque lien direct répond :

```
R1# ping 10.0.12.2
R1# ping 10.0.13.2
```

Si un ping direct échoue, OSPF ne peut pas fonctionner. Corriger la couche 2 ou l’adressage d’abord.

## 4. Étape 2 : activer OSPF

```
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# network 10.0.13.0 0.0.0.3 area 0
R1(config-router)# passive-interface GigabitEthernet0/0
```

```
router ospf 1        processus local, le numéro n’a pas besoin d’être identique partout
router-id            identifiant unique, format IPv4
network ... area 0   active OSPF sur les interfaces correspondantes
passive-interface    annonce le réseau sans envoyer de Hello
```

```
R2(config)# router ospf 1
R2(config-router)# router-id 2.2.2.2
R2(config-router)# network 192.168.2.0 0.0.0.255 area 0
R2(config-router)# network 10.0.12.0 0.0.0.3 area 0
R2(config-router)# network 10.0.23.0 0.0.0.3 area 0
R2(config-router)# passive-interface GigabitEthernet0/0
```

```
R3(config)# router ospf 1
R3(config-router)# router-id 3.3.3.3
R3(config-router)# network 192.168.3.0 0.0.0.255 area 0
R3(config-router)# network 10.0.13.0 0.0.0.3 area 0
R3(config-router)# network 10.0.23.0 0.0.0.3 area 0
R3(config-router)# passive-interface GigabitEthernet0/0
```

Un `router-id` dupliqué empêche la formation des adjacences. Sur un lab, fixe-le toujours à la main :
le routeur choisit sinon la plus haute adresse de loopback ou d’interface active, ce qui change quand
une interface tombe.

## 5. Étape 3 : vérifier les voisins

```
R1# show ip ospf neighbor
Neighbor ID   Pri  State      Dead Time  Address      Interface
2.2.2.2         1  FULL/DR    00:00:35   10.0.12.2    Gi0/1
3.3.3.3         1  FULL/DR    00:00:33   10.0.13.2    Gi0/2
```

```
FULL        adjacence complète, les bases de données sont synchronisées
2-WAY       normal sur un segment avec DR/BDR, pas entre deux routeurs seuls
INIT/EXSTART/EXCHANGE   négociation en cours ou bloquée
```

Sur un lien point à point entre deux routeurs, les états passent rapidement à `FULL`. Un voisin qui
reste en `EXSTART` indique souvent un MTU différent ou un problème de paquets Hello.

```
R1# show ip ospf interface GigabitEthernet0/1
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
```

```
Hello 10 s   les routeurs s’annoncent toutes les 10 secondes
Dead 40 s    un voisin muet est déclaré mort après 40 secondes
```

Deux routeurs avec des timers différents ne forment pas d’adjacence. Un changement de timer se fait
des deux côtés. Le délai de détection d’une panne est le `Dead`, pas le `Hello` : une coupure met
jusqu’à 40 secondes à être vue.

Sur un lien instable, la convergence répétée consomme du CPU et fait flapper les routes. Un lien qui
perd des Hello sans perdre la porteuse est plus difficile à diagnostiquer qu’un lien coupé net. Les
compteurs d’erreur de l’interface et les journaux OSPF aident à distinguer les deux cas. Un voisin qui
revient en `FULL` puis retombe en `DOWN` toutes les 40 secondes est un lien qui perd les Hello, pas
un routeur éteint.

```
R1# show ip ospf interface brief
Interface   PID  Area  IP Address/Mask  Cost  State  Nbrs F/C
Gi0/1       1    0     10.0.12.1/30     1     BDR    1/1
Gi0/2       1    0     10.0.13.1/30     1     BDR    1/1
Gi0/0       1    0     192.168.1.1/24   1     DR     0/0
Lo0         1    0     1.1.1.1/32       1     LOOP   0/0
```

## 6. Étape 4 : vérifier les routes

```
R1# show ip route ospf
O    192.168.2.0/24 [110/2] via 10.0.12.2, 00:03:12, GigabitEthernet0/1
O    192.168.3.0/24 [110/2] via 10.0.13.2, 00:03:12, GigabitEthernet0/2
O    10.0.23.0/30 [110/2] via 10.0.12.2, 00:03:12, GigabitEthernet0/1
```

```
O          route apprise par OSPF
[110/2]    distance administrative 110, coût 2
via        prochain saut et interface
```

Le coût OSPF dépend de la bande passante de référence. Sur des liens Gigabit, le coût par lien vaut 1
par défaut. Vérifier la référence si les chemins semblent incohérents :

```
R1# show ip ospf | include reference
Reference bandwidth unit is 100 mbps
```

Avec une référence à 100 Mb/s, un lien 1 Gb/s et un lien 100 Mb/s ont le même coût. C’est une source
classique de chemin inattendu.

## 7. Étape 5 : tester la convergence

```
R1# ping 192.168.3.1 source 192.168.1.1
!!!!!
```

Coupe le lien R1-R3 :

```
R1(config)# interface GigabitEthernet0/2
R1(config-if)# shutdown
```

Attends quelques secondes, puis :

```
R1# show ip route 192.168.3.0
O    192.168.3.0/24 [110/3] via 10.0.12.2, GigabitEthernet0/1
```

Le chemin passe par R2. Le coût augmente de 2 à 3 : deux liens au lieu d’un. Rétablis :

```
R1(config)# interface GigabitEthernet0/2
R1(config-if)# no shutdown
```

Le chemin direct revient après convergence. Si la route reste sur R2, vérifier que l’interface est
bien remontée et que les Hello passent.

## 7 bis. Lire la base de données OSPF

La table de routage est le résultat. La base de données montre ce que le routeur sait.

```
R1# show ip ospf database
            OSPF Router with ID (1.1.1.1) (Process ID 1)

                Router Link States (Area 0)
Link ID         ADV Router      Age   Seq#       Checksum  Link count
1.1.1.1         1.1.1.1         142   0x80000005 0x00A1B2    5
2.2.2.2         2.2.2.2         156   0x80000004 0x00C3D4    5
3.3.3.3         3.3.3.3         151   0x80000004 0x00E5F6    5
```

```
Type 1   Router LSA, un par routeur, décrit ses liens
Type 2   Network LSA, un par segment avec DR
Type 3   Summary LSA, résumé d’une autre aire
Type 4   ASBR Summary, routeur de sortie
Type 5   External LSA, route redistribuée
```

```
R1# show ip ospf database router 2.2.2.2
```

Cette commande montre les liens annoncés par R2. Si un réseau manque, c’est que l’interface
correspondante n’est pas couverte par un `network` ou qu’elle est passive.

```
R1# show ip ospf
 Routing Process "ospf 1" with ID 1.1.1.1
 Number of areas in this router is 1. 1 normal 0 stub 0 nssa
```

Un `network` mal écrit, par exemple `10.0.12.0 0.0.0.255` au lieu de `0.0.0.3`, active OSPF sur une
plage plus large que prévu. Le routeur accepte la commande, mais l’adjacence peut se former sur la
mauvaise interface.

## 8. Diagnostic d’une adjacence bloquée

```
Vérifications dans l’ordre
1. Ping direct entre les interfaces
2. Mêmes masque et sous-réseau
3. Même aire OSPF
4. Même MTU
5. Authentification identique (si activée)
6. Pas d’ACL bloquant 224.0.0.5 ou 224.0.0.6
7. router-id unique
```

```
R1# show ip ospf neighbor
R1# show ip ospf interface GigabitEthernet0/1
R1# debug ip ospf adj
```

```
224.0.0.5   tous les routeurs OSPF
224.0.0.6   DR et BDR
```

Une ACL qui bloque ces adresses multicast casse OSPF même si le ping unicast fonctionne. C’est un
piège fréquent quand on ajoute une ACL « de sécurité » sans vérifier les protocoles de contrôle.

## 9. Exemple chiffré : coût d’un chemin

```
Référence 100 Mb/s
Gi0/1 1 Gb/s → coût 1
Gi0/2 1 Gb/s → coût 1
Chemin direct R1-R3 → coût 1
Chemin via R2 → coût 1 + 1 = 2
```

```
Si le lien direct tombe
Chemin via R2 → coût 2, toujours retenu
```

```
Avec référence 1 Gb/s
Gi0/1 1 Gb/s → coût 1
Un lien 100 Mb/s → coût 10
```

Changer la référence change les chemins. Sur un réseau moderne, `auto-cost reference-bandwidth 1000`
ou plus évite de traiter un lien 100 Mb/s comme équivalent à un lien 1 Gb/s.

## 10. Erreurs fréquentes

1. **« OSPF fonctionne dès que les interfaces sont up. »** Non : il faut une adjacence, donc des Hello
   qui passent dans les deux sens.
2. **« Le numéro de processus doit être identique partout. »** Non : il est local. Ce sont l’aire et
   les paramètres qui doivent correspondre.
3. **« Le router-id est facultatif. »** Il est élu automatiquement, mais il peut changer. Le fixer
   évite les surprises.
4. **« Un ping direct réussi garantit OSPF. »** Non : multicast, MTU et authentification peuvent
   encore bloquer l’adjacence.
5. **« Le coût le plus bas gagne toujours. »** Non : la première route installée peut rester si les
   coûts sont égaux. Vérifier la table, pas l’intuition.

## 11. Résumé

- Triangle de trois routeurs, un /30 par lien, une loopback par routeur.
- `router ospf 1`, `router-id`, `network ... area 0`, `passive-interface`.
- `show ip ospf neighbor` doit montrer `FULL`.
- `show ip route ospf` montre les routes apprises et le coût.
- Couper un lien teste la convergence et le chemin de secours.
- Adjacence bloquée : couche 2, aire, MTU, authentification, ACL, router-id.
- La bande passante de référence change les coûts et donc les chemins.

## 12. Vérifie ta compréhension

**1.** Un voisin reste en `EXSTART`. Quelles sont les deux causes les plus probables ?

**2.** Pourquoi fixer le router-id à la main plutôt que le laisser choisir ?

**3.** Le lien direct R1-R3 tombe. Que devient la route vers 192.168.3.0 ?

### Réponses

**1.** Un **MTU différent** entre les deux interfaces, ou un **router-id dupliqué**. Vérifier aussi que
les paquets Hello ne sont pas filtrés. Une authentification différente bloque plus tôt, en `INIT`
ou `DOWN`.

**2.** Parce que le router-id élu automatiquement dépend des interfaces actives. S’il change, les
adjacences se réinitialisent et le diagnostic devient difficile.

**3.** Elle est **recalculée via R2**, avec un coût plus élevé. Si aucun autre chemin n’existe, elle
disparaît de la table.
