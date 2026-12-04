# Installer et découvrir Packet Tracer

## Objectifs

À la fin de cette leçon, tu sais :

- installer Packet Tracer et ouvrir un fichier `.pkt` ;
- nommer les quatre familles d’objets de la palette et leur usage ;
- choisir le bon câble pour relier deux équipements ;
- distinguer le mode temps réel du mode simulation ;
- suivre un PDU couche par couche dans la fenêtre de simulation ;
- construire et sauvegarder une première topologie à deux postes ;
- reconnaître les limites de Packet Tracer par rapport à du matériel réel.

## Prérequis

Aucun logiciel n’est nécessaire avant de commencer. Avoir lu « Qu’est-ce qu’un réseau ? » et
« Les équipements réseau » rend la leçon plus facile.

---

## 1. Ce qu’est Packet Tracer

Packet Tracer est un **simulateur** réseau édité par Cisco. Il permet de construire une
topologie, de configurer des équipements par leur CLI et d’observer le trafic, sans matériel.

Ce n’est pas un émulateur : il ne fait pas tourner un vrai système Cisco. Il reproduit un
sous-ensemble du comportement, avec des commandes et des protocoles simulés. Trois conséquences :

- certaines commandes avancées n’existent pas ou répondent différemment ;
- les temps de convergence sont accélérés ;
- un scénario qui fonctionne dans Packet Tracer peut échouer sur du matériel réel pour des
  raisons de performance ou de fonctions non simulées.

Pour le CCNA, c’est l’outil d’entraînement standard. Il permet de répéter gratuitement des
manipulations qui prendraient des heures sur du matériel.

## 2. Installation et compte

Packet Tracer se télécharge depuis NetAcad (compte Cisco Networking Academy) ou depuis le site
Skills for All. L’installation demande un compte gratuit pour l’usage pédagogique.

```
Windows  : fichier .exe, installation classique
macOS    : fichier .dmg
Linux    : paquet .deb ou .rpm selon la distribution
```

Au premier lancement, l’interface demande parfois une connexion. Ensuite, le logiciel fonctionne
hors ligne. Les fichiers de travail portent l’extension `.pkt`.

La version actuelle (8.x) suffit pour le CCNA. Une topologie enregistrée dans une version récente
peut ne pas s’ouvrir dans une version plus ancienne : garde la même version pendant un cursus.

## 3. L’interface en quatre zones

```
┌──────────────────────────────────────────────────────────────┐
│  Menu : File  Edit  Options  View  Tools  Extensions  Help   │
├───────────────┬──────────────────────────────┬───────────────┤
│ Palette       │  Espace de travail           │  Inspecteur   │
│ (équipements) │  (topologie)                 │  (PDU, temps) │
│               │                              │               │
├───────────────┴──────────────────────────────┴───────────────┤
│  Barre d’outils : temps réel / simulation, PDU, temps        │
└──────────────────────────────────────────────────────────────┘
```

**Palette** — quatre catégories :

```
Network Devices      routeurs, switches, points d’accès, cloud, modem
End Devices          PC, portable, serveur, imprimante, téléphone IP
Components           modules, alimentations, cartes d’extension
Connections          câbles cuivre, fibre, console, série
```

**Espace de travail** — la topologie. On glisse un équipement depuis la palette, puis on le
relie avec un câble.

**Inspecteur** — en mode simulation, il montre le PDU sélectionné, ses couches et ses en-têtes.

**Barre d’outils** — bascule temps réel / simulation, avance le temps, filtre les protocoles
affichés.

## 4. Les équipements à connaître

```
Modèle PT        Rôle
2911             routeur, 3 interfaces GigabitEthernet, ports série modulaires
2960-24TT        switch 24 ports FastEthernet + 2 GigabitEthernet
3560             switch multicouche, sait router
PC-PT            poste de travail, onglets Desktop / Config / CLI
Server-PT        serveur, services DHCP, DNS, HTTP, FTP
AccessPoint-PT   point d’accès sans fil
Cloud-PT         nuage pour simuler un opérateur ou un frame relay
```

Pour un premier laboratoire, `2911` et `2960-24TT` suffisent. Les modèles plus puissants
n’apportent rien tant que le routage de base n’est pas maîtrisé.

## 5. Choisir le bon câble

Le câble dépend de ce qu’on relie. La règle historique :

```
PC → switch            câble droit (straight-through)
switch → routeur       câble droit
switch → switch        câble croisé (crossover)
routeur → routeur      câble croisé
PC → routeur           câble croisé
PC → PC                câble croisé
console → équipement    câble console (rollover)
```

Sur du matériel moderne, **auto-MDIX** rend le choix indifférent : la carte détecte et corrige.
Packet Tracer simule parfois cette fonction, parfois non. Prends l’habitude du bon câble : c’est
la réponse attendue en examen.

Le câble **console** relie un PC au port console d’un équipement pour accéder à la CLI quand
aucune adresse IP n’est configurée. C’est le câble de secours du dépannage.

## 6. Temps réel et simulation

**Temps réel** : les protocoles s’exécutent en continu. Les liens passent au vert, les pings
répondent, les tables se remplissent. C’est le mode pour configurer.

**Simulation** : le temps est figé. Chaque paquet est un objet qu’on peut ouvrir. On voit les
couches OSI, les en-têtes, l’entrée et la sortie de chaque équipement.

Pour observer un échange :

1. Passe en mode **Simulation**.
2. Clique sur l’enveloppe fermée (**PDU simple**) dans la barre d’outils.
3. Clique sur le poste source, puis sur la destination.
4. Clique sur **Play** ou **Capture / Forward**.
5. Double-clique sur le PDU dans la liste pour ouvrir l’inspecteur.

L’inspecteur montre par exemple :

```
PDU Information
  At Device: PC1
  OSI Model
    Layer 7: HTTP
    Layer 4: TCP, src port 1025, dst port 80
    Layer 3: IPv4, src 192.168.1.10, dst 192.168.1.20, TTL 128
    Layer 2: Ethernet, src 0001.6455.1111, dst 0001.6455.2222
    Layer 1: Port FastEthernet0
```

C’est l’outil le plus pédagogique du logiciel : il rend visible l’encapsulation.

## 7. Premier laboratoire : deux PC et un switch

**Topologie.**

```
[PC1]────────[Switch 2960]────────[PC2]
```

**Étapes.**

1. Glisse un `2960-24TT` dans l’espace de travail.
2. Glisse deux `PC-PT`.
3. Choisis `Connections` > `Copper Straight-Through`.
4. Clique sur PC1, puis sur `FastEthernet0/1` du switch.
5. Répète pour PC2 sur `FastEthernet0/2`.
6. Attends que les points des liens passent au **vert**.

Un point rouge signifie que l’interface est down ou que le câble ne convient pas. Un point orange
signale STP en cours de convergence : attends quelques secondes.

**Adressage.**

```
PC1 : 192.168.1.10 / 255.255.255.0
PC2 : 192.168.1.20 / 255.255.255.0
```

Dans Packet Tracer, ouvre PC1 > onglet **Desktop** > **IP Configuration**, saisis l’adresse et
le masque. Laisse la passerelle vide : les deux postes sont dans le même réseau, aucun routeur
n’est nécessaire.

**Test.** Ouvre PC1 > **Desktop** > **Command Prompt** :

```
C:\> ping 192.168.1.20
Pinging 192.168.1.20 with 32 bytes of data:
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
Reply from 192.168.1.20: bytes=32 time<1ms TTL=128
```

Le premier paquet peut échouer à cause de l’ARP : c’est normal, les suivants répondent.

**Sauvegarde.** `File > Save As`, nomme le fichier `lab-01-deux-pc.pkt`. Un laboratoire non
sauvegardé est un laboratoire perdu.

## 8. Les onglets d’un poste

Un PC Packet Tracer possède plusieurs onglets utiles :

```
Physical     vue matérielle, ajout de cartes réseau
Config       adresse IP, passerelle, DNS, en mode formulaire
Desktop      IP Configuration, Command Prompt, Web Browser, Terminal
Attributes   nom, emplacement
CLI          console IOS pour les équipements, pas pour un PC
```

Pour un routeur ou un switch, l’onglet **CLI** donne accès aux mêmes commandes que sur du
matériel. C’est là que se fait la configuration réelle.

## 9. Les limites à connaître

Packet Tracer ne remplace pas un laboratoire réel pour :

- les performances et la charge ;
- les fonctions avancées (certaines ACL, QoS, MPLS, SD-WAN) ;
- le comportement exact des versions IOS ;
- le câblage physique, le PoE, les SFP ;
- les pannes matérielles.

Il reste excellent pour : la CLI de base, le VLAN, le routage statique et OSPF, le DHCP, le NAT
simple, les ACL standard, le sans-fil de base et la lecture de trames.

## 10. Exemple chiffré : vérifier un lien

Tu relies PC1 à `Fa0/1` et PC2 à `Fa0/2`. Les deux LED restent rouges. Trois causes possibles,
dans l’ordre :

```
1. Câble croisé utilisé entre PC et switch  → remplacer par un câble droit
2. Interface du switch en shutdown          → no shutdown
3. PC éteint ou carte réseau absente        → vérifier l’onglet Physical
```

Pour vérifier côté switch, ouvre le CLI :

```
Switch> enable
Switch# show interfaces status
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1                        connected    1          a-full  a-100 10/100BaseTX
Fa0/2                        notconnect   1            auto   auto 10/100BaseTX
```

`connected` sur `Fa0/1` et `notconnect` sur `Fa0/2` localise la panne sur le second lien. Sans
cette commande, on devine ; avec elle, on sait.

## 10 bis. Sauvegarder et partager un fichier .pkt

Un laboratoire Packet Tracer se sauvegarde dans un fichier `.pkt`. Le menu **File > Save As**
demande un nom et un dossier. Un fichier `.pkt` contient la topologie, les configurations et les
positions des fenêtres. Il ne contient pas les fichiers d’un vrai équipement.

Trois habitudes évitent de perdre le travail :

```
1. Sauvegarder avant chaque manipulation risquée
2. Garder un fichier par étape : lab-01, lab-02, lab-03
3. Nommer le fichier avec la date ou la version
```

La copie d’un fichier `.pkt` d’un poste à un autre fonctionne comme n’importe quel fichier. Une
version plus récente peut refuser d’ouvrir un fichier créé par une version plus ancienne : garder
la même version de Packet Tracer pour un groupe. Renommer l’extension ne change pas le format et
empêche l’ouverture.

Pour un travail noté, **Tools > Activity Wizard** permet d’enregistrer une configuration de
référence et de vérifier automatiquement la topologie rendue. L’étudiant ouvre le fichier, réalise
la configuration, puis clique sur **Check Results**. Le corrigé reste dans le fichier : ne pas le
distribuer tel quel.

Avant de fermer, relire la topologie : un câble mal branché reste visible à l’écran, mais une
adresse oubliée ne se voit qu’avec `show ip interface brief`. Sauvegarder ne prouve pas que le
laboratoire fonctionne ; tester le ping le prouve.

## 11. Erreurs fréquentes

1. **« Packet Tracer simule un vrai routeur. »** Non, il simule un sous-ensemble. Une commande
   absente n’est pas forcément une erreur de syntaxe : elle peut ne pas être implémentée.
2. **« N’importe quel câble fonctionne. »** Avec auto-MDIX, souvent oui ; sans lui, non. En
   examen, le câble droit ou croisé fait partie de la réponse.
3. **« Le point vert signifie que la configuration IP est bonne. »** Non : il signifie seulement
   que la couche 1 est établie. Deux PC peuvent avoir un lien vert et des adresses incompatibles.
4. **« Le mode simulation est plus lent, donc inutile. »** Il est indispensable pour voir les
   en-têtes et comprendre pourquoi un ping échoue.
5. **« Sauvegarder la topologie sauvegarde la configuration des équipements. »** Dans Packet
   Tracer, la configuration est incluse dans le `.pkt`, mais sur du matériel réel il faut
   `write memory` ou `copy running-config startup-config`.

## 12. Résumé

- Packet Tracer est un simulateur Cisco, pas un émulateur.
- Palette : Network Devices, End Devices, Components, Connections.
- Câble droit pour PC-switch et switch-routeur, croisé pour équipements de même type, console
  pour la CLI.
- Temps réel pour configurer, simulation pour observer les PDU.
- Un lien vert valide la couche 1 seulement.
- `show interfaces status` localise un lien mort.
- Sauvegarder le `.pkt` à chaque étape.

## 13. Vérifie ta compréhension

**1.** Quel câble utilises-tu entre deux switches ? Et entre un PC et un switch ?

**2.** Un lien est vert, mais `ping 192.168.1.20` échoue depuis `192.168.1.10/24`. Le câble est-il
en cause ?

**3.** Dans quel mode vois-tu les en-têtes IP et MAC d’un paquet ?

### Réponses

**1.** Switch-switch : câble **croisé** (sauf auto-MDIX). PC-switch : câble **droit**.

**2.** Non. Le lien vert prouve que la couche 1 fonctionne. L’échec vient plus haut : adresse
dans un autre réseau, masque incorrect, interface shutdown côté distant ou pare-feu local.

**3.** En mode **simulation**, via l’inspecteur du PDU. Le mode temps réel exécute le trafic sans
détail visible.
