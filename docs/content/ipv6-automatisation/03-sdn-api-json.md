# Réseau programmable : SDN, API REST et JSON

## Objectifs

À la fin de cette leçon, tu sais :

- distinguer plan de données, plan de contrôle et plan de gestion ;
- expliquer ce que change un contrôleur centralisé ;
- situer les API northbound et southbound ;
- décrire une architecture spine-leaf et la différence underlay / overlay ;
- utiliser les verbes HTTP et reconnaître les codes de statut ;
- lire et écrire un objet JSON simple ;
- expliquer le rôle de NETCONF, RESTCONF et YANG ;
- choisir entre interrogation périodique et télémétrie.

## Prérequis

« OSPF en une zone », « Listes de contrôle d’accès (ACL) », « DNS, NTP, Syslog, SNMP et
redondance ». Savoir ce qu’est un équipement configuré en CLI.

---

## 1. Les trois plans

Un équipement réseau fait trois choses distinctes :

```
Plan de données      transfère les paquets (ASIC, tables matérielles)
Plan de contrôle     décide où envoyer : routage, STP, voisinage
Plan de gestion      permet de configurer et superviser : SSH, SNMP, API
```

Sur un routeur classique, le plan de contrôle est **local** : chaque équipement calcule ses routes
avec OSPF, STP ou EIGRP, puis programme sa propre table de forwarding.

```
Routeur classique
  contrôle : OSPF local → RIB → FIB
  données  : FIB → ASIC → interfaces
```

Un routeur ne connaît que sa vue locale. Deux équipements peuvent prendre des décisions
cohérentes, mais personne ne voit l’ensemble.

## 2. SDN : le contrôle centralisé

**SDN** (*Software-Defined Networking*) sépare le plan de contrôle du plan de données et le
centralise sur un **contrôleur**.

```
        Applications (intent, politique)
                  │  API northbound
           ┌──────┴──────┐
           │  Contrôleur │
           └──────┬──────┘
                  │  API southbound
     ┌────────────┼────────────┐
   Switch       Switch       Routeur
```

```
Northbound   API exposée aux applications et aux scripts (REST, JSON)
Southbound   protocole entre contrôleur et équipements (NETCONF, RESTCONF, OpenFlow, CLI)
```

Avantages :

- politique définie une fois, appliquée partout ;
- vue globale de la topologie ;
- déploiement automatisé, moins d’erreurs de saisie ;
- cohérence entre équipements.

Limites :

- dépendance au contrôleur : s’il tombe, la configuration ne peut plus changer ;
- complexité de la migration ;
- compétences nouvelles (API, Git, scripts).

## 3. Underlay et overlay

Dans un centre de données, le réseau physique (**underlay**) assure la connectivité IP. Le réseau
logique (**overlay**) construit des réseaux virtuels par-dessus, indépendants du câblage.

```
Underlay   spine-leaf, routage IP, OSPF ou BGP
Overlay    tunnels VXLAN, segments logiques, politique
```

```
        Spine 1          Spine 2
       /       \        /       \
   Leaf 1     Leaf 2  Leaf 3   Leaf 4
     │          │       │        │
   serveurs   serveurs serveurs serveurs
```

Chaque leaf est relié à tous les spines. Le trafic serveur à serveur passe par un spine, jamais par
un autre leaf. Cette topologie donne un chemin prévisible et une latence constante, contrairement à
un empilement de switches.

**VXLAN** encapsule une trame de couche 2 dans UDP/IP. Il remplace le VLAN (4 096 identifiants) par
un identifiant de 24 bits, soit environ 16 millions de segments.

## 4. Les contrôleurs du marché

```
Cisco Catalyst Center   anciennement DNA Center, campus et filiales
Cisco Meraki Dashboard  cloud, configuration et supervision
Cisco ACI               centre de données, politique par application
VMware NSX              virtualisation réseau
OpenDaylight / ONOS     contrôleurs open source
```

Un contrôleur ne remplace pas les protocoles de routage : il les configure, les supervise et
applique une politique. L’underlay continue de router.

## 5. API REST

Une **API** (*Application Programming Interface*) est un contrat d’accès à un service. **REST**
(*Representational State Transfer*) la définit par des ressources identifiées par des URL et des
verbes HTTP.

```
https://controleur/api/v1/devices
https://controleur/api/v1/devices/42
https://controleur/api/v1/sites/paris/devices
```

Une requête contient :

```
méthode    GET, POST, PUT, PATCH, DELETE
URL        la ressource
en-têtes   Content-Type, Accept, Authorization
corps      les données, souvent du JSON (pas pour GET)
```

REST est **sans état** : chaque requête est indépendante. Le serveur ne mémorise pas la précédente.
Toute l’information nécessaire (jeton, paramètres) doit être dans la requête.

## 6. Verbes HTTP et CRUD

```
Verbe    Action            CRUD      Idempotent
GET      lire              Read      oui
POST     créer             Create    non
PUT      remplacer         Update    oui
PATCH    modifier partiel  Update    non (en pratique souvent oui)
DELETE   supprimer         Delete    oui
```

```
GET    /devices           liste des équipements
GET    /devices/42        un équipement
POST   /devices           crée un équipement
PUT    /devices/42        remplace l’équipement 42
PATCH  /devices/42        modifie quelques champs
DELETE /devices/42        supprime l’équipement
```

**Idempotent** signifie que répéter la requête donne le même résultat. Un POST répété crée deux
objets ; un PUT répété laisse l’objet identique.

REST n’est pas le seul style. **SOAP** utilise XML, un contrat WSDL et un seul verbe POST. Il reste
présent dans certains systèmes d’entreprise, mais il est plus lourd. **GraphQL** permet de demander
exactement les champs voulus en une requête. Pour le réseau, REST reste dominant parce qu’il est
simple à tester avec `curl` et lisible dans les journaux.

Un point distingue souvent les implémentations : la façon de nommer les ressources. Une bonne API
utilise des noms au pluriel (`/devices`), pas des verbes (`/getDevices`). Le verbe est déjà dans la
méthode HTTP.

Une API **idempotente** se rejoue après une coupure réseau sans créer de doublon. C’est un critère
de choix pour l’automatisation : un `PUT` avec un identifiant connu vaut mieux qu’un `POST` qui
génère un nouvel objet à chaque tentative.

## 7. Codes de statut

```
2xx   succès
  200 OK                requête réussie
  201 Created           objet créé
  204 No Content        succès sans corps (DELETE)

3xx   redirection
  301 Moved Permanently

4xx   erreur du client
  400 Bad Request       JSON invalide, champ manquant
  401 Unauthorized      jeton absent ou invalide
  403 Forbidden         jeton valide, droits insuffisants
  404 Not Found         ressource inexistante
  429 Too Many Requests limite de débit atteinte

5xx   erreur du serveur
  500 Internal Server Error
  502 Bad Gateway
  503 Service Unavailable
```

La différence 401 / 403 est utile : 401 signifie « je ne sais pas qui tu es », 403 « je sais qui tu
es, mais tu n’as pas le droit ».

## 8. JSON

**JSON** (*JavaScript Object Notation*) est le format d’échange le plus courant.

```
{
  "hostname": "SW1",
  "ip": "192.168.99.11",
  "up": true,
  "ports": 24,
  "vlans": [10, 20, 30],
  "site": {
    "name": "Paris",
    "code": "PAR"
  },
  "uplink": null
}
```

```
{ }   objet, ensemble de paires clé/valeur
[ ]   tableau, liste ordonnée
" "   chaîne de caractères
true / false / null
nombre sans guillemets
```

Règles strictes :

- les clés sont des chaînes entre guillemets ;
- pas de virgule après le dernier élément ;
- pas de commentaire ;
- UTF-8, pas de BOM.

Un tableau d’objets est la forme typique d’une réponse d’API :

```
{
  "devices": [
    { "hostname": "SW1", "ip": "192.168.99.11" },
    { "hostname": "SW2", "ip": "192.168.99.12" }
  ],
  "count": 2
}
```

## 8 bis. Pagination, filtres et volume

Une API ne renvoie jamais 10 000 objets d’un coup. Elle pagine.

```
GET /devices?limit=100&offset=0
GET /devices?limit=100&offset=100
GET /devices?site=Paris&status=up
```

```
limit / offset   pagination
query string     filtres, tri, champs demandés
```

Un script qui lit seulement la première page croit avoir tout traité. Il faut boucler jusqu’à ce
que la réponse soit vide ou que le compteur total soit atteint.

```
{
  "devices": [ ... ],
  "count": 100,
  "total": 842
}
```

Les API publiques imposent aussi des limites :

```
429 Too Many Requests   trop d’appels
Retry-After             délai à respecter avant de réessayer
```

Un client correct lit `Retry-After` et attend. Un client qui réessaie immédiatement aggrave la
saturation et se fait bloquer plus longtemps.

## 9. Authentification

```
Basic      utilisateur:mot de passe encodé en base64 dans l’en-tête Authorization
Jeton      un POST d’authentification renvoie un token, envoyé ensuite dans un en-tête
Clé API    une clé fixe dans l’URL ou un en-tête
```

Basic n’est pas chiffré : il doit passer en HTTPS. Un jeton a une durée de vie et se renouvelle.

```
Authorization: Basic YWRtaW46TW9uTW90RGVQYXNzZQ==
Authorization: Bearer eyJhbGciOi...
X-Auth-Token: 5f3c2a...
```

Un jeton ne se met jamais dans un dépôt Git. Il se stocke dans une variable d’environnement ou un
coffre de secrets.

## 10. NETCONF, RESTCONF et YANG

```
NETCONF    port 830, sur SSH, XML, opérations get-config / edit-config
RESTCONF   port 443, HTTP, JSON ou XML, ressources REST
YANG       langage de modèle qui décrit les données configurables
```

**YANG** définit la structure : quels champs existent, leur type, leurs contraintes. Un modèle YANG
est la source de vérité du schéma, pour NETCONF comme pour RESTCONF.

```
Avant    CLI : chaque constructeur a sa syntaxe
Après    modèle : un schéma commun, validé
```

C’est ce qui rend possible la configuration multi-constructeurs et la validation avant application.

## 11. Interrogation et télémétrie

```
SNMP polling     le manager interroge toutes les 5 minutes
SNMP trap        l’équipement envoie une alerte ponctuelle
Télémétrie       l’équipement pousse des données en continu, souvent en streaming
```

La télémétrie donne une granularité de secondes au lieu de minutes. Elle coûte moins de CPU que des
interrogations massives et alimente des tableaux de bord temps réel.

## 12. Exemple chiffré : coût d’une interrogation

Un parc de 500 équipements, 40 OID interrogés toutes les 5 minutes.

```
Interrogations par heure = 500 × (60 / 5) = 6 000
OID par heure           = 6 000 × 40 = 240 000
Réponses par seconde    ≈ 240 000 / 3 600 ≈ 67
```

Avec une télémétrie à 10 secondes, le volume monte, mais l’équipement pousse uniquement ce qui
change et le contrôleur agrège. Le choix dépend de la précision nécessaire, pas de la mode.

## 13. Erreurs fréquentes

1. **« SDN supprime les protocoles de routage. »** Non : l’underlay continue de router. Le
   contrôleur automatise la politique.
2. **« GET et POST sont interchangeables. »** Non : GET lit, POST crée. Un POST répété duplique.
3. **« 403 signifie que le jeton est invalide. »** Non : 401 pour un jeton absent ou invalide, 403
   pour des droits insuffisants.
4. **« JSON accepte les commentaires. »** Non : JSON strict n’en accepte pas. Les fichiers de
   configuration qui en contiennent ne sont pas du JSON valide.
5. **« Une API REST garde la session ouverte. »** Non : REST est sans état. Chaque requête porte
   son authentification.

## 14. Résumé

- SDN sépare le plan de contrôle du plan de données ; l’underlay continue de router.
- L’API northbound relie les applications au contrôleur, la southbound le contrôleur aux équipements.
- REST est sans état : chaque requête porte son authentification.
- GET lit, POST crée, PUT remplace, PATCH modifie partiellement, DELETE supprime.
- 2xx succès, 3xx redirection, 4xx erreur du client, 5xx erreur du serveur.
- JSON exige des guillemets doubles, pas de virgule finale, pas de commentaire.
- NETCONF utilise SSH et XML, RESTCONF HTTPS et JSON ou XML, YANG décrit le modèle.
- La télémétrie pousse les données au collecteur, au lieu d’interroger chaque équipement.

## 15. Vérifie ta compréhension

**1.** Quel verbe HTTP utilise-t-on pour modifier un seul champ d’un équipement ?

**2.** Une API renvoie 401 malgré un jeton présent. Que vérifie-t-on d’abord ?

**3.** Quelle est la différence entre underlay et overlay dans un réseau spine-leaf ?

### Réponses

**1.** **PATCH**, pour une modification partielle. PUT remplacerait la ressource entière.

**2.** La validité et l’expiration du jeton, puis son format d’en-tête. 401 signifie que le serveur
ne reconnaît pas l’identité, pas qu’il refuse les droits (ce serait 403).

**3.** L’**underlay** est le réseau physique qui assure la connectivité IP entre leafs et spines.
L’**overlay** est le réseau logique (VXLAN) construit au-dessus, avec ses segments et sa politique.
