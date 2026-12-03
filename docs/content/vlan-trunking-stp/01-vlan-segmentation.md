# VLAN et segmentation logique

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi un LAN plat pose problème à l’échelle ;
- définir un VLAN et le relier à un domaine de diffusion ;
- configurer un port d’accès dans un VLAN sur un switch Cisco ;
- créer un VLAN, le nommer et vérifier son contenu ;
- placer un poste dans le bon VLAN et diagnostiquer un mauvais rattachement ;
- expliquer pourquoi deux VLAN ne communiquent pas sans routeur ;
- dimensionner un plan de VLAN simple pour une entreprise.

## Prérequis

« Les équipements réseau » et « Configurer les adresses IP ». Savoir qu’un switch commute sur
l’adresse MAC et qu’un routeur crée une frontière de diffusion.

---

## 1. Le problème du LAN plat

Un switch de 48 ports, tous dans le même réseau `192.168.1.0/24`, forme **un seul domaine de
diffusion**. Chaque diffusion sort sur les 48 ports, sauf celui d’origine.

Avec 40 machines, cela reste supportable. Avec 400, trois problèmes apparaissent :

**Bruit de diffusion.** Chaque poste traite les diffusions de tous les autres : ARP, DHCP,
découverte de voisins. La charge CPU augmente sans utilité.

**Sécurité.** Toutes les machines partagent le même domaine de diffusion. Une attaque ARP ou un
poste compromis peut toucher tout le monde.

**Organisation.** Comptabilité, atelier et invités n’ont pas les mêmes droits. Sans séparation
logique, on ne peut pas appliquer de politique par service.

La réponse classique est de découper le switch en plusieurs **VLAN**.

## 2. Qu’est-ce qu’un VLAN

Un **VLAN** (*Virtual Local Area Network*) est un réseau local logique à l’intérieur d’un ou
plusieurs switches. Chaque VLAN est un domaine de diffusion distinct.

```
Switch physique découpé en trois VLAN

┌──────────────────────────────────────────────┐
│ SW1                                          │
│  Fa0/1 ─ Fa0/8    VLAN 10  COMPTA             │
│  Fa0/9 ─ Fa0/16   VLAN 20  TECH               │
│  Fa0/17 ─ Fa0/24  VLAN 30  INVITES            │
└──────────────────────────────────────────────┘
```

Trois conséquences immédiates :

- une diffusion du VLAN 10 ne sort que sur les ports du VLAN 10 ;
- un port appartient à un VLAN d’accès à la fois (sauf trunk, vu plus loin) ;
- deux VLAN différents sont deux réseaux IP différents : sans routeur, ils ne communiquent pas.

Le VLAN est **logique**. Il ne dépend pas de l’emplacement physique : deux postes sur deux
étages différents peuvent être dans le même VLAN, et deux postes voisins sur le même switch
peuvent être dans deux VLAN différents.

## 3. Identifiants et plages

Un identifiant de VLAN tient sur 12 bits, d’où une plage de 1 à 4094.

```
VLAN 1            VLAN par défaut, présent sur tous les ports au départ
VLAN 2 – 1001     VLAN normaux, usage courant
VLAN 1002 – 1005  réservés historiquement (Token Ring, FDDI), non utilisables
VLAN 1006 – 4094  VLAN étendus, supportés selon les plateformes
```

Deux règles d’usage :

- **Ne pas utiliser le VLAN 1** pour le trafic utilisateur. C’est le VLAN par défaut, souvent
  autorisé partout, et une cible évidente.
- Choisir une convention lisible : VLAN 10 = comptabilité, 20 = technique, 30 = invités, 99 =
  gestion. Documenter la convention.

Le nom du VLAN est **local au switch**. Deux switches peuvent nommer différemment le VLAN 10 :
seul l’identifiant circule dans l’étiquette 802.1Q, jamais le nom. Une incohérence de nom est
donc sans effet sur le trafic, mais elle complique le diagnostic. Aligner les noms fait partie
d’une configuration propre.

## 4. Créer un VLAN

Sur un switch Cisco :

```
SW1> enable
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name COMPTA
SW1(config-vlan)# exit
SW1(config)# vlan 20
SW1(config-vlan)# name TECH
SW1(config-vlan)# exit
SW1(config)# vlan 30
SW1(config-vlan)# name INVITES
SW1(config-vlan)# exit
```

Créer le VLAN ne suffit pas : aucun port n’y est rattaché. Vérifier :

```
SW1# show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/1, Fa0/2, Fa0/3, Fa0/4
                                                Fa0/5, Fa0/6, Fa0/7, Fa0/8
10   COMPTA                           active
20   TECH                             active
30   INVITES                          active
```

Les VLAN existent, mais sont vides. Les ports restent dans le VLAN 1.

## 5. Affecter un port d’accès

Un **port d’accès** appartient à un seul VLAN. Il reçoit et émet des trames **sans étiquette** :
le poste ne sait pas qu’il est dans un VLAN.

```
SW1(config)# interface range FastEthernet0/1-8
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# exit
SW1(config)# interface range FastEthernet0/9-16
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 20
SW1(config-if-range)# exit
```

```
switchport mode access        impose le mode accès
switchport access vlan 10     rattache le port au VLAN 10
```

`interface range` accepte `Fa0/1-8`, `Fa0/1-4,Fa0/7`, `Gi0/1-2`. Cela évite de répéter la
configuration huit fois.

Vérifier un port précis :

```
SW1# show interfaces FastEthernet0/3 switchport
Name: Fa0/3
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (COMPTA)
Trunking Native Mode VLAN: 1 (default)
```

`Access Mode VLAN: 10` confirme le rattachement.

## 6. Adressage : un sous-réseau par VLAN

Un VLAN est un domaine de diffusion. Il doit donc correspondre à un **sous-réseau IP** distinct.

```
VLAN 10  COMPTA    192.168.10.0/24    passerelle 192.168.10.1
VLAN 20  TECH      192.168.20.0/24    passerelle 192.168.20.1
VLAN 30  INVITES   192.168.30.0/24    passerelle 192.168.30.1
```

Un poste du VLAN 10 reçoit `192.168.10.10/24` et la passerelle `192.168.10.1`. Un poste du
VLAN 20 reçoit `192.168.20.10/24`. Les deux ne se pingent pas directement : il faut un routeur
ou un switch multicouche.

Erreur classique : mettre tous les postes dans `192.168.1.0/24` alors qu’ils sont dans des VLAN
différents. Le plan d’adressage contredit alors la segmentation : le routage ne sait plus quel
réseau correspond à quel VLAN.

## 7. Pourquoi deux VLAN ne communiquent pas

Une trame du VLAN 10 ne peut pas sortir sur un port du VLAN 20. Le switch ne la transmet pas,
même si les deux ports sont sur le même équipement.

```
PC-A (VLAN 10) ── ping ──► PC-B (VLAN 20)

1. PC-A compare l’adresse : réseau différent → passerelle
2. PC-A envoie la trame à la MAC de sa passerelle
3. Le switch reçoit la trame sur un port VLAN 10
4. La passerelle est un routeur : il faut un lien trunk ou une SVI
5. Sans passerelle, la trame n’a aucune destination possible
```

Deux solutions :

- **Router-on-a-stick** : un routeur relié par un trunk, avec une sous-interface par VLAN.
- **Switch multicouche** : une SVI par VLAN et `ip routing` activé.

Les deux sont détaillés dans la leçon sur le trunking.

## 8. VLAN voix

Un téléphone IP a besoin de deux flux : la voix, prioritaire, et les données du PC connecté
derrière lui. On configure le port en **voice VLAN** :

```
SW1(config)# interface FastEthernet0/5
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 20
SW1(config-if)# switchport voice vlan 40
```

Le téléphone marque ses trames voix avec le VLAN 40 ; le PC derrière reste dans le VLAN 20. Le
switch traite les deux. La qualité de service (QoS) s’appuie ensuite sur les bits de priorité
802.1p de l’étiquette.

## 9. Vérifier et diagnostiquer

```
show vlan brief                  VLAN et ports rattachés
show vlan id 10                  détail d’un VLAN
show interfaces switchport       mode et VLAN d’un port
show interfaces status           état des ports
```

Symptôme : deux postes du même VLAN ne se pingent pas.

```
1. Sont-ils dans le même VLAN ?        show vlan brief
2. Sont-ils dans le même sous-réseau ? ipconfig / show ip interface
3. Le port est-il up/up ?              show interfaces status
4. Le lien entre switches est-il un trunk ?  show interfaces trunk
```

Si les deux postes sont sur deux switches différents et que le lien n’est pas un trunk, chaque
switch garde son VLAN local : les trames ne traversent pas. C’est le cas le plus fréquent après
un ajout de switch.

## 10. Exemple chiffré : plan de VLAN

Une PME a 120 postes, 20 téléphones IP et un besoin d’isoler les invités.

```
VLAN 10  COMPTA     45 postes   192.168.10.0/26   62 hôtes
VLAN 20  TECH       50 postes   192.168.20.0/26   62 hôtes
VLAN 30  DIRECTION  15 postes   192.168.30.0/27   30 hôtes
VLAN 40  VOIX       20 téléphones 192.168.40.0/27 30 hôtes
VLAN 50  INVITES    10 postes   192.168.50.0/28   14 hôtes
VLAN 99  GESTION    6 équipements 192.168.99.0/29  6 hôtes
```

Chaque VLAN a son sous-réseau, sa passerelle et sa politique. Les invités ne joignent que
Internet ; la gestion n’est accessible qu’aux administrateurs.

Un `/26` donne 62 hôtes, suffisant pour 45 et 50 postes. Un `/27` donne 30 hôtes, suffisant pour
15 postes et 20 téléphones. Le calcul du masque fait partie du plan, pas de la configuration
improvisée.

## 11. Erreurs fréquentes

1. **« Un VLAN supprime les diffusions. »** Non : il les **contient** dans le VLAN. Une diffusion
   existe toujours, mais elle ne sort pas du VLAN.
2. **« Deux ports du même switch sont toujours dans le même réseau. »** Faux depuis les VLAN.
   Deux ports voisins peuvent être dans deux réseaux IP différents.
3. **« Créer le VLAN suffit. »** Non : il faut rattacher les ports. Un VLAN vide ne transporte
   rien.
4. **« Le VLAN 1 est un bon choix par défaut. »** Non : c’est le VLAN par défaut, souvent autorisé
   sur tous les trunks. On l’évite pour le trafic utilisateur.
5. **« Deux VLAN peuvent se parler sans routeur. »** Non. Le switch de couche 2 ne route pas
   entre VLAN ; il faut une passerelle.

## 12. Résumé

- Un VLAN = un domaine de diffusion logique.
- Un port d’accès appartient à un seul VLAN et émet des trames non étiquetées.
- VLAN 1 par défaut, plage utile 2–1001, étendue 1006–4094.
- `vlan 10` crée, `switchport access vlan 10` rattache.
- Un sous-réseau IP par VLAN, avec une passerelle par VLAN.
- Sans routeur ou SVI, deux VLAN ne communiquent pas.
- Un lien entre switches doit être un trunk pour transporter plusieurs VLAN.
- Vérifier avec `show vlan brief` et `show interfaces switchport`.

## 13. Vérifie ta compréhension

**1.** Un switch a 24 ports. 8 ports dans le VLAN 10, 8 dans le VLAN 20, 8 dans le VLAN 1.
Combien de domaines de diffusion ?

**2.** PC-A `192.168.10.10/24` (VLAN 10) et PC-B `192.168.10.20/24` (VLAN 20) sur le même
switch. Peuvent-ils se ping ?

**3.** Quel est l’effet de `switchport access vlan 99` sur un port qui était dans le VLAN 1 ?

### Réponses

**1.** **Trois** : un par VLAN. Le nombre de ports ne change pas le nombre de domaines de
diffusion.

**2.** Non. Même si les adresses sont dans le même sous-réseau, les trames ne passent pas d’un
VLAN à l’autre. Il faut un routeur ou une SVI, et un plan d’adressage cohérent.

**3.** Le port passe dans le VLAN 99 et quitte le VLAN 1. Les trames du port sont désormais
rattachées au VLAN 99 ; un poste mal adressé perd la connectivité.
