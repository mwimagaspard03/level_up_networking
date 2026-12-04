# Cloud computing et connectivité

## Objectifs

À la fin de cette leçon, tu sais :

- distinguer IaaS, PaaS et SaaS ;
- expliquer les modèles de déploiement public, privé, hybride et communautaire ;
- décrire la responsabilité partagée et ses conséquences ;
- comparer les options de connexion au cloud ;
- expliquer le rôle d’une région et d’une zone de disponibilité ;
- reconnaître les pièges de l’égress et du dimensionnement ;
- expliquer ce qu’un VPC ne protège pas ;
- vérifier la connectivité d’un service cloud.

## Prérequis

« Technologies WAN : de la ligne dédiée au broadband », « NAT et PAT », « VLAN et segmentation
logique ».

---

## 1. Ce que le cloud change

Le cloud ne supprime pas le réseau. Il déplace des équipements chez un fournisseur et transforme
l’achat de matériel en abonnement à un service.

```
Avant    serveur acheté, installé, alimenté, refroidi, renouvelé
Après    ressource allouée par API, facturée à l’usage
```

```
Ce qui reste identique
  adressage, routage, ACL, DNS, certificats, supervision
  sécurité, sauvegardes, plan de reprise

Ce qui change
  provisionnement par API au lieu d’un bon de commande
  élasticité : plus ou moins de ressources en minutes
  facturation à la consommation
  responsabilité partagée avec le fournisseur
```

## 2. IaaS, PaaS, SaaS

```
IaaS   Infrastructure as a Service
       VM, réseau, stockage, pare-feu
       le client gère l’OS et tout ce qui est au-dessus

PaaS   Platform as a Service
       plateforme d’exécution, base de données managée
       le client gère l’application et les données

SaaS   Software as a Service
       application complète (messagerie, CRM)
       le client gère les utilisateurs et les données
```

```
Contrôle du client
IaaS  ████████████░░░░  OS, middleware, application, données
PaaS  ██████░░░░░░░░░░  application, données, configuration
SaaS  ██░░░░░░░░░░░░░░  utilisateurs, accès, données
```

Une base de données managée (PaaS) ne dispense pas de choisir un réseau privé, des règles d’accès et
des sauvegardes. Le fournisseur gère le moteur, pas la pertinence du schéma ni la fuite de données.

## 3. Modèles de déploiement

```
Public        ressources chez le fournisseur, partagées logiquement
Privé         ressources dédiées, sur site ou chez un hébergeur
Hybride       combinaison, avec interconnexion entre les deux
Communautaire plusieurs organisations avec des besoins communs
```

```
Public      coût variable, élasticité, pas de capacité à provisionner
Privé       contrôle, conformité, coût fixe, capacité limitée
Hybride     données sensibles sur site, pics dans le public
```

Un modèle hybride impose de traiter l’interconnexion comme un lien WAN : latence, chiffrement,
redondance, surveillance. Ce n’est pas « le cloud en plus » : c’est un réseau de plus à exploiter.

## 4. Responsabilité partagée

```
Fournisseur responsable
  installations physiques
  hyperviseur
  réseau de cœur
  disponibilité des services managés

Client responsable
  comptes et identités
  configuration réseau (VPC, ACL, pare-feu)
  chiffrement et classification des données
  correctifs de l’OS sur IaaS
  sauvegardes et restauration
```

Un bucket de stockage public n’est pas une faille du fournisseur : c’est une erreur de configuration
côté client. La frontière de responsabilité se lit dans le contrat, pas dans l’intuition.

## 5. Régions et zones

```
Région          zone géographique, plusieurs datacenters
Zone de disponibilité   un ou plusieurs datacenters isolés dans une région
```

```
Multi-AZ     réplique dans une autre zone de la même région
Multi-région réplique dans une autre région, pour la reprise
```

```
Latence intra-région   quelques millisecondes
Latence inter-région   dizaines de millisecondes
```

Répartir sur plusieurs zones protège d’une panne de datacenter, pas d’une erreur de configuration
répliquée. Une suppression accidentelle se propage aussi vite qu’une réplication.

Le choix de la région est aussi un choix juridique et réseau. Les données personnelles peuvent être
soumises à une obligation de résidence ; la latence vers les utilisateurs dépend de la distance. Une
région lointaine coûte moins cher au stockage mais ajoute des dizaines de millisecondes à chaque
requête. Pour une application interactive, la région se choisit près des utilisateurs, pas près du
datacenter le moins cher.

## 6. Connexion au cloud

```
Internet public        simple, variable, à chiffrer
VPN IPsec sur Internet chiffré, économique, latence variable
Ligne dédiée (Direct Connect, ExpressRoute, Interconnect)  débit garanti, latence stable
```

```
Avantages ligne dédiée
  débit et latence prévisibles
  trafic hors Internet public
  SLA contractuel

Limites
  coût, délai de provisionnement
  pas de chiffrement natif : IPsec reste recommandé
  point de défaillance si un seul lien
```

Une ligne dédiée sans redondance est un point unique de panne. Les architectures sérieuses prévoient
deux liens, éventuellement chez deux opérateurs différents.

« Privé » décrit le chemin, pas la confidentialité : le trafic traverse des équipements
d’opérateur. Une exigence de chiffrement de bout en bout impose IPsec ou TLS par-dessus la ligne
dédiée. Vérifier aussi le SLA : un débit garanti ne couvre pas toujours la latence ni le taux de
perte, et les deux comptent pour la voix.

## 7. Adressage et VPC

Un **VPC** (*Virtual Private Cloud*) est un réseau virtuel isolé chez le fournisseur.

```
VPC          plage d’adresses privées, sous-réseaux, tables de routage
Sous-réseau  découpage du VPC, souvent par zone
Passerelle   sortie Internet, NAT, VPN
Groupe de sécurité  pare-feu à état, par ressource
Liste de contrôle d’accès  filtrage sans état, par sous-réseau
```

```
Plan d’adressage
  ne pas réutiliser une plage déjà utilisée sur site
  prévoir la croissance et l’interconnexion
  éviter les chevauchements avec les partenaires
```

Deux réseaux qui se chevauchent ne se routent pas. Un VPC en `10.0.0.0/16` qui recouvre le LAN du
siège empêche toute interconnexion. Le plan d’adressage se décide avant la première VM.

## 7 bis. Sortie Internet dans le cloud

Un sous-réseau public ne devient pas public tout seul. Il faut une passerelle, une table de routage
et des règles.

```
Passerelle Internet   sortie et entrée pour les ressources publiques
NAT gateway           sortie des ressources privées, sans entrée
Table de routage      indique où envoyer 0.0.0.0/0
Adresse publique      associée à une ressource précise
```

```
Sous-réseau privé   pas de route Internet, sortie via NAT
Sous-réseau public  route vers la passerelle Internet, ressources exposées
```

Un sous-réseau « public » sans règle de sécurité restrictive expose tout ce qui s’y trouve. La
bonne pratique est de garder les serveurs en privé, derrière un répartiteur de charge ou un point
d’entrée unique. Chaque service exposé doit être justifié et surveillé.

```
Flux typique
  utilisateur → DNS → répartiteur public → serveurs privés
  serveurs privés → NAT → Internet pour les mises à jour
```

## 8. Ce qu’un VPC ne protège pas

```
Ne protège pas de
  une clé d’API volée
  un compte trop privilégié
  une application vulnérable
  une erreur de configuration
  un utilisateur qui copie des données
```

```
Protège de
  l’accès réseau non autorisé, si les règles sont correctes
  l’isolation entre environnements, si les comptes sont séparés
```

La sécurité cloud est surtout une affaire d’identité et de configuration. Un VPC parfait avec un
compte administrateur partagé reste une passoire.

## 8 bis. Identité et moindre privilège

En cloud, l’identité est le périmètre de sécurité réel.

```
Compte racine      usage exceptionnel, MFA obligatoire, jamais pour l’exploitation
Compte de service  dédié à une application, droits minimaux
Rôle               ensemble de permissions attaché à une ressource
Fédération         authentification via l’annuaire de l’entreprise (SAML, OIDC)
```

```
Mauvaises pratiques
  un compte partagé pour toute l’équipe
  des clés d’API dans le code source
  un rôle administrateur attaché à une VM
  des identifiants qui ne sont jamais révoqués
```

```
Bonnes pratiques
  MFA sur tous les comptes humains
  clés temporaires plutôt que permanentes
  séparation des environnements par compte
  journalisation des appels API
  revue régulière des permissions
```

Une clé volée avec un rôle de lecture peut déjà cartographier tout le réseau. Une clé avec un rôle
d’écriture peut supprimer des ressources. Le principe du moindre privilège n’est pas une formalité :
il limite la portée d’un incident.

## 9. Coût et égress

```
Entrée de données    souvent gratuite
Sortie de données    facturée (egress)
Trafic entre zones   facturé
Trafic entre régions facturé
```

```
1 To sortant par mois à 0,09 €/Go ≈ 92 €
10 To sortant par mois ≈ 900 €
```

Le coût réseau d’une architecture se calcule avant le déploiement. Une application qui rapatrie
chaque nuit 5 To de sauvegardes depuis le cloud paie surtout de l’**egress**, pas du stockage.

```
Réduire l’egress
  compresser avant transfert
  garder les traitements près des données
  utiliser un cache ou un CDN
  éviter les allers-retours inutiles entre régions
```

Un appel d’API qui renvoie 1 Mo de JSON toutes les secondes coûte plus cher en egress qu’une base de
données correctement indexée. Le coût réseau se mesure par flux, pas par application : un seul
composant bavard peut dominer la facture.

## 10. Exemple chiffré : VPN ou ligne dédiée

Un site doit échanger 200 Mb/s en continu avec le cloud.

```
VPN IPsec sur 1 Gb/s Internet
  coût faible
  latence variable, débit dépendant du fournisseur
  chiffrement natif

Ligne dédiée 200 Mb/s
  coût mensuel élevé
  latence stable, débit garanti
  chiffrement IPsec à ajouter
```

Pour 200 Mb/s constants, la ligne dédiée se justifie. Pour 20 Mb/s avec des pics, le VPN coûte moins
cher et suffit. Le critère est la constance du besoin, pas la mode.

## 11. Erreurs fréquentes

1. **« Le cloud est quelqu’un d’autre. »** Non : le client reste responsable des identités, des
   données et de la configuration réseau.
2. **« Un VPC est un pare-feu. »** Non : c’est une isolation réseau. Le filtrage dépend des groupes
   de sécurité et des ACL.
3. **« Le cloud est moins cher par définition. »** Non : l’egress, les ressources toujours actives
   et la mauvaise dimensionnement peuvent coûter plus cher qu’un site.
4. **« Une ligne dédiée est chiffrée. »** Non : elle est privée, pas chiffrée. IPsec reste nécessaire
   pour les données sensibles.
5. **« Multi-AZ protège de tout. »** Non : cela protège d’une panne de zone, pas d’une erreur de
   configuration ou d’une suppression accidentelle.

## 12. Résumé

- IaaS, PaaS, SaaS : le client garde la responsabilité de l’identité, des données et du réseau.
- Public, privé, hybride : l’hybride ajoute un lien WAN à exploiter.
- Responsabilité partagée : le contrat définit la frontière.
- Régions et zones : multi-AZ contre la panne, multi-région pour la reprise.
- Connexion : Internet, VPN IPsec, ligne dédiée. La dédiée n’est pas chiffrée.
- VPC : adressage sans chevauchement, sous-réseaux, groupes de sécurité.
- L’egress se facture : le coût réseau se calcule avant.
- La sécurité cloud est d’abord une question d’identité et de configuration.

## 13. Vérifie ta compréhension

**1.** Un bucket devient public et des données fuient. Qui est responsable ?

**2.** Pourquoi une ligne dédiée au cloud doit-elle quand même être chiffrée ?

**3.** Deux réseaux en `10.0.0.0/16` doivent se connecter. Que se passe-t-il ?

### Réponses

**1.** Le **client**. Le fournisseur garantit l’infrastructure ; la configuration du stockage et des
accès reste de la responsabilité du client.

**2.** Parce qu’une ligne privée n’est pas chiffrée. Elle évite Internet public, mais un équipement
intermédiaire ou une erreur d’acheminement peut exposer le trafic. IPsec protège les données.

**3.** Les plages se **chevauchent** : le routage est ambigu et l’interconnexion échoue. Il faut
renuméroter l’un des deux réseaux ou utiliser NAT, ce qui complique tout.
