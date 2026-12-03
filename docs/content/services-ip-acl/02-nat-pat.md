# NAT et PAT

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer pourquoi NAT existe et ce qu’il change dans le paquet ;
- distinguer inside local, inside global, outside local et outside global ;
- configurer un NAT statique pour un serveur joignable depuis Internet ;
- configurer un NAT dynamique avec un pool d’adresses publiques ;
- configurer le PAT avec surcharge sur une seule adresse ;
- publier un service interne avec une redirection de port ;
- vérifier les traductions et diagnostiquer un NAT qui ne se déclenche pas ;
- nommer les limites de NAT et les protocoles qu’il casse.

## Prérequis

« Routes statiques et route par défaut », « La table de routage et la décision de routage ».
Savoir écrire une route par défaut et une ACL simple.

---

## 1. Le besoin

Les adresses IPv4 publiques sont épuisées. Un réseau interne de 500 postes n’a pas 500 adresses
publiques : il utilise des adresses privées (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) et
une seule adresse publique sur le routeur de bordure.

**NAT** (*Network Address Translation*) réécrit les adresses dans l’en-tête IP au passage du
routeur. **PAT** (*Port Address Translation*), aussi appelé NAT overload, ajoute la réécriture du
port source pour partager une seule adresse entre des milliers de sessions.

```
Avant NAT                       Après NAT
src 192.168.10.10:51532   ──►   src 203.0.113.5:40001
dst 93.184.216.34:443           dst 93.184.216.34:443
```

Le destinataire voit `203.0.113.5`. Il ignore l’adresse privée et le poste d’origine.

## 2. Les quatre termes

Cisco nomme quatre adresses. Les confondre est la première source d’erreur.

```
Inside local    adresse du poste telle qu’elle est configurée dans le réseau interne
Inside global   adresse publique qui représente ce poste à l’extérieur
Outside global  adresse réelle d’un hôte externe
Outside local   adresse de cet hôte vue depuis l’intérieur (souvent identique)
```

```
[PC 192.168.10.10] ── [R1 NAT 203.0.113.5] ── [serveur 93.184.216.34]

PC              inside local    192.168.10.10
R1 côté public  inside global   203.0.113.5
Serveur         outside global  93.184.216.34
Serveur vu      outside local   93.184.216.34
```

Dans la majorité des cas, `outside local` = `outside global`. La distinction sert aux scénarios
où l’on traduit aussi les adresses externes, rares en entreprise.

## 3. NAT statique

Un serveur doit être joignable depuis Internet à une adresse fixe. Le NAT statique associe une
adresse privée à une adresse publique, en permanence.

```
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ip nat inside
R1(config-if)# exit
R1(config)# interface GigabitEthernet0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip nat inside source static 192.168.10.10 203.0.113.5
```

```
ip nat inside     marque l’interface côté réseau privé
ip nat outside    marque l’interface côté Internet
static            traduction permanente, dans les deux sens
```

La traduction est bidirectionnelle : un paquet entrant vers `203.0.113.5` est traduit vers
`192.168.10.10`. Le serveur reste joignable.

Sans les deux marqueurs `inside` et `outside`, aucune traduction ne se produit. C’est l’oubli le
plus fréquent : la commande `ip nat` existe, mais le routeur ne sait pas sur quelles interfaces
appliquer.

## 4. NAT dynamique avec pool

Plusieurs postes sortent par un groupe d’adresses publiques. Une ACL définit le trafic à traduire.

```
R1(config)# ip nat pool PUBLIC 203.0.113.10 203.0.113.20 netmask 255.255.255.248
R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255
R1(config)# ip nat inside source list 1 pool PUBLIC
```

```
pool PUBLIC                  plage d’adresses publiques
access-list 1 permit ...     trafic « intéressant » : ce qui doit être traduit
ip nat inside source list    associe l’ACL au pool
```

Une adresse du pool est occupée par un poste tant que sa session dure, puis libérée. Avec
11 adresses publiques et 120 postes, seuls 11 postes peuvent sortir en même temps : le NAT
dynamique **ne partage pas** une adresse entre plusieurs sessions.

C’est pourquoi le PAT est la norme en entreprise.

## 5. PAT : une adresse pour tous

Le PAT utilise le numéro de port source pour distinguer les sessions. Une seule adresse publique
suffit.

```
R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255
R1(config)# ip nat inside source list 1 interface GigabitEthernet0/1 overload
```

```
interface GigabitEthernet0/1   adresse publique utilisée
overload                       partage par les ports (PAT)
```

Table de traduction :

```
Pro Inside global      Inside local       Outside local      Outside global
tcp 203.0.113.5:40001  192.168.10.10:51532 93.184.216.34:443 93.184.216.34:443
tcp 203.0.113.5:40002  192.168.10.11:49812 93.184.216.34:443 93.184.216.34:443
tcp 203.0.113.5:40003  192.168.10.10:51540 93.184.216.34:443 93.184.216.34:443
```

Deux postes, et même le même poste sur deux sessions, partagent `203.0.113.5`. Le port source
différencie les flux au retour. C’est le couple **adresse + port** qui identifie une session.

Un pool peut aussi être surchargé :

```
ip nat inside source list 1 pool PUBLIC overload
```

## 6. Redirection de port

Un serveur web interne doit être joignable sur le port 80 de l’adresse publique, alors que le
serveur écoute sur 8080. Le PAT statique fait la correspondance :

```
R1(config)# ip nat inside source static tcp 192.168.10.20 8080 203.0.113.5 80
```

```
dedans   192.168.10.20:8080
dehors   203.0.113.5:80
```

Un client Internet appelle `203.0.113.5:80`, le routeur transmet à `192.168.10.20:8080`. C’est le
**port forwarding**, indispensable pour héberger un service derrière un NAT.

Pour SSH :

```
ip nat inside source static tcp 192.168.10.21 22 203.0.113.6 2222
```

Le port externe peut différer du port interne. C’est utile pour masquer un service ou éviter un
conflit sur l’adresse publique.

## 7. Vérifier

```
R1# show ip nat translations
Pro Inside global      Inside local       Outside local      Outside global
tcp 203.0.113.5:40001  192.168.10.10:51532 93.184.216.34:443 93.184.216.34:443
icmp 203.0.113.5:1     192.168.10.11:1    8.8.8.8:1          8.8.8.8:1
```

La colonne `Pro` indique le protocole. Pour ICMP, le champ « port » est l’identifiant de la
requête, pas un port TCP.

```
R1# show ip nat statistics
Total active translations: 2 (1 static, 1 dynamic; 1 extended)
Outside interfaces:
  GigabitEthernet0/1
Inside interfaces:
  GigabitEthernet0/0
Hits: 148  Misses: 3
```

```
Hits      paquets qui ont trouvé une traduction existante
Misses    paquets qui ont dû créer une traduction
```

```
R1# clear ip nat translation *
```

Cette commande vide la table. Elle coupe les sessions en cours : à utiliser en dépannage, pas en
production sans prévenir.

## 8. Diagnostiquer un NAT qui ne se déclenche pas

```
1. Les interfaces sont-elles marquées inside / outside ?
   show ip nat statistics
2. L’ACL autorise-t-elle le trafic ?
   show access-lists
3. Le routeur a-t-il une route vers Internet ?
   show ip route 0.0.0.0
4. Le paquet arrive-t-il sur la bonne interface ?
   show ip interface brief
5. Une traduction existe-t-elle ?
   show ip nat translations
```

Symptôme classique : `show ip nat translations` est vide et `Misses` augmente. Le trafic arrive
mais aucune règle ne correspond : ACL trop restrictive, interface non marquée, ou adresse source
hors du réseau déclaré.

Autre symptôme : la traduction existe, mais le retour n’arrive pas. Vérifier la route de retour et
le filtrage côté fournisseur. NAT ne corrige pas une route manquante.

Un troisième cas : la traduction se crée pour un poste mais pas pour son voisin. L’ACL utilise
probablement une wildcard trop étroite, par exemple `host 192.168.10.10` au lieu de
`192.168.10.0 0.0.0.255`. Relire la wildcard avant de suspecter le fournisseur.

## 9. Les limites de NAT

NAT casse le modèle de bout en bout. Un hôte externe ne peut pas initier une connexion vers un
poste interne sans redirection explicite.

```
Protocoles sensibles
IPsec ESP              NAT modifie l’en-tête ; NAT-T encapsule en UDP 4500
FTP actif              l’adresse IP est dans le payload ; nécessite un ALG
SIP / H.323            adresses dans les messages de signalisation
Certains jeux en ligne un pair doit être joignable directement
```

Conséquences pratiques :

- un serveur interne doit être publié par NAT statique ou redirection ;
- la journalisation doit conserver la correspondance adresse/port, sinon une trace ne remonte plus
  à un poste ;
- deux réseaux privés qui se chevauchent (`192.168.1.0/24` des deux côtés d’un VPN) ne peuvent pas
  être reliés sans traduction ;
- NAT n’est pas un pare-feu : il masque, il ne filtre pas. Une ACL reste nécessaire.

## 10. Exemple chiffré : combien de sessions

Une entreprise a 300 postes et une seule adresse publique. Chaque poste ouvre en moyenne
40 sessions simultanées.

```
Sessions totales = 300 × 40 = 12 000
Ports disponibles par adresse ≈ 64 000 (hors ports réservés)
Marge = 64 000 − 12 000 = 52 000
```

Une adresse suffit largement. Le facteur limitant n’est pas le nombre de postes mais le nombre de
sessions simultanées : un navigateur moderne ouvre facilement 6 à 10 connexions par onglet.

Avec 5 000 postes et 100 sessions chacun, on atteint 500 000 sessions : deux adresses publiques
deviennent nécessaires. Le calcul se fait avant la saturation, pas après les erreurs `NAT pool
exhausted`.

## 11. Erreurs fréquentes

1. **« NAT et PAT sont la même chose. »** Le NAT traduit l’adresse ; le PAT traduit aussi le port
   pour partager une adresse. Le PAT est une forme de NAT.
2. **« `overload` est optionnel. »** Sans lui, une adresse du pool est réservée par poste : le pool
   s’épuise vite. Sur une interface unique, `overload` est indispensable.
3. **« NAT protège le réseau. »** Non : il masque les adresses, mais ne filtre aucun flux. Une ACL
   ou un pare-feu reste obligatoire.
4. **« Une traduction statique suffit pour tout publier. »** Chaque service a besoin de sa règle,
   avec le bon protocole et le bon port.
5. **« NAT fonctionne sans route par défaut. »** Non : le routeur doit savoir où envoyer le trafic
   traduit. Sans route vers Internet, la traduction se crée mais le paquet est jeté.

## 12. Résumé

- NAT réécrit les adresses IP ; PAT ajoute la réécriture des ports.
- Inside local = adresse privée, inside global = adresse publique.
- `ip nat inside` et `ip nat outside` sont obligatoires sur les interfaces.
- NAT statique pour un serveur, pool pour un groupe, `overload` pour partager.
- `ip nat inside source static tcp ...` publie un service (port forwarding).
- `show ip nat translations` et `show ip nat statistics` prouvent le fonctionnement.
- NAT casse IPsec, FTP actif et les protocoles qui transportent des adresses.
- NAT masque, il ne filtre pas.

## 13. Vérifie ta compréhension

**1.** Deux postes `192.168.10.10` et `192.168.10.11` sortent par `203.0.113.5` en PAT. Comment le
routeur distingue-t-il leurs réponses ?

**2.** Un serveur web interne écoute sur le port 8080. Quelle commande le publie sur le port 80 de
`203.0.113.5` ?

**3.** `show ip nat translations` est vide alors que les postes naviguent. Quelle est la première
chose à vérifier ?

### Réponses

**1.** Par le **port source traduit**. Le routeur attribue un port différent à chaque session
(`40001`, `40002`…) et utilise le couple adresse + port pour renvoyer chaque réponse au bon poste.

**2.** `ip nat inside source static tcp 192.168.10.20 8080 203.0.113.5 80`.

**3.** Que les interfaces sont bien marquées `ip nat inside` et `ip nat outside`, puis que l’ACL
autorise le réseau source. Sans marquage, aucune traduction n’est créée.
