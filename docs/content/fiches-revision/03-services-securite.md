# Fiche 3 : services IP et sécurité

## Objectifs

À la fin de cette fiche, tu sais :

- expliquer DORA et configurer un relais DHCP ;
- choisir entre NAT statique, dynamique et PAT ;
- écrire une ACL étendue correcte et la placer au bon endroit ;
- retenir les ports et usages de NTP, DNS, SNMP et Syslog ;
- configurer port-security, DHCP snooping et DAI ;
- distinguer AAA, 802.1X et MAB ;
- comparer RADIUS, TACACS+, IPsec et TLS ;
- repérer les pièges de sécurité les plus fréquents.

## Prérequis

Fiches 1 et 2, plus les cours « Services IP, NAT et ACL » et « Sécurité réseau ».

---

## 1. DHCP

```
DORA
Discover   client, diffusion
Offer      serveur, proposition
Request    client, demande
Ack        serveur, confirmation
```

```
R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.99
R1(config)# ip dhcp pool LAN
R1(dhcp-config)# network 192.168.1.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.1.1
R1(dhcp-config)# dns-server 8.8.8.8
R1(dhcp-config)# lease 0 8 0
```

```
Relais
R1(config)# interface Gi0/0
R1(config-if)# ip helper-address 192.168.50.10
```

```
show ip dhcp binding
show ip dhcp pool
show ip dhcp conflict
```

```
Piège : 169.254.x.x = pas de bail
Piège : pool épuisé en fin de journée
Piège : relais absent entre VLAN et serveur
Piège : bail trop long sur un réseau invité
```

## 2. NAT

```
Statique      une adresse privée ↔ une adresse publique
Dynamique     pool d’adresses publiques
PAT/overload  plusieurs privées → une publique, par ports
```

```
R1(config)# interface Gi0/0
R1(config-if)# ip nat inside
R1(config)# interface Gi0/1
R1(config-if)# ip nat outside
R1(config)# access-list 1 permit 192.168.1.0 0.0.0.255
R1(config)# ip nat inside source list 1 interface Gi0/1 overload
```

```
Statique
ip nat inside source static 192.168.1.10 203.0.113.10
```

```
show ip nat translations
show ip nat statistics
clear ip nat translation *
```

```
Piège : NAT ne remplace pas une route
Piège : ACL placée en sortie externe voit les adresses traduites
Piège : NAT casse IPsec sans NAT-T
Piège : serveur interne joint par son adresse privée depuis l’extérieur
```

## 3. ACL

```
Standard   1 à 99, 1300 à 1999, source seulement
Étendue    100 à 199, 2000 à 2699, source, destination, protocole, ports
Nommée     syntaxe lisible, même logique
```

```
R1(config)# access-list 100 deny tcp host 192.168.1.50 host 192.168.2.10 eq 23
R1(config)# access-list 100 permit ip any any
R1(config)# interface Gi0/0
R1(config-if)# ip access-group 100 in
```

```
Règles
  lecture de haut en bas
  première correspondance gagne
  deny ip any any implicite à la fin
  une ACL vide appliquée bloque tout
```

```
Placement
  étendue    au plus près de la source
  standard   au plus près de la destination
```

```
show access-lists
show ip interface Gi0/0
show running-config | include access-group
```

```
Piège : permit avant deny → deny jamais atteint
Piège : ACL standard qui filtre la destination → impossible
Piège : ACL sur l’interface interne bloque aussi le NAT
```

## 4. NTP, DNS, SNMP, Syslog

```
NTP     UDP 123, synchronisation du temps
DNS     UDP/TCP 53, résolution de noms
SNMP    UDP 161 (agent), 162 (trap)
Syslog  UDP 514
```

```
R1(config)# ntp server 192.168.99.10
R1(config)# ntp authentication-key 1 md5 MaCle
R1(config)# ntp trusted-key 1
R1(config)# clock timezone CET 1
```

```
R1(config)# logging host 192.168.99.20
R1(config)# logging trap informational
R1(config)# service timestamps log datetime msec
```

```
Niveaux Syslog
0 emergencies
1 alerts
2 critical
3 errors
4 warnings
5 notifications
6 informational
7 debugging
```

```
SNMPv3 préféré : authentification et chiffrement
SNMPv1/v2c : communauté en clair, à éviter
```

```
show ntp status
show ntp associations
show logging
show snmp
```

```
Piège : horloge fausse → certificats invalides, journaux incohérents
Piège : DNS sans redondance → panne totale des services par nom
Piège : Syslog UDP non acquitté → pertes possibles
```

## 5. Sécurité de couche 2

```
Port-security      limite les MAC par port
DHCP snooping      n’accepte les OFFER que sur les ports trusted
DAI                vérifie ARP contre la table de baux
BPDU Guard         désactive un port d’accès qui reçoit un BPDU
Root Guard         empêche un port de devenir racine
Storm control      limite la diffusion
```

```
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict
```

```
protect    jette, sans log ni compteur
restrict   jette, compte et journalise
shutdown   coupe le port, err-disabled
```

```
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# ip dhcp snooping limit rate 10
```

```
SW1(config)# ip arp inspection vlan 10
SW1(config-if)# ip arp inspection trust
```

```
SW1(config)# ip source binding 00a1.b2c3.d4e5 vlan 10 192.168.10.60 interface Fa0/5
```

```
show port-security interface Fa0/1
show ip dhcp snooping binding
show ip arp inspection
show errdisable recovery
```

```
Piège : trunk non trusted → DHCP cassé sur l’autre switch
Piège : DAI sans bail pour une IP statique → blocage
Piège : errdisable recovery réactive sans corriger la cause
```

## 6. VLAN hopping

```
Switch spoofing   DTP négocie un trunk
Double tagging    deux étiquettes 802.1Q, VLAN natif exploité
```

```
Contre-mesures
  switchport mode access sur les ports utilisateurs
  switchport nonegotiate
  VLAN natif dédié, différent du VLAN 1
  ports inutilisés éteints ou dans un VLAN sans passerelle
  allowed vlan limité sur les trunks
```

```
SW1(config-if)# switchport mode access
SW1(config-if)# switchport nonegotiate
SW1(config)# interface range Fa0/10-24
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown
```

## 7. AAA et 802.1X

```
AAA
Authentication   qui es-tu
Authorization    que peux-tu faire
Accounting       qu’as-tu fait
```

```
R1(config)# aaa new-model
R1(config)# aaa authentication login default group radius local
R1(config)# aaa authorization exec default group radius if-authenticated
R1(config)# aaa accounting exec default start-stop group radius
```

```
RADIUS    UDP 1812/1813, mot de passe chiffré, accès réseau
TACACS+   TCP 49, corps entier chiffré, administration
```

```
802.1X
Supplicant       poste
Authenticator    switch
Serveur          RADIUS
```

```
SW1(config)# dot1x system-auth-control
SW1(config-if)# authentication port-control auto
SW1(config-if)# dot1x pae authenticator
```

```
Modes d’hôte
single-host   un appareil
multi-host    un authentifié ouvre le port à tous
multi-auth    chaque appareil s’authentifie
multi-domain  téléphone + PC, deux authentifications
```

```
MAB   repli par MAC pour imprimantes et caméras
```

```
show dot1x all
show authentication sessions
show aaa servers
```

## 8. VPN et chiffrement

```
Confidentialité   AES
Intégrité         SHA-256
Authentification  PSK ou certificat
Échange de clés   Diffie-Hellman
```

```
AH    protocole 51, intégrité seulement
ESP   protocole 50, chiffrement + intégrité
```

```
Transport   hôte à hôte, en-tête IP visible
Tunnel      passerelle à passerelle, paquet entier encapsulé
```

```
IKE phase 1   canal sécurisé, ISAKMP SA
IKE phase 2   paramètres IPsec, IPsec SA
```

```
show crypto isakmp sa
show crypto ipsec sa
```

```
Chiffrement   réversible avec clé
Hachage       non réversible
Encodage      réversible sans clé (Base64)
```

```
Piège : AH incompatible avec NAT
Piège : Base64 n’est pas du chiffrement
Piège : certificat expiré ou horloge fausse
Piège : VPN protège le transport, pas le poste
```

## 8 bis. IP Source Guard et contrôle des ports

**IP Source Guard** empêche un poste d’utiliser une adresse IP qui n’est pas la sienne.

```
SW1(config)# interface Fa0/1
SW1(config-if)# ip verify source
```

```
La table source est construite par DHCP snooping
Une IP statique doit être déclarée avec ip source binding
```

```
SW1(config)# ip source binding 00a1.b2c3.d4e5 vlan 10 192.168.10.60 interface Fa0/5
```

```
show ip verify source
show ip source binding
```

```
Sans DHCP snooping, IP Source Guard n’a aucune donnée
Sans entrée statique, un poste à IP fixe est bloqué
```

```
Combinaison cohérente
  DHCP snooping  → table des baux
  DAI            → vérifie ARP
  IP Source Guard → vérifie IP + MAC
```

```
Ordre de mise en place
1. DHCP snooping, ports trusted corrects
2. Vérifier les baux et le DHCP des clients
3. DAI, avec entrées statiques pour les fixes
4. IP Source Guard
```

Activer les trois d’un coup sur un réseau mal inventorié coupe les postes à adresse statique. Le
déploiement se fait par étapes, avec un retour arrière prévu.

```
Retour arrière
  désactiver IP Source Guard d’abord
  puis DAI
  puis snooping
  vérifier que les clients retrouvent leur bail
```

Un déploiement de sécurité qui coupe des postes se juge sur la restauration, pas sur l’élégance de la
configuration. Prévoir la procédure de retour avant d’activer la première règle.

## 9. Exemple chiffré : mot de passe

```
8 caractères minuscules   26⁸ ≈ 2,1 × 10¹¹
12 caractères minuscules  26¹² ≈ 9,5 × 10¹⁶
12 caractères mixtes      72¹² ≈ 1,9 × 10²²
```

À 10⁹ essais par seconde, 26⁸ tombe en quelques minutes. 72¹² reste hors de portée. La longueur
compte plus que la complexité.

```
Phrase de passe 5 mots, liste de 7 776
7 776⁵ ≈ 2,8 × 10¹⁹, environ 64 bits d’entropie
```

## 10. Pièges classiques

1. **« Le NAT filtre le trafic. »** Non : il traduit. L’ACL filtre.
2. **« Une ACL vide laisse tout passer. »** Non : elle bloque tout, à cause du deny implicite.
3. **« Le DHCP traverse un routeur. »** Non : il faut `ip helper-address`.
4. **« Port-security authentifie l’utilisateur. »** Non : il contrôle une MAC.
5. **« RADIUS chiffre tout. »** Non : il chiffre le mot de passe. TACACS+ chiffre le corps.
6. **« WPA2-PSK permet de révoquer un utilisateur. »** Non : la clé est partagée.
7. **« Un VPN protège des virus. »** Non : il protège le canal.

## 11. Résumé

- DHCP : DORA, exclusions, relais, bail adapté.
- NAT : inside/outside, ACL de sélection, overload pour PAT.
- ACL : première correspondance, deny implicite, placement selon le type.
- NTP, DNS, SNMPv3, Syslog : la base de l’exploitation.
- Port-security, snooping, DAI, BPDU Guard : la couche 2 se protège.
- AAA : trois fonctions ; RADIUS accès, TACACS+ administration.
- 802.1X : supplicant, authenticator, serveur ; MAB en repli.
- ESP chiffre, AH non ; le tunnel pour site à site.
- IP Source Guard complète snooping et DAI.
- Le retour arrière se prépare avant l’activation.
- Une ACL se lit de haut en bas, sans exception.
- Le NAT ne remplace ni le routage ni le filtrage.
- Le DHCP exige un relais entre VLAN.

## 12. Vérifie ta compréhension

**1.** Un PC a une adresse mais pas Internet, et `show ip nat translations` est vide. Que vérifies-tu ?

**2.** Pourquoi un trunk entre switches doit-il être `ip dhcp snooping trust` ?

**3.** Que chiffre RADIUS, et que chiffre TACACS+ ?

### Réponses

**1.** Les interfaces **inside/outside**, la route par défaut et l’ACL de sélection NAT. Si le trafic
n’atteint pas l’interface inside, aucune traduction n’apparaît.

**2.** Parce que l’autre switch relaie des OFFER et ACK légitimes. Sans trust, le snooping les jette et
les clients perdent leur bail.

**3.** RADIUS chiffre le **mot de passe**. TACACS+ chiffre **tout le corps** de l’échange.
