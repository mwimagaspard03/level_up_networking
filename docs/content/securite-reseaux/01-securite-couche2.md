# Sécurité de la couche 2

## Objectifs

À la fin de cette leçon, tu sais :

- limiter les adresses MAC sur un port avec port-security ;
- choisir le mode de violation adapté et réactiver un port en erreur ;
- expliquer le DHCP snooping et configurer un port de confiance ;
- configurer l’inspection ARP dynamique (DAI) ;
- protéger les ports d’accès avec BPDU Guard et root guard ;
- expliquer le VLAN hopping et comment le bloquer ;
- limiter une tempête avec storm control ;
- appliquer une configuration de base sur les ports inutilisés.

## Prérequis

« VLAN et segmentation logique », « Trunking 802.1Q », « STP et EtherChannel », « DHCP : bail,
relais et dépannage ».

---

## 1. Pourquoi la couche 2 est attaquable

Un switch transmet sans demander d’identité. Un poste branché sur un port d’accès peut :

```
- usurper une adresse MAC et détourner le trafic
- inonder la table MAC pour forcer le switch à diffuser tout
- répondre au DHCP à la place du serveur
- empoisonner le cache ARP pour intercepter les flux
- brancher un switch et créer une boucle
- négocier un trunk et voir tous les VLAN
```

Ces attaques ne demandent pas d’accès administrateur. Un simple câble et un PC suffisent. Les
contre-mesures se configurent sur le switch, près de la prise.

## 2. Port-security

Port-security limite les adresses MAC autorisées sur un port.

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict
```

```
switchport port-security            active la fonction
maximum 1                           une seule MAC (défaut : 1)
mac-address sticky                  apprend la première MAC et l’enregistre
violation restrict                  mode de réaction
```

Modes de violation :

```
protect    jette les trames non autorisées, aucun log, aucun compteur
restrict   jette, incrémente un compteur, envoie un log et un SNMP
shutdown   passe le port en err-disabled (mode par défaut)
```

`restrict` est le meilleur compromis en production : le port reste actif pour le poste légitime et
l’incident est visible. `shutdown` coupe tout le port, ce qui peut déconnecter un utilisateur
légitime après un changement de machine.

Vérifier :

```
SW1# show port-security interface FastEthernet0/1
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 00a1.b2c3.d4e5:10
Security Violation Count   : 2
```

Réactiver un port après `shutdown` :

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
```

Automatiser la réactivation après un délai :

```
SW1(config)# errdisable recovery cause psecure-violation
SW1(config)# errdisable recovery interval 300
```

Attention : la réactivation automatique remet le port en service même si la cause est toujours
présente. Le port retombera en erreur. C’est acceptable pour un incident transitoire, pas pour un
poste compromis.

## 3. Les limites de port-security

Port-security ne protège pas contre une usurpation si l’attaquant se branche sur un autre port. Il
ne vérifie pas l’identité de l’utilisateur, seulement la MAC.

```
Contournements possibles
  changer la MAC du poste après l’apprentissage
  brancher un switch et saturer plusieurs ports
  attaquer depuis un port non protégé
  usurper une MAC autorisée (sticky déjà rempli)
```

Port-security est une barrière de premier niveau. Il se combine avec 802.1X pour l’authentification
réelle et avec la segmentation VLAN pour limiter la portée d’une compromission.

## 4. DHCP snooping

Un serveur DHCP pirate répond plus vite que le vrai et devient la passerelle. **DHCP snooping**
distingue les ports qui ont le droit de recevoir des OFFER.

```
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10,20
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# exit
SW1(config)# interface range FastEthernet0/1-24
SW1(config-if-range)# ip dhcp snooping limit rate 10
```

```
ip dhcp snooping              active globalement
ip dhcp snooping vlan 10,20   VLAN protégés
trust                         port vers le serveur légitime
limit rate 10                 maximum de messages DHCP par seconde sur un port client
```

Sur un port non trusted, seuls les messages **client** (DISCOVER, REQUEST) sont acceptés. Les OFFER
et ACK d’un serveur pirate sont jetés.

Le snooping construit une table :

```
SW1# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
00:A1:B2:C3:D4:E5   192.168.10.50    84321       dhcp-snooping  10    Fa0/1
```

Cette table sert à l’inspection ARP et à l’IP Source Guard.

```
Risque : un trunk entre switches doit être trusted des deux côtés
Sinon, les baux des autres switches sont rejetés
```

## 5. Inspection ARP dynamique (DAI)

L’**ARP spoofing** consiste à répondre à un ARP en se faisant passer pour la passerelle. Le poste
envoie ensuite tout son trafic à l’attaquant.

**DAI** vérifie que chaque paquet ARP correspond à une entrée du snooping DHCP.

```
SW1(config)# ip arp inspection vlan 10,20
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# ip arp inspection trust
SW1(config-if)# exit
SW1(config)# interface range FastEthernet0/1-24
SW1(config-if-range)# ip arp inspection limit rate 15
```

```
ip arp inspection vlan        VLAN inspectés
trust                         port qui n’est pas vérifié (vers routeur ou switch)
limit rate                    limite de paquets ARP par seconde
```

Vérifier :

```
SW1# show ip arp inspection
Source Mac Validation      : Disabled
Destination Mac Validation : Disabled
IP Address Validation      : Enabled

Vlan     Configuration    Operation   ACL Match   Static ACL
----     -------------    ---------   ---------   ----------
10       Enabled          Active

Vlan     Forwarded        Dropped     DHCP Drops  ACL Drops
----     ---------        -------     ----------  ---------
10       1542             18          18          0
```

DAI dépend du snooping : sans table de baux, il ne sait pas quelle MAC correspond à quelle IP. Sur
un poste à adresse statique, il faut une entrée statique :

```
SW1(config)# ip source binding 00a1.b2c3.d4e5 vlan 10 192.168.10.60 interface Fa0/5
```

## 6. Protéger la topologie

```
BPDU Guard     désactive un port d’accès qui reçoit un BPDU
Root Guard     empêche un port de devenir racine STP
Loop Guard     empêche un port bloqué de passer en forwarding sans BPDU
Storm Control  limite le pourcentage de diffusion sur un port
```

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# spanning-tree bpduguard enable
SW1(config-if)# spanning-tree guard root
```

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# storm-control broadcast level 20
SW1(config-if)# storm-control action shutdown
```

```
level 20            20 % de la bande passante
action shutdown     coupe le port au dépassement
```

Sans storm control, une boucle ou une attaque par diffusion sature le lien et le CPU du switch.

## 7. VLAN hopping

Deux techniques permettent de sortir de son VLAN :

**Switch spoofing.** Le poste envoie des trames DTP et négocie un trunk. Il voit alors tous les
VLAN. Contre-mesure : désactiver DTP et forcer le mode accès.

```
SW1(config)# interface range FastEthernet0/1-24
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport nonegotiate
```

**Double tagging.** L’attaquant envoie une trame avec deux étiquettes 802.1Q. Le premier switch
retire l’étiquette externe (VLAN natif) et transmet la trame interne vers un autre VLAN. La
contre-mesure principale est de ne pas utiliser le VLAN 1 comme VLAN natif.

```
switchport trunk native vlan 99
```

Autres mesures :

```
- désactiver les ports inutilisés
- placer les ports inutilisés dans un VLAN dédié sans passerelle
- ne pas laisser un port d’accès négocier un trunk
- restreindre les VLAN autorisés sur les trunks
```

```
SW1(config)# interface range FastEthernet0/10-24
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown
```

Un port éteint ne négocie rien. C’est la mesure la plus simple et la plus souvent oubliée.

## 8. Exemple chiffré : port-security et disponibilité

Un port en `violation shutdown` est coupé dès la première MAC non autorisée. Sur un open space, un
utilisateur qui change de poste déclenche l’erreur et perd le réseau jusqu’à l’intervention d’un
technicien.

```
Mode shutdown   1 violation → port coupé, intervention manuelle
Mode restrict   violation comptée, port actif pour la MAC légitime
```

Sur 200 ports, avec un changement de machine par semaine, le mode `shutdown` génère environ 50
interventions par an. `restrict` réduit ce coût tout en gardant la trace. Le choix dépend du niveau
de sécurité attendu, pas d’un réflexe.

## 9. Vérifier une configuration de sécurité L2

```
show port-security                    état global
show port-security interface Fa0/1    détail d’un port
show ip dhcp snooping                 activation et VLAN
show ip dhcp snooping binding         baux appris
show ip arp inspection                statistiques DAI
show errdisable recovery              causes et délais
show interfaces status err-disabled   ports en erreur
```

Une configuration de sécurité se vérifie par une tentative réelle : brancher une MAC non autorisée,
envoyer un faux OFFER, lancer un ARP forgé. Sans test, on ne sait pas si la règle s’applique.

## 10. Erreurs fréquentes

1. **« Port-security authentifie l’utilisateur. »** Non : il contrôle une MAC. Un attaquant peut
   usurper une MAC autorisée. 802.1X authentifie l’identité.
2. **« DHCP snooping protège aussi les adresses statiques. »** Non : il ne connaît que les baux. Une
   adresse fixe a besoin d’une entrée `ip source binding` pour DAI.
3. **« Un port trunk n’a pas besoin d’être trusted. »** Si : sans trust, les OFFER légitimes venant de
   l’autre switch sont jetés et le DHCP tombe sur tout le site.
4. **« Le VLAN 1 comme VLAN natif est sans risque. »** Non : il facilite le double tagging et le
   switch spoofing. On utilise un VLAN natif dédié et inutilisé.
5. **« Désactiver les ports inutilisés est inutile. »** Non : c’est la mesure la moins chère contre un
   branchement sauvage. Un port actif dans un VLAN de production est une porte ouverte.

## 11. Résumé

- Port-security limite les MAC par port ; `restrict` journalise sans couper.
- `errdisable recovery` réactive après un délai, pas après correction.
- DHCP snooping n’accepte les OFFER que sur les ports trusted.
- DAI vérifie ARP contre la table de baux ; il dépend du snooping.
- BPDU Guard, root guard et storm control protègent la topologie.
- Le VLAN hopping se bloque en désactivant DTP et en changeant le VLAN natif.
- Les ports inutilisés se placent dans un VLAN dédié et se coupent.
- Une règle de sécurité se prouve par un test, pas par sa présence dans la configuration.

## 12. Vérifie ta compréhension

**1.** Un port est en `err-disabled` avec la raison `psecure-violation`. Que s’est-il passé et que
fait-on ?

**2.** Pourquoi un lien trunk entre deux switches doit-il être `ip dhcp snooping trust` ?

**3.** Un poste a une adresse IP statique et DAI le bloque. Quelle commande corrige le problème ?

### Réponses

**1.** Une MAC non autorisée a été vue sur un port en mode `shutdown`. Retirer la machine, vérifier
la MAC attendue, puis `shutdown` / `no shutdown`. Si la cause persiste, le port retombera.

**2.** Parce que le switch voisin relaie des OFFER et des ACK légitimes. Sans trust, le snooping les
jette et les clients de l’autre switch ne reçoivent plus de bail.

**3.** Ajouter une entrée statique : `ip source binding <mac> vlan <id> <ip> interface <port>`.
DAI ne peut pas deviner la correspondance sans bail DHCP.
