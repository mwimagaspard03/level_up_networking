# Lab 1 : VLAN, trunk et routage inter-VLAN

## Objectifs

À la fin de ce laboratoire, tu sais :

- construire une topologie à deux switches et un routeur ;
- créer des VLAN et affecter des ports d’accès ;
- configurer un trunk 802.1Q entre deux switches ;
- configurer un trunk vers un routeur et des sous-interfaces ;
- vérifier le routage entre deux VLAN ;
- diagnostiquer un ping qui échoue entre VLAN ;
- remettre la topologie dans un état connu avant de recommencer.

## Prérequis

« VLAN et segmentation logique », « Trunking 802.1Q », « La table de routage et la décision de
routage ». Savoir démarrer Packet Tracer et placer des équipements.

---

## 1. Ce que tu construis

Deux VLAN, quatre PC, deux switches, un routeur. Le routeur fait le routage inter-VLAN avec une
seule interface physique découpée en sous-interfaces : c’est le **router-on-a-stick**.

```
                R1
                Gi0/0
                  │
              Gi0/1 (trunk)
                SW1
              Gi0/2 (trunk)
                │
                SW2
        ┌───────┴───────┐
      Fa0/1           Fa0/11
      PC1             PC3        VLAN 10
      Fa0/2           Fa0/12
      PC2             PC4        VLAN 20
```

```
VLAN 10   SERVICES   192.168.10.0/24
VLAN 20   GUEST      192.168.20.0/24
VLAN 99   NATIF      (trunk seulement, aucun poste)
```

## 2. Plan d’adressage

```
Équipement  Interface  VLAN  Adresse            Passerelle
R1          Gi0/0.10   10    192.168.10.1/24    —
R1          Gi0/0.20   20    192.168.20.1/24    —
PC1         Fa0        10    192.168.10.11/24   192.168.10.1
PC2         Fa0        20    192.168.20.11/24   192.168.20.1
PC3         Fa0        10    192.168.10.12/24   192.168.10.1
PC4         Fa0        20    192.168.20.12/24   192.168.20.1
```

```
Le routeur est la passerelle de chaque VLAN
Chaque PC a une adresse dans son VLAN
Aucune adresse n’est dupliquée
```

## 3. Étape 1 : les VLAN sur SW1

```
SW1> enable
SW1# configure terminal
SW1(config)# hostname SW1
SW1(config)# vlan 10
SW1(config-vlan)# name SERVICES
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name GUEST
SW1(config-vlan)# vlan 99
SW1(config-vlan)# name NATIF
SW1(config-vlan)# exit
```

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# interface FastEthernet0/2
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 20
```

```
switchport mode access        force le port en accès
switchport access vlan 10     place le port dans le VLAN 10
```

Sans `switchport mode access`, un port peut négocier un trunk avec DTP. Le forcer en accès ferme
cette possibilité.

## 4. Étape 2 : le trunk SW1 vers SW2

```
SW1(config)# interface GigabitEthernet0/2
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
```

```
switchport mode trunk              force le mode trunk
native vlan 99                     VLAN des trames non étiquetées
allowed vlan 10,20,99              limite les VLAN transportés
```

Sur SW2, le même trunk, puis les ports d’accès :

```
SW2(config)# vlan 10
SW2(config-vlan)# name SERVICES
SW2(config-vlan)# vlan 20
SW2(config-vlan)# name GUEST
SW2(config-vlan)# vlan 99
SW2(config-vlan)# name NATIF
SW2(config-vlan)# exit
SW2(config)# interface GigabitEthernet0/2
SW2(config-if)# switchport mode trunk
SW2(config-if)# switchport trunk native vlan 99
SW2(config-if)# switchport trunk allowed vlan 10,20,99
SW2(config-if)# interface FastEthernet0/11
SW2(config-if)# switchport mode access
SW2(config-if)# switchport access vlan 10
SW2(config-if)# interface FastEthernet0/12
SW2(config-if)# switchport mode access
SW2(config-if)# switchport access vlan 20
```

Le VLAN natif doit être **identique aux deux extrémités**. Un VLAN natif différent produit des
erreurs de VLAN et un trunk qui « monte » mais ne transporte pas correctement.

## 5. Étape 3 : le trunk vers le routeur

```
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
```

Un trunk vers un routeur ne transporte que les VLAN routés. Le VLAN 99 n’a pas d’interface sur le
routeur : il sert seulement de VLAN natif.

## 6. Étape 4 : les sous-interfaces du routeur

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/0.10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.0
R1(config-subif)# interface GigabitEthernet0/0.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.1 255.255.255.0
```

```
encapsulation dot1Q 10     associe la sous-interface au VLAN 10
ip address                 passerelle du VLAN
```

Le numéro après `dot1Q` doit correspondre au VLAN, pas au numéro de sous-interface. Une sous-interface
`.10` peut parfaitement porter `encapsulation dot1Q 20` : c’est autorisé et c’est une source de
confusion.

Pour le VLAN natif, la sous-interface doit porter le mot-clé `native` :

```
R1(config)# interface GigabitEthernet0/0.99
R1(config-subif)# encapsulation dot1Q 99 native
```

Sans cette sous-interface, le routeur ne traite pas les trames non étiquetées du VLAN 99. Comme aucun
poste n’y est branché, cela ne casse pas le lab, mais cela masque une erreur de conception.

## 7. Étape 5 : configurer les PC

Dans Packet Tracer, ouvre chaque PC, onglet **Desktop**, **IP Configuration** :

```
PC1   IP 192.168.10.11   masque 255.255.255.0   passerelle 192.168.10.1
PC2   IP 192.168.20.11   masque 255.255.255.0   passerelle 192.168.20.1
PC3   IP 192.168.10.12   masque 255.255.255.0   passerelle 192.168.10.1
PC4   IP 192.168.20.12   masque 255.255.255.0   passerelle 192.168.20.1
```

Un PC avec une mauvaise passerelle peut joindre son propre VLAN mais pas l’autre. C’est le symptôme
classique d’un plan d’adressage mal recopié.

```
SW1# show mac address-table
Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
10      000c.29aa.1111    DYNAMIC     Fa0/1
20      000c.29bb.2222    DYNAMIC     Fa0/2
```

Chaque MAC apprise est associée à un VLAN. Une MAC qui apparaît dans le mauvais VLAN révèle un port
d’accès mal affecté. La table MAC est la première preuve que la commutation fonctionne avant même de
tester le routage. Une entrée absente signifie que le port n’a jamais reçu de trame, ou qu’il est
down : inutile de chercher côté routeur. Une entrée qui change de port en boucle indique souvent une
boucle de commutation ou un STP instable. Dans ce cas, vérifier les liens redondants avant de toucher
aux VLAN.

## 8. Étape 6 : vérifier

```
SW1# show vlan brief
VLAN Name       Status    Ports
---- ---------- --------- -------------------------
10   SERVICES   active    Fa0/1
20   GUEST      active    Fa0/2
99   NATIF      active

SW1# show interfaces trunk
Port      Mode  Encapsulation  Status  Native vlan
Gi0/1     on    802.1q         trunking 99
Gi0/2     on    802.1q         trunking 99
```

```
SW1# show interfaces GigabitEthernet0/2 switchport
Administrative Mode: trunk
Operational Mode: trunk
Trunking Native Mode VLAN: 99
Trunking VLANs Enabled: 10,20,99
```

```
R1# show ip interface brief
Gi0/0.10   192.168.10.1   YES manual up   up
Gi0/0.20   192.168.20.1   YES manual up   up
```

```
R1# show ip route
C   192.168.10.0/24 is directly connected, GigabitEthernet0/0.10
C   192.168.20.0/24 is directly connected, GigabitEthernet0/0.20
```

Tests :

```
PC1> ping 192.168.10.12     même VLAN, doit réussir
PC1> ping 192.168.20.11     autre VLAN, doit réussir via R1
PC1> tracert 192.168.20.11  premier saut 192.168.10.1
```

Le premier ping peut échouer à cause de l’ARP. Relancer une fois : ce n’est pas une panne.

## 9 bis. Variante : VLAN de gestion

Un switch sans adresse IP ne se gère qu’en console. En production, on lui donne une interface
virtuelle dans un VLAN dédié.

```
SW1(config)# interface Vlan99
SW1(config-if)# ip address 192.168.99.11 255.255.255.0
SW1(config-if)# no shutdown
SW1(config)# ip default-gateway 192.168.99.1
```

```
interface Vlan99        SVI, adresse de gestion du switch
ip default-gateway      permet de joindre le switch depuis un autre réseau
```

Le VLAN 99 doit exister et être autorisé sur le trunk. Sinon, l’adresse est configurée mais
injoignable depuis l’extérieur du switch.

```
SW1(config)# vlan 99
SW1(config-vlan)# name GESTION
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport trunk allowed vlan add 99
```

Pour joindre le switch depuis un autre réseau, le routeur a besoin d’une sous-interface dans le
VLAN 99 :

```
R1(config)# interface GigabitEthernet0/0.99
R1(config-subif)# encapsulation dot1Q 99
R1(config-subif)# ip address 192.168.99.1 255.255.255.0
```

```
add 99   ajoute le VLAN sans écraser la liste existante
```

Sans `add`, la commande remplace la liste et coupe les VLAN 10 et 20. C’est une coupure immédiate,
souvent découverte après le changement.

Test :

```
R1# ping 192.168.99.11
```

Si le ping échoue, vérifier le VLAN sur le trunk, la SVI en `up/up`, et la passerelle du switch.
Une SVI reste `down` tant qu’aucun port du VLAN n’est actif et que le VLAN n’existe pas.

## 10. Diagnostic

```
Symptôme                        Cause probable
PC1 ne ping pas PC3             VLAN différent sur les ports d’accès
PC1 ping PC3 mais pas PC2       sous-interface absente ou mauvaise passerelle
Aucun VLAN ne passe             trunk en access, allowed vlan incomplet
Trunk up mais rien ne passe     VLAN natif différent aux extrémités
Ping local OK, distant non      routeur sans sous-interface ou interface down
```

```
show vlan brief                     affectation des ports
show interfaces trunk               état et VLAN autorisés
show interfaces switchport          mode et VLAN natif
show ip interface brief             état des sous-interfaces
show ip route                       réseaux connectés
```

Une erreur fréquente : le port du routeur est resté en `shutdown`. Vérifier `show ip interface brief`
avant de suspecter le trunk.

## 11. Exemple chiffré : nombre de domaines de diffusion

```
Avant VLAN   1 domaine pour 4 PC
Après VLAN   2 domaines : VLAN 10 et VLAN 20
```

```
Trafic de diffusion par VLAN
  ARP, DHCP, STP, mDNS restent dans leur VLAN
  le routeur ne relaie que ce qui est routé
```

Chaque VLAN ajoute un domaine de diffusion et une passerelle. Le découpage réduit la portée d’une
tempête et permet une politique par usage. Il ajoute aussi des interfaces à configurer et à
surveiller.

## 12. Erreurs fréquentes

1. **« Le trunk suffit à faire passer tous les VLAN. »** Non : `allowed vlan` peut les limiter, et un
   VLAN absent du trunk ne passe pas.
2. **« Le VLAN natif n’a pas d’importance. »** Non : s’il diffère entre deux switches, les trames non
   étiquetées changent de VLAN et le trafic se perd.
3. **« Une sous-interface `.10` porte forcément le VLAN 10. »** Non : c’est `encapsulation dot1Q` qui
   décide. Le numéro de sous-interface n’est qu’un nom.
4. **« Le premier ping qui échoue prouve une panne. »** Non : l’ARP peut prendre un instant. Relancer
   avant de conclure.
5. **« Un port en access ne peut pas recevoir de trame étiquetée. »** En pratique, le switch la rejette
   ou l’interprète mal. Le mode doit correspondre au voisin.

## 13. Résumé

- Deux VLAN, deux sous-réseaux, une passerelle par VLAN.
- Ports d’accès : `switchport mode access` et `switchport access vlan`.
- Trunk : `switchport mode trunk`, VLAN natif identique, `allowed vlan` maîtrisé.
- Router-on-a-stick : une sous-interface par VLAN avec `encapsulation dot1Q`.
- Vérifier avec `show vlan brief`, `show interfaces trunk`, `show ip route`.
- Un ping inter-VLAN passe par le routeur, pas par le switch.
- Le VLAN natif différent est une panne silencieuse classique.

## 14. Vérifie ta compréhension

**1.** PC1 (VLAN 10) ping PC3 (VLAN 10) mais pas PC2 (VLAN 20). Où cherches-tu ?

**2.** Pourquoi le VLAN natif doit-il être identique sur les deux trunks ?

**3.** Que se passe-t-il si `allowed vlan` ne contient pas le VLAN 20 sur un trunk ?

### Réponses

**1.** Sur le **routeur** : sous-interface du VLAN 20 absente, mauvaise adresse ou interface en
`shutdown`. Le switching local fonctionne, le routage non.

**2.** Parce que les trames non étiquetées sont rattachées au VLAN natif. S’il diffère, une trame
arrive dans un VLAN différent de celui prévu et le trafic se perd.

**3.** Le VLAN 20 ne traverse pas ce trunk. Les postes du VLAN 20 d’un côté ne joignent pas ceux de
l’autre, même si le VLAN existe localement.
