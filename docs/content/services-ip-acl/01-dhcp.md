# DHCP : bail, relais et dépannage

## Objectifs

À la fin de cette leçon, tu sais :

- décrire les quatre messages DORA et leur adressage ;
- configurer un serveur DHCP Cisco avec exclusions, pool et options ;
- expliquer les temporisateurs T1 et T2 d’un bail ;
- configurer un client DHCP sur un routeur et un relais `ip helper-address` ;
- expliquer pourquoi un relais est nécessaire entre sous-réseaux ;
- vérifier les baux et diagnostiquer un poste en APIPA ;
- reconnaître les risques d’un serveur DHCP non autorisé.

## Prérequis

« VLAN et segmentation logique », « La table de routage et la décision de routage ». Savoir lire
une adresse, un masque et une passerelle.

---

## 1. Le problème résolu

Attribuer une adresse à la main sur 300 postes ne tient pas : erreurs de frappe, doublons,
changements de poste, départs. **DHCP** (*Dynamic Host Configuration Protocol*) automatise
l’attribution.

Un serveur DHCP fournit au minimum :

```
adresse IP
masque de sous-réseau
passerelle par défaut
un ou plusieurs serveurs DNS
durée du bail
```

Il peut aussi fournir un nom de domaine, des serveurs NTP, des options de téléphonie IP, un
serveur TFTP pour le démarrage des équipements.

DHCP fonctionne en **UDP** : le client écoute sur le port **68**, le serveur sur le port **67**.

## 2. Les quatre messages : DORA

Un poste sans adresse ne peut pas joindre un serveur par son IP : il ne connaît même pas son propre
réseau. Il utilise donc la diffusion.

```
Client                                              Serveur
  │                                                   │
  │ 1. DHCP DISCOVER  src 0.0.0.0:68                  │
  │    dst 255.255.255.255:67                         │
  │──────────────────────────────────────────────────►│
  │                                                   │
  │ 2. DHCP OFFER     adresse proposée                │
  │◄──────────────────────────────────────────────────│
  │                                                   │
  │ 3. DHCP REQUEST   je demande cette adresse        │
  │──────────────────────────────────────────────────►│
  │                                                   │
  │ 4. DHCP ACK       bail confirmé                   │
  │◄──────────────────────────────────────────────────│
```

```
DISCOVER   « y a-t-il un serveur DHCP ? »
OFFER      « je te propose 192.168.10.50 pour 8 jours »
REQUEST    « j’accepte cette offre » (ou renouvellement)
ACK        « c’est enregistré »
```

Le **REQUEST** est envoyé en diffusion, pas en unicast vers le serveur. Cela permet à tous les
serveurs DHCP du segment d’apprendre quelle offre a été retenue : les autres libèrent leur
proposition.

Un serveur dont le pool est épuisé ne répond pas : le client finit par abandonner et repart en
DISCOVER. Un **NAK** répond à une demande invalide, par exemple une adresse hors du sous-réseau
ou déjà prise ; le client repart alors en DISCOVER.

## 3. Le bail et ses temporisateurs

L’adresse n’est pas donnée définitivement : elle est **louée** pour une durée, par défaut 1 jour
sur un routeur Cisco, souvent 8 jours en entreprise.

```
T1 = 50 % du bail    le client demande le renouvellement en unicast au serveur d’origine
T2 = 87,5 % du bail  si T1 a échoué, le client diffuse sa demande à tout serveur DHCP
100 %                le bail expire, l’adresse doit être abandonnée
```

Avec un bail de 8 jours : T1 à 4 jours, T2 à 7 jours. Un poste éteint pendant 9 jours perd son
adresse et refait un DORA au démarrage.

Un bail court libère vite les adresses dans un réseau avec beaucoup de passages (salle de cours,
Wi-Fi invités). Un bail long réduit le trafic DHCP mais garde des adresses inutilisées.

## 4. Configurer un serveur DHCP Cisco

```
R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
R1(config)# ip dhcp pool LAN-COMPTA
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# dns-server 192.168.10.53 8.8.8.8
R1(dhcp-config)# domain-name exemple.local
R1(dhcp-config)# lease 0 8 0
R1(dhcp-config)# exit
```

```
ip dhcp excluded-address   plage retirée du pool
network                    sous-réseau servi
default-router             passerelle envoyée aux clients
dns-server                 liste ordonnée de serveurs DNS
lease 0 8 0                jours heures minutes → 0 jour 8 heures, soit 8 heures
```

Les exclusions couvrent les adresses fixes : passerelle, serveurs, imprimantes, équipements
d’administration. Sans exclusion, le serveur peut attribuer l’adresse de la passerelle à un poste,
et le réseau tombe pour tout le monde.

Le serveur Cisco sert tous les sous-réseaux déclarés, à condition qu’une interface du routeur soit
dans ce sous-réseau ou qu’un relais pointe vers lui.

## 5. Le client DHCP

Sur un routeur ou un switch multicouche :

```
R2(config)# interface GigabitEthernet0/0
R2(config-if)# ip address dhcp
R2(config-if)# no shutdown
```

Sur un poste, le client est le système d’exploitation. Vérifier :

```
Windows   ipconfig /all
Linux     ip a ; journalctl -u NetworkManager
Cisco     show dhcp lease
```

Un routeur client DHCP reçoit aussi une route par défaut par DHCP, si le serveur la propose :

```
R2# show ip route | include 0.0.0.0
S*    0.0.0.0/0 [254/0] via 192.168.10.1
```

## 6. Pourquoi un relais DHCP

Un DISCOVER est une diffusion. Un routeur ne transmet pas les diffusions : elles s’arrêtent à la
frontière du sous-réseau.

```
VLAN 10  192.168.10.0/24  ── R1 ── serveur DHCP 192.168.99.10
VLAN 20  192.168.20.0/24  ──┘
```

Un poste du VLAN 20 diffuse son DISCOVER ; R1 le jette. Aucun serveur ne répond. Solution :
configurer un **relais DHCP** sur l’interface du routeur qui reçoit la diffusion.

```
R1(config)# interface GigabitEthernet0/0.20
R1(config-subif)# ip helper-address 192.168.99.10
```

`ip helper-address` convertit la diffusion en **unicast** vers le serveur et remplace l’adresse
source par celle de l’interface du relais, recopiée dans le champ GIADDR. Le serveur choisit le
pool selon cette adresse d’interface, pas selon le client, qui est encore `0.0.0.0`.

```
Sans relais                          Avec relais
DISCOVER diffusé, jeté par R1        DISCOVER → unicast vers 192.168.99.10
Aucune réponse                        OFFER revient par R1 vers le client
Poste en APIPA                        Bail normal
```

Une seule commande par interface. Le relais ne sert que si le serveur est dans un autre
sous-réseau ; un serveur local sur le même segment reçoit la diffusion directement.

## 7. Vérifier le serveur

```
R1# show ip dhcp binding
Bindings from all pools not associated with VRF:
IP address      Client-ID/          Lease expiration        Type
                Hardware address
192.168.10.50   0100.1c42.3a9b.4f    Dec 11 2026 09:14 AM    Automatic
```

```
R1# show ip dhcp pool LAN-COMPTA
Pool LAN-COMPTA :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 12
 Pending event                  : none
 1 subnet is currently in the pool :
 Current index        IP address range                    Leased/Excluded/Total
 192.168.10.1         192.168.10.1    - 192.168.10.254    12 / 20 / 254
```

```
R1# show ip dhcp server statistics
Memory usage         32145
Address pools        1
Automatic bindings   12
```

`show ip dhcp conflict` liste les adresses détectées en conflit : le serveur les marque et ne les
redistribue pas tant qu’un administrateur ne les libère pas.

## 8. Dépannage : le poste en APIPA

Un poste affiche `169.254.10.20/16`. C’est une adresse **APIPA** (*Automatic Private IP
Addressing*), auto-attribuée quand aucun serveur DHCP n’a répondu. Elle permet une communication
locale limitée, pas d’accès au reste du réseau.

```
1. Le câble et le port sont-ils up ?        show interfaces status
2. Le VLAN du port est-il le bon ?          show vlan brief
3. Le relais existe-t-il sur ce VLAN ?      show running-config interface ...
4. Le serveur a-t-il un pool pour ce réseau ? show ip dhcp pool
5. Le pool est-il épuisé ?                  show ip dhcp pool
6. Un serveur pirate répond-il ?            vérifier les OFFER, DHCP snooping
```

Un pool épuisé se voit dans `Leased/Excluded/Total` : plus aucune adresse libre. Il faut agrandir
le sous-réseau ou réduire le bail.

Un relais manquant est la cause la plus fréquente après un ajout de VLAN : le DHCP fonctionnait sur
le VLAN 1, le nouveau VLAN 20 n’a pas de `ip helper-address`.

## 9. Sécurité : le serveur pirate

DHCP n’a aucune authentification. N’importe quelle machine peut répondre à un DISCOVER et se
proclamer passerelle. Le poste envoie alors tout son trafic à l’attaquant, qui observe ou modifie.

**DHCP snooping** répond à ce risque sur un switch :

```
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10,20
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# ip dhcp snooping trust
```

```
port de confiance    seul port autorisé à recevoir des OFFER (vers le serveur)
autres ports         seules les REQUEST sont acceptées
```

Le snooping construit aussi une table de correspondance MAC/IP/port/VLAN qui alimente la
protection contre l’usurpation d’ARP.

Sans snooping, la seule protection est la discipline physique : ne pas laisser un port d’accès
joindre un serveur non maîtrisé.

## 10. Exemple chiffré : dimensionner un pool

Un site a 120 postes, 15 imprimantes, 5 serveurs et 8 équipements d’administration. Le réseau est
`192.168.10.0/24`, soit 254 adresses utilisables.

```
Postes dynamiques       120
Imprimantes fixes        15
Serveurs fixes            5
Équipements fixes         8
Passerelle                1
Total nécessaire        149
Disponible              254
Marge                   105
```

```
excluded-address 192.168.10.1 192.168.10.30   (30 adresses pour les fixes)
pool dynamique    192.168.10.31 – 192.168.10.254  (224 adresses)
```

224 adresses pour 120 postes laisse une marge pour les visiteurs et les remplacements. Avec un bail
de 8 jours et 130 passages par semaine, un `/25` (126 adresses) serait trop juste : le calcul se
fait avant la configuration, pas après la panne.

## 11. Erreurs fréquentes

1. **« Le serveur DHCP doit être dans chaque VLAN. »** Non : un relais `ip helper-address` suffit.
   Un serveur centralisé simplifie l’administration.
2. **« Le REQUEST est envoyé au serveur en unicast. »** Non : en diffusion, pour que les autres
   serveurs libèrent leur offre. Seuls les renouvellements T1 sont en unicast.
3. **« Un bail expiré coupe la machine. »** Non : elle garde son adresse jusqu’à l’expiration, puis
   refait un DORA. Elle perd la connectivité seulement si aucun serveur ne répond ensuite.
4. **« `ip helper-address` sert à tous les protocoles de diffusion. »** Il relaie aussi TFTP, DNS,
   NTP et d’autres. Cela peut exposer des services non voulus ; en environnement sensible, on
   restreint avec `no ip forward-protocol`.
5. **« Les exclusions sont facultatives. »** Non : sans elles, le serveur peut distribuer l’adresse
   de la passerelle ou d’un serveur, et provoquer une panne générale.

## 12. Résumé

- DHCP attribue IP, masque, passerelle, DNS et durée de bail.
- DORA : Discover, Offer, Request, Ack. UDP 68 client, 67 serveur.
- T1 à 50 %, T2 à 87,5 %, expiration à 100 % du bail.
- `ip dhcp excluded-address` protège les adresses fixes.
- `ip dhcp pool` + `network` + `default-router` + `dns-server`.
- Un relais `ip helper-address` traverse les sous-réseaux.
- `show ip dhcp binding` et `show ip dhcp pool` vérifient l’état réel.
- 169.254.x.x = APIPA = aucun serveur n’a répondu.
- DHCP snooping bloque les serveurs non autorisés.

## 13. Vérifie ta compréhension

**1.** Un poste reçoit un bail de 10 heures. À quel moment envoie-t-il sa première demande de
renouvellement ?

**2.** Le serveur DHCP est dans le VLAN 99, les postes dans le VLAN 10. Quelle commande est
indispensable sur l’interface du VLAN 10 ?

**3.** Un pool de 62 adresses sert 70 postes. Que se passe-t-il pour les 8 derniers ?

### Réponses

**1.** À **5 heures**, soit 50 % du bail (T1). Si personne ne répond, il rediffuse à 8 h 45
(87,5 %, T2), puis le bail expire à 10 heures.

**2.** `ip helper-address <adresse-du-serveur>` sur la sous-interface ou la SVI du VLAN 10. Sans
elle, la diffusion du client ne quitte pas le VLAN.

**3.** Les 8 derniers n’obtiennent pas de bail et prennent une adresse APIPA en `169.254.0.0/16`.
Ils n’ont plus d’accès hors de leur segment. Il faut agrandir le sous-réseau ou réduire le bail.
