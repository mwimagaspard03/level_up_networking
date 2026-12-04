# Lab 3 : DHCP, NAT et ACL

## Objectifs

À la fin de ce laboratoire, tu sais :

- configurer un pool DHCP sur un routeur Cisco ;
- vérifier qu’un PC obtient une adresse automatiquement ;
- configurer NAT avec surcharge (PAT) vers un lien externe ;
- écrire une ACL étendue et l’appliquer au bon endroit ;
- lire la table de traductions NAT ;
- prouver qu’une ACL bloque bien ce qu’elle doit bloquer ;
- diagnostiquer un PC sans adresse ou sans accès Internet.

## Prérequis

« DHCP : bail, relais et dépannage », « NAT et PAT », « Listes de contrôle d’accès (ACL) ».

---

## 1. Topologie

```
        PC1 ──── SW1 ──── R1 ──── R2
                     Gi0/0    Gi0/1  Gi0/0
```

```
PC1     VLAN 10   192.168.1.0/24
R1      Gi0/0     LAN, 192.168.1.1/24
R1      Gi0/1     WAN, 203.0.113.1/30
R2      Gi0/0     WAN, 203.0.113.2/30
R2      Lo0       8.8.8.8/32, simule Internet
```

R2 ne fait aucun NAT : il représente un réseau externe. Le NAT est sur R1, à la frontière.

## 2. Plan

```
DHCP
  réseau       192.168.1.0/24
  passerelle   192.168.1.1
  plage        192.168.1.100 à 192.168.1.150
  DNS          8.8.8.8
  exclusions   192.168.1.1 à 192.168.1.99

NAT
  intérieur    Gi0/0
  extérieur    Gi0/1
  source       192.168.1.0/24
  traduction   adresse de Gi0/1, surcharge

ACL
  refuser      PC1 en 192.168.1.100 vers 8.8.8.8
  autoriser    tout le reste
  application  entrée de Gi0/0
```

## 3. Étape 1 : adresser R1 et R2

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# interface GigabitEthernet0/1
R1(config-if)# ip address 203.0.113.1 255.255.255.252
R1(config-if)# no shutdown
```

```
R2(config)# interface GigabitEthernet0/0
R2(config-if)# ip address 203.0.113.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# interface Loopback0
R2(config-if)# ip address 8.8.8.8 255.255.255.255
```

Route par défaut sur R1 :

```
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.2
```

R2 n’a pas besoin de route vers le LAN : le NAT traduit l’adresse source en 203.0.113.1, que R2 sait
joindre directement.

```
R1# ping 203.0.113.2
R1# ping 8.8.8.8 source 203.0.113.1
```

## 4. Étape 2 : DHCP

```
R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.99
R1(config)# ip dhcp pool LAN
R1(dhcp-config)# network 192.168.1.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.1.1
R1(dhcp-config)# dns-server 8.8.8.8
R1(dhcp-config)# lease 0 8 0
```

```
ip dhcp excluded-address   plage réservée aux équipements fixes
network                    réseau distribué
default-router             passerelle envoyée au client
dns-server                 serveur DNS envoyé
lease 0 8 0                8 heures
```

```
R1# show ip dhcp binding
IP address      Client-ID/ Hardware address   Lease expiration   Type
192.168.1.100   0100.0C29.5A11                Dec 05 2026 02:14  Automatic
```

```
R1# show ip dhcp pool
Pool LAN :
 Utilization mark (high/low) : 100 / 0
 Subnet size (first/next) : 0 / 0
 Total addresses : 254
 Leased addresses : 1
```

Sur le PC, passe en **DHCP** dans l’onglet IP Configuration. Il doit obtenir une adresse dans la
plage, la passerelle et le DNS.

Un PC qui garde `169.254.x.x` n’a pas reçu de réponse DHCP. Vérifier que l’interface du routeur est
up et que le PC est dans le bon VLAN.

## 5. Étape 3 : NAT avec surcharge

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip nat inside
R1(config-if)# interface GigabitEthernet0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# access-list 1 permit 192.168.1.0 0.0.0.255
R1(config)# ip nat inside source list 1 interface GigabitEthernet0/1 overload
```

```
ip nat inside              interface côté LAN
ip nat outside             interface côté Internet
access-list 1              sélectionne le trafic à traduire
interface Gi0/1 overload   utilise l’adresse de sortie et partage les ports
```

Vérifier :

```
R1# show ip nat translations
Pro  Inside global       Inside local        Outside local       Outside global
icmp 203.0.113.1:12      192.168.1.100:12    8.8.8.8:12          8.8.8.8:12
```

```
Inside local     adresse privée réelle
Inside global    adresse publique vue par Internet
Outside global   adresse distante
```

```
R1# show ip nat statistics
Total active translations: 1 (0 static, 1 dynamic; 1 extended)
Hits: 12  Misses: 0
```

Depuis le PC :

```
PC1> ping 8.8.8.8
!!!!!
```

Si le ping échoue, vérifier dans l’ordre : route par défaut, `ip nat inside`/`outside`, ACL 1,
puis la table de traductions. Une table vide signifie que le trafic n’arrive pas au NAT.

## 6. Étape 4 : l’ACL

Objectif : le PC en `192.168.1.100` ne doit pas joindre `8.8.8.8`, les autres oui.

```
R1(config)# access-list 100 deny ip host 192.168.1.100 host 8.8.8.8
R1(config)# access-list 100 permit ip any any
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip access-group 100 in
```

```
deny ip host ... host ...   une seule source vers une seule destination
permit ip any any           laisse passer le reste
ip access-group 100 in      applique à l’entrée du LAN
```

L’ordre compte. Si le `permit` est placé avant le `deny`, la règle de blocage ne s’applique jamais.
Une ACL se lit de haut en bas et s’arrête à la première correspondance.

```
R1# show access-lists
Extended IP access list 100
    10 deny ip host 192.168.1.100 host 8.8.8.8
    20 permit ip any any
```

Test :

```
PC1 (192.168.1.100)> ping 8.8.8.8
Destination host unreachable

PC2 (192.168.1.101)> ping 8.8.8.8
!!!!!
```

Un `ping` refusé par une ACL sur le routeur renvoie souvent « administratively prohibited » ou
« destination unreachable ». Le message exact dépend de la plateforme.

```
R1# show ip nat translations verbose
Pro Inside global      Inside local       Outside local      Outside global
icmp 203.0.113.1:12   192.168.1.100:12    8.8.8.8:12         8.8.8.8:12
    create 00:02:14, use 00:00:02, timeout 00:00:58
```

La ligne `verbose` ajoute la durée de vie. Une traduction qui reste active alors que le poste est
éteint peut maintenir un port occupé. Le timeout ICMP est court, le timeout TCP est plus long : c’est
normal, la session doit survivre entre deux paquets. Un `clear ip nat translation *` vide la table
pendant un test, sans redémarrer le routeur. Sur une production, cette commande coupe les sessions en
cours : elle se réserve à une fenêtre de maintenance. En laboratoire, elle permet de repartir d’une
table propre avant de refaire le test.

## 7. Étape 5 : placer l’ACL au bon endroit

```
Entrée Gi0/0     filtre avant le routage et avant le NAT
Sortie Gi0/1     filtre après le NAT, adresses déjà traduites
```

Une ACL appliquée en sortie de l’interface externe voit les adresses publiques. Une règle qui vise
`192.168.1.100` ne correspond plus après traduction. C’est pourquoi l’ACL de filtrage interne se place
en entrée du LAN.

```
Règle générale
  ACL étendue   au plus près de la source
  ACL standard  au plus près de la destination
```

## 8. Vérifier l’ensemble

```
R1# show ip interface GigabitEthernet0/0
  Inbound access list is 100

R1# show ip nat translations
R1# show ip dhcp binding
R1# show access-lists
```

```
Test complet
1. PC1 obtient une adresse en DHCP
2. PC1 ping sa passerelle
3. PC1 ping 8.8.8.8, sauf s’il est en .50
4. La table NAT montre la traduction
5. L’ACL compte les correspondances
```

```
R1# show access-lists 100
Extended IP access list 100
    10 deny ip host 192.168.1.100 host 8.8.8.8 (4 matches)
    20 permit ip any any (12 matches)
```

Les compteurs prouvent que la règle est atteinte. Une ACL sans compteur qui bouge n’est pas
appliquée, ou le trafic ne passe pas par là.

## 8 bis. Relais DHCP

Un routeur ne relaie pas les broadcasts DHCP par défaut. Si le serveur est dans un autre réseau, il
faut `ip helper-address`.

```
Topologie variante
  R1 Gi0/0  192.168.1.1/24, LAN
  R2 Gi0/0  192.168.1.2/24, serveur DHCP 192.168.1.200
```

Sur le routeur qui reçoit les broadcasts :

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip helper-address 192.168.1.200
```

```
ip helper-address   transforme le broadcast DHCP en unicast vers le serveur
```

Le serveur doit avoir un pool pour le réseau du client et une route de retour vers `192.168.1.0/24`.
Sans route de retour, le client reçoit une offre sans pouvoir confirmer.

```
R1# show ip interface GigabitEthernet0/0 | include helper
  Helper addresses are 192.168.1.200
```

Un relais mal configuré produit exactement le même symptôme qu’un serveur absent : le PC reste en
`169.254.x.x`. La différence se voit dans les journaux du serveur DHCP, qui reçoit ou non la requête.

## 9. Diagnostic

```
Symptôme                       Cause probable
PC en 169.254.x.x              DHCP non joint, mauvais VLAN
PC a une IP mais pas Internet  route par défaut absente
Ping 8.8.8.8 échoue            NAT non configuré, ACL trop stricte
NAT vide                       trafic n’atteint pas l’interface inside
Ping externe OK, retour non    NAT asymétrique ou route manquante
ACL sans compteur              appliquée sur la mauvaise interface ou le mauvais sens
```

```
show ip dhcp binding
show ip dhcp pool
show ip nat translations
show ip nat statistics
show access-lists
show ip route
```

## 10. Exemple chiffré : ports NAT

```
10 postes, 200 connexions chacun
Sessions simultanées ≈ 2 000
Ports disponibles par adresse ≈ 64 000
Marge ≈ 32 fois
```

Une seule adresse publique suffit pour 10 postes. Avec 5 000 postes, 2 000 sessions chacun, le calcul
donne 10 millions de sessions : il faut plusieurs adresses ou une autre architecture. Le PAT n’est
pas illimité, même s’il l’est en pratique pour un petit site.

## 11. Erreurs fréquentes

1. **« Le NAT remplace le routage. »** Non : il traduit après la décision de routage. Sans route, le
   paquet ne sort pas.
2. **« Une ACL bloque tout par défaut, donc un permit est inutile. »** Il y a bien un `deny` implicite,
   mais il faut un `permit` explicite pour le trafic autorisé.
3. **« L’ordre des lignes d’ACL n’a pas d’importance. »** Si : la première correspondance gagne.
4. **« NAT et pare-feu sont équivalents. »** Non : le NAT cache les adresses, il ne filtre pas. L’ACL
   filtre.
5. **« Le DHCP du routeur fonctionne à travers un autre routeur sans relais. »** Non : les broadcasts
   DHCP ne traversent pas un routeur. Il faut `ip helper-address`.

## 12. Résumé

- Pool DHCP : réseau, passerelle, DNS, bail, exclusions.
- NAT overload : `ip nat inside` / `outside`, ACL de sélection, interface de sortie.
- ACL étendue : source, destination, protocole ; première correspondance.
- Appliquer l’ACL au plus près de la source pour le filtrage interne.
- `show ip nat translations` prouve la traduction.
- `show access-lists` prouve que la règle est atteinte.
- Un PC en 169.254 n’a pas de bail, pas un problème de NAT.

## 13. Vérifie ta compréhension

**1.** Le PC a une adresse 192.168.1.100 mais ne ping pas 8.8.8.8. Quelles deux vérifications
principales ?

**2.** Pourquoi l’ACL de blocage se place-t-elle en entrée de l’interface LAN ?

**3.** Que montre une table NAT vide alors que le PC ping la passerelle ?

### Réponses

**1.** La **route par défaut** sur R1 et le **NAT** (`inside`/`outside`, ACL de sélection). Le DHCP
seul ne donne pas Internet.

**2.** Parce qu’en entrée du LAN les adresses sont encore privées. En sortie de l’interface externe,
elles sont déjà traduites et la règle sur l’adresse privée ne correspondrait plus.

**3.** Que le trafic n’atteint pas l’interface `ip nat inside`, ou que l’ACL de sélection ne le
capture pas. Vérifier l’interface, la direction et l’ACL.
