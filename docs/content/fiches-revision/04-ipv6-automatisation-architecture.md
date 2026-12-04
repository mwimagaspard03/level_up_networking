# Fiche 4 : IPv6, automatisation et architecture

## Objectifs

À la fin de cette fiche, tu sais :

- écrire et compacter une adresse IPv6 ;
- reconnaître les types d’adresses et les multicast utiles ;
- expliquer SLAAC, NDP et DAD ;
- configurer une route IPv6 et OSPFv3 ;
- lire une requête REST et un JSON ;
- structurer un playbook Ansible idempotent ;
- distinguer WAN, SD-WAN, cloud et virtualisation ;
- retenir l’essentiel du Wi-Fi CCNA.

## Prérequis

Fiches 1 à 3, plus les cours IPv6, automatisation, WAN/cloud et Wi-Fi.

---

## 1. IPv6 : écriture

```
8 groupes de 16 bits, hexadécimal, séparés par :
2001:0db8:0000:0000:0000:0000:0000:0001
```

```
Compaction
1. supprimer les zéros de tête
2. remplacer une seule suite de groupes nuls par ::
2001:db8::1
```

```
:: ne peut apparaître qu’une fois
2001::db8::1 invalide
```

```
Préfixes
/48   site
/56   site plus petit
/64   réseau local, nécessaire à SLAAC
/127  lien point à point
/128  une adresse
```

```
2⁶⁴ adresses par /64
Un /48 offre 65 536 /64
```

## 2. Types d’adresses

```
2000::/3   unicast global
fe80::/10  link-local, obligatoire, non routable
fc00::/7   unique local
ff00::/8   multicast
::1/128    loopback
::/128     non spécifiée
```

```
ff02::1      tous les nœuds
ff02::2      tous les routeurs
ff02::1:ff00:0/104  solicited-node
ff02::5      OSPF
ff02::6      OSPF DR/BDR
```

```
Multicast MAC   33:33 + 32 derniers bits
ff02::1   →  33:33:00:00:00:01
```

Il n’y a pas de diffusion IPv6. NDP remplace ARP.

## 3. NDP et DAD

```
133  Router Solicitation
134  Router Advertisement
135  Neighbor Solicitation
136  Neighbor Advertisement
137  Redirect
```

```
SLAAC         préfixe du RA + identifiant d’interface
DHCPv6 M=1    adresse fournie par DHCPv6
DHCPv6 O=1    adresse en SLAAC, options par DHCPv6
```

```
DAD   le poste vérifie que son adresse est libre avant de l’utiliser
      état TENTATIVE pendant la vérification
```

```
show ipv6 interface brief
show ipv6 route
show ipv6 neighbors
show ipv6 routers
```

```
Piège : bloquer ICMPv6 casse NDP et PMTUD
Piège : une link-local ne quitte pas le lien
Piège : /64 obligatoire pour SLAAC
```

## 4. Routage IPv6

```
R1(config)# ipv6 unicast-routing
R1(config)# ipv6 route ::/0 2001:db8:12::2
R1(config)# ipv6 route 2001:db8:2::/64 fe80::2 Gi0/1
```

```
Prochain saut link-local → interface de sortie obligatoire
```

```
OSPFv3
R1(config)# ipv6 router ospf 1
R1(config-rtr)# router-id 1.1.1.1
R1(config-if)# ipv6 ospf 1 area 0
```

```
show ipv6 ospf neighbor
show ipv6 route ospf
```

```
Double pile      IPv4 et IPv6 sur la même interface
Tunnel           IPv6 dans IPv4, MTU réduite
NAT64/DNS64      réseau IPv6-only vers serveur IPv4
```

```
MTU minimale IPv6 1280
PMTUD dépend d’ICMPv6 type 2 (Packet Too Big)
```

## 5. API REST et JSON

```
GET     lire
POST    créer
PUT     remplacer
PATCH   modifier partiellement
DELETE  supprimer
```

```
2xx succès
  200 OK, 201 Created, 204 No Content
4xx erreur client
  400 Bad Request, 401 Unauthorized, 403 Forbidden,
  404 Not Found, 429 Too Many Requests
5xx erreur serveur
  500, 502, 503
```

```
401  identité non reconnue
403  identité connue, droits insuffisants
429  limite de débit, lire Retry-After
```

```
JSON
{ "hostname": "SW1", "ports": 24, "up": true, "vlans": [10,20] }
```

```
Pas de commentaire, pas de virgule finale, clés entre guillemets
```

```
SDN
  plan de données    transfère
  plan de contrôle   décide
  plan de gestion    configure et supervise
  northbound         API vers les applications
  southbound         contrôleur vers équipements
```

```
NETCONF   UDP ? non, SSH 830, XML
RESTCONF  443, JSON ou XML
YANG      modèle de données
```

## 6. Automatisation

```
curl -s "https://controleur/api/v1/devices" \
     -H "Authorization: Bearer $TOKEN"
```

```
jq '.devices[] | select(.reachable == false) | .hostname'
```

```
Ansible
  inventaire   liste des équipements
  playbook     tâches déclaratives
  idempotence  rejouer ne change rien si l’état est correct
```

```
- name: Vérifier la version
  hosts: switches
  gather_facts: false
  tasks:
    - name: Lire la version
      cisco.ios.ios_command:
        commands:
          - show version
```

```
1er passage   changed=1
2e passage    changed=0
```

```
--check   simulation
--diff    montre les changements
```

```
Piège : jeton dans Git
Piège : POST rejoué après timeout → doublon
Piège : 200 avec liste vide ≠ succès métier
```

## 7. WAN, SD-WAN et cloud

```
Ligne dédiée   débit garanti, coût élevé
MPLS           maillage géré, QoS, un lien par site
Ethernet WAN   couche 2, attention aux boucles
Internet       économique, variable
```

```
Maillage complet    n(n−1)/2 liens
10 sites → 45 liens
```

```
SD-WAN
  contrôleur      politique et clés
  routeurs        trafic
  overlay         tunnels IPsec/VXLAN
  underlay        MPLS/Internet/4G
  choix par application et qualité mesurée
```

```
Débit TCP ≈ fenêtre / RTT
64 Ko, 100 ms → 5,2 Mb/s
```

```
Cloud
IaaS   VM, réseau, stockage
PaaS   plateforme managée
SaaS   application complète
```

```
Responsabilité partagée
  fournisseur   infrastructure, hyperviseur
  client        identités, données, configuration réseau
```

```
Région / zone de disponibilité
Multi-AZ     panne de datacenter
Multi-région reprise
Egress       sortie de données facturée
```

```
Piège : VPC n’est pas un pare-feu
Piège : deux réseaux 10.0.0.0/16 ne se routent pas ensemble
Piège : ligne dédiée non chiffrée
```

## 8. Virtualisation

```
Type 1   hyperviseur sur matériel (ESXi, KVM, Hyper-V)
Type 2   sur OS hôte (VirtualBox)
```

```
VM          noyau complet, isolation forte
Conteneur   noyau partagé, léger, démarrage rapide
```

```
vSwitch, port group, VLAN, teaming
Stockage partagé nécessaire à la migration à chaud
Spine-leaf : deux hops maximum, trafic prévisible
```

```
RAID ≠ sauvegarde
Réplication ≠ sauvegarde
Snapshot ≠ sauvegarde
```

```
RTO   temps de rétablissement maximal
RPO   perte de données maximale
```

## 9. Wi-Fi essentiel

```
2,4 GHz   canaux 1, 6, 11
5 GHz     plus de canaux, DFS sur 52-64 et 100-144
6 GHz     Wi-Fi 6E, portée courte
```

```
Wi-Fi 4   802.11n
Wi-Fi 5   802.11ac
Wi-Fi 6   802.11ax
Wi-Fi 6E  6 GHz
Wi-Fi 7   802.11be, MLO
```

```
CSMA/CA   écoute, backoff, ACK obligatoire
SSID      nom
BSSID     MAC de la radio
ESS       plusieurs AP, même SSID
```

```
Association
scan → auth → association → sécurité → DHCP
```

```
Wi-Fi 6
OFDMA        plusieurs clients par symbole
BSS Coloring  réduit les collisions entre AP
TWT           réveil programmé, économie d’énergie
```

```
Sécurité
WEP     cassé
WPA2    AES-CCMP, PSK ou 802.1X
WPA3    SAE, PMF
802.11w protège les trames de gestion
```

```
CAPWAP
  contrôle UDP 5246 (DTLS)
  données  UDP 5247
```

```
Piège : un SSID caché n’est pas une sécurité
Piège : RSSI fort sans SNR ne donne pas un bon débit
Piège : VLAN par AP casse la mobilité
```

```
Itinérance
  décidée par le client
  802.11k  liste des voisins
  802.11v  suggestion de meilleur AP
  802.11r  réassociation rapide
```

Un client reste parfois accroché à un AP lointain parce que la puissance est trop élevée. Baisser la
puissance force le client à chercher un meilleur AP ; l’augmenter ne fait que déplacer le problème.
L’itinérance est un réglage de couverture, pas un réglage de puissance maximale.

## 9 bis. Architecture campus et points d’examen

Le CCNA demande de situer un équipement dans une architecture, pas seulement de le configurer.

```
Campus
  cœur          routage rapide, redondance
  distribution  politique, routage, agrégation
  accès         ports utilisateurs, PoE, VLAN
```

```
Deux niveaux (collapsed core)
  cœur/distribution fusionnés, accès en dessous
  adapté aux sites moyens
```

```
Trois niveaux
  cœur, distribution, accès
  adapté aux grands campus
```

```
Centres de données
  spine-leaf, underlay IP, overlay VXLAN
```

```
Redondance
  double uplink, EtherChannel, HSRP/VRRP
  double alimentation, double switch
```

```
WAN
  un routeur par site, MPLS ou Internet
  SD-WAN pour la politique par application
```

```
Points d’examen fréquents
  différence cœur / distribution / accès
  rôle du PoE et du budget électrique
  pourquoi un lien redondant est bloqué par STP
  où placer une ACL dans l’architecture
  quel équipement route, quel équipement commute
```

Un poste dans un VLAN ne peut pas joindre un autre VLAN sans un équipement de couche 3. Un switch
de couche 2 seul ne route pas, même avec plusieurs VLAN. C’est la question de conception la plus
fréquente.

```
Dépannage par couche
1. Physique    câble, voyant, vitesse, duplex
2. Liaison     VLAN, trunk, MAC, STP
3. Réseau      adresse, masque, passerelle, route
4. Transport   port, ACL, pare-feu
5. Application DNS, certificat, service
```

```
Symptôme                     Première vérification
Lien down                    câble, port, PoE
Lien up, pas de ping local   VLAN, adresse, masque
Ping local, pas de distant   passerelle, route
Ping IP, pas de nom          DNS
Nom résolu, service non      port, ACL, application
```

Cette grille évite de reconfigurer le routage quand le problème est un câble, et de changer un câble
quand le problème est une ACL. Elle s’applique à tous les domaines du CCNA.

## 10. Chiffres à retenir

```
Hôtes /24     254
Hôtes /25     126
Hôtes /26     62
Hôtes /27     30
Hôtes /28     14
Hôtes /30     2
```

```
AD connecté 0, statique 1, OSPF 110
OSPF Hello 10 s, Dead 40 s
STP Hello 2 s, Max age 20 s
CAPWAP 5246/5247
RADIUS 1812/1813, TACACS+ 49
SNMP 161/162, Syslog 514, NTP 123
```

## 11. Pièges classiques

1. **« IPv6 est plus compliqué qu’IPv4. »** Non : l’adresse est plus longue, mais SLAAC et NDP
   remplacent DHCP et ARP.
2. **« `::` peut servir deux fois. »** Non : une seule occurrence.
3. **« 401 et 403 sont équivalents. »** Non : 401 = identité, 403 = droits.
4. **« Un playbook qui renvoie 0 a réussi. »** Non : vérifier l’état réel.
5. **« Le cloud est la responsabilité du fournisseur. »** Non : le client garde identités, données et
   configuration.
6. **« Un conteneur est une VM légère. »** Non : le noyau est partagé.
7. **« Le Wi-Fi 6 double le débit. »** Non : il améliore l’efficacité en densité.

## 12. Résumé

- IPv6 : 128 bits, /64 pour le LAN, link-local obligatoire.
- NDP remplace ARP ; SLAAC construit l’adresse depuis les RA.
- Routage IPv6 : `ipv6 unicast-routing`, route statique, OSPFv3.
- REST : verbes, codes, JSON strict, pagination.
- Ansible : inventaire, playbook, idempotence, secrets chiffrés.
- WAN : dédié, MPLS, Ethernet, Internet ; SD-WAN choisit par qualité.
- Cloud : IaaS/PaaS/SaaS, responsabilité partagée, egress.
- Virtualisation : VM ou conteneur, spine-leaf, sauvegarde réelle.
- Wi-Fi : canaux, CSMA/CA, WPA2/WPA3, CAPWAP.
- Campus : cœur, distribution, accès.
- Le dépannage se fait couche par couche.
- Le cloud déplace le matériel, pas la responsabilité.
- Un plan documenté vaut mieux qu’une mémoire supposée.
- La couche 1 se vérifie avant la configuration.

## 13. Vérifie ta compréhension

**1.** Compacte `2001:0db8:0000:0000:0001:0000:0000:0001`.

**2.** Une API renvoie 403 avec un jeton valide. Que signifie ce code ?

**3.** Pourquoi un playbook doit-il être idempotent ?

### Réponses

**1.** `2001:db8::1:0:0:1` ou `2001:db8:0:0:1::1`. Une seule suite de zéros peut être compactée.

**2.** L’identité est reconnue, mais les **droits sont insuffisants**. 401 signifierait un jeton absent
ou invalide.

**3.** Pour pouvoir être **rejoué** sans effet de bord. Un playbook non idempotent ajoute une ligne à
chaque exécution et finit par casser la configuration.
