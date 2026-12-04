# Les 12 pièges qui coûtent des points

## Objectifs

À la fin de cette leçon, tu sais :

- repérer les formulations piégeuses de l’examen 200-301 ;
- choisir entre distance administrative, métrique et préfixe le plus long ;
- éviter les erreurs de masque, de VLAN natif et de coût OSPF ;
- placer une ACL et un NAT dans le bon ordre ;
- distinguer un problème de couche 2 d’un problème de routage ;
- justifier une réponse avec une commande de vérification.

## Prérequis

Avoir suivi les parcours fondamentaux, commutation, routage, services IP, sécurité,
IPv6 et automatisation. Cette leçon sert de dernier filtre avant les examens blancs.

---

## 1. Confondre masque et masque générique

Le masque de sous-réseau et le masque générique (wildcard) sont inverses.

```
/24  masque 255.255.255.0   wildcard 0.0.0.255
/26  masque 255.255.255.192 wildcard 0.0.0.63
/30  masque 255.255.255.252 wildcard 0.0.0.3
```

Une ACL utilise le wildcard : `0` signifie « ce bit doit correspondre », `1` signifie
« peu importe ». `host 192.168.1.10` équivaut à `192.168.1.10 0.0.0.0`. `any` équivaut
à `0.0.0.0 255.255.255.255`. Une question qui donne un masque en notation pointée
demande souvent le wildcard, pas le masque.

## 2. Oublier réseau et diffusion

Une adresse réseau et une adresse de diffusion ne sont pas attribuables, sauf /31 et /32.
Le piège classique donne une adresse qui tombe exactement sur la frontière du bloc.

```
192.168.1.128/25
réseau      192.168.1.128
premier hôte 192.168.1.129
dernier hôte 192.168.1.254
diffusion   192.168.1.255
```

Si l’énoncé demande « combien d’hôtes », la réponse est 126, pas 128. Si l’énoncé
demande « quelle adresse est utilisable », éliminer le début et la fin du bloc avant
de comparer.

## 3. Mélanger AD, métrique et préfixe

Le routeur applique trois filtres dans cet ordre :

```
1. préfixe le plus long
2. distance administrative la plus faible
3. métrique la plus faible
```

Une route /32 gagne contre un /24 même si son AD est plus élevée, parce que le préfixe
est comparé d’abord. À préfixe égal, une statique (AD 1) bat OSPF (AD 110). À protocole
égal, le coût décide. Une question qui propose « la route la plus rapide » est un piège :
le routeur ne mesure pas le débit, il compare des métriques configurées.

## 4. Croire que le coût OSPF suit le débit réel

Le coût vaut `bande passante de référence / bande passante de l’interface`, arrondi au
minimum à 1. Avec la référence par défaut de 100 Mb/s, un lien 1 Gb/s et un lien
100 Mb/s ont tous deux un coût de 1.

```
Référence 100 Mb/s
1 Gb/s    coût 1
100 Mb/s  coût 1
10 Mb/s   coût 10
```

Deux chemins peuvent donc sembler équivalents alors que l’un est dix fois plus rapide.
La parade est `auto-cost reference-bandwidth 1000` ou plus, sur tous les routeurs du
domaine. La valeur doit être identique partout, sinon les calculs divergent.

## 5. Attendre FULL partout

`show ip ospf neighbor` doit montrer `FULL` entre deux routeurs reliés par un lien
point à point. Sur un segment Ethernet avec DR et BDR, deux routeurs non DR restent en
`2-WAY` : c’est normal.

```
FULL      adjacence complète, bases synchronisées
2-WAY     normal entre deux non-DR sur un segment partagé
EXSTART  négociation bloquée, souvent MTU ou authentification
INIT      Hello reçu, mais le voisin ne voit pas encore le routeur
```

Un piège fréquent affirme qu’un voisin en `2-WAY` est en panne. Vérifier d’abord s’il
existe un DR sur le segment. Sur un lien point à point, un `2-WAY` est anormal.

## 6. Se tromper sur le VLAN natif

Les trames non étiquetées sur un trunk appartiennent au VLAN natif. Si les deux
extrémités ne sont pas d’accord, le trafic change silencieusement de VLAN. Le ping
échoue sans message clair, et la table MAC montre les adresses dans le mauvais VLAN.

```
SW1  switchport trunk native vlan 99
SW2  switchport trunk native vlan 1
```

La bonne pratique est un VLAN natif dédié, différent du VLAN 1, inutilisé par les
postes. Sur un trunk, `switchport trunk allowed vlan 10,20` remplace la liste.
`switchport trunk allowed vlan add 99` ajoute sans écraser. Oublier `add` coupe les
VLAN existants immédiatement.

## 7. Sous-estimer STP et les protections

STP classique converge en 30 à 50 secondes. RSTP converge en secondes. Une question
qui demande « pourquoi le port reste bloqué après le branchement » attend souvent
`PortFast` absent, et non un problème de câble.

```
PortFast     port d’accès vers un poste, passage direct en forwarding
BPDU Guard   désactive le port si un BPDU arrive
Root Guard   empêche le port de devenir racine
Loop Guard   empêche un port bloqué de passer en forwarding sans BPDU
```

BPDU Guard sur un port relié à un switch désactive ce port : c’est voulu. Un port
`err-disabled` par BPDU Guard se réactive par `shutdown` puis `no shutdown`, après
avoir retiré la cause.

## 8. Former un EtherChannel incompatible

Un bundle exige les mêmes vitesse, duplex, mode et VLAN des deux côtés. Un côté trunk
et l’autre access suspend le bundle. Un côté LACP `active` et l’autre `on` ne négocie
pas. Un lien mal configuré dans le groupe peut rester hors bundle.

```
show etherchannel summary
show lacp neighbor
show interfaces trunk
```

Le piège de débit : un EtherChannel ne double pas la vitesse d’un seul flux. Il
répartit les flux entre les liens selon une fonction de hachage. Un transfert unique
reste sur un seul lien.

## 9. Placer le NAT et l’ACL dans le mauvais ordre

Le routeur applique d’abord l’ACL d’entrée, puis route, puis traduit, puis applique
l’ACL de sortie. Une ACL en sortie de l’interface publique voit les adresses déjà
traduites. Une règle qui vise une adresse privée ne correspond plus.

```
Entrée interface LAN     adresses privées, avant NAT
Sortie interface WAN     adresses publiques, après NAT
```

Pour bloquer un poste interne, placer l’ACL étendue en entrée du LAN, au plus près de
la source. Pour autoriser un service publié, penser que la traduction statique change
l’adresse vue par l’extérieur. Le NAT ne filtre rien : il traduit. L’ACL filtre.

## 10. Oublier le relais DHCP

Un routeur ne relaie pas les broadcasts DHCP. Si le serveur est dans un autre réseau,
le client reste en 169.254.x.x. `ip helper-address` transforme le broadcast en unicast
vers le serveur.

```
R1(config)# interface Gi0/0
R1(config-if)# ip helper-address 192.168.50.10
```

Le serveur doit avoir un pool pour le réseau du client et une route de retour. Sans
route de retour, l’offre part mais la confirmation n’arrive pas. Le symptôme est
identique à un serveur absent : seul le journal du serveur distingue les deux cas.

## 11. Traiter IPv6 comme IPv4

Trois erreurs reviennent :

```
Sans ipv6 unicast-routing, le routeur ne route pas
Une link-local ne quitte jamais le lien, elle sert de prochain saut
SLAAC exige un /64, même si d’autres préfixes sont valides pour le routage
```

Une route via link-local doit préciser l’interface de sortie :

```
ipv6 route 2001:db8:2::/64 fe80::2 GigabitEthernet0/1
```

NDP remplace ARP. Bloquer ICMPv6 casse NDP, DAD et PMTUD. Un ping IPv6 qui échoue au
premier essai peut simplement attendre la résolution NDP : relancer avant de conclure.

## 12. Choisir le mauvais mode de sécurité

```
port-security protect    jette, sans compteur ni journal
port-security restrict   jette, compte et journalise
port-security shutdown   coupe le port, err-disabled
```

`sticky` apprend la MAC, ce n’est pas un mode de violation. Port-security contrôle une
MAC, pas une identité : 802.1X authentifie l’utilisateur. DHCP snooping protège les
baux, DAI protège ARP, IP Source Guard protège le couple IP/MAC. Activer les trois sans
inventaire coupe les postes à adresse statique.

## 13. Schéma de décision

```
Un paquet n'arrive pas
        |
        v
Lien up ? --non--> câble, port, PoE, vitesse
        |
       oui
        v
Ping passerelle ? --non--> VLAN, adresse, masque, SVI
        |
       oui
        v
Ping destination ? --non--> route, prochain saut, NAT, ACL
        |
       oui
        v
Nom résolu ? --non--> DNS
        |
       oui
        v
Service répond ? --non--> port, pare-feu, application
```

## 14. Exemple chiffré : panne en cascade

```
PC1  192.168.10.50/24  passerelle 192.168.10.1
R1   Gi0/0 192.168.10.1/24
R1   Gi0/1 203.0.113.1/30
R2   Gi0/0 203.0.113.2/30, loopback 8.8.8.8/32
```

Le PC ping sa passerelle, mais pas 8.8.8.8. Trois causes possibles :

```
1. route par défaut absente sur R1
2. NAT non configuré ou ACL de sélection vide
3. ACL en entrée du LAN trop stricte
```

Vérifications dans l’ordre :

```
show ip route 0.0.0.0
show ip nat translations
show access-lists
```

Si la table NAT est vide alors que le ping vers la passerelle fonctionne, le trafic
n’atteint pas l’interface `ip nat inside`. Si la table NAT se remplit mais que le retour
échoue, le problème est côté routeur distant ou route de retour. Si l’ACL compte des
correspondances mais que le ping échoue, regarder la première règle qui correspond.

## 15. CLI réelle de vérification

```
R1# show ip interface brief
R1# show interfaces GigabitEthernet0/0
R1# show ip route
R1# show ip route ospf
R1# show ip ospf neighbor
R1# show ip ospf interface brief
R1# show ip nat translations
R1# show access-lists
R1# show ip dhcp binding
R1# show vlan brief
R1# show interfaces trunk
R1# show etherchannel summary
R1# show spanning-tree vlan 10
R1# show port-security interface FastEthernet0/1
R1# show ipv6 route
R1# show ipv6 neighbors
```

Chaque commande répond à une question précise. `show ip interface brief` prouve la
couche 1 et 2. `show ip route` prouve la décision de routage. `show ip nat translations`
prouve la traduction. `show access-lists` prouve que la règle est atteinte. Sans
compteur qui bouge, une ACL n’est pas appliquée au bon endroit.

## 16. Erreurs fréquentes

1. **« Le ping prouve que le service fonctionne. »** Non : ICMP peut passer et le port
   TCP être filtré.
2. **« La route la plus rapide gagne. »** Non : préfixe, AD, métrique.
3. **« Un trunk transporte tous les VLAN par défaut. »** Tant que `allowed vlan` n’est
   pas modifié, oui. Dès qu’une liste est appliquée, seuls les VLAN listés passent.
4. **« Le NAT remplace le pare-feu. »** Non : il traduit, il ne filtre pas.
5. **« 169.254 est une adresse privée normale. »** Non : c’est une auto-attribution
   faute de bail DHCP.
6. **« Le routeur choisit son router-id une fois pour toutes. »** Il peut changer si
   l’interface qui le fournit tombe. Le fixer évite les resets d’adjacence.
7. **« Le chiffrement WPA2 et le chiffrement IPsec sont comparables. »** Non : l’un
   protège la radio, l’autre le paquet IP.

## 17. Résumé

- Wildcard = inverse du masque ; `host` = wildcard 0.0.0.0.
- Réseau et diffusion ne sont pas attribuables, sauf /31 et /32.
- Préfixe le plus long, puis AD, puis métrique.
- Coût OSPF dépendant de la référence, pas du débit ressenti.
- `2-WAY` normal avec DR/BDR, `FULL` obligatoire en point à point.
- VLAN natif identique et dédié ; `allowed vlan add` pour ajouter.
- STP classique lent, RSTP rapide, protections sur les ports d’accès.
- EtherChannel : paramètres identiques, débit par flux.
- ACL au plus près de la source, NAT après le routage.
- DHCP inter-VLAN exige un relais.
- IPv6 : routage explicite, link-local avec interface, SLAAC en /64.
- Port-security contrôle une MAC, 802.1X une identité.

## 18. Vérifie ta compréhension

**1.** Une route statique /24 et une route OSPF /25 couvrent la même destination.
Laquelle est installée, et pourquoi ?

**2.** Un PC obtient 169.254.4.9 alors que le serveur DHCP est dans un autre VLAN.
Quelle commande manque sur le routeur ?

**3.** Un port est en err-disabled après le branchement d’un switch sur une prise
murale. Quelle protection s’est déclenchée, et comment réactiver le port ?

### Réponses

**1.** La route OSPF **/25**, car le préfixe le plus long est comparé avant la distance
administrative. La statique /24 ne couvre pas la même étendue.

**2.** `ip helper-address <adresse-du-serveur>` sur l’interface du VLAN client. Sans
relais, le broadcast DHCP ne traverse pas le routeur.

**3.** **BPDU Guard**, qui a désactivé le port d’accès en recevant un BPDU. Retirer le
switch non autorisé, puis `shutdown` et `no shutdown` sur l’interface.
