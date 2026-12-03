# DNS, NTP, Syslog, SNMP et redondance

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer la résolution DNS et configurer un routeur pour l’utiliser ;
- distinguer les types d’enregistrement A, AAAA, CNAME, MX et PTR ;
- expliquer NTP, les strates et l’intérêt d’une heure synchronisée ;
- configurer Syslog et choisir le bon niveau de gravité ;
- décrire SNMP, ses composants et la différence entre interrogation et trap ;
- configurer HSRP et vérifier quel routeur est actif ;
- comparer HSRP, VRRP et GLBP.

## Prérequis

« DHCP : bail, relais et dépannage », « Listes de contrôle d’accès (ACL) ». Savoir configurer une
interface et une passerelle.

---

## 1. DNS : le rôle

Les humains retiennent des noms, les machines utilisent des adresses IP. **DNS** (*Domain Name
System*) fait la correspondance.

```
www.exemple.fr  ── DNS ──►  93.184.216.34
```

Sans DNS, il faudrait saisir une adresse IP pour chaque service. Un changement d’hébergement
obligerait à modifier tous les postes.

Le client interroge un **résolveur** (souvent la passerelle ou le serveur du fournisseur), qui
répond depuis son cache ou interroge la hiérarchie :

```
1. Le client demande www.exemple.fr à son résolveur configuré
2. Le résolveur interroge un serveur racine
3. La racine renvoie le serveur du domaine .fr
4. Le serveur .fr renvoie celui d’exemple.fr
5. Le serveur d’exemple.fr renvoie l’adresse finale
6. Le résolveur met la réponse en cache pendant la durée du TTL
```

DNS utilise le port **53**, en UDP pour les requêtes courantes et en TCP pour les réponses
volumineuses et les transferts de zone.

## 2. Les types d’enregistrement

```
A       nom → adresse IPv4
AAAA    nom → adresse IPv6
CNAME   alias → autre nom
MX      serveur de messagerie du domaine
PTR     adresse → nom (résolution inverse)
NS      serveur autoritaire du domaine
TXT     texte libre (vérification, SPF, DMARC)
```

Exemple de zone :

```
www       A     93.184.216.34
mail      A     93.184.216.40
web       CNAME www
@         MX 10 mail
```

Le `CNAME` ne peut pas cohabiter avec un `A` sur le même nom. Le `MX` porte une priorité : le plus
petit nombre est essayé d’abord.

## 3. Configurer DNS sur un équipement Cisco

```
R1(config)# ip domain lookup
R1(config)# ip domain name exemple.local
R1(config)# ip name-server 192.168.99.53
R1(config)# ip name-server 8.8.8.8
```

```
ip domain lookup        active la résolution (activée par défaut)
ip domain name          suffixe ajouté aux noms courts
ip name-server          serveurs interrogés, dans l’ordre
```

Tester :

```
R1# ping serveur
Translating "serveur"...domain server (192.168.99.53)
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 192.168.99.20, timeout is 2 seconds:
!!!!!
```

```
R1# show hosts
Default domain is exemple.local
Name servers are 192.168.99.53, 8.8.8.8
```

Une entrée statique évite la dépendance au DNS pour un équipement critique :

```
R1(config)# ip host serveur-admin 192.168.99.10
```

## 4. NTP : une heure commune

Les journaux, les certificats, les tickets d’authentification et les corrélations d’incidents
reposent sur l’heure. Un routeur en retard de trois minutes produit des logs inutilisables.

**NTP** (*Network Time Protocol*) synchronise les horloges sur le port **UDP 123**.

```
Strate 0   horloge de référence (GPS, horloge atomique)
Strate 1   serveur directement relié à la référence
Strate 2   serveur synchronisé sur un strate 1
…
Strate 15  limite ; 16 signifie « non synchronisé »
```

Plus la strate est basse, plus la source est considérée comme fiable. Un serveur de strate 2 qui
perd sa source remonte en strate 3 ou plus haut : il ne devient pas une référence.

Configuration client :

```
R1(config)# ntp server 192.168.99.123
R1(config)# ntp authentication-key 1 md5 MaCleSecrete
R1(config)# ntp trusted-key 1
R1(config)# ntp authenticate
R1(config)# ntp server 192.168.99.123 key 1
```

Configuration d’une référence locale, utile en laboratoire :

```
R1(config)# ntp master 3
```

```
R1# show ntp status
Clock is synchronized, stratum 3, reference is 192.168.99.123
nominal freq is 250.0000 Hz, actual freq is 250.0001 Hz
```

```
R1# show ntp associations
  address         ref clock     st  when  poll reach  delay  offset   disp
*~192.168.99.123  .GPS.          2    35    64   377  1.204   0.512   0.977
```

L’astérisque marque la source retenue, le `~` une source authentifiée. `reach 377` est un
compteur octal de réponses récentes : 377 signifie huit réponses sur huit.

Sans authentification, un serveur NTP pirate peut décaler l’heure et invalider les certificats.
En entreprise, l’authentification NTP n’est pas optionnelle.

## 5. Syslog : centraliser les journaux

Un routeur conserve peu de journaux en mémoire. **Syslog** les envoie vers un serveur central,
port **UDP 514**.

Les messages ont huit niveaux de gravité :

```
0  emergency   système inutilisable
1  alert       action immédiate
2  critical    condition critique
3  error       erreur
4  warning     avertissement
5  notice      normal mais significatif
6  informational  information
7  debug       débogage
```

Moyen mnémotechnique : *Every Awesome Cisco Engineer Will Need Ice cream Daily* (Emergency, Alert,
Critical, Error, Warning, Notice, Info, Debug).

Configurer :

```
R1(config)# logging host 192.168.99.60
R1(config)# logging trap informational
R1(config)# logging buffered 16384
R1(config)# service timestamps log datetime msec localtime
```

```
logging host              destination
logging trap              niveau maximal envoyé au serveur (6 = info et plus grave)
logging buffered          taille du tampon local
service timestamps        horodatage précis, indispensable avec NTP
```

`logging trap informational` envoie les niveaux 0 à 6. Le niveau 7 (debug) est exclu : en
production, il noie le serveur.

```
R1# show logging
Syslog logging: enabled (0 messages dropped, 0 flushes, 0 overruns)
    Console logging: level debugging
    Buffer logging: level debugging, 42 messages logged
    Trap logging: level informational, 8 message lines logged
        Logging to 192.168.99.60, 8 message lines logged
```

## 6. SNMP : superviser

**SNMP** (*Simple Network Management Protocol*) permet à une station de gestion de lire des
compteurs et de recevoir des alertes.

```
Manager (NMS)      la station qui interroge
Agent              le logiciel sur l’équipement supervisé
MIB                la base décrivant les objets disponibles
OID                l’identifiant d’un objet dans la MIB
```

```
UDP 161   requêtes du manager vers l’agent (get, get-next, get-bulk)
UDP 162   traps et informs de l’agent vers le manager
```

```
R1(config)# snmp-server community LectureSeule RO
R1(config)# snmp-server community Ecriture RW
R1(config)# snmp-server host 192.168.99.70 version 2c LectureSeule
R1(config)# snmp-server enable traps
```

```
RO   lecture seule
RW   lecture et écriture
```

En SNMP v1 et v2c, la communauté circule **en clair**. Quiconque la capture peut lire ou modifier
la configuration selon son niveau. SNMP v3 ajoute l’authentification et le chiffrement :

```
R1(config)# snmp-server group ADMIN v3 priv
R1(config)# snmp-server user moniteur ADMIN v3 auth sha MaCleAuth priv aes 128 MaClePriv
```

```
auth   vérifie l’identité
priv   chiffre l’échange
```

```
R1# show snmp
Chassis: 9ABCDEF0
0 SNMP packets input
```

Une communauté par défaut (`public`, `private`) est une porte ouverte : la supprimer ou la
renommer fait partie de la configuration de base.

## 7. HSRP : passerelle redondante

Deux routeurs partagent une adresse IP virtuelle. Les postes utilisent cette adresse comme
passerelle. Si le routeur actif tombe, le second prend le relais.

```
        PC  passerelle 192.168.10.1
                    │
        ┌───────────┴───────────┐
     [R1] 192.168.10.2        [R2] 192.168.10.3
      actif                    veille
     VIP 192.168.10.1
```

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# standby 1 ip 192.168.10.1
R1(config-if)# standby 1 priority 110
R1(config-if)# standby 1 preempt
R1(config-if)# exit
```

```
standby 1 ip        adresse virtuelle du groupe 1
priority 110        plus haut = plus prioritaire (défaut 100)
preempt             reprend la main si sa priorité redevient la meilleure
```

Sur R2, mêmes commandes sans `priority` : il reste à 100, donc veille.

```
R1# show standby brief
                     P indicates configured to preempt.
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0       1    110 P Active  local           192.168.10.3    192.168.10.1
```

```
Active    routeur qui répond à la VIP
Standby   routeur prêt à prendre le relais
```

HSRP utilise une **MAC virtuelle** `0000.0c07.acXX`, où `XX` est le numéro de groupe en
hexadécimal. Pour le groupe 1 : `0000.0c07.ac01`. Les postes n’ont pas besoin de changer leur
cache ARP quand le routeur actif change.

L’élection n’est pas préemptive par défaut : un routeur plus prioritaire qui revient ne reprend pas
la main sans `preempt`. C’est un piège classique après une maintenance.

## 8. VRRP et GLBP

**VRRP** est le standard ouvert équivalent (RFC 5798). Il utilise les termes *master* et *backup*,
une MAC virtuelle `0000.5e00.01XX`, et le préempt est actif par défaut.

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# vrrp 1 ip 192.168.10.1
R1(config-if)# vrrp 1 priority 110
R1(config-if)# vrrp 1 preempt
```

**GLBP** (*Gateway Load Balancing Protocol*) répartit la charge entre plusieurs routeurs actifs :
le **AVG** distribue des MAC virtuelles différentes aux postes, et les **AVF** répondent chacun
pour une partie du trafic. C’est une solution Cisco, utile quand la bande passante de la passerelle
devient le facteur limitant.

```
HSRP   Cisco, actif/veille, 0000.0c07.acXX
VRRP   standard, master/backup, 0000.5e00.01XX
GLBP   Cisco, répartition de charge, plusieurs MAC virtuelles
```

## 9. FHRP et STP : le piège du lien bloqué

Un routeur de secours relié par un lien que STP bloque ne peut pas prendre le relais. Vérifier
que la topologie de commutation laisse un chemin actif vers les deux routeurs.

```
PC ── SW1 ── SW2
      │       │
     R1      R2
```

Si STP bloque le lien SW1–SW2, R2 reste joignable depuis son propre switch mais pas depuis l’autre.
La redondance de passerelle ne compense pas une topologie de couche 2 mal dimensionnée.

## 10. Exemple chiffré : dérive d’horloge

Une horloge dérive de 5 secondes par jour. Sans synchronisation :

```
Dérive par jour      5 s
Dérive par mois      150 s = 2 min 30
Dérive par an        1 825 s ≈ 30 min
```

Un certificat vérifié à 30 minutes près échoue. Un journal horodaté à 30 minutes près ne permet
plus de corréler un incident entre deux équipements. NTP n’est pas un confort : c’est une brique de
sécurité et de diagnostic.

## 11. Erreurs fréquentes

1. **« Le DNS est optionnel sur un équipement réseau. »** Non : sans résolveur, `ping nom` échoue
   et certaines fonctions (mise à jour, téléchargement) ne démarrent pas.
2. **« NTP se configure sur un seul équipement. »** Non : tous les équipements doivent pointer vers
   une source commune, sinon les journaux ne se corrèlent pas.
3. **« Syslog level 7 est le plus grave. »** Non : 0 est le plus grave, 7 le plus verbeux.
4. **« SNMP v2c est sécurisé si la communauté est longue. »** Non : elle circule en clair. Seul v3
   apporte authentification et chiffrement.
5. **« HSRP bascule automatiquement au routeur le plus prioritaire. »** Non : sans `preempt`, le
   routeur actif garde la main même après le retour d’un routeur mieux classé.

## 12. Résumé

- DNS traduit les noms en adresses, port 53 ; `ip name-server` et `ip domain lookup`.
- A, AAAA, CNAME, MX, PTR, NS, TXT.
- NTP synchronise les horloges, UDP 123, strates 0 à 15.
- Syslog centralise les journaux, UDP 514, gravité 0 (urgent) à 7 (debug).
- SNMP interroge (161) et reçoit des traps (162) ; v3 chiffre, v1/v2c non.
- HSRP : VIP partagée, priorité la plus haute, MAC `0000.0c07.acXX`, `preempt` nécessaire.
- VRRP est le standard ; GLBP répartit la charge.
- FHRP ne remplace pas une topologie de couche 2 correcte.

## 13. Vérifie ta compréhension

**1.** Un routeur affiche `Clock is unsynchronized, stratum 16`. Que signifie cette strate ?

**2.** Quel niveau Syslog faut-il configurer pour recevoir les erreurs mais pas les messages
d’information ?

**3.** R1 a une priorité HSRP de 120 et R2 de 100. R1 redémarre. Reprend-il la main sans
`preempt` ?

### Réponses

**1.** La strate 16 signifie **non synchronisé**. Le routeur n’a pas de source valide et son heure
n’est pas fiable.

**2.** Le niveau **3 (error)** : `logging trap 3` envoie les niveaux 0 à 3, donc les erreurs et
tout ce qui est plus grave, sans les informations.

**3.** Non. Sans `preempt`, R2 reste actif après le redémarrage de R1. Il faut `standby 1 preempt`
sur R1 pour qu’il reprenne la main.
