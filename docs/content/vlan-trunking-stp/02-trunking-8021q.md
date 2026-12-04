# Trunking 802.1Q et routage inter-VLAN

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer le rôle d’un trunk entre deux switches ;
- décrire l’étiquette 802.1Q et son emplacement dans la trame ;
- configurer un trunk et restreindre les VLAN autorisés ;
- expliquer le VLAN natif et les conséquences d’un désaccord ;
- configurer le routage inter-VLAN avec un routeur (*router-on-a-stick*) ;
- configurer le routage inter-VLAN avec un switch multicouche ;
- vérifier un trunk et diagnostiquer un VLAN qui ne passe pas.

## Prérequis

« VLAN et segmentation logique ». Savoir créer un VLAN et rattacher un port d’accès.

---

## 1. Le besoin

Deux switches reliés par un seul câble doivent transporter plusieurs VLAN :

```
SW1                                      SW2
VLAN 10 ─┐                            ┌─ VLAN 10
VLAN 20 ─┼──── lien unique ───────────┼─ VLAN 20
VLAN 30 ─┘                            └─ VLAN 30
```

Si le lien est un port d’accès, il ne transporte qu’un VLAN. Les autres sont coupés. Pour
transporter plusieurs VLAN sur un même lien, on configure un **trunk**.

Un trunk est un lien qui transporte des trames de plusieurs VLAN. Pour savoir à quel VLAN
appartient chaque trame, on ajoute une **étiquette** : c’est le standard **802.1Q**.

## 2. L’étiquette 802.1Q

Sur un trunk, chaque trame reçoit un en-tête de 4 octets inséré après l’adresse MAC source :

```
Trame Ethernet avec étiquette 802.1Q

┌──────────┬──────────┬──────────────┬──────────┬─────────────┬─────┐
│ MAC dst  │ MAC src  │ 802.1Q (4 o) │ Type     │ Données     │ FCS │
│ 6 octets │ 6 octets │              │ 2 octets │ 46–1500     │ 4 o │
└──────────┴──────────┴──────────────┴──────────┴─────────────┴─────┘
```

Le champ 802.1Q contient :

```
TPID      16 bits   0x8100, identifie une trame étiquetée
PCP        3 bits   priorité 0–7 (QoS, voix = 5 ou 6)
DEI        1 bit    indicateur d’éligibilité au rejet
VLAN ID   12 bits   identifiant du VLAN, 1–4094
```

L’étiquette ajoute 4 octets. Une trame étiquetée peut donc atteindre 1522 octets. La plupart des
équipements acceptent cette taille ; un équipement mal configuré peut la rejeter, ce qui produit
des pertes difficiles à expliquer.

**ISL**, l’ancien encapsulage Cisco, ajoutait 30 octets et encapsulait la trame entière. Il n’est
plus supporté sur les équipements récents. Quand une documentation parle de trunk sans préciser
le standard, c’est presque toujours 802.1Q. Sur un switch ancien, `switchport trunk encapsulation
dot1q` est obligatoire avant de passer le port en trunk.

## 3. VLAN natif

Sur un trunk 802.1Q, les trames du **VLAN natif** circulent **sans étiquette**. Toutes les autres
sont étiquetées.

```
VLAN 10  → étiqueté
VLAN 20  → étiqueté
VLAN 99  → non étiqueté (VLAN natif)
```

Par défaut, le VLAN natif est le VLAN 1. Les deux extrémités du trunk doivent utiliser le même
VLAN natif. Sinon :

- les trames non étiquetées d’un côté sont interprétées dans un autre VLAN de l’autre ;
- CDP signale `native VLAN mismatch` ;
- du trafic peut fuiter entre VLAN, ce qui est un problème de sécurité.

Bonne pratique : mettre le VLAN natif sur un VLAN dédié, inutilisé pour le trafic, par exemple
le VLAN 99.

Le VLAN natif ne concerne que les trames non étiquetées. Une trame reçue avec une étiquette
appartient au VLAN indiqué par l’étiquette, jamais au VLAN natif. Configurer un VLAN natif dédié
ne supprime donc pas le trafic du VLAN 1 : il le rend visible, étiqueté, et le sépare du trafic
non étiqueté. Vérifier avec `show interfaces trunk`, qui affiche le VLAN natif des deux côtés.

## 4. Configurer un trunk

Sur les switches récents, l’encapsulation est 802.1Q par défaut. Sur les modèles plus anciens, il
faut la choisir :

```
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport trunk encapsulation dot1q
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,30
SW1(config-if)# exit
```

```
switchport mode trunk                  force le mode trunk
switchport trunk native vlan 99        VLAN natif
switchport trunk allowed vlan 10,20,30 limite les VLAN transportés
```

Pour modifier la liste sans la réécrire entièrement :

```
SW1(config-if)# switchport trunk allowed vlan add 40
SW1(config-if)# switchport trunk allowed vlan remove 30
```

Sans liste explicite, tous les VLAN sont autorisés. En production, on restreint : un trunk qui
transporte un VLAN inutile transporte aussi ses diffusions.

## 5. DTP et négociation

**DTP** (*Dynamic Trunking Protocol*) permet à deux ports de négocier un trunk.

```
Mode local         Mode distant              Résultat
dynamic auto       dynamic auto              accès (pas de trunk)
dynamic auto       dynamic desirable         trunk
dynamic desirable dynamic desirable         trunk
trunk              dynamic auto/desirable    trunk
trunk              access                    pas de trunk
access             access/dynamic            accès
access             trunk                     connectivité limitée
```

En pratique, on désactive DTP sur les ports d’accès et sur les trunks fixés :

```
SW1(config-if)# switchport mode access
SW1(config-if)# switchport nonegotiate
```

```
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport nonegotiate
```

`nonegotiate` empêche l’envoi de trames DTP. Cela réduit la surface d’attaque et évite qu’un
port bascule en trunk à cause d’un équipement voisin mal configuré.

## 6. Vérifier un trunk

```
SW1# show interfaces trunk

Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,30

Port        Vlans allowed and active in management domain
Gi0/1       10,20,30

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/1       10,20,30
```

```
Mode on              trunk forcé, pas négocié
Encapsulation 802.1q étiquetage standard
Status trunking      le lien porte bien plusieurs VLAN
Native vlan 99       VLAN non étiqueté
Vlans allowed        liste configurée
```

Si `Status` indique `not-trunking`, le lien est en accès : les VLAN ne passent pas.

Détail d’un port :

```
SW1# show interfaces GigabitEthernet0/1 switchport
Administrative Mode: trunk
Operational Mode: trunk
Trunking Native Mode VLAN: 99
Trunking VLANs Enabled: 10,20,30
```

## 7. Routage inter-VLAN : routeur

Un routeur relié par un trunk peut servir de passerelle à plusieurs VLAN. C’est le
**router-on-a-stick** : une seule interface physique, une sous-interface par VLAN.

```
                Trunk 802.1Q
[SW1] ───────────────────────── [R1 G0/0]
VLAN 10 ─────────────────────── G0/0.10  192.168.10.1/24
VLAN 20 ─────────────────────── G0/0.20  192.168.20.1/24
VLAN 30 ─────────────────────── G0/0.30  192.168.30.1/24
```

Configuration du switch :

```
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,30
```

Configuration du routeur :

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/0.10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.0
R1(config-subif)# exit
R1(config)# interface GigabitEthernet0/0.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.1 255.255.255.0
R1(config-subif)# exit
```

```
encapsulation dot1Q 10   associe la sous-interface au VLAN 10
ip address ...           passerelle du VLAN 10
```

Si le VLAN natif est 99, sa sous-interface porte le mot-clé `native` :

```
R1(config)# interface GigabitEthernet0/0.99
R1(config-subif)# encapsulation dot1Q 99 native
R1(config-subif)# ip address 192.168.99.1 255.255.255.0
```

Sans `native`, le routeur attend une étiquette sur le VLAN 99 et ne comprend pas les trames non
étiquetées.

## 8. Routage inter-VLAN : switch multicouche

Un switch de couche 3 route entre ses VLAN grâce aux **SVI** (*Switch Virtual Interfaces*).

```
SW1(config)# ip routing
SW1(config)# interface vlan 10
SW1(config-if)# ip address 192.168.10.1 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# interface vlan 20
SW1(config-if)# ip address 192.168.20.1 255.255.255.0
SW1(config-if)# no shutdown
```

```
ip routing               active le routage IPv4 sur le switch
interface vlan 10        SVI, une par VLAN
ip address               passerelle du VLAN
no shutdown              active la SVI
```

Les ports d’accès restent en couche 2. Les SVI sont les interfaces de routage. Avantage : le
trafic entre VLAN ne remonte pas vers un routeur externe, il est routé en interne à très haut
débit.

Sur certains modèles, un port doit être converti en port routé :

```
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# no switchport
SW1(config-if)# ip address 10.0.0.1 255.255.255.252
```

## 9. Comparer les deux solutions

```
Critère                  Router-on-a-stick       Switch multicouche
Coût                     faible                  plus élevé
Débit inter-VLAN         limité au lien trunk    très élevé
Latence                  un saut routeur         interne
Fonctions avancées       NAT, pare-feu, WAN      ACL, QoS, routage
Usage                    petite structure        cœur de réseau
```

Un routeur reste utile en bordure pour NAT, pare-feu et lien WAN. Le switch multicouche prend le
routage interne du LAN.

## 10. Exemple chiffré : trafic sur un trunk

Un trunk à 1 Gb/s transporte trois VLAN. Le VLAN 10 génère 300 Mb/s, le VLAN 20 200 Mb/s, le
VLAN 30 100 Mb/s.

```
Total = 300 + 200 + 100 = 600 Mb/s
Capacité = 1 000 Mb/s
Utilisation = 600 / 1 000 = 60 %
```

Le trunk partage sa bande passante entre tous les VLAN. Si le VLAN 10 monte à 900 Mb/s, les
autres sont étranglés. La solution est un second lien agrégé (EtherChannel) ou un uplink plus
rapide, pas un réglage de priorité seul.

## 11. Erreurs fréquentes

1. **« Un trunk transporte tous les VLAN par défaut, donc tout va bien. »** Il les transporte,
   mais avec leurs diffusions. Une liste `allowed vlan` explicite est une mesure de sécurité.
2. **« Le VLAN natif n’a pas d’importance. »** Un désaccord crée des fuites de trafic et des
   erreurs CDP. Les deux côtés doivent annoncer le même VLAN natif.
3. **« Il suffit de créer la sous-interface. »** Il faut aussi `encapsulation dot1Q <id>` et une
   adresse. Sans encapsulation, la sous-interface ne traite aucune trame.
4. **« Un switch multicouche route sans configuration. »** Il faut `ip routing` et une SVI par
   VLAN. Sans `ip routing`, il commute seulement.
5. **« Un trunk mal configuré se voit tout de suite. »** Non : les liens restent verts, les VLAN
   natifs fonctionnent, et seuls certains VLAN échouent. `show interfaces trunk` est la preuve.

## 12. Résumé

- Un trunk transporte plusieurs VLAN avec des étiquettes 802.1Q de 4 octets.
- Le VLAN natif circule sans étiquette ; il doit être identique aux deux extrémités.
- `switchport mode trunk` et `switchport trunk allowed vlan` configurent le lien.
- DTP négocie le trunk ; `nonegotiate` le désactive.
- Router-on-a-stick : une sous-interface `encapsulation dot1Q` par VLAN.
- Switch multicouche : `ip routing` + une SVI par VLAN.
- `show interfaces trunk` prouve ce que le lien transporte réellement.

## 13. Vérifie ta compréhension

**1.** Un trunk a le VLAN natif 1 d’un côté et 99 de l’autre. Que se passe-t-il ?

**2.** Combien d’octets ajoute une étiquette 802.1Q à une trame, et où est-elle insérée ?

**3.** Un switch multicouche a les SVI 10 et 20 avec des adresses, mais les postes ne se pingent
pas entre VLAN. Quelle commande vérifies-tu en premier ?

### Réponses

**1.** Les trames non étiquetées sont interprétées dans un VLAN différent selon le côté. CDP
signale `native VLAN mismatch`, et du trafic peut fuiter entre VLAN. Il faut aligner le VLAN
natif.

**2.** **4 octets**, insérés après l’adresse MAC source. Le champ contient TPID, priorité, DEI et
un identifiant de VLAN sur 12 bits.

**3.** `show running-config | include ip routing` ou `show ip route`. Sans `ip routing`, le switch
ne route pas malgré les SVI configurées.
