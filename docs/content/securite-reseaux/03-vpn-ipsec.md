# VPN, chiffrement et IPsec

## Objectifs

À la fin de cette leçon, tu sais :

- distinguer confidentialité, intégrité et authentification ;
- expliquer la différence entre chiffrement symétrique et asymétrique ;
- décrire AH, ESP et les modes transport et tunnel ;
- expliquer le rôle d’IKE dans la négociation IPsec ;
- configurer un tunnel site à site simple ;
- comparer VPN IPsec et VPN SSL ;
- expliquer le handshake TLS et le rôle d’une autorité de certification ;
- reconnaître ce qu’un VPN ne protège pas.

## Prérequis

« NAT et PAT », « AAA, 802.1X et durcissement des accès », « La table de routage et la décision de
routage ».

---

## 1. Les trois propriétés

Un échange sécurisé garantit trois choses distinctes :

```
Confidentialité   personne ne lit le contenu       chiffrement
Intégrité         personne ne modifie le contenu   hachage / HMAC
Authentification  l’émetteur est bien celui qu’il prétend être  certificat, PSK
```

Un chiffrement sans intégrité laisse un attaquant modifier des bits sans être détecté. Une signature
sans chiffrement prouve l’origine mais laisse lire le message. Les trois se combinent.

```
Chiffrement   AES, 3DES (obsolète), ChaCha20
Hachage       SHA-256, SHA-512
Signature     RSA, ECDSA
Échange de clés  Diffie-Hellman
```

## 2. Symétrique et asymétrique

```
Symétrique     une seule clé pour chiffrer et déchiffrer
               rapide, adapté aux gros volumes
               problème : comment partager la clé ?

Asymétrique    clé publique pour chiffrer, clé privée pour déchiffrer
               lent, adapté à l’échange de clés et aux signatures
               problème : coût de calcul
```

En pratique, on combine : Diffie-Hellman ou RSA établit une clé de session, puis AES chiffre les
données. La clé de session change souvent, ce qui limite l’impact d’une compromission.

**PFS** (*Perfect Forward Secrecy*) garantit qu’une clé privée volée plus tard ne permet pas de
déchiffrer les sessions passées. Elle repose sur un nouvel échange Diffie-Hellman par session.

## 3. IPsec : AH et ESP

**IPsec** est une suite de protocoles qui sécurise des paquets IP.

```
AH   protocole 51   intégrité et authentification, pas de chiffrement
ESP  protocole 50   confidentialité, intégrité et authentification
```

```
AH   signe l’en-tête IP et les données, mais ne cache rien
ESP  chiffre les données et peut aussi authentifier
```

En pratique, on utilise **ESP** : AH seul n’apporte pas la confidentialité, et il est incompatible
avec NAT puisqu’il signe l’en-tête IP, modifié par la traduction d’adresses.

## 4. Transport et tunnel

```
Transport   seuls les données et certains en-têtes sont protégés
            l’en-tête IP d’origine reste visible
            usage : hôte à hôte

Tunnel      le paquet entier est encapsulé dans un nouveau paquet IP
            les adresses internes sont cachées
            usage : passerelle à passerelle
```

```
Transport
[IP original][ESP][TCP][données]

Tunnel
[IP nouveau][ESP][IP original][TCP][données]
```

Un VPN site à site utilise le mode tunnel : les routeurs de chaque site chiffrent le trafic entre
eux, les postes ne voient rien.

## 5. IKE : la négociation

**IKE** (*Internet Key Exchange*) négocie les paramètres et les clés avant le passage des données.

```
IKE phase 1   crée un canal sécurisé entre les deux passerelles (ISAKMP SA)
              authentification par PSK ou certificat
              algorithme de chiffrement, hachage, groupe DH

IKE phase 2   négocie les paramètres IPsec (IPsec SA)
              transform-set, protocole ESP, durée de vie
```

```
IKEv1   historique, deux phases explicites
IKEv2   plus robuste, moins d’échanges, supporte la mobilité
```

Les deux extrémités doivent proposer au moins une combinaison commune. Un désaccord sur un seul
paramètre bloque la phase 1 ; c’est la cause la plus fréquente d’un tunnel qui ne monte pas.

IKE utilise UDP 500. Derrière un NAT, le NAT-T bascule sur UDP 4500 pour encapsuler les échanges.
Une PSK convient à un lab ; un certificat passe mieux à l’échelle, car il évite de partager un
secret identique sur tous les sites. La **PFS** (*perfect forward secrecy*) régénère les clés de
phase 2 sans réutiliser celles de phase 1 : la compromission d’une clé ne remonte pas dans le temps.

## 6. Configurer un tunnel site à site

Sur R1 :

```
R1(config)# crypto isakmp policy 10
R1(config-isakmp)# encryption aes 256
R1(config-isakmp)# hash sha256
R1(config-isakmp)# authentication pre-share
R1(config-isakmp)# group 14
R1(config-isakmp)# exit
R1(config)# crypto isakmp key MaClePartagee address 203.0.113.2
```

```
policy 10         priorité de la proposition (plus petit = essayé d’abord)
aes 256           chiffrement
sha256            intégrité
pre-share         authentification par clé partagée
group 14          Diffie-Hellman 2048 bits
```

```
R1(config)# crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac
R1(config)# access-list 110 permit ip 192.168.1.0 0.0.0.255 192.168.2.0 0.0.0.255
R1(config)# crypto map CMAP 10 ipsec-isakmp
R1(config-crypto-map)# set peer 203.0.113.2
R1(config-crypto-map)# set transform-set TS
R1(config-crypto-map)# match address 110
R1(config-crypto-map)# exit
R1(config)# interface GigabitEthernet0/1
R1(config-if)# crypto map CMAP
```

```
transform-set     algorithmes ESP
access-list       trafic à chiffrer (le « intéressant »)
crypto map        assemble peer, transform-set et ACL
crypto map sur l’interface externe
```

Vérifier :

```
R1# show crypto isakmp sa
IPv4 Crypto ISAKMP SA
dst             src             state          status
203.0.113.2     203.0.113.1     QM_IDLE        ACTIVE
```

```
R1# show crypto ipsec sa
inbound esp sas:
  spi: 0x...
  transform: esp-aes 256 esp-sha256-hmac
  ...
```

```
QM_IDLE / ACTIVE   phase 1 terminée
pas de ligne       phase 1 échouée : vérifier les paramètres et la clé
```

## 7. GRE et VPN à distance

**GRE** encapsule un protocole dans un autre, sans chiffrement. Il transporte du multicast et du
routage, ce qu’IPsec seul ne fait pas.

```
interface Tunnel0
 ip address 10.0.0.1 255.255.255.252
 tunnel source 203.0.113.1
 tunnel destination 198.51.100.2
```

Un tunnel GRE **plus** IPsec combine le transport du multicast et la confidentialité. C’est la base
historique de DMVPN.

Pour un utilisateur nomade :

```
SSL VPN       port 443, client léger ou client complet, traverse les pare-feux
IPsec IKEv2   client installé, meilleure intégration réseau
```

Le SSL VPN est préféré quand l’objectif est de traverser n’importe quel réseau, car le port 443 est
presque toujours ouvert. IPsec reste courant pour les interconnexions de sites.

## 8. TLS et certificats

**TLS** protège HTTPS, mais aussi les API et les tunnels SSL.

```
1. Le client envoie ClientHello (versions, suites, aléa)
2. Le serveur répond ServerHello et présente son certificat
3. Le client vérifie la chaîne jusqu’à une autorité de confiance
4. Les deux dérivent une clé de session
5. Les données sont chiffrées et authentifiées
```

```
Autorité de certification (CA)   signe les certificats
Certificat                       clé publique + identité + signature de la CA
Chaîne de confiance              serveur → intermédiaire → racine
```

Un certificat est valide si : la chaîne remonte à une racine de confiance, le nom correspond, la
date est dans la période de validité, et il n’est pas révoqué.

Un certificat expiré ou une horloge décalée produit la même erreur côté client. C’est pourquoi NTP
est une brique de sécurité.

## 9. Chiffrement, hachage, encodage

```
Chiffrement   réversible avec la clé        AES, RSA
Hachage       non réversible                SHA-256
Encodage      réversible sans clé           Base64, hexadécimal
```

Base64 n’est **pas** du chiffrement. Un jeton en Base64 se décode en une commande. Un hachage ne se
déchiffre pas : on compare deux hachages.

```
MD5 et SHA-1 sont obsolètes pour la sécurité
3DES et DES sont obsolètes
AES-256, SHA-256, DH groupe 14 ou plus : base actuelle
```

## 9 bis. Dépanner un tunnel IPsec

```
1. Le pair est-il joignable ?           ping 203.0.113.2
2. Le trafic est-il dans l’ACL ?        show access-lists 110
3. La phase 1 est-elle active ?         show crypto isakmp sa
4. La phase 2 est-elle active ?         show crypto ipsec sa
5. Les compteurs augmentent-ils ?       show crypto ipsec sa | include pkts
6. Le NAT gêne-t-il ?                   NAT-T sur UDP 4500
```

Un tunnel qui monte mais ne transporte rien a souvent une ACL qui ne correspond pas au trafic réel,
ou une route qui envoie le paquet ailleurs avant qu’il n’atteigne la crypto map. Un tunnel qui ne
monte pas a un désaccord de phase 1 : algorithme, groupe DH, clé ou identité.

```
R1# show crypto isakmp sa detail
R1# debug crypto isakmp
R1# debug crypto ipsec
```

Le debug se coupe après la capture (`undebug all`). Sur un lien de production, il peut générer
beaucoup de sortie et coûter du CPU.

## 10. Exemple chiffré : coût d’IPsec

Un lien site à site transporte 100 Mb/s. IPsec en mode tunnel ajoute un nouvel en-tête IP (20
octets), un en-tête ESP (8 octets) et une queue (jusqu’à 16 octets avec l’authentification).

```
Surcoût ≈ 44 octets par paquet
Paquet moyen 1 000 octets → 1 044 octets
Surcoût ≈ 4,4 %
Débit utile ≈ 100 / 1,044 ≈ 95,8 Mb/s
```

Le surcoût réseau est faible. Le vrai coût est le CPU de chiffrement sur les plateformes sans
accélération matérielle, et la réduction de MTU qui peut casser certains flux.

```
MTU tunnel = 1500 − 44 = 1456 octets
```

Sans réglage, les gros paquets sont fragmentés ou rejetés. Vérifier la MTU et autoriser ICMP.

## 11. Erreurs fréquentes

1. **« Un VPN rend le réseau sûr. »** Non : il protège le transport entre deux points. Il ne filtre
   pas les menaces à l’intérieur du tunnel.
2. **« AH chiffre le trafic. »** Non : AH assure l’intégrité et l’authentification. Seul ESP chiffre.
3. **« Base64 est un chiffrement. »** Non : c’est un encodage réversible sans clé.
4. **« Un tunnel qui ne monte pas est un problème de routage. »** Souvent non : c’est un désaccord
   de phase 1 (chiffrement, hachage, groupe DH, clé).
5. **« Le certificat est bon puisqu’il est installé. »** Non : il peut être expiré, mal nommé ou
   révoqué. Vérifier la chaîne et la date. Un certificat auto-signé fonctionne en laboratoire, pas
   en production : aucun client ne peut vérifier son origine.

## 12. Résumé

- Confidentialité (AES), intégrité (SHA), authentification (PSK ou certificat).
- Symétrique pour les données, asymétrique pour l’échange de clés.
- ESP chiffre ; AH ne fait qu’authentifier.
- Mode tunnel pour site à site, transport pour hôte à hôte.
- IKE phase 1 puis phase 2 ; un désaccord bloque le tunnel.
- `show crypto isakmp sa` et `show crypto ipsec sa` prouvent l’état.
- SSL VPN pour le nomade, IPsec pour les sites.
- TLS s’appuie sur des certificats et une chaîne de confiance.
- Un VPN protège le transport, pas le poste.

## 13. Vérifie ta compréhension

**1.** Quel protocole IPsec chiffre les données, et quel numéro porte-t-il ?

**2.** Deux routeurs ont la même clé pré-partagée mais des algorithmes de hachage différents. Que se
passe-t-il ?

**3.** Un utilisateur dit que son VPN « protège son PC des virus ». Que réponds-tu ?

### Réponses

**1.** **ESP**, protocole **50**. AH (51) assure l’intégrité et l’authentification, sans chiffrement.

**2.** La phase 1 échoue : aucun ensemble de paramètres commun. Le tunnel ne monte pas. Il faut
aligner chiffrement, hachage, groupe DH et durée de vie.

**3.** Un VPN chiffre le transport entre le poste et le réseau. Il ne filtre pas les fichiers, ne
bloque pas un logiciel malveillant et ne remplace ni antivirus ni filtrage. C’est une protection de
canal, pas une protection de poste.
