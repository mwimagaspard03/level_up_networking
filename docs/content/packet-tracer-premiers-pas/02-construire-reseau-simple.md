# Construire un réseau simple

## Objectifs

À la fin de cette leçon, tu sais :

- construire dans Packet Tracer un LAN puis l’interconnecter à un second LAN ;
- naviguer dans les quatre modes de la CLI Cisco ;
- configurer une interface de routeur avec adresse et masque ;
- activer une interface et vérifier son état ;
- configurer une passerelle par défaut sur un hôte ;
- expliquer le trajet d’un ping entre deux sous-réseaux ;
- sauvegarder une configuration et la relire.

## Prérequis

« Installer et découvrir Packet Tracer ». Savoir choisir un câble et reconnaître un lien vert.

---

## 1. Le laboratoire cible

Deux réseaux distincts, reliés par un routeur :

```
   LAN 1                                   LAN 2
192.168.1.0/24                         192.168.2.0/24

  [PC1]                                    [PC3]
192.168.1.10                            192.168.2.10
    │                                        │
 [SW1]                                    [SW2]
    │                                        │
    └──────────[R1]──────────┘
              G0/0 : 192.168.1.1
              G0/1 : 192.168.2.1
```

Chaque LAN a son switch. Le routeur a une interface dans chaque réseau. Sans le routeur, les
deux LAN ne peuvent pas communiquer, même si tous les câbles sont verts.

## 2. Plan d’adressage

Écris le plan avant de configurer. Un plan clair évite la moitié des erreurs.

```
Équipement   Interface   Adresse          Masque            Passerelle
PC1          Fa0         192.168.1.10     255.255.255.0     192.168.1.1
PC2          Fa0         192.168.1.11     255.255.255.0     192.168.1.1
R1           G0/0        192.168.1.1      255.255.255.0     —
PC3          Fa0         192.168.2.10     255.255.255.0     192.168.2.1
PC4          Fa0         192.168.2.11     255.255.255.0     192.168.2.1
R1           G0/1        192.168.2.1      255.255.255.0     —
```

Chaque passerelle est la première adresse utilisable de son réseau : convention fréquente, pas
obligation. Ce qui compte est qu’elle appartienne au même sous-réseau que les hôtes.

## 3. Les modes de la CLI

La CLI Cisco est hiérarchique. Le prompt indique le mode courant.

```
Switch>                        mode utilisateur (user EXEC)
Switch#                        mode privilégié (privileged EXEC)
Switch(config)#                configuration globale
Switch(config-if)#             configuration d’une interface
Switch(config-line)#           configuration d’une ligne (console, VTY)
Switch(config-router)#         configuration d’un protocole de routage
```

Commandes de passage :

```
Switch> enable
Switch# configure terminal
Switch(config)# interface GigabitEthernet0/0
Switch(config-if)# exit
Switch(config)# exit
Switch#
```

`end` revient directement au mode privilégié depuis n’importe quel niveau de configuration.
`disable` revient au mode utilisateur.

Deux règles :

- On ne configure pas depuis le mode utilisateur : il faut `enable` puis `configure terminal`.
- Le prompt change : si tu crois être en `config-if` alors que tu es en `config`, tes commandes
  d’interface seront rejetées.

## 4. Configurer les postes

Dans Packet Tracer, clique sur PC1 > **Desktop** > **IP Configuration** :

```
IPv4 Address      192.168.1.10
Subnet Mask       255.255.255.0
Default Gateway   192.168.1.1
DNS Server        (vide pour l’instant)
```

Répète pour PC2, PC3 et PC4. La passerelle est indispensable pour joindre l’autre LAN : sans
elle, l’hôte ne sait pas à qui confier un paquet destiné à un réseau distant.

En ligne de commande Windows, la même configuration se vérifie ainsi :

```
C:\> ipconfig /all

Carte Ethernet Ethernet :
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.1.10
   Masque de sous-réseau. . . . . . . . . .: 255.255.255.0
   Passerelle par défaut. . . . . . . . . .: 192.168.1.1
```

## 5. Configurer le routeur

Ouvre R1 > **CLI**. Réponds `no` à la question du dialogue initial, puis :

```
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip address 192.168.2.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
R1# write memory
```

Trois points essentiels :

- `no shutdown` active l’interface. Sur un routeur Cisco, les interfaces sont **administrativement
  down** par défaut. Sans cette commande, le lien reste rouge même avec un bon câble.
- L’adresse et le masque doivent correspondre au réseau du LAN relié.
- `write memory` enregistre la configuration dans la mémoire non volatile. Sans cela, tout est
  perdu au redémarrage. La commande moderne équivalente est `copy running-config startup-config`.

## 6. Vérifier la configuration

```
R1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     192.168.2.1     YES manual up                    up
GigabitEthernet0/2     unassigned      YES unset  administratively down down
```

Lecture :

```
up / up                    couche 1 et couche 2 opérationnelles
administratively down      interface désactivée par shutdown
down / down                câble absent ou port distant éteint
up / down                  couche 1 OK, protocole de liaison en échec
```

Vérifier la table de routage :

```
R1# show ip route
Codes: C - connected, S - static, O - OSPF

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
C    192.168.2.0/24 is directly connected, GigabitEthernet0/1
```

Les deux routes `C` sont créées automatiquement. Un routeur connaît les réseaux de ses interfaces
sans configuration de routage supplémentaire.

Voir la configuration effective :

```
R1# show running-config
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
!
interface GigabitEthernet0/1
 ip address 192.168.2.1 255.255.255.0
```

## 7. Tester de bout en bout

Depuis PC1 :

```
C:\> ping 192.168.2.10
Pinging 192.168.2.10 with 32 bytes of data:
Reply from 192.168.2.10: bytes=32 time<1ms TTL=127
Reply from 192.168.2.10: bytes=32 time<1ms TTL=127
```

Le TTL vaut 127 et non 128 : le paquet a traversé **un** routeur, qui a décrémenté le TTL de 1.
C’est une preuve que le trajet passe bien par R1, pas seulement par le switch.

Premier échec possible : le premier paquet peut expirer le temps que l’ARP résolve la MAC de la
passerelle. Relance le ping avant de conclure à une panne.

Vérifier le chemin :

```
C:\> tracert 192.168.2.10
  1     1 ms     1 ms     1 ms  192.168.1.1
  2     1 ms     1 ms     1 ms  192.168.2.10
```

La première ligne est la passerelle, la seconde la destination. Si la première ligne échoue, le
problème est entre l’hôte et le routeur ; si la seconde échoue, il est au-delà.

## 8. Ce qui se passe pendant le ping

```
1. PC1 compare 192.168.2.10 à son réseau 192.168.1.0/24 → destination distante
2. PC1 décide d’envoyer à sa passerelle 192.168.1.1
3. ARP demande la MAC de 192.168.1.1, R1 répond
4. PC1 construit une trame : MAC destination = R1, IP destination = 192.168.2.10
5. SW1 transmet la trame à R1
6. R1 décapsule, lit l’IP, consulte sa table : 192.168.2.0/24 via G0/1
7. R1 décrémente le TTL, construit une nouvelle trame vers PC3
8. PC3 répond, le chemin inverse suit la même logique
```

Deux règles déjà vues, vérifiées ici :

- les adresses MAC changent à chaque saut ;
- les adresses IP restent identiques de bout en bout (hors NAT) ;
- le TTL diminue de 1 par routeur.

## 9. Exemple chiffré : masque mal réglé

PC1 est configuré en `192.168.1.10/25` au lieu de `/24`. PC3 est en `192.168.2.10/24`.

```
PC1 : réseau 192.168.1.0/25 → plage 192.168.1.1 – 192.168.1.126
Passerelle 192.168.1.1 → dans la plage ✔
PC1 peut joindre 192.168.1.20 ✔ (même /25)
PC1 ne peut pas joindre 192.168.1.200 ✘ (autre /25)
```

Depuis PC1, `ping 192.168.1.200` échoue alors que les deux machines sont branchées au même
switch. Le câble et le switch sont innocents : le masque crée deux sous-réseaux distincts.

C’est le type de panne qu’on ne trouve pas en regardant les LED. Il faut comparer adresse,
masque et passerelle des deux côtés.

## 10. Sauvegarder et documenter

```
R1# write memory
Building configuration...
[OK]
```

Pour vérifier ce qui sera rechargé au démarrage :

```
R1# show startup-config
```

Sur un projet, documente systématiquement :

```
- plan d’adressage ;
- nom des équipements et interfaces utilisées ;
- version du fichier .pkt ;
- ce qui fonctionne et ce qui reste à faire.
```

Un fichier `.pkt` sans plan d’adressage est difficile à reprendre, même par son auteur une
semaine plus tard.

## 10 bis. Lire une configuration ligne par ligne

`show running-config` n’affiche pas les commandes dans l’ordre de frappe : IOS régénère le fichier
par blocs. Savoir le lire évite de croire qu’une commande a disparu.

```
R1# show running-config
Building configuration...
!
hostname R1
!
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 duplex auto
 speed auto
!
interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
!
ip route 192.168.2.0 255.255.255.0 10.0.12.2
!
line con 0
 logging synchronous
!
end
```

Chaque `!` sépare un bloc. Une interface absente de la sortie n’existe pas sur le modèle ou n’a
jamais été configurée. `no ip address` signifie qu’aucune adresse n’est posée. `shutdown` apparaît
seulement quand l’interface est administratively down ; son absence vaut `no shutdown`.

Comparer les deux mémoires :

```
show running-config     configuration active, en RAM
show startup-config     configuration chargée au démarrage, en NVRAM
```

Une modification non sauvegardée disparaît au redémarrage. `write memory` ou `copy running-config
startup-config` fige l’état courant. Sur un lab, sauvegarder avant de tester une panne permet de
revenir à une base saine.

Le contrôle le plus rapide reste la liste des interfaces :

```
R1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     10.0.12.1       YES manual up                    up
```

Les colonnes `Status` et `Protocol` doivent afficher `up` toutes les deux. `administratively down`
signifie un `shutdown` oublié ; `down/down` pointe vers le câble ou l’équipement distant.

## 11. Erreurs fréquentes

1. **« Le routeur route dès qu’il est branché. »** Non : il faut une adresse sur chaque
   interface, `no shutdown`, et une route vers la destination.
2. **« La passerelle est facultative. »** Elle l’est seulement pour communiquer dans son propre
   sous-réseau. Sans elle, aucun accès à un autre réseau.
3. **« up/up signifie que le ping va marcher. »** Non : up/up valide les couches 1 et 2. Une
   adresse fausse ou une passerelle absente bloque toujours le ping.
4. **« Le premier ping qui échoue prouve une panne. »** Souvent, c’est l’ARP en cours. Relance
   avant de diagnostiquer.
5. **« La configuration est enregistrée automatiquement. »** Non. Sans `write memory`, elle
   disparaît au redémarrage. Packet Tracer conserve le `.pkt`, mais sur du matériel réel la
   distinction running-config / startup-config est vitale.

## 12. Résumé

- Un routeur a une interface par réseau, chacune avec adresse et masque.
- Les interfaces de routeur sont shutdown par défaut : `no shutdown` est obligatoire.
- La passerelle d’un hôte doit être dans son sous-réseau.
- `show ip interface brief` donne l’état, `show ip route` les réseaux connus.
- Un TTL qui diminue prouve le passage par un routeur.
- `write memory` enregistre la configuration.
- Un masque faux crée une panne invisible sur les LED.

## 13. Vérifie ta compréhension

**1.** R1 a `G0/0` en `192.168.1.1/24` et `G0/1` en `192.168.2.1/24`. Combien de routes connectées
apparaissent dans `show ip route` ?

**2.** PC1 `192.168.1.10/24` a pour passerelle `192.168.2.1`. Que se passe-t-il vers Internet ?

**3.** Après un ping de PC1 vers PC3, quelles adresses ont changé en cours de route ?

### Réponses

**1.** **Deux** : `192.168.1.0/24` et `192.168.2.0/24`, chacune associée à son interface.

**2.** Rien ne sort. La passerelle `192.168.2.1` n’est pas dans le réseau `192.168.1.0/24` :
PC1 ne peut pas l’atteindre au niveau 2 et ne peut donc pas lui confier de paquet.

**3.** Les adresses **MAC** changent à chaque saut. Les adresses IP source et destination restent
identiques ; seul le TTL diminue de 1 par routeur.
