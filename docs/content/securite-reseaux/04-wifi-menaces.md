# Sécurité Wi-Fi et défense en profondeur

## Objectifs

À la fin de cette leçon, tu sais :

- expliquer les faiblesses de WEP, WPA et WPA2-PSK ;
- distinguer WPA2 personnel et entreprise, et situer WPA3 ;
- décrire le handshake 802.11i et le rôle de la clé de session ;
- configurer un SSID invité isolé et mapper un SSID sur un VLAN ;
- reconnaître un point d’accès pirate, une attaque par désauthentification et un evil twin ;
- expliquer le rôle d’un WIPS et de la protection des trames de gestion ;
- appliquer une défense en profondeur : segmentation, moindre privilège, journalisation ;
- expliquer pourquoi la sécurité ne se résume pas à un produit.

## Prérequis

« Sécurité de la couche 2 », « AAA, 802.1X et durcissement des accès », « VPN, chiffrement et
IPsec ».

---

## 1. Le support partagé

Le Wi-Fi est un média partagé : toute trame émise peut être captée par n’importe quelle carte à
portée. Contrairement à un câble, il n’y a pas de barrière physique.

```
Conséquences
  écoute passive possible depuis le parking
  injection de trames possible
  brouillage possible
  usurpation d’un SSID possible
```

La première protection est le chiffrement. La seconde est l’authentification. La troisième est la
segmentation : un invité ne doit pas atteindre le réseau de gestion.

## 2. WEP, WPA, WPA2

```
WEP     RC4 avec clé courte et IV répétés      cassable en minutes
WPA     TKIP, correctif temporaire sur WEP     obsolète
WPA2    AES-CCMP, standard 802.11i             encore très répandu
WPA3    SAE, CCMP-128, GCMP-256 en Enterprise  recommandé
```

WEP ne doit plus être utilisé, même pour un invité. WPA/TKIP est obsolète et souvent refusé par les
clients récents. WPA2 reste acceptable si WPA3 n’est pas disponible.

```
WPA2-Personal    une phrase de passe partagée (PSK)
WPA2-Enterprise  802.1X : chaque utilisateur a ses identifiants
WPA3-Personal    SAE remplace la PSK, résiste aux attaques hors ligne
WPA3-Enterprise  chiffrement 192 bits optionnel
OWE              Wi-Fi ouvert mais chiffré, pour les réseaux publics
```

La PSK a un défaut structurel : tous les utilisateurs partagent le même secret. Un départ ne révoque
rien ; il faut changer la clé pour tout le monde. En entreprise, 802.1X permet une révocation
individuelle.

## 3. Le handshake 802.11i

Avec WPA2, une clé maître est dérivée de la PSK ou de l’authentification 802.1X. Puis un échange en
quatre messages crée la clé de session.

```
1. L’AP envoie un nonce (ANonce)
2. Le client répond avec son nonce (SNonce) et une preuve MIC
3. L’AP vérifie, envoie la clé de groupe et un MIC
4. Le client confirme
```

```
PMK   clé maître, dérivée de la PSK ou de l’authentification
PTK   clé de session, unique par client et par association
GTK   clé de groupe, pour le multicast et la diffusion
```

La PTK chiffre le trafic unicast du client. La GTK chiffre le broadcast. Un client qui quitte le
réseau devrait voir la GTK renouvelée.

L’attaque **KRACK** a exploité des faiblesses de ce handshake. Les correctifs clients et AP sont
indispensables ; WPA3 change le mécanisme.

## 4. SSID, VLAN et isolation

Un contrôleur Wi-Fi associe chaque SSID à un VLAN et à une politique.

```
SSID CORPORATE   VLAN 10   802.1X, accès complet
SSID INVITES     VLAN 50   PSK ou portail, Internet seulement
SSID IOT         VLAN 60   PSK, accès limité aux serveurs métier
SSID VOIX        VLAN 40   802.1X, QoS voix
```

```
Isolation client        les clients du même SSID ne se parlent pas
ACL de VLAN             l’invité ne joint pas les VLAN internes
Politique de sortie     l’invité ne sort que vers Internet
```

L’isolation client empêche un poste compromis de scanner ses voisins. Elle ne remplace pas la
segmentation VLAN : deux invités sur le même VLAN restent dans le même domaine de diffusion.

Un SSID caché n’est pas une sécurité : le nom apparaît dans les trames d’association. Il complique
seulement la connexion des utilisateurs légitimes.

## 5. Points d’accès pirates et evil twin

**Rogue AP.** Un employé branche un point d’accès personnel sur le réseau. Il crée un SSID non
maîtrisé, souvent sans chiffrement, et offre un chemin vers le réseau interne.

**Evil twin.** Un attaquant diffuse le même SSID que le réseau légitime. Les postes s’y connectent
et l’attaquant voit le trafic, ou présente un portail de connexion pour voler les identifiants.

```
Détection
  WIPS : capteurs qui écoutent le spectre
  inventaire des AP autorisés (adresses MAC, emplacements)
  journaux du contrôleur : associations inattendues
  alertes sur les SSID proches du nom officiel
```

```
Réaction
  localiser l’AP, le déconnecter
  révoquer les identifiants exposés
  vérifier les postes qui s’y sont connectés
```

**WIPS** (*Wireless Intrusion Prevention System*) compare le spectre aux AP connus. Il détecte un
AP non autorisé, une attaque par désauthentification ou un brouillage.

## 6. Attaques Wi-Fi courantes

```
Désauthentification   trames de gestion forgées qui coupent les clients
                      parade : 802.11w (PMF), WPA3

Brouillage            bruit sur le canal, déni de service
                      parade : détection, canaux de repli, analyse spectrale

Evil twin             SSID identique, portail factice
                      parade : 802.1X, vérification du certificat serveur

Attaque par dictionnaire sur PSK   capture du handshake, essais hors ligne
                      parade : phrase de passe longue, WPA3 SAE

AP pirate             matériel non autorisé branché sur le LAN
                      parade : port-security, 802.1X filaire, WIPS
```

`802.11w` (**PMF**, *Protected Management Frames*) signe les trames de gestion. Sans lui, une simple
trame de désauthentification déconnecte un client.

## 6 bis. Portail captif : ce qu’il protège vraiment

Un **portail captif** affiche une page avant d’autoriser l’accès. Il sert à informer, à recueillir un
consentement ou à distribuer un code.

```
Ce qu’il fait
  bloque l’accès tant que la page n’est pas validée
  associe un compte invité à une durée
  journalise l’acceptation des conditions

Ce qu’il ne fait pas
  chiffrer le Wi-Fi : le réseau reste ouvert
  authentifier fortement : un code partagé circule
  empêcher l’écoute passive des trames
```

Un portail captif se combine avec OWE ou un SSID invité isolé. Sur un réseau invité sans chiffrement,
n’importe qui à portée lit le trafic des autres invités. Le portail contrôle l’entrée, il ne protège
pas le canal.

## 7. Défense en profondeur

Aucune couche ne suffit seule.

```
Périmètre      pare-feu, filtrage, VPN
Réseau         VLAN, ACL, segmentation, 802.1X
Poste          chiffrement disque, antivirus, mises à jour
Identité       MFA, moindre privilège, comptes nominatifs
Données        sauvegardes, chiffrement au repos
Surveillance   journaux, SIEM, alertes
Processus      procédures, revue des accès, réponse à incident
```

```
Principe du moindre privilège   chaque compte a le minimum nécessaire
Défense en profondeur           plusieurs barrières indépendantes
Zero trust                      ne rien supposer sur le réseau interne
```

Un utilisateur compromis sur un poste ne doit pas devenir administrateur du réseau. La segmentation
limite le déplacement latéral ; la journalisation rend le déplacement visible.

## 8. MFA et gestion des identités

```
Facteur de connaissance   mot de passe, code PIN
Facteur de possession     téléphone, jeton matériel
Facteur d’inhérence       empreinte, visage
```

Deux facteurs de la même catégorie ne comptent pas : deux mots de passe ne font pas un MFA. Un mot
de passe plus un code SMS reste faible face au SIM swapping, mais bloque la plupart des attaques par
credential stuffing.

```
Bonnes pratiques
  comptes nominatifs, jamais partagés
  MFA sur les accès distants et administratifs
  révocation immédiate au départ
  revue périodique des accès
  séparation des rôles
```

## 9. Journalisation et réponse à incident

```
Sources
  AAA : qui se connecte, quand, depuis où
  Syslog : erreurs, changements, coupures
  NetFlow : qui parle à qui, volume
  WIPS : AP pirates, désauthentifications
  Endpoint : processus, connexions
```

```
Sans NTP, les journaux ne se corrèlent pas
Sans rétention, l’enquête arrive trop tard
Sans alerte, personne ne lit
```

La réponse à incident suit un ordre : contenir, éradiquer, restaurer, tirer les leçons. Couper un
port peut contenir une attaque, mais effacer les journaux détruit la preuve. On isole sans
supprimer.

## 10. Exemple chiffré : entropie d’une phrase de passe

Une phrase de passe de 5 mots tirés d’une liste de 7 776 mots (dés standard) :

```
Combinaisons = 7 776⁵ ≈ 2,8 × 10¹⁹
Entropie ≈ 5 × log2(7 776) ≈ 5 × 12,9 ≈ 64,6 bits
```

Un mot de passe de 8 caractères pris dans 72 symboles :

```
72⁸ ≈ 7,2 × 10¹⁴
Entropie = 8 × log2(72) ≈ 8 × 6,17 ≈ 49,4 bits
```

La phrase de passe est plus robuste et plus facile à retenir. La longueur et l’aléa réel comptent
plus que les règles de composition.

## 11. Erreurs fréquentes

1. **« WPA2-PSK est sûr si la phrase est longue. »** Mieux, mais un employé qui part connaît toujours
   la clé. En entreprise, 802.1X permet une révocation individuelle.
2. **« Un SSID caché protège le réseau. »** Non : le nom est visible dans les trames. C’est de
   l’obscurcissement, pas de la sécurité.
3. **« Le Wi-Fi invité est isolé par l’isolation client. »** Pas forcément : l’isolation empêche les
   clients de se parler, pas l’accès aux VLAN internes. Il faut une ACL de sortie.
4. **« Le VPN protège des AP pirates. »** Non : si le poste se connecte à un evil twin, le VPN peut
   être détourné ou le portail vole les identifiants avant son établissement.
5. **« Acheter un WIPS suffit. »** Non : sans inventaire des AP autorisés, sans procédure de réaction
   et sans revue des alertes, l’outil produit du bruit.

## 12. Résumé

- Le Wi-Fi est un média partagé : chiffrement et authentification sont obligatoires.
- WEP et WPA/TKIP sont obsolètes ; WPA2 reste acceptable, WPA3 est recommandé.
- PSK partage un secret ; 802.1X authentifie chaque utilisateur.
- Le handshake 802.11i dérive PTK (unicast) et GTK (multicast).
- Chaque SSID se mappe sur un VLAN avec une politique.
- Rogue AP, evil twin et désauthentification se détectent et se contrent.
- PMF (802.11w) protège les trames de gestion.
- La sécurité est une pile : périmètre, réseau, poste, identité, données, surveillance.
- Sans NTP, sans rétention et sans alerte, les journaux ne servent à rien.

## 13. Vérifie ta compréhension

**1.** Pourquoi WPA2-Personal ne permet-il pas de révoquer un seul utilisateur ?

**2.** Qu’est-ce qu’un evil twin et comment un utilisateur peut-il le repérer ?

**3.** Un invité est isolé des autres clients du même SSID. A-t-il pour autant accès au VLAN de
gestion ?

### Réponses

**1.** Tous les utilisateurs partagent la même **PSK**. Révoquer une personne oblige à changer la clé
pour tout le monde. 802.1X attribue des identifiants individuels.

**2.** Un point d’accès qui diffuse le même SSID que le réseau légitime pour intercepter le trafic.
Il se repère par un certificat serveur invalide en 802.1X, une puissance ou un emplacement
inhabituel, et les alertes du WIPS.

**3.** Non. L’isolation client empêche les clients de se parler entre eux. L’accès aux VLAN internes
dépend des ACL et de la politique du contrôleur.
