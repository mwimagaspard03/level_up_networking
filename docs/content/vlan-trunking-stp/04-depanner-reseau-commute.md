# Dépanner un réseau commuté

## Objectifs

À la fin de cette leçon, tu sais :

- appliquer une séquence de vérification VLAN → trunk → STP → routage ;
- lire les sorties de `show vlan`, `show interfaces trunk` et `show spanning-tree` ;
- reconnaître un désaccord de VLAN natif et un VLAN absent du trunk ;
- identifier une boucle de commutation et réagir sans aggraver la panne ;
- diagnostiquer un EtherChannel suspendu ;
- réactiver un port en `err-disabled` après avoir retiré la cause ;
- documenter un incident avec des preuves.

## Prérequis

Les trois leçons précédentes du cours : VLAN, trunking 802.1Q, STP et EtherChannel.

---

## 1. La séquence de diagnostic

Un réseau commuté se vérifie dans un ordre fixe. Sauter une étape fait chercher au mauvais
endroit.

```
1. Physique       lien vert ? port up/up ?
2. VLAN           le port est-il dans le bon VLAN ?
3. Trunk          les VLAN passent-ils entre switches ?
4. STP            un port est-il bloqué ou err-disabled ?
5. Adressage      adresse, masque, passerelle cohérents ?
6. Routage        la passerelle route-t-elle entre VLAN ?
7. Sécurité       ACL, port-security, DHCP snooping ?
```

On ne passe à l’étape suivante que lorsque la précédente est prouvée. « Je pense que le trunk est
bon » n’est pas une preuve.

## 2. Étape 1 : le lien et le port

```
SW1# show interfaces status
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1                        connected    10         a-full  a-100 10/100BaseTX
Fa0/2                        notconnect   10           auto   auto 10/100BaseTX
Fa0/3                        err-disabled 10           auto   auto 10/100BaseTX
Gi0/1                        connected    trunk      a-full a-1000 10/100/1000BaseTX
```

```
connected       lien détecté
notconnect      aucun lien, câble absent ou port distant éteint
err-disabled    port coupé par un mécanisme de protection
trunk           port en mode trunk
```

Un port `err-disabled` ne revient pas tout seul. Chercher la cause :

```
SW1# show interfaces status err-disabled
Port      Name               Status       Reason
Fa0/3                        err-disabled bpduguard
```

Puis corriger et réactiver :

```
SW1(config)# interface FastEthernet0/3
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
```

Réactiver sans corriger la cause remet le port en erreur quelques secondes plus tard.

Un lien qui monte mais perd des trames se lit avec les compteurs :

```
SW1# show interfaces FastEthernet0/1 counters errors
Port    Align-Err  FCS-Err  Xmit-Err  Rcv-Err  UnderSize  OutDiscards
Fa0/1           0       12         0        0          0            0
```

Des `FCS-Err` qui augmentent accusent le câble, le connecteur ou un désaccord de duplex. Des
`OutDiscards` signalent plutôt une saturation ou une politique QoS. Un compteur qui reste à zéro
après plusieurs minutes de trafic est une preuve ; un compteur isolé ne l’est pas.

## 3. Étape 2 : le VLAN du port

```
SW1# show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/24
10   COMPTA                           active    Fa0/1, Fa0/2
20   TECH                             active    Fa0/5, Fa0/6
30   INVITES                          active
```

Un poste qui devrait être dans le VLAN 10 mais apparaît dans le VLAN 1 est mal rattaché :

```
SW1# show interfaces FastEthernet0/4 switchport
Administrative Mode: static access
Access Mode VLAN: 1 (default)
```

Correctif :

```
SW1(config)# interface FastEthernet0/4
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
```

Vérifier aussi que le VLAN existe sur **tous** les switches traversés. Un VLAN créé sur SW1 mais
absent de SW2 ne transporte rien, même si le trunk l’autorise.

## 4. Étape 3 : le trunk

```
SW1# show interfaces trunk
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,30
```

Trois pannes typiques :

**Le lien n’est pas un trunk.** `Status` indique `not-trunking`. Les VLAN ne traversent pas.

```
SW1(config)# interface GigabitEthernet0/1
SW1(config-if)# switchport mode trunk
```

**Un VLAN manque dans la liste.** Le VLAN 30 est configuré mais absent de `Vlans allowed` :

```
SW1(config-if)# switchport trunk allowed vlan add 30
```

**Le VLAN natif diffère.** CDP le signale dans les journaux :

```
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99),
 with SW2 GigabitEthernet0/1 (1).
```

Correctif : aligner le VLAN natif des deux côtés, et vérifier que le VLAN existe sur les deux
switches.

## 5. Étape 4 : STP

```
SW1# show spanning-tree vlan 10
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     0001.1111.1111
  Bridge ID  Priority    32778
             Address     0001.2222.2222

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- ----
Gi0/1            Root FWD 4         128.1    P2p
Gi0/2            Altn BLK 4         128.2    P2p
```

```
Root FWD    port qui mène à la racine, il transmet
Altn BLK    port de secours bloqué, normal
Desg FWD    port désigné, il transmet
```

Un port bloqué n’est pas une panne : c’est STP qui protège le réseau. En revanche, un **cycle**
de ports qui passent de BLK à FWD en boucle indique un problème de BPDU ou de lien instable.

Symptômes d’une boucle réelle :

```
- CPU du switch à 100 %
- LED des ports qui clignotent toutes en même temps
- diffusions en tempête, réseau injoignable
- table MAC qui change de port toutes les secondes
- journaux %SW_MATM-4-MACFLAP_NOTIF
```

Réaction immédiate : couper un des liens redondants, puis vérifier la configuration STP. Ne pas
attendre : une tempête de diffusion sature le LAN en quelques secondes.

## 6. Étape 5 : l’adressage

```
PC1 : 192.168.10.10/24  passerelle 192.168.10.1
PC2 : 192.168.20.10/24  passerelle 192.168.20.1
```

Si PC1 et PC2 sont dans le même VLAN mais dans deux sous-réseaux, ils ne se parlent pas malgré
un trunk correct. Si les adresses sont dans le même sous-réseau mais les VLAN différents, ils ne
se parlent pas non plus : le VLAN prime sur l’adresse.

Le plan d’adressage doit refléter le plan de VLAN :

```
un VLAN = un sous-réseau = une passerelle
```

## 7. Étape 6 : le routage inter-VLAN

```
SW1# show ip route
Codes: C - connected, S - static, O - OSPF

C    192.168.10.0/24 is directly connected, Vlan10
C    192.168.20.0/24 is directly connected, Vlan20
```

Si les routes manquent, les SVI ne sont pas actives :

```
SW1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
Vlan10                 192.168.10.1    YES manual up                    up
Vlan20                 unassigned      YES unset  administratively down down
```

Une SVI `down` signifie souvent qu’aucun port du VLAN n’est actif, ou que la SVI est shutdown.
Vérifier les deux.

Sur un routeur *router-on-a-stick*, vérifier les sous-interfaces :

```
R1# show ip interface brief
GigabitEthernet0/0.10  192.168.10.1  YES manual up  up
GigabitEthernet0/0.20  192.168.20.1  YES manual up  up
```

Une sous-interface sans `encapsulation dot1Q` n’apparaît pas correctement.

## 8. Étape 7 : EtherChannel

```
SW1# show etherchannel summary
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-------------------------------
1      Po1(SU)         LACP      Gi0/1(P)  Gi0/2(P)
```

```
(SU)  port-channel opérationnel
(P)   port agrégé
(I)   port isolé, hors agrégat
(s)   port suspendu, paramètres incompatibles
```

Un port `(s)` signale un écart de configuration :

```
show interfaces Gi0/2 switchport
```

Comparer mode, VLAN natif, VLAN autorisés, vitesse et duplex avec le port voisin. Aligner, puis
`shutdown` / `no shutdown` sur le port concerné.

## 9. Scénario complet

**Symptôme.** Le service comptabilité (VLAN 10, `192.168.10.0/24`) ne joint plus le service
technique (VLAN 20, `192.168.20.0/24`). Les deux équipes sont sur des switches différents.

```
1. show interfaces status        les ports sont connected, VLAN 10/20 corrects
2. show vlan brief               VLAN 10 et 20 présents sur les deux switches
3. show interfaces trunk         trunking, allowed 10,20
4. show spanning-tree vlan 10    un port BLK, normal
5. ping 192.168.10.1 depuis PC   la passerelle répond
6. show ip route sur le routeur  192.168.20.0/24 absent
```

Conclusion : le trunk et les VLAN sont bons, le routage manque. La sous-interface du VLAN 20 est
shutdown. Correctif :

```
R1(config)# interface GigabitEthernet0/0.20
R1(config-subif)# no shutdown
```

Puis vérifier avec la même commande qu’au départ : `ping 192.168.20.10`. Le diagnostic est
terminé quand la preuve initiale passe.

## 9 bis. Consigner la preuve

Un incident clos sans trace revient. Note au minimum :

```
Symptôme     PC1 VLAN 10 ne joint pas PC2 VLAN 20
Heure        2026-12-03 10:14
Étapes       status OK · vlan OK · trunk OK · STP OK · route absente
Cause        sous-interface G0/0.20 shutdown
Correctif    no shutdown sur G0/0.20
Preuve       ping 192.168.20.10 → 4/4 réponses
Reste à faire surveiller la SVI après redémarrage
```

La colonne « preuve » évite la clôture optimiste. Une panne disparue sans commande de vérification
peut n’être qu’une intermittence.

## 10. Exemple chiffré : impact d’une boucle

Un LAN à 1 Gb/s reçoit une diffusion de 1 500 octets toutes les 100 µs à cause d’une boucle.

```
Débit d’une diffusion : 1 500 × 8 = 12 000 bits
Fréquence             : 1 / 0,0001 = 10 000 diffusions/s
Débit induit          : 12 000 × 10 000 = 120 000 000 bit/s = 120 Mb/s
```

Une seule boucle consomme 120 Mb/s de diffusion, sans aucune donnée utile. Avec plusieurs boucles
ou des trames plus grosses, le lien sature. STP n’est pas une option de confort : c’est ce qui
empêche ce calcul de se produire.

## 11. Erreurs fréquentes

1. **« Le port est vert, donc le VLAN est bon. »** Non : le lien vert valide la couche 1. Le
   rattachement VLAN se lit avec `show vlan brief` ou `show interfaces switchport`.
2. **« Un port bloqué est un port en panne. »** Non : c’est STP qui évite la boucle. Il passera
   en forwarding si le lien actif tombe.
3. **« Réactiver un port err-disabled suffit. »** Non : sans corriger la cause (BPDU Guard,
   port-security, storm-control), il retombe en erreur.
4. **« Un trunk autorise tous les VLAN, c’est plus simple. »** Cela transporte aussi les
   diffusions de VLAN inutiles. Restreindre la liste est une bonne pratique.
5. **« Changer le VLAN d’un port ne coupe pas l’utilisateur. »** Si le poste garde son ancienne
   adresse, il perd sa passerelle et donc tout accès hors VLAN.

## 12. Résumé

- Ordre : physique, VLAN, trunk, STP, adressage, routage, sécurité.
- `show interfaces status` révèle `err-disabled` et son type.
- `show vlan brief` prouve le rattachement d’un port.
- `show interfaces trunk` prouve les VLAN transportés et le VLAN natif.
- STP bloqué est normal ; une tempête de diffusion ne l’est pas.
- Un EtherChannel `(s)` a des paramètres incompatibles.
- La preuve finale est la même commande qu’au début du diagnostic.

## 13. Vérifie ta compréhension

**1.** Un port est `err-disabled`, raison `bpduguard`. Que s’est-il passé et que fais-tu ?

**2.** Le VLAN 30 est créé sur les deux switches, le trunk affiche `allowed 10,20`. Les postes du
VLAN 30 se pingent-ils entre les deux switches ?

**3.** `show etherchannel summary` affiche `Gi0/2(s)`. Que signifie ce `s` ?

### Réponses

**1.** Un BPDU a été reçu sur un port protégé par BPDU Guard, souvent parce qu’un switch a été
branché sur un port d’accès. Retirer l’équipement, puis `shutdown` / `no shutdown` sur le port.

**2.** Non. Le VLAN 30 n’est pas autorisé sur le trunk : les trames ne traversent pas, même si le
VLAN existe localement sur chaque switch.

**3.** Le port est **suspendu** : ses paramètres (vitesse, duplex, VLAN, mode) ne correspondent
pas à ceux de l’agrégat. Il faut aligner la configuration puis réactiver le port.
