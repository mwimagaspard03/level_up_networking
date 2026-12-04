# Configurer les adresses IP

## Objectifs

À la fin de cette leçon, tu sais :

- configurer une adresse IPv4 sur un poste, un routeur et un switch ;
- donner une adresse de gestion à un switch et lui indiquer la passerelle ;
- monter un serveur DHCP sur un routeur Cisco et vérifier les baux ;
- déclarer un serveur DNS et résoudre un nom ;
- configurer une adresse IPv6 statique et l’activer sur une interface ;
- choisir entre adresse statique et adresse dynamique selon l’équipement ;
- diagnostiquer un conflit d’adresses ou un pool DHCP mal réglé.

## Prérequis

« Construire un réseau simple ». Savoir passer en `configure terminal`, activer une interface et
lire `show ip interface brief`.

---

## 1. Statique ou dynamique

Une adresse **statique** est écrite à la main. Elle ne change pas. Une adresse **dynamique** est
attribuée par un serveur DHCP pour une durée limitée, le **bail**.

```
Équipement                  Méthode
Routeur, switch, pare-feu   statique
Serveur, imprimante         statique (ou réservation DHCP)
Poste de travail            dynamique (DHCP)
Téléphone IP, borne Wi-Fi   dynamique avec réservation
```

Un équipement d’infrastructure doit être joignable à une adresse prévisible : on le configure en
statique. Un poste peut changer d’adresse sans conséquence : DHCP simplifie l’administration.

## 2. Configurer un poste

Dans Packet Tracer : PC > **Desktop** > **IP Configuration**.

```
IPv4 Address      192.168.1.10
Subnet Mask       255.255.255.0
Default Gateway   192.168.1.1
DNS Server        192.168.1.5
```

Le même écran permet de passer en **DHCP** : le poste envoie une requête et affiche l’adresse
obtenue. En cas d’échec, il conserve une adresse `169.254.x.x` (APIPA) : le serveur DHCP n’a pas
répondu.

Sur Windows, les commandes utiles :

```
C:\> ipconfig /all        configuration complète, bail et serveur DHCP
C:\> ipconfig /release    libère l’adresse
C:\> ipconfig /renew      demande un nouveau bail
C:\> ipconfig /flushdns   vide le cache DNS
```

## 3. Configurer un routeur

```
R1> enable
R1# configure terminal
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# description LAN principal
R1(config-if)# exit
```

`description` n’a aucun effet sur le trafic, mais documente l’interface :

```
R1# show interfaces description
Interface              Status         Protocol Description
GigabitEthernet0/0     up             up       LAN principal
```

Une bonne description évite de débrancher le mauvais câble six mois plus tard.

Pour changer une adresse, on réécrit simplement `ip address` avec la nouvelle valeur. Pour la
retirer :

```
R1(config-if)# no ip address
```

## 4. Donner une adresse à un switch

Un switch de couche 2 commute sans adresse IP. Mais pour l’administrer à distance (Telnet, SSH,
SNMP), il lui faut une adresse sur une interface virtuelle, la **SVI**.

```
SW1> enable
SW1# configure terminal
SW1(config)# interface vlan 1
SW1(config-if)# ip address 192.168.1.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.1.1
```

Trois précisions :

- L’adresse est portée par le VLAN, pas par un port physique.
- `ip default-gateway` sert au switch **de couche 2** pour joindre un autre réseau. Ce n’est pas
  une route et il n’y a qu’une seule passerelle.
- Sur un switch de couche 3, on utilise plutôt `ip route 0.0.0.0 0.0.0.0 <next-hop>`.

Vérification :

```
SW1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  192.168.1.2     YES manual up                    up
FastEthernet0/1         unassigned      YES unset  up                    up
```

`Vlan1 up/up` signifie que la SVI est active, généralement parce qu’au moins un port du VLAN 1
est connecté.

## 5. Monter un serveur DHCP sur le routeur

Un routeur Cisco peut distribuer des adresses. Sur R1, pour le LAN `192.168.1.0/24` :

```
R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.99
R1(config)# ip dhcp pool LAN1
R1(dhcp-config)# network 192.168.1.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.1.1
R1(dhcp-config)# dns-server 192.168.1.5
R1(dhcp-config)# lease 0 8 0
R1(dhcp-config)# exit
```

```
excluded-address   plage retirée de la distribution (adresses fixes)
network            réseau et masque distribués
default-router     passerelle envoyée aux clients
dns-server         serveur DNS envoyé aux clients
lease 0 8 0        bail de 0 jour 8 heures 0 minute
```

La plage distribuable va de `192.168.1.100` à `192.168.1.254`. La passerelle `.1` et les serveurs
`.2` à `.99` restent hors du pool.

Vérifier les baux :

```
R1# show ip dhcp binding
Bindings from all pools for address pool "LAN1":
IP address       Client-ID/Logical name    Lease expiration      Type
192.168.1.100    01e0.5f45.6a7b            2026-12-03 18:00:00   Automatic
```

```
R1# show ip dhcp pool
Pool LAN1:
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 1
```

Si un poste garde `169.254.x.x`, trois causes : le pool n’existe pas, le réseau annoncé ne
correspond pas au segment, ou la passerelle du pool est fausse.

## 6. Déclarer un serveur DNS

Un nom doit être résolu en adresse. Packet Tracer fournit un `Server-PT` avec un service DNS.

```
Server > Services > DNS
  Name : www.lab.local
  Address : 192.168.1.5
  Add
```

Côté poste, renseigne le champ **DNS Server** avec `192.168.1.5`. Côté routeur, pour tester la
résolution depuis l’équipement :

```
R1(config)# ip domain-lookup
R1(config)# ip name-server 192.168.1.5
R1# ping www.lab.local
Translating "www.lab.local"...domain server (192.168.1.5)
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.1.5, timeout is 2 seconds:
!!!!!
```

Le routeur a résolu le nom, puis envoyé le ping vers l’adresse obtenue.

## 7. IPv6 en configuration statique

IPv6 s’écrit en 8 groupes de 4 chiffres hexadécimaux, séparés par `:`. Les zéros de tête d’un
groupe peuvent être omis, et une seule suite de groupes nuls peut être remplacée par `::`.

```
2001:0db8:0000:0000:0000:0000:0000:0001
2001:db8::1
```

Activer le routage IPv6 sur le routeur, puis configurer une interface :

```
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ipv6 address 2001:db8:1::1/64
R1(config-if)# no shutdown
```

`ipv6 unicast-routing` est indispensable : sans elle, le routeur configure l’adresse mais ne
route aucun paquet IPv6.

Vérifier :

```
R1# show ipv6 interface brief
GigabitEthernet0/0      [up/up]
    FE80::1
    2001:DB8:1::1
```

L’adresse `FE80::` est l’adresse de lien local, générée automatiquement. Elle sert au voisinage
IPv6, jamais au routage global.

Sur un poste, le même écran IP Configuration accepte une adresse IPv6 statique et une passerelle
IPv6.

## 8. Exemple chiffré : un /26 sur deux VLAN

Une entreprise reçoit `192.168.10.0/24` et veut deux services de 50 postes.

```
/26 → 62 hôtes, blocs de 64
VLAN 10 : 192.168.10.0/26   hôtes .1 – .62
VLAN 20 : 192.168.10.64/26  hôtes .65 – .126
```

Configuration des passerelles :

```
R1(config)# interface G0/0.10
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.1 255.255.255.192
R1(config)# interface G0/0.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.10.65 255.255.255.192
```

Chaque sous-interface porte une passerelle. Un hôte du VLAN 10 ne peut pas utiliser `.65` : cette
adresse est dans l’autre `/26`.

Le calcul du masque conditionne donc directement la configuration : une erreur de préfixe rend
la passerelle injoignable pour tout un VLAN.

## 9. Vérifier une configuration

```
show ip interface brief        état et adresse de chaque interface
show running-config            configuration active
show ip route                  réseaux connus
show ip dhcp binding           baux distribués
show ipv6 interface brief      adresses IPv6
show interfaces status         état des ports d’un switch
```

Comparer deux machines avant de chercher ailleurs :

```
PC1 : 192.168.1.10/24  passerelle 192.168.1.1
PC2 : 192.168.1.20/24  passerelle 192.168.1.1
```

Si le masque, le réseau ou la passerelle diffèrent, le problème est là. Le ping ne répare rien ;
il révèle.

## 9 bis. Vérifier et renouveler un bail DHCP

Un client qui affiche une adresse correcte ne prouve pas que le serveur a répondu : l’adresse peut
être statique ou venir d’un autre serveur. La preuve est le bail, visible sur le routeur.

```
R1# show ip dhcp binding
IP address      Client-ID/              Lease expiration        Type
                Hardware address
192.168.10.101  0060.2F84.4AB6          Dec 05 2026 10:14 AM    Automatic
```

`Automatic` signifie que l’adresse a été louée dynamiquement. Un bail `Manual` correspond à une
réservation par adresse MAC. L’heure d’expiration se calcule à partir de la durée `lease` du pool.

```
R1# show ip dhcp pool LAN-COMPTA
Pool LAN-COMPTA :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 3
 Pending event                  : none
```

`Leased addresses` compte les baux actifs. Si le compteur atteint le total, le pool est épuisé et
les nouveaux clients n’obtiennent rien.

Pour forcer un client à repartir de zéro, dans Packet Tracer : **Desktop > Command Prompt**, puis

```
ipconfig /release
ipconfig /renew
```

Le client redemande un bail. Un test utile : changer le `default-router` du pool, renouveler, et
vérifier que la passerelle reçue suit. Cela prouve que le client lit bien l’option, pas seulement
qu’il a une adresse.

Pour libérer un bail côté serveur : `clear ip dhcp binding 192.168.10.101`. Sans cette commande, le
serveur garde l’adresse réservée jusqu’à expiration, même si le poste est éteint.

## 10. Erreurs fréquentes

1. **« Une adresse statique peut être dans la plage DHCP. »** Non : le serveur peut la donner à
   un autre poste. Toute adresse fixe doit être exclue du pool.
2. **« Le switch n’a pas besoin de passerelle. »** Il en a besoin pour être administré depuis un
   autre réseau. Sans elle, il répond seulement dans son VLAN.
3. **« `ip default-gateway` et `ip route` sont équivalents. »** Non : le premier est une
   passerelle unique pour un switch L2, le second est une route pour un équipement qui route.
4. **« IPv6 fonctionne dès qu’une adresse est configurée. »** Non : sans `ipv6 unicast-routing`,
   le routeur ne transmet pas les paquets entre interfaces.
5. **« Deux adresses différentes ne peuvent pas se confondre. »** Deux machines avec la même
   adresse provoquent des réponses intermittentes et des entrées ARP instables. Le symptôme est
   un réseau qui « marche une fois sur deux ».

## 11. Résumé

- Infrastructure en statique, postes en DHCP.
- Routeur : `ip address` + `no shutdown` sur chaque interface.
- Switch L2 : SVI `interface vlan 1` + `ip default-gateway`.
- DHCP : exclure les adresses fixes, annoncer réseau, passerelle et DNS.
- DNS : un enregistrement A suffit pour un nom de laboratoire.
- IPv6 : `ipv6 unicast-routing` puis `ipv6 address .../64`.
- Un bail échoué donne `169.254.x.x`.
- Vérifier adresse, masque et passerelle avant de suspecter le câble.

## 12. Vérifie ta compréhension

**1.** Un switch a `Vlan1` en `192.168.1.2/24` et `ip default-gateway 192.168.2.1`. Peut-il être
administré depuis `192.168.2.10` ?

**2.** Un pool DHCP annonce `network 192.168.1.0 255.255.255.0` mais le routeur est
`192.168.2.1/24` sur ce segment. Que se passe-t-il ?

**3.** Combien d’adresses IPv6 contient un préfixe `/64` ?

### Réponses

**1.** Non. La passerelle `192.168.2.1` n’est pas dans le réseau `192.168.1.0/24` : le switch ne
peut pas l’atteindre. Il faut `ip default-gateway 192.168.1.1`.

**2.** Les clients reçoivent une adresse `192.168.1.x` et une passerelle `192.168.1.1` qui
n’existe pas sur le segment. Ils ont une adresse, mais ne peuvent joindre aucun autre réseau.

**3.** `2^(128−64) = 2^64` adresses, soit environ 18,4 milliards de milliards.
