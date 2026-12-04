# Lab 4 : IPv6, SSH et port-security

## Objectifs

À la fin de ce laboratoire, tu sais :

- activer IPv6 et adresser deux routeurs ;
- configurer une route statique IPv6 et une route par défaut ;
- vérifier le voisinage NDP et la table de routage IPv6 ;
- activer SSHv2 avec un compte local et des clés RSA ;
- limiter les lignes VTY à SSH ;
- configurer port-security sur un port d’accès ;
- provoquer et corriger une violation port-security ;
- produire une preuve de fonctionnement pour chaque brique.

## Prérequis

« Adressage IPv6 et découverte de voisins », « Routage IPv6 et coexistence avec IPv4 »,
« AAA, 802.1X et durcissement des accès », « Sécurité de la couche 2 ».

---

## 1. Topologie

```
      PC1 ──── SW1 ──── R1 ──── R2 ──── Lo0
                Fa0/1   Gi0/0  Gi0/1  Gi0/0
```

```
PC1   2001:db8:1::10/64   passerelle 2001:db8:1::1
R1    Gi0/0  2001:db8:1::1/64
R1    Gi0/1  2001:db8:12::1/64
R2    Gi0/0  2001:db8:12::2/64
R2    Lo0    2001:db8:2::2/128
```

```
VLAN 10 sur SW1, port Fa0/1 en accès
Port-security sur Fa0/1 : une MAC, sticky, restrict
SSH sur R1 et R2, compte admin, clé RSA 2048
```

## 2. Étape 1 : activer IPv6

```
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0
R1(config-if)# ipv6 address 2001:db8:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
R1(config-if)# interface GigabitEthernet0/1
R1(config-if)# ipv6 address 2001:db8:12::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown
```

```
ipv6 unicast-routing          indispensable pour router
ipv6 address .../64           adresse globale
ipv6 address fe80::1 link-local  adresse de lien prévisible
```

Sur R2 :

```
R2(config)# ipv6 unicast-routing
R2(config)# interface GigabitEthernet0/0
R2(config-if)# ipv6 address 2001:db8:12::2/64
R2(config-if)# ipv6 address fe80::2 link-local
R2(config-if)# no shutdown
R2(config-if)# interface Loopback0
R2(config-if)# ipv6 address 2001:db8:2::2/128
```

Sans `ipv6 unicast-routing`, les adresses existent mais le routeur ne transmet rien entre ses
interfaces. C’est la première vérification quand « IPv6 ne route pas ».

## 3. Étape 2 : routes statiques

```
R1(config)# ipv6 route ::/0 2001:db8:12::2
R2(config)# ipv6 route 2001:db8:1::/64 2001:db8:12::1
```

```
::/0                    route par défaut
2001:db8:12::2          prochain saut global
```

Vérifier :

```
R1# show ipv6 route
C   2001:DB8:1::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L   2001:DB8:1::1/128 [0/0]
     via GigabitEthernet0/0, receive
C   2001:DB8:12::/64 [0/0]
     via GigabitEthernet0/1, directly connected
S*  ::/0 [1/0]
     via 2001:DB8:12::2
```

```
C    réseau connecté
L    adresse locale /128
S*   route par défaut statique
```

Sur R1, la route vers `2001:db8:2::/64` passe par le défaut. Sur R2, la route vers le LAN est
explicite.

Test :

```
R1# ping ipv6 2001:db8:2::2
!!!!!
```

```
R1# show ipv6 neighbors
IPv6 Address         Age  Link-layer Addr  State  Interface
2001:DB8:12::2       4    00a1.b2c3.d4e5   REACH  Gi0/1
FE80::2              2    00a1.b2c3.d4e5   REACH  Gi0/1
```

Une entrée absente dans le cache NDP signifie que la résolution n’a pas abouti. Vérifier que
l’adresse de destination est dans le bon /64 et que le lien est up.

## 4. Étape 3 : adresser PC1

Dans Packet Tracer, PC1, IP Configuration :

```
IPv6 Address        2001:db8:1::10
Prefix Length       /64
IPv6 Gateway        2001:db8:1::1
```

Test :

```
PC1> ping 2001:db8:1::1
PC1> ping 2001:db8:2::2
```

Le premier ping peut échouer le temps de la résolution NDP. Relancer.

```
PC1> tracert 2001:db8:2::2
1  2001:db8:1::1
2  2001:db8:12::2
3  2001:db8:2::2
```

## 5. Étape 4 : SSH sur R1

```
R1(config)# hostname R1
R1(config)# ip domain name lab.local
R1(config)# crypto key generate rsa modulus 2048
R1(config)# ip ssh version 2
R1(config)# username admin privilege 15 secret MotDePasseFort
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# transport input ssh
R1(config-line)# exec-timeout 10 0
```

```
ip domain name              nécessaire pour générer la clé RSA
crypto key generate rsa     crée la paire de clés
ip ssh version 2            SSHv1 est obsolète
login local                 utilise les comptes locaux
transport input ssh         interdit Telnet
exec-timeout                déconnexion après 10 minutes
```

```
R1# show ip ssh
SSH Enabled - version 2.0
Authentication timeout: 120 secs
Authentication retries: 3
```

```
R1# show crypto key mypubkey rsa
% Key pair was generated at: 10:42:11 UTC Dec 4 2026
 Key name: R1.lab.local
 Key type: RSA KEYS
  Key size: 2048
```

Tester depuis un PC :

```
PC1> ssh -l admin 2001:db8:1::1
```

Packet Tracer supporte SSH en ligne de commande sur certains modèles de PC. Si la commande n’existe
pas, utiliser un PC avec terminal ou vérifier la version de Packet Tracer.

Sans `transport input ssh`, Telnet reste ouvert et le mot de passe circule en clair. C’est une faute
de durcissement classique.

```
R1(config)# ip ssh time-out 60
R1(config)# ip ssh authentication-retries 3
```

```
time-out           délai de négociation avant fermeture
authentication-retries  tentatives avant déconnexion
```

Une clé de 1024 bits est encore acceptée par certains équipements, mais elle est considérée comme
faible. 2048 bits est le minimum raisonnable, 3072 ou 4096 pour une durée de vie longue. Générer une
nouvelle clé remplace l’ancienne : les clients qui l’avaient en cache doivent la réaccepter.

```
R1# show ip ssh
SSH Enabled - version 2.0
Authentication timeout: 60 secs
Authentication retries: 3
```

Un `show ip ssh` qui indique `version 1.99` signifie que SSHv1 est encore accepté. Passer à
`ip ssh version 2` ferme cette possibilité. Sur un équipement ancien, vérifier que le client utilisé
supporte bien la version 2 avant de couper la version 1. Un client trop vieux qui ne se connecte plus
n’est pas une panne du routeur : c’est une incompatibilité à documenter.

## 6. Étape 5 : port-security sur SW1

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict
```

```
maximum 1        une seule MAC
sticky           apprend la première MAC et l’enregistre
violation restrict  journalise sans couper le port
```

```
SW1# show port-security interface FastEthernet0/1
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Sticky MAC Addresses       : 1
Security Violation Count   : 0
```

Tester une violation : changer la MAC de PC1 dans Packet Tracer, puis envoyer un ping.

```
SW1# show port-security interface FastEthernet0/1
Security Violation Count   : 1
```

Avec `restrict`, le port reste actif pour la MAC légitime et l’incident est compté. Avec `shutdown`,
le port passe en `err-disabled` et il faut le réactiver :

```
SW1(config)# interface FastEthernet0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
```

## 7. Étape 6 : preuve de fonctionnement

```
IPv6
  show ipv6 interface brief        adresses présentes
  show ipv6 route                  routes installées
  show ipv6 neighbors              voisins résolus
  ping ipv6 2001:db8:2::2          bout en bout

SSH
  show ip ssh                      version 2
  show crypto key mypubkey rsa     clé 2048
  show run | section line vty      transport input ssh

Port-security
  show port-security interface Fa0/1   état et compteur
  show port-security                   résumé global
```

Une preuve est une sortie de commande, pas une intention. Note chaque sortie dans ton compte rendu,
avec la date et le nom de l’équipement.

## 7 bis. Tester un refus, pas seulement un succès

Un contrôle de sécurité se prouve par un test négatif. Vérifier que SSH marche ne prouve pas que
Telnet est fermé.

```
Test positif    SSH depuis PC1 vers R1         doit réussir
Test négatif    Telnet depuis PC1 vers R1      doit échouer
Test négatif    MAC inconnue sur Fa0/1         doit être comptée
Test négatif    ping vers une ACL bloquée      doit échouer
```

```
PC1> telnet 2001:db8:1::1
Trying 2001:DB8:1::1 ...
% Connection refused by remote host
```

Un Telnet qui aboutit signifie que `transport input ssh` n’est pas appliqué, ou que la VTY accepte
encore `all`. Vérifier la configuration active, pas seulement la configuration prévue :

```
R1# show running-config | section line vty
line vty 0 4
 login local
 transport input ssh
 exec-timeout 10 0
```

```
R1# show users
Line       User     Host(s)              Idle       Location
*  0 con 0          idle                 00:00:00
```

Le même principe vaut pour port-security : changer la MAC du PC et vérifier que le compteur de
violation augmente. Sans test négatif, on ne sait pas si la règle s’applique.

## 8. Diagnostic

```
Symptôme                        Cause probable
Ping IPv6 local OK, distant non route absente, ipv6 unicast-routing absent
NDP vide                        mauvais /64, lien down, ICMPv6 filtré
SSH refuse                      clé RSA absente, VTY en telnet, compte absent
SSH demande un mot de passe     login local absent
Port reste secure-up            MAC déjà apprise, changer la MAC ne suffit pas
Port err-disabled               violation shutdown, réactiver manuellement
```

```
show ipv6 interface GigabitEthernet0/0
show ipv6 route 2001:db8:2::2
show ip ssh
show port-security interface FastEthernet0/1
show interfaces status err-disabled
```

Une adresse IPv6 en état `TENTATIVE` n’est pas encore utilisable : DAD est en cours. Attendre une
seconde avant de conclure à une panne.

## 9. Exemple chiffré : taille du cache NDP

```
Un LAN /64 avec 50 machines actives
Entrées NDP ≈ 50, plus les routeurs
Mémoire négligeable
```

```
Un scan de tout le /64 est impossible
2⁶⁴ adresses, aucun outil ne les balaie en un temps utile
```

Contrairement à IPv4, on ne balaie pas un /64 pour trouver des hôtes. La découverte se fait par NDP,
par multicast, ou par un inventaire. Un scan de /64 n’est pas une technique de diagnostic réaliste.

## 10. Erreurs fréquentes

1. **« IPv6 s’active tout seul pour le routage. »** Non : `ipv6 unicast-routing` est nécessaire.
2. **« Une link-local peut servir de destination distante. »** Non : elle reste sur le lien. Elle
   sert de prochain saut.
3. **« SSH fonctionne sans nom de domaine. »** Non : la génération de clé RSA exige un hostname et un
   domain name.
4. **« port-security authentifie l’utilisateur. »** Non : il contrôle une MAC. 802.1X authentifie
   l’identité.
5. **« `restrict` coupe le port. »** Non : il journalise et compte. Seul `shutdown` coupe.

## 11. Résumé

- `ipv6 unicast-routing` active le routage IPv6.
- Adresse globale /64, link-local explicite pour la passerelle.
- Route statique et route par défaut `::/0`.
- `show ipv6 neighbors` prouve la résolution NDP.
- SSHv2 : hostname, domain, clé RSA, compte local, `transport input ssh`.
- port-security : maximum, sticky, violation `restrict` ou `shutdown`.
- Une violation `shutdown` se réactive par `shutdown` / `no shutdown`.
- Chaque brique se prouve par une sortie de commande.

## 12. Vérifie ta compréhension

**1.** Les adresses IPv6 sont configurées, mais aucun paquet ne passe entre deux interfaces. Que
manque-t-il ?

**2.** Pourquoi `crypto key generate rsa` échoue-t-il parfois sur un routeur neuf ?

**3.** Un port est en `err-disabled` avec la raison `psecure-violation`. Comment le réactiver ?

### Réponses

**1.** La commande globale **`ipv6 unicast-routing`**. Sans elle, le routeur se comporte comme un
hôte et ne transmet pas entre interfaces.

**2.** Parce que le **hostname** ou le **domain name** n’est pas configuré. La clé RSA porte un nom
qui dépend des deux.

**3.** Retirer la machine non autorisée, puis `shutdown` et `no shutdown` sur l’interface. Vérifier
la MAC attendue avant de réactiver.
