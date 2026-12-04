# Virtualisation, conteneurs et centre de données

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer ce qu’est un hyperviseur et la différence de type 1 et 2 ;
- distinguer machine virtuelle et conteneur ;
- décrire le rôle d’un orchestrateur ;
- expliquer le réseau d’un hyperviseur et le VLAN par port group ;
- décrire une architecture de centre de données redondante ;
- choisir un câblage et un empilement adaptés ;
- expliquer la différence entre haute disponibilité et reprise d’activité ;
- reconnaître les goulets d’étranglement classiques d’une plateforme virtuelle.

## Prérequis

« Cloud computing et connectivité », « Architecture WLAN : autonome, contrôleur et CAPWAP »,
« STP et EtherChannel ».

---

## 1. Hyperviseur

Un **hyperviseur** exécute plusieurs systèmes d’exploitation sur une machine physique.

```
Type 1 (bare metal)   s’exécute directement sur le matériel
                      ESXi, Hyper-V, KVM, Proxmox
                      performance et isolation maximales

Type 2 (hosted)       s’exécute sur un OS hôte
                      VirtualBox, VMware Workstation
                      pratique pour les tests, pas pour la production
```

```
VM   système complet invité, noyau propre, disque virtuel
vCPU cœur virtuel présenté au système invité
vSwitch commutateur virtuel interne à l’hyperviseur
```

Un hyperviseur de type 1 gère directement la mémoire, les interruptions et les périphériques. C’est
lui qui décide quel VM utilise quel cœur, à quel moment.

## 2. Machine virtuelle et conteneur

```
VM          noyau complet, isolation forte, démarrage en dizaines de secondes
Conteneur   noyau partagé, isolation par namespaces et cgroups, démarrage en secondes
```

```
VM
  application
  bibliothèques
  système d’exploitation invité
  ---------------------------
  hyperviseur
  matériel

Conteneur
  application
  bibliothèques
  ---------------------------
  moteur de conteneurs
  système d’exploitation hôte
  matériel
```

```
Avantages conteneur    léger, rapide, portable, idéal pour les microservices
Limites conteneur      isolation plus faible, noyau partagé
Avantages VM           isolation forte, OS différents, charges lourdes
```

Un conteneur n’est pas une « VM plus légère » : c’est un processus isolé sur un noyau partagé. Une
faille du noyau peut affecter tous les conteneurs de l’hôte.

## 3. Orchestration

```
Docker        moteur de conteneurs, un hôte
Kubernetes    orchestration multi-hôtes : déploiement, mise à l’échelle, réseau
```

```
Pod          unité d’exécution Kubernetes, un ou plusieurs conteneurs
Service      point d’entrée stable vers un ensemble de pods
Ingress      entrée HTTP, routage par nom ou chemin
```

Un orchestrateur remplace les conteneurs qui tombent et répartit la charge. Il ne remplace pas la
supervision : un service qui boucle en erreur reste « en marche » du point de vue de l’orchestrateur.

## 4. Réseau de l’hyperviseur

```
vSwitch        commutateur virtuel, relié à une carte physique (uplink)
Port group     groupe de ports avec un VLAN et une politique
NIC teaming    plusieurs cartes physiques pour la redondance
```

```
Hyperviseur
  VM1 ── vSwitch ── uplink 1 ── Switch physique
  VM2 ── vSwitch ── uplink 2 ── Switch physique
```

```
VLAN trunk sur l’uplink   le vSwitch voit plusieurs VLAN
Port group par VLAN       chaque VM est placée dans le bon VLAN
```

Un uplink unique est un point de panne pour toutes les VM de l’hôte. Le teaming, avec deux cartes sur
deux switches physiques, protège d’une panne de carte ou de switch.

Le trafic de gestion de l’hyperviseur doit être isolé des VLAN de production. Une VM compromise ne
doit pas pouvoir atteindre l’interface d’administration.

## 5. Stockage

```
DAS     disques locaux au serveur
NAS     stockage fichier partagé (NFS, SMB)
SAN     stockage bloc (iSCSI, FC)
HCI     hyperconvergé, calcul et stockage sur les mêmes nœuds
```

```
Latence   DAS < SAN local < SAN distant
Partage   NAS/SAN permettent la migration à chaud
```

La migration à chaud d’une VM exige un stockage partagé ou une réplication. Sans cela, la VM doit
être arrêtée pour changer d’hôte. C’est un critère de conception, pas un détail.

## 5 bis. Énergie et refroidissement

Un centre de données consomme deux fois : pour calculer et pour refroidir.

```
PUE = énergie totale / énergie informatique
PUE 1,2   très bon, refroidissement efficace
PUE 2,0   la moitié de l’énergie part en pertes
```

```
Baie   alimentation redondante, deux PDU, deux circuits
Salle  allée froide / allée chaude, confinement
Température 18 à 27 °C selon les recommandations
```

La densité par baie augmente : 5 kW il y a dix ans, 15 à 30 kW aujourd’hui pour le calcul haute
performance. Le refroidissement par air atteint ses limites ; le liquide revient pour les baies
denses. Un plan de salle qui ignore la densité thermique crée des points chauds et des arrêts.

```
Onduleur   couvre la coupure, pas une panne longue
Groupe     prend le relais pour les arrêts prolongés
```

## 6. Centre de données : topologie

```
        Spine 1        Spine 2
       /      \        /      \
   Leaf 1    Leaf 2  Leaf 3  Leaf 4
     │         │        │       │
   serveurs  serveurs serveurs serveurs
```

```
Underlay   routage IP entre leafs et spines (OSPF, BGP)
Overlay    VXLAN, segments logiques
Chaque leaf relié à tous les spines
```

Le trafic est prévisible : deux hops maximum entre deux serveurs. Une topologie en cascade de
switches ajoute des hops et des points de contention. Le spine-leaf remplace l’empilement pour les
salles serveurs.

```
Câblage
  fibre monomode pour les longues distances
  fibre multimode ou DAC pour les courtes distances
  cuivre pour la gestion et les liens lents
```

## 7. Redondance

```
Alimentation   deux sources, deux onduleurs, deux chemins
Refroidissement  redondant, avec surveillance de température
Réseau         deux switches, deux uplinks, teaming
Stockage       RAID, réplication, sauvegarde
Site           multi-AZ, multi-région, salle de secours
```

```
RAID n’est pas une sauvegarde
Réplication n’est pas une sauvegarde
Snapshot n’est pas une sauvegarde
```

Une suppression accidentelle se réplique et se snapshotte. Seule une copie hors ligne, testée en
restauration, protège réellement. La règle 3-2-1 reste valable : trois copies, deux supports, une
hors site.

## 8. Haute disponibilité et reprise

```
HA        continuité de service en cas de panne d’un composant
          bascule en secondes, même site

DR        reprise après sinistre
          bascule en minutes ou heures, autre site
```

```
RTO   temps maximal d’arrêt acceptable
RPO   perte de données maximale acceptable
```

```
RTO 15 min, RPO 5 min   réplication fréquente, bascule automatisée
RTO 24 h, RPO 24 h      sauvegarde quotidienne, restauration manuelle
```

Un RPO de 5 minutes impose une réplication au moins toutes les 5 minutes, et une procédure qui
vérifie l’intégrité des données restaurées. Un RPO annoncé sans test de restauration est une
promesse, pas une capacité.

Le RTO et le RPO se décident avec le métier, pas avec la technique. Une architecture sans RTO
documenté ne peut pas être validée.

## 8 bis. Documenter un plan de reprise

Un plan de reprise se teste. Un document non testé est une intention.

```
Contenu minimal
  inventaire des services et de leur criticité
  RTO et RPO par service
  ordre de redémarrage (dépendances)
  contacts et responsabilités
  procédure de bascule et de retour
  critères de décision
```

```
1. Déclarer l’incident et nommer un responsable
2. Évaluer l’impact et décider la bascule
3. Basculer, vérifier les services un par un
4. Communiquer aux utilisateurs
5. Documenter les écarts
6. Revenir en mode nominal, puis tirer les leçons
```

```
Test à blanc        lecture du plan, sans exécution
Test partiel        bascule d’un service non critique
Test complet        bascule réelle en fenêtre planifiée
```

Un plan qui n’a jamais été exécuté contient toujours une étape impossible : une sauvegarde
introuvable, un compte expiré, une DNS non répliquée. Le test révèle ces trous avant l’incident.

## 9. Goulets d’étranglement

```
CPU        sur-allocation de vCPU, attente de temps processeur
Mémoire    ballonnement, swap, saturation de l’hôte
Stockage   IOPS insuffisantes, latence élevée
Réseau     uplink saturé, teaming mal réparti
```

```
Sur-allocation CPU   plus de vCPU que de cœurs physiques
                     acceptable si les VM ne sont pas actives en même temps
Sur-allocation RAM   risquée : le swap détruit la latence
```

Un hôte avec 64 cœurs et 200 vCPU peut fonctionner si la charge est faible. Le même hôte avec 512 Go
de RAM alloués sur 384 Go physiques souffre dès que les VM travaillent.

## 10. Exemple chiffré : consolidation

```
Avant   40 serveurs physiques, 2 cœurs utilisés sur 16, 8 Go sur 64
Après   4 hôtes de 32 cœurs et 512 Go
```

```
CPU nécessaire ≈ 40 × 2 = 80 cœurs utiles
Avec un ratio de 4:1 ≈ 20 cœurs physiques
RAM nécessaire ≈ 40 × 8 = 320 Go
Avec marge ≈ 2 hôtes suffisent en RAM, 3 pour la redondance
```

La consolidation réduit l’alimentation, le refroidissement et l’espace. Elle concentre aussi le
risque : une panne d’hôte affecte plus de services. La redondance n’est pas optionnelle. Le calcul
de consolidation doit inclure la réserve nécessaire à la panne d’un hôte, sinon le taux de
consolidation devient un pari sur l’absence de panne.

## 11. Erreurs fréquentes

1. **« Un conteneur est une VM légère. »** Non : le noyau est partagé. L’isolation et le modèle de
   sécurité diffèrent.
2. **« Le RAID remplace la sauvegarde. »** Non : il protège d’une panne de disque, pas d’une
   suppression ou d’un chiffrement malveillant.
3. **« La réplication remplace la sauvegarde. »** Non : une erreur se réplique aussi.
4. **« Plus de vCPU accélère une VM. »** Pas toujours : au-delà des cœurs physiques disponibles, la
   VM attend son tour.
5. **« Le spine-leaf est une mode. »** Non : il donne un chemin prévisible et évite les hops en
   cascade. C’est un choix de latence et de débit.

## 12. Résumé

- Hyperviseur type 1 en production, type 2 pour les tests.
- VM : noyau complet, isolation forte. Conteneur : noyau partagé, léger.
- Orchestrateur : remplace et répartit, ne supervise pas à la place des outils.
- vSwitch, port group, VLAN, teaming : le réseau virtuel suit les mêmes règles.
- Stockage partagé nécessaire à la migration à chaud.
- Spine-leaf : deux hops au maximum, trafic prévisible.
- RAID, réplication et snapshot ne sont pas des sauvegardes.
- RTO et RPO se décident avec le métier.
- La consolidation concentre le risque : redondance obligatoire.

## 13. Vérifie ta compréhension

**1.** Quelle est la différence principale entre une VM et un conteneur ?

**2.** Pourquoi un seul uplink sur un hyperviseur est-il un point de panne ?

**3.** Une entreprise réplique ses VM vers un second site et supprime les sauvegardes. Que
réponds-tu ?

### Réponses

**1.** La **VM** embarque un noyau complet et s’exécute sur un hyperviseur. Le **conteneur** partage
le noyau de l’hôte et isole des processus : plus léger, isolation plus faible.

**2.** Parce que toutes les VM de l’hôte passent par cette carte et ce câble. Une panne de carte, de
port ou de switch coupe tout l’hôte. Le teaming sur deux switches évite cela.

**3.** Que la réplication n’est pas une sauvegarde : une suppression ou un chiffrement se réplique en
quelques minutes. Il faut des copies hors ligne, testées en restauration.
