# Automatiser : API, Python et Ansible

## Objectifs

À la fin de cette leçon, tu sais :

- appeler une API REST avec `curl` et lire la réponse JSON ;
- obtenir un jeton puis interroger un contrôleur ;
- écrire un script Python court qui vérifie une API ;
- structurer un inventaire et un playbook Ansible ;
- expliquer l’idempotence et le mode vérification ;
- protéger les secrets dans un dépôt Git ;
- vérifier le résultat d’une automatisation avant de la considérer réussie ;
- reconnaître les erreurs classiques d’un premier script réseau.

## Prérequis

« Réseau programmable : SDN, API REST et JSON ». Savoir lire un JSON et utiliser un terminal.

---

## 1. Pourquoi automatiser

Configurer 40 switches à la main prend une journée et produit des écarts. Le même travail par script
prend quelques minutes et se rejoue à l’identique.

```
Tâche manuelle                     Tâche automatisée
Risque de faute de frappe          Syntaxe validée avant envoi
Écart entre équipements            Configuration identique
Pas de trace                       Historique Git et journaux
Recommencer = tout refaire         Recommencer = relancer
```

L’automatisation ne remplace pas la compréhension du réseau. Un script faux applique une erreur
40 fois plus vite.

## 2. Premier appel avec curl

`curl` envoie une requête HTTP depuis un terminal.

```
curl -s -X GET "https://controleur/api/v1/devices" \
     -H "Accept: application/json" \
     -H "Authorization: Bearer $TOKEN"
```

```
-s            mode silencieux (pas de barre de progression)
-X GET        méthode HTTP
-H            en-tête
$TOKEN        variable d’environnement, jamais la valeur en clair
```

Réponse :

```
{
  "devices": [
    { "hostname": "SW1", "ip": "192.168.99.11", "reachable": true },
    { "hostname": "SW2", "ip": "192.168.99.12", "reachable": false }
  ],
  "count": 2
}
```

Pour vérifier le code de statut sans afficher le corps :

```
curl -s -o /dev/null -w "%{http_code}\n" \
     "https://controleur/api/v1/devices" -H "Authorization: Bearer $TOKEN"
```

```
200
```

Un `200` prouve que la requête a abouti. Le contenu doit encore être vérifié : une liste vide
renvoie aussi `200`.

## 3. Obtenir un jeton

La plupart des contrôleurs exigent une authentification préalable.

```
curl -s -X POST "https://controleur/dna/system/api/v1/auth/token" \
     -H "Content-Type: application/json" \
     -u "admin:MotDePasse" | jq -r '.Token'
```

```
-u            authentification Basic (utilisateur:mot de passe)
jq -r '.Token' extrait le champ Token de la réponse JSON
```

Puis :

```
curl -s "https://controleur/dna/intent/api/v1/network-device" \
     -H "X-Auth-Token: $TOKEN" \
     -H "Accept: application/json"
```

```
X-Auth-Token   en-tête attendu par le contrôleur
Accept         format de réponse demandé
```

Le jeton expire. Un script qui dure plus longtemps que sa validité doit le renouveler, pas réessayer
indéfiniment avec un jeton mort.

## 4. Lire un JSON en ligne de commande

`jq` filtre et formate :

```
jq '.devices[] | select(.reachable == false) | .hostname'
```

```
"SW2"
```

```
jq '.count'
```

```
2
```

```
jq -r '.devices[] | "\(.hostname) \(.ip)"'
```

```
SW1 192.168.99.11
SW2 192.168.99.12
```

Un JSON invalide fait échouer `jq` avec un message explicite. C’est souvent le premier signe d’une
réponse d’erreur HTML renvoyée à la place du JSON attendu.

## 5. Un script Python minimal

```
import os
import requests

BASE = "https://controleur"
user = os.environ["API_USER"]
password = os.environ["API_PASSWORD"]

token = requests.post(
    f"{BASE}/dna/system/api/v1/auth/token",
    auth=(user, password),
    timeout=10,
).json()["Token"]

devices = requests.get(
    f"{BASE}/dna/intent/api/v1/network-device",
    headers={"X-Auth-Token": token},
    timeout=10,
).json()["response"]

for device in devices:
    if device["reachabilityStatus"] != "Reachable":
        print(device["hostname"], device["managementIpAddress"])
```

```
os.environ        secrets hors du code
timeout=10        ne jamais attendre indéfiniment
.json()           décode la réponse
["response"]      champ qui contient la liste
```

Un script de vérification doit sortir en erreur si un équipement est injoignable. Sinon il « passe »
et personne ne regarde.

`requests` lève une exception sur un timeout, mais pas sur un code 500 : il faut tester
`response.status_code` ou appeler `raise_for_status()`. Un script qui lit `["response"]` sans
vérifier le code plante avec une `KeyError` obscure au lieu d’afficher l’erreur réelle.

```
response = requests.get(url, headers=headers, timeout=10)
response.raise_for_status()
devices = response.json()["response"]
```

Trois lignes de plus, et le diagnostic devient lisible : `401 Client Error` au lieu de
`KeyError: 'response'`.

## 6. Ansible : inventaire

Ansible exécute des tâches sur des équipements listés dans un inventaire.

```
# inventory.ini
[switches]
SW1 ansible_host=192.168.99.11
SW2 ansible_host=192.168.99.12

[switches:vars]
ansible_network_os=cisco.ios.ios
ansible_connection=network_cli
ansible_user=admin
ansible_password={{ vault_password }}
```

```
ansible_connection=network_cli   connexion SSH vers l’équipement
ansible_network_os               famille d’équipement, choisit les modules
```

Le mot de passe ne doit pas être en clair. Il vient de `ansible-vault` ou d’une variable
d’environnement.

## 7. Ansible : playbook

```
---
- name: Vérifier la version et les interfaces
  hosts: switches
  gather_facts: false

  tasks:
    - name: Lire la version
      cisco.ios.ios_command:
        commands:
          - show version
      register: version

    - name: Afficher la version
      ansible.builtin.debug:
        var: version.stdout[0]

    - name: Désactiver un port inutilisé
      cisco.ios.ios_config:
        lines:
          - description PORT-DESACTIVE
          - shutdown
        parents: interface GigabitEthernet0/10
```

```
hosts          groupe de l’inventaire
gather_facts   désactivé sur le réseau, plus rapide
ios_command    commande en lecture
ios_config     configuration
register       stocke le résultat pour l’afficher ou le tester
```

## 8. Idempotence et mode vérification

Un playbook **idempotent** laisse l’équipement dans le même état s’il est relancé. `ios_config`
n’ajoute une ligne que si elle est absente.

```
1er passage   changed=1
2e passage    changed=0
```

`changed=0` au second passage prouve que la configuration est stable. C’est le test de base d’un
playbook.

Le mode vérification montre ce qui serait fait sans l’appliquer :

```
ansible-playbook -i inventory.ini verifier.yml --check --diff
```

```
--check   simulation
--diff    montre les lignes ajoutées ou retirées
```

Tous les modules ne supportent pas `--check` de la même façon. Sur un équipement réseau, vérifier
le comportement avant de compter sur la simulation.

## 9. Secrets et dépôt Git

```
jamais dans Git
  mots de passe
  jetons API
  clés privées
  fichiers vault non chiffrés
```

```
.gitignore
  .env
  *.pem
  inventory.local.ini
```

```
ansible-vault encrypt inventory.ini
ansible-playbook -i inventory.ini site.yml --ask-vault-pass
```

```
ansible-vault edit inventory.ini     modifier sans exposer le clair
ansible-vault rekey inventory.ini    changer le mot de passe
```

Un secret poussé reste dans l’historique même après suppression du fichier. Il faut le révoquer, pas
seulement le retirer.

Un inventaire contient aussi des informations sensibles indirectes : adresses de gestion, noms
d’équipements, topologie. Un dépôt d’automatisation est souvent lu par plus de personnes qu’un
équipement seul. Le principe du moindre privilège s’applique au compte utilisé par le script : un
compte dédié, limité aux commandes nécessaires, et révocable sans toucher aux comptes humains.

## 10. Vérifier le résultat

Un script qui renvoie `0` n’a pas forcément réussi. Trois niveaux de preuve :

```
1. La requête a abouti        code HTTP 200
2. L’état a changé            la configuration lue contient la ligne attendue
3. Le service fonctionne      le ping ou le test applicatif passe
```

```
- name: Vérifier la configuration
  cisco.ios.ios_command:
    commands:
      - show running-config interface GigabitEthernet0/10
  register: conf

- name: Échouer si la description manque
  ansible.builtin.assert:
    that:
      - "'PORT-DESACTIVE' in conf.stdout[0]"
```

Le test final est le même que pour un changement manuel : la commande de vérification, puis le
service. L’automatisation ne change pas la définition de « terminé ».

## 10 bis. Sauvegarde et retour arrière

Aucun changement automatisé ne part sans point de retour.

```
1. Sauvegarder la configuration actuelle
   copy running-config startup-config
   ou exporter la configuration vers un dépôt

2. Vérifier la sauvegarde
   show startup-config | include hostname

3. Appliquer le changement sur un équipement pilote

4. Vérifier, puis étendre au reste du parc

5. En cas d’échec, restaurer la configuration sauvegardée
```

```
R1# copy running-config flash:backup-2026-12-04.cfg
R1# configure replace flash:backup-2026-12-04.cfg
```

`configure replace` restaure un état complet, contrairement à une série de `no` qui peut laisser des
restes. Sur un équipement sans cette commande, recharger depuis la configuration sauvegardée dans
`startup-config` reste la solution.

Un retour arrière se prépare **avant** l’exécution, pas pendant l’incident.

## 11. Erreurs classiques

1. **« Le script a renvoyé 200, donc tout va bien. »** Non : 200 peut contenir une liste vide ou un
   état inattendu. Vérifier le contenu.
2. **« Le jeton se met dans le code. »** Non : variable d’environnement ou coffre. Un jeton dans Git
   est un incident de sécurité.
3. **« Relancer un playbook est sans risque. »** Seulement s’il est idempotent. Un script qui ajoute
   une ligne à chaque passage finit par saturer la configuration.
4. **« `--check` simule tout. »** Pas toujours sur les modules réseau. Lire la documentation du
   module utilisé.
5. **« Automatiser remplace le labo. »** Non : on teste sur un équipement ou un labo avant la
   production. Un script faux applique l’erreur partout en quelques secondes.

## 12. Exemple chiffré : temps gagné

Un changement touche 40 switches. À la main : 6 minutes par équipement, soit 240 minutes.

```
Manuel            40 × 6 = 240 min = 4 h
Script            15 min d’écriture + 5 min d’exécution = 20 min
Gain              220 min, soit 3 h 40
```

Mais un script mal testé applique une erreur à 40 équipements en 5 minutes. Le temps gagné doit
être investi dans la vérification : test sur un équipement, `--check`, sauvegarde de la
configuration, retour arrière prévu.

Le calcul change si le script est réutilisé : dix exécutions plus tard, le gain dépasse largement
l’heure d’écriture. C’est l’argument réel de l’automatisation, pas la vitesse d’une seule exécution.

## 13. Erreurs fréquentes

1. **« API et CLI sont équivalentes. »** L’API est structurée, validée et journalisable ; la CLI
   dépend d’un format de texte. Pour automatiser, l’API est plus fiable.
2. **« GET peut modifier l’état. »** Non : GET est sûr et idempotent. Une modification passe par
   POST, PUT, PATCH ou DELETE.
3. **« Un POST échoué peut être réessayé sans risque. »** Non : il peut avoir créé l’objet avant
   l’erreur. Vérifier l’état avant de réessayer.
4. **« HTTPS règle tous les problèmes de sécurité. »** Il chiffre le transport. Il ne protège pas
   un jeton stocké dans un fichier accessible.
5. **« L’inventaire peut contenir les mots de passe en clair. »** Non : `ansible-vault` ou un coffre
   externe. Un inventaire est souvent copié et partagé.

## 14. Résumé

- `curl -k` désactive la vérification du certificat : à réserver au lab.
- Un jeton se demande une fois, se stocke hors du dépôt et s’envoie dans l’en-tête `Authorization`.
- `jq` filtre un JSON sans écrire de script complet.
- Un playbook décrit l’état voulu ; l’inventaire décrit les hôtes et leurs groupes.
- L’idempotence se prouve par `changed=0` au second passage.
- `--check` simule sans modifier ; `--diff` montre l’écart.
- Les secrets passent par `ansible-vault` ou un coffre externe, jamais en clair dans Git.
- Chaque automatisation prévoit une sauvegarde et un retour arrière testé.

## 15. Vérifie ta compréhension

**1.** Un script reçoit `429`. Que signifie ce code et que fait-on ?

**2.** Pourquoi `changed=0` au deuxième passage d’un playbook est-il une bonne nouvelle ?

**3.** Un `POST` renvoie une erreur réseau après 30 secondes. Peut-on le relancer immédiatement ?

### Réponses

**1.** `429 Too Many Requests` : la limite de débit est atteinte. Il faut attendre, puis réessayer
avec un délai progressif, ou réduire la fréquence des appels.

**2.** Le playbook est **idempotent** : il n’a rien modifié parce que l’état était déjà correct.
C’est la preuve qu’il peut être relancé sans effet de bord.

**3.** Pas sans vérifier. Le serveur a peut-être créé l’objet avant la coupure. Un GET de contrôle
évite le doublon ; sinon, utiliser un identifiant fourni par le client pour rendre la création
idempotente.
