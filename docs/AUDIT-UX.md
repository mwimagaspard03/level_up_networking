# Audit UX/UI — NETWORKING LEVEL UP

Date : 4 décembre 2026
Périmètre : site public et parcours d'apprentissage
Méthode : inspection des écrans rendus, mesures DOM, Lighthouse, revue du code des composants
Auteur : revue UX/UI

---

## 1. Méthode et périmètre

### Écrans inspectés en rendu réel

| Écran | Route | État |
|---|---|---|
| Accueil | `/` | complet |
| Catalogue | `/courses` | complet |
| Page cours | `/courses/labs-packet-tracer` | complet |
| Page examen | `/courses/examens-blancs` | complet |
| Leçon | `/courses/labs-packet-tracer/lab-vlan-intervlan` | aperçu gratuit |
| Connexion | `/login` | complet |
| Inscription | `/signup` | complet |
| Tableau de bord | `/dashboard` | redirigé vers `/login` |
| Quiz et examens | composant `QuizRunner` | revue de code |

### Outils

- Lighthouse (accessibilité, bonnes pratiques, SEO).
- Mesures dans le DOM : tailles de police, largeurs de lecture, ordre des titres, contraste calculé par axe.
- Revue du code de `QuizRunner.tsx` pour les états non accessibles sans compte.

### Limites

- Les écrans authentifiés (tableau de bord, quiz en cours, résultat) n'ont pas été observés en rendu. Les constats les concernant viennent du code.
- Pas de test avec utilisateurs réels ni de lecteur d'écran. Les problèmes d'accessibilité sont ceux détectés automatiquement, plus une revue manuelle.
- Pas de mesure de performance de chargement (hors périmètre).

---

## 2. Synthèse

Le contenu est solide. La présentation dessert le produit.

| Dimension | Note | Commentaire |
|---|---|---|
| Clarté de l'offre | 3/5 | promesse correcte, mais répétitive et non prouvée |
| Hiérarchie visuelle | 2/5 | tout est au même niveau ; 47 textes sous 13 px sur l'accueil |
| Navigation | 3/5 | fonctionnelle, mais « Parcours » et « Cours » se chevauchent |
| Lecture des leçons | 2/5 | colonne trop large, aucun repère de progression, code non copiable |
| Quiz et examens | 2/5 | 60 questions sur une seule page, pas de navigation ni de revue |
| Cohérence des données | 1/5 | chiffres faux sur l'accueil, FAQ contredit l'inscription |
| Accessibilité | 3/5 | 94–98 Lighthouse, mais contraste et tailles de texte échouent |
| Confiance | 2/5 | promesses marketing, chiffres incohérents, pas de preuve pédagogique |

**Verdict** : le site raconte qu'il est une plateforme moderne. Il ne montre pas encore qu'il est une école réseau crédible. La refonte doit surtout retirer du bruit et rendre la lecture et la progression évidentes.

---

## 3. Constats transverses

### T1 — Identité visuelle générique (P1)

Marine + doré, halos radiaux, grille en fond, boutons en pilule, libellés en majuscules espacées. C'est le vocabulaire visuel de dizaines de produits SaaS. Rien ne renvoie au réseau : pas de schéma, pas de topologie, pas de commande, pas de tableau.

**Impact** : faible différenciation, impression de template.

**Recommandation** : choisir une identité « carnet de labo ». Un seul accent, surfaces neutres, zéro halo, zéro grille décorative. Réserver la couleur aux états et aux actions. Introduire des éléments métier : blocs CLI, schémas, tableaux d'adressage.

### T2 — Chiffres incohérents (P0)

L'accueil affiche en dur :

```
3 parcours · 12 leçons · 100 % gratuit
```

Le catalogue annonce 13 parcours et 49 leçons. La section gamification affiche « 3 / 6 débloqués » sans lien avec la progression réelle.

**Impact** : perte de crédibilité immédiate. Un étudiant CCNA remarque ce genre d'erreur.

**Recommandation** : calculer les chiffres depuis la base, ou les supprimer. Ne jamais afficher une statistique décorative.

### T3 — FAQ contradictoire avec l'inscription (P0)

La FAQ indique que les comptes sont créés « sur invitation » et invite à contacter l'équipe. L'inscription est ouverte, avec un bouton « Créer mon compte ».

**Impact** : l'utilisateur ne sait pas s'il peut s'inscrire.

**Recommandation** : trancher le modèle d'accès et aligner les deux textes.

### T4 — Typographie trop petite (P0)

Mesures sur l'accueil : 47 nœuds de texte sous 13 px, dont :

- 8 px pour « LEARN · CONNECT · BUILD · GROW » ;
- 10,24 px pour des métadonnées ;
- 11,52 px pour les statistiques.

Catalogue : 35 nœuds sous 13 px, dont 13 à 9,92 px.

**Impact** : lisibilité dégradée, surtout mobile et basse vision. Échec des recommandations de taille minimale.

**Recommandation** : plancher à 13 px pour les métadonnées, 16 px pour le corps, 18 px pour la lecture longue. Réduire le nombre de niveaux.

### T5 — Contraste insuffisant (P0)

Lighthouse échoue sur l'accueil et le catalogue.

| Texte | Fond | Contraste | Taille |
|---|---|---|---|
| `#6b7c93` | `#0d1626` | 4,25:1 | 11,84 px |
| `#6b7c93` | `#0c111b` | 4,43:1 | 10,24 px |

Le seuil AA est 4,5:1. Le texte échoue et il est en plus trop petit.

**Recommandation** : remplacer la couleur muted par une valeur à au moins 5:1, et ne pas l'utiliser pour du texte porteur d'information.

### T6 — Structure sémantique incorrecte (P1)

- Sur l'accueil et le catalogue, un `<h4>` apparaît après des `<h2>` sans `<h3>` intermédiaire (titres du pied de page).
- Le lien de marque a un `aria-label` qui ne contient pas le texte visible (« LEARN · CONNECT · BUILD · GROW »).

**Impact** : navigation par titres et lecteurs d'écran dégradés.

**Recommandation** : corriger l'ordre des titres, aligner l'`aria-label` sur le texte visible, ou masquer le texte décoratif aux technologies d'assistance.

### T7 — Navigation redondante (P1)

Le header propose « Parcours » (ancre vers les domaines) et « Cours » (catalogue). Les deux mènent à des listes de cours. Les ancres `#parcours`, `#cours`, `#comment`, `#faq` coexistent avec des pages dédiées.

**Impact** : l'utilisateur ne sait pas où trouver la liste complète.

**Recommandation** : une seule entrée « Cours » vers `/courses`, et réserver les ancres à la page d'accueil.

### T8 — Absence de recherche globale (P1)

La recherche n'existe que dans le catalogue. Aucun champ dans le header.

**Impact** : un utilisateur qui connaît un sujet (« OSPF », « VLAN ») doit passer par le catalogue.

**Recommandation** : recherche globale, avec résultats leçon et cours.

### T9 — Motion décorative et incohérente (P2)

Halos animés, badge flottant, apparitions décalées sur 13 cartes. Certaines transitions durent 220 ms, d'autres 460 ms. Le badge flottant boucle en permanence.

**Impact** : bruit visuel, sensation de démo.

**Recommandation** : trois durées, une courbe, aucun mouvement en boucle. Le mouvement sert l'apparition et le changement d'état, rien d'autre.

### T10 — Absence de preuve pédagogique (P1)

L'accueil promet « niveau supérieur », mais ne montre aucun extrait de leçon, aucun schéma, aucune commande, aucun exemple d'examen. La seule preuve est une carte de tableau de bord fictive.

**Impact** : l'utilisateur doit s'inscrire pour savoir à quoi ressemble le contenu.

**Recommandation** : montrer une vraie leçon courte, un extrait de lab, un exemple de question corrigée.

---

## 4. Écran par écran

### A. Accueil

**Ce qui marche**
- Promesse claire.
- Deux actions visibles.
- Aperçu de tableau de bord.

**Constats**

| # | Sévérité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| A1 | P0 | Statistiques fausses | « 3 parcours · 12 leçons » alors que 13 et 49 | Calculer ou supprimer |
| A2 | P1 | Deux CTA concurrents | « Commencer gratuitement » + « Voir comment ça marche » | Un seul CTA primaire, le second en lien texte |
| A3 | P1 | Aucune preuve de contenu | pas d'extrait de leçon | Ajouter un aperçu réel |
| A4 | P1 | Page trop longue | 11 sections, 6 domaines, 3 cours, gamification, créateur, FAQ, CTA | Réduire à 5 blocs |
| A5 | P2 | Libellé « Nouveau · Parcours réseaux 2026 » | pilule décorative | Supprimer ou rendre factuel |
| A6 | P2 | Métadonnées à 8–11 px | mesure DOM | Plancher 13 px |

**Structure cible proposée**
1. Promesse + CTA unique + preuve chiffrée réelle.
2. Trois points d'entrée : débuter, réviser, passer l'examen.
3. Aperçu d'une leçon réelle.
4. Couverture CCNA (6 domaines, avec poids).
5. Témoignage ou résultat, puis CTA final.

---

### B. Catalogue

**Ce qui marche**
- Recherche présente.
- Filtres par thème.
- Cartes homogènes.

**Constats**

| # | Sévérité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| B1 | P0 | Aucun niveau ni durée sur les cartes | carte = titre, description, « 4 leçons », « ~2 h » | Ajouter niveau, durée et prérequis |
| B2 | P0 | Pas de distinction « commencé / terminé » avant inscription | 13 cartes identiques | Badge d'état et progression |
| B3 | P1 | 11 puces de filtres au même niveau | capture | Regrouper en 3 axes : thème, niveau, durée |
| B4 | P1 | Tri absent | ordre imposé | Trier par recommandé, durée, progression |
| B5 | P1 | Aucun résultat vide expliqué | non vérifié | Message + suggestion |
| B6 | P2 | « Découvrir » répété 13 fois | capture | Un lien par carte suffit, ou carte entière cliquable |

**Structure cible** : colonne de filtres à gauche (ou tiroir mobile), résultats à droite, carte avec objectif, niveau, durée, progression, action unique.

---

### C. Page cours

**Ce qui marche**
- Titre, description, CTA, statistiques, programme.
- Retour au catalogue.

**Constats**

| # | Sévérité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| C1 | P0 | Statistiques trompeuses sur un cours d'examen | « 1 leçon · 0 terminées · — quiz · 0 % » | Afficher « 2 examens » et non « 1 leçon » |
| C2 | P1 | Aucun objectif pédagogique | description seule | Liste « à la fin, tu sauras… » |
| C3 | P1 | Aucun prérequis | absent | Bloc prérequis et public visé |
| C4 | P1 | Programme sans durée par leçon | liste de titres | Durée, type (leçon, lab, quiz), statut |
| C5 | P2 | Double CTA inscription | header + hero | Un seul dans le contenu |
| C6 | P2 | Progression à 0 % sans compte | capture | Masquer la progression si non inscrit |

---

### D. Leçon

**Ce qui marche**
- Colonne de contenu lisible.
- Titres de section.
- Blocs de code nombreux.
- Sommaire du parcours collant et navigation précédent/suivant en bas de page.

**Constats**

| # | Sévérité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| D1 | P0 | Largeur de lecture excessive | paragraphe mesuré à 937 px, 16 px, soit ~110–120 caractères | Colonne 680–720 px, 18 px, 1,7 |
| D2 | P0 | 31 blocs de code, 0 bouton copier | mesure DOM | Bouton copier sur chaque bloc |
| D3 | P1 | Pas de sommaire des sections de la leçon | la colonne de droite liste les leçons du parcours, pas les sections | Sommaire des sections, en plus du parcours |
| D4 | P1 | Progression invisible pendant la lecture | seulement en haut de page | Barre de progression + statut |
| D5 | P1 | Navigation précédent/suivant uniquement en bas de page | `nl-reader__actions` en fin d'article | Barre de navigation collante |
| D6 | P1 | Le programme et les repères occupent le premier écran | capture | Déplacer le programme en fin de leçon ou en tiroir |
| D7 | P2 | Pas d'encadré « À retenir » normalisé | contenu | Composant réutilisable |
| D8 | P2 | Pas de quiz de fin de leçon visible | à vérifier | Lien explicite vers le quiz |

**Structure cible**
- En-tête : fil d'Ariane, titre, durée, statut.
- Colonne 720 px + sommaire 220 px.
- Blocs : objectif, contenu, commandes, « À retenir », quiz.
- Pied : précédent / suivant.

---

### E. Quiz et examens

**Constats issus du code**

| # | Sévérité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| E1 | P0 | 60 questions rendues sur une seule page | `assessment.questions.map` | Une question par écran, ou pagination par blocs |
| E2 | P0 | Aucune navigation par question | pas de palette | Palette numérotée avec états répondu / vide / marqué |
| E3 | P0 | Pas d'écran de revue avant remise | soumission directe | Revue des questions non répondues |
| E4 | P1 | Bouton de remise uniquement en bas | capture de code | Barre d'action collante |
| E5 | P1 | Minuteur blanc sur thème sombre | `background: '#fff'` | Utiliser les tokens du thème |
| E6 | P1 | Aucun avertissement avant de quitter | à vérifier | Confirmation `beforeunload` |
| E7 | P2 | Résultat sans ventilation par domaine | feedback par question | Score par domaine CCNA |
| E8 | P2 | Pas de sauvegarde de progression | état local | Reprise après rechargement |

---

### F. Connexion et inscription

**Ce qui marche**
- Deux colonnes claires.
- Champs étiquetés.
- Message de longueur du mot de passe.

**Constats**

| # | Sévérité | Constat | Recommandation |
|---|---|---|---|
| F1 | P1 | Quatre champs sur l'inscription, sans indicateur de force | Ajouter un retour progressif |
| F2 | P1 | Pas de bouton afficher/masquer le mot de passe | Ajouter |
| F3 | P1 | Pas de mention de conditions ni de confidentialité | Ajouter une ligne explicite |
| F4 | P2 | Panneau marketing très long sur mobile | Réduire à une phrase |
| F5 | P2 | Erreurs de champ non observées | Validation en ligne, message sous le champ |

---

### G. Tableau de bord

Non observé en rendu. Revue de code seulement. Points à vérifier :

- hiérarchie entre reprise, progression et badges ;
- nombre d'actions concurrentes ;
- lisibilité de la série et de l'XP ;
- état vide pour un nouveau compte.

---

### H. Header et footer

| # | Sévérité | Constat | Recommandation |
|---|---|---|---|
| H1 | P1 | « Parcours » et « Cours » redondants | Une seule entrée |
| H2 | P1 | Pas de recherche | Recherche globale |
| H3 | P1 | Ordre des titres du footer invalide | Corriger h4 → h3 |
| H4 | P2 | `aria-label` de marque incomplet | Aligner sur le texte visible |
| H5 | P2 | CTA « Commencer » en doré, identique partout | Un seul style d'action |

---

## 5. Parcours utilisateurs

### P1 — Nouveau visiteur

1. Accueil : promesse claire, mais chiffres faux.
2. Il ne voit aucun contenu réel.
3. Il clique « Commencer » ou « Cours ».
4. Catalogue : 13 cartes identiques, pas de niveau.
5. Il choisit au hasard.
6. Page cours : CTA, programme, mais pas d'objectif.
7. Leçon : lecture large, sans sommaire.
8. Quiz : mur de questions.

**Frictions majeures** : preuve absente, choix du cours, lecture, quiz.

### P2 — Étudiant qui révise

1. Il cherche « OSPF » : pas de recherche globale.
2. Il ouvre le catalogue, filtre « Routage ».
3. Il trouve la leçon, mais pas de reprise ni de statut.
4. Il quitte sans savoir où il en est.

**Frictions** : recherche, reprise, progression.

### P3 — Candidat CCNA

1. Il cherche les examens blancs.
2. Page examen : « 1 leçon » au lieu de « 2 examens ».
3. Il s'inscrit pour voir.
4. Examen : 60 questions d'un bloc, pas de palette.
5. Résultat : score global, pas de domaines faibles.

**Frictions** : découverte, crédibilité, conditions d'examen, diagnostic.

---

## 6. Accessibilité

### Résultats Lighthouse

| Page | Accessibilité | Bonnes pratiques | SEO |
|---|---|---|---|
| Accueil | 94 | 100 | 100 |
| Catalogue | 95 | 100 | 100 |
| Leçon | 98 | 100 | 100 |

### Échecs automatiques

| Règle | Pages | Détail |
|---|---|---|
| `color-contrast` | accueil, catalogue | 10 nœuds ; 4,25:1 et 4,43:1 |
| `heading-order` | accueil, catalogue, leçon | `h4` du footer après `h2` |
| `label-content-name-mismatch` | accueil, catalogue, leçon | lien de marque, texte visible non inclus |

### Points manuels

- Tailles de texte sous 13 px.
- Chrono du quiz en blanc sur fond sombre.
- Blocs de code sans alternative copiable.
- Aucun lien d'évitement (« aller au contenu ») observé.
- Focus visible présent sur les liens, à vérifier sur les cartes et champs.

### Cible

- WCAG 2.2 AA.
- Contraste ≥ 4,5:1 pour tout texte, ≥ 3:1 pour les composants.
- Taille minimale 13 px, corps 16 px.
- Navigation complète au clavier.
- Lighthouse accessibilité ≥ 98 sur les trois pages.

---

## 7. Priorisation

### P0 — Corriger avant toute refonte visuelle

| # | Action | Écran | Effort |
|---|---|---|---|
| 1 | Corriger les chiffres de l'accueil | Accueil | 1 h |
| 2 | Aligner FAQ et inscription | Contenu | 30 min |
| 3 | Contraste et tailles de texte | Global | 3 h |
| 4 | Largeur et typographie de lecture | Leçon | 4 h |
| 5 | Boutons copier sur les blocs de code | Leçon | 3 h |
| 6 | Sommaire et navigation de leçon | Leçon | 1 j |
| 7 | Pagination ou une question par écran | Quiz | 2 j |
| 8 | Palette de questions + revue | Examens | 2 j |

### P1 — Structure et cohérence

| # | Action | Effort |
|---|---|---|
| 9 | Design system : tokens, composants, états | 1 j |
| 10 | Header unique avec recherche | 1 j |
| 11 | Catalogue : filtres, tri, niveaux, progression | 1,5 j |
| 12 | Page cours : objectifs, prérequis, programme détaillé | 1 j |
| 13 | Refonte de l'accueil en 5 blocs | 1 j |
| 14 | Correction de l'ordre des titres et des libellés | 2 h |

### P2 — Finition

| # | Action | Effort |
|---|---|---|
| 15 | Motion : 3 durées, 1 courbe, zéro boucle | 3 h |
| 16 | Résultat par domaine CCNA | 1 j |
| 17 | Inscription : force du mot de passe, affichage, conditions | 3 h |
| 18 | États vides, erreurs, chargements | 1 j |
| 19 | Tests 360 / 768 / 1280 / 1440 | 4 h |

---

## 8. Recommandations de refonte

### Design system

- **Couleur** : 3 neutres + 1 accent + 2 sémantiques. Aucun dégradé décoratif.
- **Typographie** : 5 tailles utiles (13, 16, 18, 24, 32). Lecture longue en 18 px / 1,7.
- **Espacement** : échelle 4 px.
- **Rayons** : 4 px pour les contrôles, 8 px pour les cartes.
- **Ombres** : une seule, réservée aux éléments flottants.
- **Composants** : bouton, champ, carte, encadré, code, tableau, progression, onglet, badge, fil d'Ariane.

### Modèles d'écran

1. **Leçon** : 720 px + sommaire, blocs normalisés, quiz de fin.
2. **Catalogue** : filtres à gauche, cartes enrichies.
3. **Cours** : objectifs, prérequis, programme, CTA unique.
4. **Examen** : une question à la fois, palette, revue, résultat par domaine.

### Motion

- 120 ms : retour immédiat.
- 220 ms : composant.
- 320 ms : page.
- Courbe unique `cubic-bezier(0.2, 0, 0, 1)`.
- Aucune animation en boucle.
- `prefers-reduced-motion` respecté.

### Contenu

- Remplacer les promesses par des preuves.
- Une phrase par idée.
- Chiffres calculés, jamais écrits en dur.
- Un seul vocabulaire : « cours », « leçon », « quiz », « examen ».

---

## 9. Indicateurs de succès

À mesurer avant et après :

| Indicateur | Cible |
|---|---|
| Taux d'inscription depuis l'accueil | +20 % |
| Temps avant première leçon | < 90 s |
| Taux de complétion de la première leçon | > 60 % |
| Taux de lancement du quiz de fin | > 40 % |
| Taux de complétion d'un examen blanc | > 70 % |
| Lighthouse accessibilité | ≥ 98 |
| Textes sous 13 px | 0 |
| Contraste < 4,5:1 | 0 |

---

## 10. Annexe — mesures

| Mesure | Accueil | Catalogue | Leçon |
|---|---|---|---|
| Nœuds de texte < 13 px | 47 | 35 | 9 |
| Plus petite police | 8 px | 8 px | 8 px |
| H1 | 48 px | 28,8 px | 36 px |
| Corps | 14,4 px | 13,28 px | 16 px |
| Largeur du paragraphe | — | — | 937 px |
| Blocs `<pre>` | — | — | 31 |
| Boutons copier | — | — | 0 |
| Contraste minimal détecté | 4,25:1 | 4,25:1 | conforme |
| Lighthouse accessibilité | 94 | 95 | 98 |

---

## Conclusion

Trois corrections avant toute refonte :

1. Arrêter d'afficher des chiffres faux.
2. Rendre la leçon confortable à lire et à copier.
3. Rendre l'examen utilisable : une question à la fois, navigation, revue.

Le reste — palette, animations, cartes — est secondaire tant que ces trois points ne sont pas réglés.

---

## 11. Suivi des corrections

### Lot 0 — P0 (fait, commit `e44c892`)

| # | Correction | État |
|---|---|---|
| 1 | Chiffres de l'accueil calculés depuis la base | fait |
| 2 | FAQ alignée sur l'inscription libre | fait |
| 3 | Contraste et tailles minimales de texte | fait |
| 4 | Lecture de la leçon : 46 rem, 18 px, 1,75 | fait |
| 5 | Boutons copier sur les blocs de code (31/31) | fait |
| 6 | Sommaire et navigation de leçon | existant, conservé |
| 7 | Ordre des titres et nom accessible de la marque | fait |
| 8 | Lighthouse accessibilité 100 sur accueil, catalogue, leçon | fait |

### Lot 1 — Examens (fait)

| # | Correction | État |
|---|---|---|
| E1 | Une question par écran au lieu de 60 d'un bloc | fait |
| E2 | Palette numérotée : répondue, vide, marquée | fait |
| E3 | Écran de revue avant remise, avec questions sans réponse | fait |
| E4 | Navigation précédent/suivant et barre de progression | fait |
| E5 | Chrono dans les tokens du thème | fait |
| E6 | Avertissement avant de quitter l'épreuve | fait |
| E8 | Reprise après rechargement (copie et échéance) | fait |
| — | Page dédiée par examen, hors tableau de bord | fait |

Reste ouvert : E7, ventilation du résultat par domaine CCNA. Les questions ne portent pas encore de métadonnée de domaine ; cela demande d'enrichir les 120 questions puis de republier les évaluations.
### Lot 2 — Catalogue (fait)

| # | Correction | État |
|---|---|---|
| B1 | Niveau et durée réelle sur chaque carte | fait |
| B2 | État de progression par cours (inscrit) | fait |
| B3 | Filtres en axes : thème, niveau, progression | fait (durée en tri, les cours font tous 36–39 min) |
| B4 | Tri : recommandé, durée, progression, A→Z | fait |
| B5 | État vide avec réinitialisation | fait |
| B6 | Action adaptée : Découvrir / Continuer / Revoir | fait |

Note : la durée est calculée depuis le contenu des leçons (200 mots/min), plus depuis un compteur forfaitaire. Le filtre de durée a été remplacé par « Ma progression », la distribution réelle (36–39 min) ne permettant pas de bandes utiles.
### Lot 3 — Page cours (fait)

| # | Correction | État |
|---|---|---|
| C1 | Objectifs du parcours rédigés par cours | fait |
| C2 | Prérequis et public visé affichés | fait |
| C3 | Programme détaillé : objectifs de chaque leçon dépliables | fait |
| C4 | Durée réelle par leçon et durée totale | fait |
| C5 | Niveau et durée dans l’en-tête | fait |
| C6 | CTA principal unique : s’inscrire, commencer, reprendre ou revoir | fait |

Les fiches d’objectifs vivent dans `src/lib/courses/outline.ts`. Les objectifs de leçon sont extraits du bloc « Objectifs » du markdown, sans duplication de contenu.
### Lot 4 — Accueil (fait)

| # | Correction | État |
|---|---|---|
| A1 | Chiffres calculés depuis la base, questions et examens compris | fait |
| A2 | Un seul CTA primaire, catalogue en lien texte | fait |
| A3 | Aperçu d’une leçon réelle avec extrait et objectifs | fait |
| A4 | Accueil réduit à 5 blocs | fait |
| A5 | Pilule décorative remplacée par un repère factuel | fait |
| A6 | Métadonnées à 13 px minimum | fait |

Structure : promesse et preuve, trois points d’entrée, aperçu de leçon, six domaines CCNA avec leurs poids, résultat et CTA final. La FAQ quitte l’accueil et vit sur `/faq` ; le pied de page pointe vers cette page.
### Lot 5 — Header et navigation (fait)

| # | Correction | État |
|---|---|---|
| H1 | Une seule entrée « Cours », fin du doublon Parcours / Cours | fait |
| H2 | Recherche globale : barre dans les deux en-têtes, page `/recherche` | fait |
| H5 | Un seul bouton primaire par en-tête | fait |

La recherche porte sur les titres de parcours et de leçons. Résultats groupés, suggestions, état vide et lien vers le catalogue. Sur petit écran, la barre laisse place à un lien « Recherche » dans la navigation.
### Lot 6 — Leçon (fait)

| # | Correction | État |
|---|---|---|
| L1 | Sommaire des sections de la leçon, ancres stables | fait |
| L2 | Navigation précédent/suivant collante en bas de lecture | fait |
| L3 | Encadré « À retenir » extrait du résumé de la leçon | fait |
| L4 | Lien vers le quiz du parcours en fin de leçon | fait |
| L5 | Titre dupliqué dans le markdown retiré | fait |
| L6 | Listes et sous-titres rendus correctement | fait |

Le sommaire liste les sections `##` et pointe vers des ancres stables, avec un décalage qui tient compte de l’en-tête fixe. Le bloc « Résumé » devient un encadré « À retenir » ; les sections qui le suivent restent dans le flux. Les quiz de parcours sans durée s’ouvrent désormais : le lecteur d’examen affiche « Sans chrono » et ne soumet plus à zéro.
### Lot 7 — Tableau de bord (fait)

| # | Correction | État |
|---|---|---|
| D1 | Bloc « Reprendre » avec la prochaine leçon et un lien direct | fait |
| D2 | Progression réelle par parcours : leçons terminées, pourcentage, durée | fait |
| D3 | Liste compacte « Mes parcours » au lieu de cartes répétées | fait |
| D4 | États vides distincts : aucun parcours, parcours terminé, catalogue vide | fait |
| D5 | Statistiques alignées sur les données réelles, plus de doublon XP | fait |

Le bloc de reprise choisit le parcours commencé mais non terminé, puis le premier parcours non commencé. La liste affiche les parcours dans l'ordre de lecture : commencés, à commencer, terminés. Les recommandations sont triées par niveau, débutant d'abord. La page `/dashboard/learning` garde ses regroupements « En cours » et « Terminés ».
### Lot 8 — Résultat d'examen (fait)

| # | Correction | État |
|---|---|---|
| R1 | Score lisible, jauge avec repère du seuil | fait |
| R2 | Écart au seuil et évolution depuis la tentative précédente | fait |
| R3 | Énoncé de chaque question dans la correction | fait |
| R4 | Historique des tentatives avec réussite, écart et meilleur score | fait |
| R5 | Dernière correction conservée et consultable sans refaire l'épreuve | fait |
| R6 | Brouillons et résultats isolés par compte | fait |

La correction affiche l'énoncé, la réponse donnée, la bonne réponse et l'explication. Le filtre « À revoir seulement » limite la liste aux erreurs. La jauge place le seuil sur 100 et le résumé calcule les points manquants. L'historique reste limité aux cinq dernières tentatives. Les données locales sont préfixées par l'identifiant de l'élève : un brouillon ou un résultat ne peut plus fuiter vers un autre compte du même navigateur. La ventilation par domaine reste hors périmètre : `AssessmentQuestion` n'expose pas de domaine.
### Lot 9 — Responsive et accessibilité globale (fait)

| # | Correction | État |
|---|---|---|
| A1 | Lien d'évitement global vers le contenu principal | fait |
| A2 | Cible de focus unique `#main-content` sur toutes les pages | fait |
| A3 | Anneau de focus visible sur liens, boutons, champs et menus | fait |
| A4 | Respect de `prefers-reduced-motion` | fait |
| A5 | En-tête membre replié et non collant sous 1000 px | fait |
| A6 | Suppression du débordement horizontal de 360 à 1280 px | fait |
| A7 | Barres collantes d'examen et de correction correctement ancrées | fait |
| A8 | Menu mobile : libellé, fermeture Échap, focus rendu | fait |

Le lien d'évitement est monté dans `app/layout.tsx`. Il est le premier élément focalisable, glisse à l'écran au focus et place le focus sur `main#main-content`. Les 16 pages portent `tabIndex={-1}` sur `<main>` pour recevoir ce focus. `globals.css` ajoute un anneau doré de 2 px sur tous les contrôles interactifs et coupe animations et transitions quand l'utilisateur demande moins de mouvement.

Sous 1000 px, l'en-tête membre passe sur deux rangées (marque et compte, puis navigation) et cesse d'être collant. Cela libère 157 px de hauteur sur mobile et évite le recouvrement avec les barres collantes d'examen. La grille du lecteur de leçon utilisait `1fr` : une ligne de code large portait la page à 677 px sur un écran de 390 px. Le correctif `minmax(0, 1fr)` et `min-width: 0` sur l'article ramène la largeur au viewport. Le menu mobile expose un libellé Ouvrir/Fermer, se ferme sur Échap et rend le focus au résumé.

Vérifié sur onze pages à 360, 390 et 768 px : aucun débordement horizontal, un seul `h1` par page, toutes les images ont un texte alternatif. Lighthouse : 100 en accessibilité sur accueil, cours, leçon, recherche, FAQ, connexion, quiz et tableau de bord, zéro échec.

### Lot 10 — États globaux et messages de formulaire (fait)

| # | Correction | État |
|---|---|---|
| B1 | Squelette de chargement global, sans saut de mise en page | fait |
| B2 | Page d'erreur de route avec Réessayer et retour à l'accueil | fait |
| B3 | Filet de sécurité `global-error` pour une panne du layout racine | fait |
| B4 | Page 404 cohérente avec la marque et le thème sombre | fait |
| B5 | Messages de formulaire unifiés : ton, rôle et association au champ | fait |
| B6 | Messages d'administration avec tons succès, erreur et information | fait |
| B7 | États vides homogènes : icône, titre, texte et action | fait |

Le chargement global vit dans `app/loading.tsx`. Il affiche un squelette neutre : sur-titre, titre, lignes de texte et trois cartes. Le bloc reste sous `role="status"` avec un libellé « Chargement de la page » ; les formes animées sont masquées aux lecteurs d'écran. L'animation du dégradé s'arrête sous `prefers-reduced-motion`.

`app/error.tsx` couvre les erreurs de route : icône, titre, explication, référence technique facultative, bouton Réessayer et retour à l'accueil. `app/global-error.tsx` reste autonome, avec styles en ligne, pour les pannes qui cassent le layout racine. `app/not-found.tsx` réutilise le même bloc `nl-status` et propose l'accueil ou le catalogue.

Les formulaires de connexion, d'inscription, de mot de passe et de récupération partagent la même famille `nl-message`. Un message d'erreur porte `role="alert"` et un identifiant relié par `aria-describedby` aux champs concernés. Les champs en erreur exposent aussi `aria-invalid`. Les gestionnaires d'administration utilisent désormais `FeedbackMessage` : ton `success`, `error` ou `info`, rendu par `data-tone`, avec `role="alert"` pour une erreur et `role="status"` sinon.

Les états vides du catalogue, de la recherche, du tableau de bord, des parcours, des leçons et des certificats suivent le même bloc `nl-empty` : icône ronde, titre, phrase utile et action quand une suite existe. La recherche infructueuse propose le catalogue ; un parcours non publié ramène aux cours ; une base absente explique l'indisponibilité sans page blanche.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, route inconnue en 404 avec le nouveau bloc, accueil en 200 après compilation CSS.

### Lot 11 — Performance perçue et stabilité visuelle (fait)

| # | Correction | État |
|---|---|---|
| C1 | Inter et Space Grotesk auto-hébergées par `next/font` | fait |
| C2 | Zéro requête vers Google Fonts à l'exécution | fait |
| C3 | `font-display: swap` et métriques de repli ajustées | fait |
| C4 | Gouttière de barre de défilement stable entre les pages | fait |
| C5 | Compression activée et en-tête `X-Powered-By` retiré | fait |
| C6 | Imports Lucide optimisés au build | fait |

Les tokens `--nl-font-body` et `--nl-font-heading` nommaient Inter et Space Grotesk, mais aucune fonte n'était chargée : le navigateur retombait sur Segoe UI ou `system-ui`. `app/layout.tsx` charge maintenant les deux familles avec `next/font/google`. Next télécharge les fichiers au build, les sert depuis `/_next/static/media` et pose les variables `--font-inter` et `--font-space-grotesk` sur `<html>`. Deux fichiers WOFF2 suffisent : environ 47 Ko et 22 Ko en développement. Aucun appel réseau ne part vers Google à l'exécution.

`display: "swap"` affiche immédiatement la fonte de repli, puis remplace sans texte invisible. Next ajuste les métriques de la fonte de secours pour limiter le décalage. `scrollbar-gutter: stable` réserve la gouttière : une page courte ne se décale plus quand on passe à une page longue, et inversement.

`next.config.ts` active `compress`, coupe `poweredByHeader` et limite les imports de `lucide-react` aux icônes réellement utilisées. Le projet n'embarque aucune image bitmap : les icônes sont des SVG en ligne, donc pas de dimension manquante ni de saut de mise en page. Les transitions restent sous 500 ms et `prefers-reduced-motion` les neutralise.

Vérifié : `tsc --noEmit` propre, build de production réussi, accueil et sept routes en 200, `document.fonts.check('16px Inter')` et `document.fonts.check('16px "Space Grotesk"')` à vrai, deux requêtes WOFF2 en 200, `scrollbar-gutter` calculé à `stable`. Lighthouse : 100 accessibilité, bonnes pratiques et SEO sur l'accueil. Trace de production : zéro tâche longue, premier rendu puis LCP local en 599 ms.

### Lot 12 — Micro-interactions et finitions visuelles (fait)

| # | Correction | État |
|---|---|---|
| D1 | Lien de navigation courant visible au clavier et à la souris | fait |
| D2 | Débordement de la barre de défilement neutralisé dans les états de survol | fait |
| D3 | Cartes, cours et points d'entrée réagissent au survol et au focus | fait |
| D4 | Boutons : flèche animée et enfoncement bref au clic | fait |
| D5 | Pastilles et menus mobiles avec retour tactile | fait |
| D6 | Entrée de page douce sans retard de premier rendu | fait |
| D7 | Options de questionnaire et sommaire avec anneau de focus visible | fait |
| D8 | Transitions limitées aux propriétés utiles | fait |

La navigation principale marque désormais la page courante avec un fond doré et un liseré interne. Le même signal existe dans le panneau mobile. L'ouverture du panneau ajoute une apparition de 160 ms ; le bouton d'ouverture change de teinte à l'état ouvert, au survol et à l'appui.

Les cartes de cours, les cartes génériques et les points d'entrée montent de 3 px au survol, dessinent un liseré doré et projettent une ombre. Leur icône se soulève et pivote de 3 degrés. Au clavier, `:focus-within` produit le même liseré sans dépendre de la souris. Les boutons translatent la flèche vers la droite ou vers le haut-droite et s'enfoncent légèrement (`scale(0.985)`) au clic. Les pastilles de filtre et le bouton de menu répondent aussi à l'appui. Sous `hover: none`, tous les déplacements de survol sont annulés : le tactile ne garde que les états actifs et le focus.

Chaque `main#main-content` entre avec une opacité de 78 % vers 100 % en 240 ms. Le texte reste lisible dès la première image : aucun élément ne démarre à zéro, donc aucun retard de LCP. Le bloc `prefers-reduced-motion` de `src/styles/globals.css` ramène déjà toutes les durées à 0,01 ms. Les transitions nomment leurs propriétés (`transform`, `border-color`, `background-color`, `color`, `box-shadow`) au lieu de `all`.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, transitions calculées sur les cartes (`transform, border-color, box-shadow`), animation de page active, variable de focus sur les options, styles compilés et routes en 200.

### Lot 13 — Confort de lecture des leçons longues (fait)

| # | Correction | État |
|---|---|---|
| E1 | Tableaux Markdown rendus en vrai tableau accessible | fait |
| E2 | Tableau large contenu dans une zone défilable au clavier | fait |
| E3 | Alignements gauche, centre et droite pris en charge | fait |
| E4 | Barre de progression de lecture fixe en haut de page | fait |
| E5 | Sommaire de leçon qui suit la section visible | fait |
| E6 | Section courante marquée avec `aria-current="location"` | fait |
| E7 | Sommaire long limité en hauteur et défilable | fait |
| E8 | Texte courant et titres avec césure équilibrée | fait |

Le rendu Markdown accepte maintenant les tableaux GFM : ligne d'en-tête, ligne de séparation `---`, puis lignes de données. Chaque tableau vit dans `src/lib/markdown.tsx` sous la forme d'une zone `role="region"` avec `tabIndex={0}` et un libellé qui reprend les en-têtes. La zone défile horizontalement quand le tableau dépasse la largeur disponible. Les en-têtes utilisent `scope="col"`. Les cellules gardent le gras, le code et les liens en ligne. Les alignements `:---`, `:---:` et `---:` sont traduits en attributs `data-align` puis en styles.

`src/components/lesson/ReadingProgress.tsx` ajoute une barre fixe de 3 px. Elle lit `scrollY`, `scrollHeight` et `innerHeight`, puis écrit `scaleX` via `requestAnimationFrame`. Elle est `aria-hidden` et reste décorative. `src/components/lesson/LessonSections.tsx` remplace le sommaire statique : il écoute le défilement, choisit le dernier titre passé sous 150 px et pose `aria-current="location"` sur le lien correspondant. Le sommaire est limité à `46vh` et défile au-delà. Le titre actif reçoit un fond doré et une barre gauche pleine.

La typographie de lecture gagne `text-wrap: pretty` sur le texte courant et `text-wrap: balance` sur les titres. Les filets de séparation sont normalisés. Les tableaux ajoutent un fond d'en-tête, des lignes de séparation discrètes et un survol de ligne.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi, leçon en 200. Tableau de test : une zone `region`, quatre en-têtes alignés, `strong` conservé dans une cellule, texte après le tableau intact. Sur la leçon réelle : 15 entrées de sommaire, section active mise à jour, progression `scaleX` de 0 à 0,999 après défilement complet.

### Lot 14 — Métadonnées, partage et indexation (fait)

| # | Correction | État |
|---|---|---|
| F1 | Titre et description propres à chaque cours | fait |
| F2 | Titre, description et canonique propres à chaque leçon | fait |
| F3 | Canonique, Open Graph et Twitter unifiés par `pageMetadata` | fait |
| F4 | Image de partage 1200 × 630 aux couleurs du site | fait |
| F5 | Pages privées en `noindex, nofollow` | fait |
| F6 | Canonique des pages privées limité à leur propre URL | fait |
| F7 | Sitemap enrichi des cours et leçons publiés | fait |
| F8 | Monogramme de l'auteur sans requête 404 | fait |
| F9 | `robots.txt` étendu aux pages de recherche et de vérification | fait |

`src/lib/seo.ts` centralise deux fabriques. `pageMetadata` pose le titre, la description, l'URL canonique, `og:type`, `og:url`, `og:image` et la carte Twitter `summary_large_image`. `noIndexMetadata` fait la même chose sans image et ajoute `robots: noindex, nofollow`. Le layout racine ne porte plus de canonique global : chaque page déclare la sienne, et l'accueil garde `/`.

Les pages `/courses/[slug]` et `/courses/[slug]/[lessonSlug]` exposent maintenant `generateMetadata`. Elles lisent le cours et la leçon publiés, puis construisent un titre et une description réels. Exemple vérifié : « Les bases des réseaux informatiques · NETWORKING LEVEL UP » avec canonique `/courses/fondamentaux-reseaux`, puis « Qu'est-ce qu'un réseau ? » avec sa propre URL. En cas d'absence ou de panne, la réponse reste en `noindex` ou vide, sans casser la page.

`public/og-default.png` fournit une carte sombre 1200 × 630 avec monogramme, titre et domaines CCNA. Elle est déclarée dans le layout racine et dans chaque page publique. `robots.txt` bloque `/recherche`, `/verifier/` et `/certificats/` en plus des espaces privés. Le sitemap interroge les cours et leçons publiés et passe de 4 à 66 URL sur le jeu de données actuel ; il est régénéré toutes les heures (`revalidate = 3600`) et retombe sur les pages statiques si la base est indisponible.

`CreatorPhoto` rend directement le monogramme « MG » avec `role="img"` et un libellé accessible. Aucune requête vers `/creator-gaspard.jpg` ne part plus, donc plus de 404 dans la console.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi, dix routes en 200. Titres, canoniques, `og:url` et `og:image` contrôlés sur l'accueil, le catalogue, un cours, une leçon, la FAQ, l'inscription, la connexion, le tableau de bord et la recherche. Sitemap : 66 URL dont les cours et leçons publiés. Console d'accueil : aucune erreur.

### Lot 15 — Pages légales, contact et liens de pied de page (fait)

| # | Correction | État |
|---|---|---|
| G1 | Page de mentions légales complète | fait |
| G2 | Politique de confidentialité détaillée | fait |
| G3 | Page de contact avec canaux réels | fait |
| G4 | Liens légaux cohérents dans le pied de page | fait |
| G5 | Lien de contact ajouté à la FAQ | fait |
| G6 | Pages légales ajoutées au sitemap | fait |
| G7 | Métadonnées propres à chaque page | fait |
| G8 | Mise en page légale responsive avec sommaire | fait |

`src/components/legal/LegalPage.tsx` fournit une enveloppe commune : barre de navigation, retour à l'accueil, en-tête, date de mise à jour, sommaire latéral et pied de page. Le sommaire devient un bloc statique sous 900 px et chaque titre garde une marge de défilement pour ne pas passer sous l'en-tête. `src/styles/legal-v2.css` porte les styles de lecture, les encadrés et les cartes de contact.

`/mentions-legales` couvre l'éditeur, l'hébergement Vercel et Supabase, la propriété intellectuelle, les données personnelles, la responsabilité et le droit applicable. Un encadré précise l'absence d'affiliation à Cisco et l'absence de garantie de réussite à l'examen. `/confidentialite` détaille les données de compte, de progression et techniques, les finalités, les cookies de session, les destinataires, la conservation, les droits et la sécurité. `/contact` regroupe l'e-mail, WhatsApp et Facebook, avec les informations à fournir, les délais, les demandes de données et le signalement d'une faille. Aucun formulaire factice n'est ajouté : les canaux sont directs.

Le pied de page expose désormais un bloc `nav` « Mentions légales », « Confidentialité » et « Contact » à côté du copyright, et la colonne Ressources pointe vers `/contact`. La FAQ relie sa phrase « Écris-nous » à la page de contact. Le sitemap passe de 66 à 69 URL.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi, trois routes en 200. Sommaires : 7, 9 et 5 entrées. Ancres testées : `#droits` place le titre à 142 px du haut, hors zone masquée. Pied de page : trois liens légaux présents et stylés. Sitemap : 69 URL dont les trois pages. Lighthouse mentions légales : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 16 — Tableau de bord apprenant (fait)

| # | Correction | État |
|---|---|---|
| H1 | Page « Mes parcours » avec titre et description propres | fait |
| H2 | Bandeau de reprise partagé entre les deux tableaux de bord | fait |
| H3 | Prochaine leçon affichée et liée directement sur chaque carte | fait |
| H4 | Barre de progression accessible aux lecteurs d'écran | fait |
| H5 | Sections « À reprendre », « À commencer » et « Terminés » | fait |
| H6 | Durées réelles et temps restant estimé | fait |
| H7 | Suggestions réelles dans l'état vide | fait |
| H8 | Parcours sans leçon publiée isolés dans « Bientôt disponible » | fait |

`src/components/dashboard/ResumePanel.tsx` extrait le bandeau de reprise du tableau de bord. Il affiche l'état (reprendre, commencer ou terminé), la prochaine leçon, la progression et une action directe vers cette leçon. `DashboardView` et `/dashboard/learning` utilisent désormais le même composant.

`CourseCard` accepte une prochaine leçon. La carte affiche « Prochaine leçon : … » et son bouton pointe vers cette leçon au lieu de la page du cours. La barre de progression porte `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` et un libellé qui nomme le cours.

`/dashboard/learning` calcule les durées à partir du contenu publié, puis estime le temps restant. La page sépare les parcours commencés, les parcours jamais ouverts, les parcours terminés et les parcours sans leçon. L'état vide interroge le catalogue et affiche trois suggestions réelles, ordonnées par niveau puis par ordre de catégorie, avec leur nombre de leçons et leur durée. Le titre de l'onglet devient « Mes parcours ».

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi. Compte de test temporaire, supprimé après contrôle : 2 parcours, 2 leçons terminées, prochaine leçon correcte, durées 39 et 37 min, 50 % et 0 %, liens directs vers `tcp-ip-encapsulation` et `anatomie-adresse-ipv4`, temps restant 57 min. État vide : trois cartes réelles, 4 leçons et 37 à 39 min. État terminé : parcours classé dans « Terminés », bouton « Voir le parcours ». Mobile 360 px : aucune largeur dépassée, grille sur une colonne. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 17 — Résultat de quiz (fait)

| # | Correction | État |
|---|---|---|
| I1 | Score et seuil sur une jauge lisible | fait |
| I2 | Bonnes, fausses et sans réponse comptées séparément | fait |
| I3 | Écart avec la tentative précédente et meilleur score | fait |
| I4 | Énoncé de chaque question dans la correction | fait |
| I5 | Réponse donnée et bonne réponse côte à côte | fait |
| I6 | Filtre « À revoir seulement » avec compteur | fait |
| I7 | Bloc « Révision ciblée » vers les leçons du parcours | fait |
| I8 | Focus et annonce du résultat après correction | fait |

La correction du quiz de parcours (`QuizRunner`) reprend le niveau de l'examen blanc. Le score est complété par une jauge avec repère de seuil. Quatre compteurs séparent les bonnes réponses, les fausses, les questions sans réponse et l'XP. Le message compare le score à la tentative précédente et signale un meilleur score.

Chaque question corrigée affiche désormais son énoncé, la réponse donnée, la bonne réponse et l'explication. Le bouton « À revoir seulement » filtre la liste sur les questions ratées. Un bloc « Révision ciblée » nomme les numéros à reprendre et renvoie vers `#programme` pour rouvrir les leçons.

Après correction, le titre du résultat reçoit le focus et un contour visible. Le bloc est une `section` nommée par ce titre, et non plus une `div role="status"` qui aurait annoncé tout le contenu d'un coup.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi. Compte de test temporaire, supprimé après contrôle. Première tentative : 70/100, 7 bonnes, 3 fausses, 0 sans réponse, +20 XP, questions 2, 5 et 7 listées. Filtre : 3 éléments affichés puis 10. Deuxième tentative : 10/100, classe `nl-result--low`, « −60 points par rapport à ta tentative précédente », 9 questions à revoir. Énoncés, réponses données, bonnes réponses et explications présents. Focus sur le titre « Quiz validé ». Mobile 360 px : aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 18 — Fin de leçon et navigation (fait)

| # | Correction | État |
|---|---|---|
| J1 | Panneau « Fin de leçon » au lieu d'un bouton isolé | fait |
| J2 | État terminé distinct : pastille verte et « Marquer à revoir » | fait |
| J3 | Prochaine leçon nommée et liée | fait |
| J4 | Message de progression annoncé | fait |
| J5 | Sommaire, compteur et barre latérale rafraîchis sans rechargement | fait |
| J6 | Carte d'évaluation adaptée au quiz ou à l'examen chronométré | fait |
| J7 | Barre de navigation basse sortie du flux flottant | fait |

`LessonCompleteButton` devient un panneau de fin de lecture. À l'état ouvert, il affiche « Leçon lue ? », une phrase d'action et le bouton « Marquer comme terminée ». À l'état terminé, il montre une pastille « Terminée », un bouton secondaire « Marquer à revoir » et un bouton primaire « Leçon suivante ». La prochaine leçon est nommée une fois dans le texte « Ensuite : … » et une fois dans le nom accessible du bouton.

Après l'enregistrement, `router.refresh()` met à jour le sommaire, le compteur `x/y leçons terminées`, la coche de la leçon et la progression du parcours. Le défilement est conservé : l'utilisateur reste en fin de leçon. Le message de confirmation utilise `role="status"`.

La carte d'évaluation lit `time_limit_seconds`. Elle affiche « Évaluation du parcours » avec « Répondre au quiz », ou « Examen blanc · chronométré » avec la durée et « Passer l'examen ». La barre de navigation basse n'est plus `position: sticky` : elle reste dans le flux et ne recouvre plus le texte ni la carte d'évaluation.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi. Compte de test temporaire, supprimé après contrôle. État initial : « Leçon lue ? », « Ensuite : Le modèle OSI en 7 couches », 0/4 terminées. Après validation : « Leçon terminée », pastille verte, prochaine leçon, 1/4 terminées, coche verte dans le sommaire, 25 % sur la page du parcours, défilement conservé. Après « Marquer à revoir » : retour à « Leçon lue ? », 0/4, message « Leçon marquée à revoir. ». Mobile 360 px : panneau et barre à 313 px, aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 19 — Page cours : inscription, reprise et choix du parcours (fait)

| # | Correction | État |
|---|---|---|
| K1 | Visiteur : compte gratuit, aperçu et lien de connexion contextuel | fait |
| K2 | Carte de progression avec valeurs annoncées | fait |
| K3 | Prochaine leçon et pourcentage affichés en clair | fait |
| K4 | Après inscription, le bouton mène directement à la première leçon | fait |
| K5 | Carte latérale d'inscription alignée sur le parcours | fait |
| K6 | État terminé : « Revoir le cours » et certificat | fait |

La page cours sépare maintenant trois publics. Le visiteur voit « Créer un compte gratuit », « Lire l'aperçu gratuit » et une note « Compte gratuit · déjà inscrit ? Se connecter » qui conserve la destination via `next`. L'apprenant non inscrit voit le bouton d'inscription, puis un lien vers la première leçon.

`EnrollButton` accepte `continueHref` et `continueLabel`. Après confirmation de l'inscription, il remplace le bouton par un lien primaire vers la prochaine leçon. L'apprenant ne reste plus devant un bouton mort.

L'en-tête du parcours affiche « Prochaine leçon : … · 50 % terminé », ou « Parcours terminé · 4/4 leçons ». La carte de progression porte `role="progressbar"`, `aria-valuenow`, `aria-valuetext` et le nom du cours. Les compteurs restent « Leçons », durée, évaluations et niveau.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi. Compte de test temporaire, supprimé après contrôle. Visiteur : deux actions, note et lien `next` corrects. Après connexion sans inscription : « S'inscrire gratuitement », note « Inscription gratuite · toutes les leçons et l'évaluation débloquées. ». Après inscription : « Commencer le parcours », « Voir le programme », progression 0 %, 1 évaluation. À 2/4 : « Reprendre » vers `tcp-ip-encapsulation`, note « 50 % terminé », barre à 50. À 4/4 : « Revoir le cours », « Mon certificat », note « Parcours terminé · 4/4 leçons », barre à 100. Mobile 360 px : héros 313 px, barre et note 260 px, aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 20 — Tableau de bord : vue d'ensemble, activité et prochaines étapes (fait)

| # | Correction | État |
|---|---|---|
| L1 | Résumé réel dans l'en-tête : parcours, leçons, temps restant | fait |
| L2 | Panneau de reprise seulement si un parcours reste à finir | fait |
| L3 | Panneau « Tous tes parcours sont terminés » avec sortie vers le catalogue | fait |
| L4 | Bande d'activité des 7 derniers jours, accessible | fait |
| L5 | Total de leçons terminées cette semaine | fait |
| L6 | Note de temps de lecture restant sous les stats | fait |
| L7 | Badges : nom, description et verrou visibles | fait |
| L8 | Mes parcours limité à 3, compteur vers la vue détaillée | fait |
| L9 | Colonnes de tableau de bord contraintes à la largeur mobile | fait |

L'en-tête ne dit plus « Tu progresses » sans chiffre. Il affiche « 1 parcours suivi · 2 leçons terminées · ≈ 18 min de lecture restantes », ou « tout est terminé ».

Le panneau de reprise ne s'affiche plus pour un parcours déjà fini. Si tous les parcours suivis sont terminés, un panneau « Tous tes parcours sont terminés » remplace la reprise et propose le catalogue.

L'activité est calculée côté serveur depuis `lesson_progress.completed_at`, sans nouvelle table. Sept jours sont affichés, avec une barre proportionnelle et un libellé par jour. Chaque jour porte un `aria-label` du type « lun. : 1 leçon terminée ». Les barres et libellés visuels sont masqués aux lecteurs d'écran pour éviter la double lecture.

Les badges affichent maintenant leur nom et leur description. Un badge non obtenu montre un cadenas et la mention « À débloquer · … ». L'infobulle `title` seule est supprimée.

La liste « Mes parcours » est limitée à trois entrées. Le lien de tête devient « Tout voir (4) » quand d'autres parcours existent. La grille `.nl-dash__col` reçoit `grid-template-columns: minmax(0, 1fr)` : les panneaux ne dépassent plus la largeur mobile.

Vérifié : `tsc --noEmit` propre, `npm test` 31/31, build de production réussi. Compte de test temporaire, supprimé après contrôle. Sans inscription : 7 jours d'activité, message « Aucune leçon terminée cette semaine… », badges 0/6 avec « À débloquer », note « Inscris-toi à un parcours… ». À 2/4 : « 1 parcours suivi · 2 leçons terminées · ≈ 18 min de lecture restantes », reprise 50 %, activité 2 leçons sur deux jours, badge « Premier pas » obtenu, 5 verrouillés, stats 0/1/2. À 4/4 : panneau « Tous tes parcours sont terminés », 4 leçons cette semaine, stats 1/1/4, note « Toutes les leçons de tes parcours sont terminées. ». Mobile 360 px : panneaux 313 px, 7 jours à 32 px, aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 21 — Recherche et catalogue : filtres, tri et résultats vides (fait)

| # | Correction | État |
|---|---|---|
| M1 | Recherche insensible aux accents et à la casse | fait |
| M2 | Recherche sur titre, description, thème et niveau | fait |
| M3 | Résultats classés par pertinence quand la recherche est active | fait |
| M4 | Filtres actifs affichés en pastilles supprimables | fait |
| M5 | Compteur de résultats annoncé aux lecteurs d'écran | fait |
| M6 | État vide nommant la recherche et les filtres en cause | fait |
| M7 | Page recherche : parcours, thèmes et leçons | fait |
| M8 | Normalisation et classement couverts par des tests | fait |

`src/lib/search.ts` centralise `normalizeForSearch`, `matchesQuery` et `searchRank`. La normalisation retire les accents, met en minuscules et unifie apostrophes et espaces. « reseaux » trouve donc « réseaux », et « securite » trouve « Sécurité ».

Le catalogue filtre avec `searchRank` sur le titre, la description, le thème et le niveau. Quand la recherche est active et le tri « Recommandé », les titres qui commencent par la requête passent devant, puis les titres qui la contiennent, puis les descriptions.

Les filtres actifs apparaissent sous forme de pastilles : `« reseaux »`, `Débutant`, etc. Chaque pastille porte `aria-label="Retirer le filtre …"` et ne retire que son propre filtre. Le compteur de résultats est un `role="status"` avec `aria-live="polite"`.

L'état vide reprend la requête dans son titre : « Aucun résultat pour « zzz » ». Son texte distingue plusieurs filtres actifs d'un simple mot-clé sans résultat.

La page `/recherche` ne se limite plus aux titres. Elle charge les parcours publiés et leurs leçons, applique la même normalisation, puis trie par pertinence. Les descriptions et les thèmes des parcours participent à la recherche.

Vérifié : `tsc --noEmit` propre, `npm test` 34/34 avec trois nouveaux tests de recherche, build de production réussi. « reseaux » sur le catalogue : 3 parcours, « Les bases des réseaux informatiques » en tête, pastille `« reseaux »`. Deux filtres actifs : 2 pastilles, 3 parcours. Suppression de la pastille : champ vidé. « zzz » : « Aucun résultat pour « zzz » ». `/recherche?q=reseaux` : 4 résultats, 3 parcours et « Découper un réseau en sous-réseaux ». `q=securite` : 5 résultats. `q=vlan` : 5 résultats. `q=zzz` : état vide. Mobile 360 px : aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 22 — Parcours et quiz : consignes, reprise et résultat (fait)

| # | Correction | État |
|---|---|---|
| M1 | Seuil de réussite adapté au format : 60 quiz, 82 examen | fait |
| M2 | Consignes multi-lignes respectées, repli par format | fait |
| M3 | Ligne de format : question, QCM, réponses courtes | fait |
| M4 | Bandeau de reprise avec nombre de réponses et question | fait |
| M5 | Bouton « Recommencer à zéro » qui efface la copie locale | fait |
| M6 | Bandeau de reprise refermable au clavier | fait |
| M7 | Résultat : seuil, écart et historique cohérents | fait |

`src/lib/assessments/passing.ts` fixe le seuil selon le format. Un quiz de parcours se valide à `60/100`, un examen blanc chronométré à `82/100`. La page passe `passingScoreFor(timeLimit)` au composant, et non plus une valeur unique.

L'introduction affiche le format réel : « 10 questions · 7 QCM · 3 réponses courtes · correction immédiate ». Les consignes conservent leurs retours à la ligne (`white-space: pre-line`). Sans consigne, un texte de repli diffère selon la présence du chrono.

À la reprise d'une copie locale, un bandeau `role="status"` annonce « Copie restaurée : 1 réponse enregistrée, question 2 sur 10. » Il propose « Recommencer à zéro », qui efface les réponses, les marques et le stockage local, puis ramène à la première question avec un chrono neuf. Une croix referme le bandeau.

Le résultat reprend le seuil du format. Le mètre porte `aria-label="Score de 0 sur 100, seuil 60"`. Une tentative échouée affiche l'écart restant et l'historique marque « Réussi » ou « Échec » selon le même seuil.

Vérifié : `tsc --noEmit` propre, `npm test` 35/35 avec un test de seuil, build de production réussi. Quiz : « Seuil 60/100 » à l'introduction et au résultat, reprise après rechargement, « Recommencer à zéro » vide la copie. Examen blanc : « Seuil 82/100 », 60 questions, 1:15:00. Mobile 360 px : carte 313 px, aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console. Compte de test temporaire, supprimé après contrôle.

### Lot 23 — Fiche leçon : lecture, sommaire et action de fin (fait)

| # | Correction | État |
|---|---|---|
| M1 | Sommaire replié en haut de leçon sur mobile et tablette | fait |
| M2 | Sommaire latéral masqué sous 900 px | fait |
| M3 | Entrée de sommaire alignée sur le titre « À retenir » | fait |
| M4 | Section active gardée visible dans le sommaire débordant | fait |
| M5 | Repères de lecture visibles avant le contenu | fait |
| M6 | Article nommé par le titre de la leçon | fait |
| M7 | Liens précédent et suivant nommés avec le titre réel | fait |
| M8 | Leçon en cours signalée dans « Dans ce parcours » | fait |
| M9 | Lien « Revenir en haut » en fin de leçon | fait |
| M10 | Dernière leçon : action de fin « Terminer le parcours » | fait |

Sous 900 px, la colonne latérale passait après tout l'article. Le sommaire n'était donc lisible qu'après la leçon. Un bloc `<details>` apparaît maintenant sous l'en-tête : « Sommaire de la leçon, 15 sections ». Il se déplie au clavier, garde les ancres et le suivi de section. Le panneau latéral et les repères sont masqués sur cette largeur, car l'en-tête reprend l'information.

Le titre du sommaire pour la synthèse était repris du Markdown, par exemple « 12. Résumé », alors que la destination affiche « À retenir ». L'entrée dit désormais « À retenir », comme la cible.

Quand le sommaire latéral déborde, la section active est recentrée dans la liste au défilement. L'en-tête affiche « ~11 min de lecture · 15 sections · 1/4 leçons terminées » avant le premier paragraphe, et non plus seulement dans la colonne de droite.

L'article porte `aria-labelledby="lesson-title"`. Les liens précédent et suivant reçoivent le titre de la leçon dans leur nom accessible. La leçon courante est marquée « (en cours) » pour les lecteurs d'écran. Un lien « Revenir en haut » ferme l'article. Sur la dernière leçon, le panneau de fin propose « Terminer le parcours » à côté de « Marquer comme terminée ».

Vérifié : `tsc --noEmit` propre, `npm test` 35/35, build de production réussi. Desktop : sommaire 15 entrées, ancre « 1. Définition » à 104 px sous un en-tête de 73 px, section active « 1. Définition ». « À retenir » pointe vers `#takeaway-title`. Mobile 360 px : sommaire replié visible, panneau latéral et repères masqués, aucun débordement de page. Fin de dernière leçon : « Terminer le parcours », puis « Leçon terminée », message `role="status"`, compteur 1/4. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console. Compte de test temporaire, supprimé après contrôle.

### Lot 24 — Tableau de bord admin : parcours, leçons et quiz (fait)

| # | Correction | État |
|---|---|---|
| M1 | Chiffres de la plateforme en tête du centre de gestion | fait |
| M2 | Navigation par sections : membres, invitation, cours, journal | fait |
| M3 | Recherche de cours insensible aux accents | fait |
| M4 | Filtre de cours par statut et état vide avec remise à zéro | fait |
| M5 | Statuts en français et badges lisibles | fait |
| M6 | Catégories de cours synchronisées avec le catalogue | fait |
| M7 | En-tête de cours : statut, leçons publiées et évaluations | fait |
| M8 | Fiche publique masquée pour un brouillon | fait |
| M9 | Leçons : compteurs, badges et flèches icônes | fait |
| M10 | « Modifier » amène au formulaire et place le focus | fait |
| M11 | Aperçu Markdown replié et compteur de mots | fait |
| M12 | Quiz : compteurs, clé de correction et tentatives repliées | fait |
| M13 | Tentatives chargées à l'ouverture, erreur explicite | fait |
| M14 | Édition d'un quiz publié sans le dépublier | fait |
| M15 | Validation des choix et des réponses avant envoi | fait |

Le centre de gestion ouvre sur quatre chiffres : membres, parcours avec le nombre publié, leçons et évaluations. Une barre de raccourcis mène aux sections. Les compteurs viennent de requêtes `count` côté serveur, sans nouvelle table.

Le catalogue admin accepte « securite » comme « Sécurité » grâce à `matchesQuery`. Un filtre Publiés/Brouillons complète la recherche. L'état vide propose « Effacer les filtres ». Les statuts sont des badges « Publié » ou « Brouillon », et la liste des catégories reprend les onze thèmes du catalogue.

Les routes `POST` et `PATCH` des cours utilisaient encore six catégories. Elles s'appuient maintenant sur `CATEGORY_ORDER` : « Sécurité », « Wi-Fi », « WAN & cloud », « Services IP » et « Révision » sont acceptées. Testé par création puis suppression d'un cours en catégorie `security` : `201`, puis `200`.

La page d'un cours affiche son statut, le nombre de leçons publiées et le nombre d'évaluations. Le lien vers la fiche publique disparaît pour un brouillon, remplacé par « Publie le parcours pour voir sa fiche publique. ».

Les leçons affichent « 1 leçon · 1 publiée · 0 module », un badge par ligne et des flèches icônes. « Modifier » fait défiler jusqu'au formulaire et place le focus sur le titre. L'aperçu Markdown est replié par défaut avec un compteur de mots.

Les quiz affichent « 2 évaluations · 2 publiées », le nombre de questions par carte, la clé de correction et les tentatives dans deux sections repliées. Les tentatives se chargent à l'ouverture et signalent une erreur de chargement. Modifier un quiz publié conserve son statut : avant, l'enregistrement le repassait en brouillon. Les choix en double, les listes hors 2–6 options et les réponses attendues vides sont refusés avant l'appel API.

Vérifié : `tsc --noEmit` propre, `npm test` 35/35, build de production réussi. Centre de gestion : 8 membres, 13 parcours, 49 leçons, 14 évaluations, 13 badges « Publié ». Recherche « securite » : 2 cours. Filtre brouillon : état vide et bouton de remise à zéro. Cours « Examens blancs » : « 2 évaluations · 2 publiées », clé de 60 réponses, tentatives vides. Édition : note « reste publiée ». Mobile 360 px : quatre chiffres sur deux colonnes, aucun débordement. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console. Compte de test temporaire, supprimé après contrôle.

### Lot 25 — Accueil : promesse, preuve et parcours (fait)

| # | Correction | État |
|---|---|---|
| M1 | Réassurance sous les boutons du héros | fait |
| M2 | Compteurs reformulés en « questions d'entraînement » | fait |
| M3 | Nombre, taille et durée des examens lus depuis la base | fait |
| M4 | Aperçu de leçon calculé depuis le contenu publié | fait |
| M5 | Section domaines ancrée et enrichie des compétences couvertes | fait |
| M6 | Liens de navigation et de pied de page alignés sur les sections | fait |
| M7 | Mention « Accès sur invitation » corrigée en « Inscription libre » | fait |
| M8 | Garanties de correction et de progression reformulées | fait |
| M9 | Titre et description d'accueil spécifiques CCNA | fait |
| M10 | Contrôle desktop, mobile 360 px, ancres et Lighthouse | fait |

Le héros précise désormais l'engagement : « Sans carte bancaire · Inscription immédiate · Tout le contenu inclus ». Le chiffre des questions devient « 240 questions d'entraînement », formulation exacte pour les QCM et les réponses courtes.

Les trois points d'entrée ne codent plus en dur les examens. La page compte les évaluations chronométrées et lit leur nombre de questions, leur durée et le seuil de réussite dans `EXAM_PASSING_SCORE`. Aujourd'hui : 2 examens, 60 questions, 75 minutes, 82/100.

L'aperçu de leçon utilise le premier titre publié, sa durée de lecture et le total du parcours. Le composant garde un repli si la base ne répond pas. Aujourd'hui : « Qu'est-ce qu'un réseau ? », ~11 min, 4 leçons · 39 min.

La section des domaines porte l'ancre `#domaines`. Chaque domaine ajoute une ligne de compétences : modèle OSI et adressage, VLAN et STP, routage et OSPF, DHCP et ACL, AAA et couche 2, IPv6 et Ansible. Le pied de page pointe vers cette ancre, non plus vers les points d'entrée. « Comment ça marche » mène à la section renommée « Une leçon, concrètement ».

Le pied de page annonçait « Accès sur invitation », alors que l'inscription est libre et que la FAQ le confirme. La mention devient « Inscription libre ». Les garanties distinguent la correction automatique des QCM de la correction manuelle et la progression liée au compte.

Vérifié : `tsc --noEmit` propre, `npm test` 35/35, build de production réussi. Desktop 1280 px : héros sur deux colonnes, 3 points d'entrée de 382 px, 6 domaines de 1180 px. Mobile 360 px : aucune cible hors écran, aucun débordement. Ancres `#comment`, `#domaines` et `#apropos` à 96 px sous un en-tête de 73 px. Lighthouse : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console.

### Lot 26 — Connexion et inscription (fait)

| # | Correction | État |
|---|---|---|
| M1 | Champ de mot de passe avec affichage et avertissement Verr. maj. | fait |
| M2 | Indicateur de force et critères sous le champ | fait |
| M3 | Erreurs de champ reliées par `aria-invalid` et `aria-describedby` | fait |
| M4 | Focus placé sur le premier champ invalide | fait |
| M5 | Message d'erreur de connexion effacé à la saisie | fait |
| M6 | Récupération : retour neutre, tonalité et annonce | fait |
| M7 | Mise à jour du mot de passe : 12 caractères et confirmation | fait |
| M8 | Conditions et liens légaux sous l'inscription | fait |
| M9 | Marque d'authentification sans débordement à 320 px | fait |
| M10 | Contrôle clavier, Lighthouse et parcours réels | fait |

`PasswordInput` remplace les champs `type="password"` des quatre formulaires. Le bouton affiche ou masque la valeur, expose `aria-pressed` et un libellé qui change. Un message « Verrouillage majuscules activé. » apparaît pendant la saisie, avec `role="status"`.

`password-policy.ts` calcule quatre critères : longueur minimale, majuscule et minuscule, chiffre, symbole. `PasswordStrength` affiche « Trop court », « Faible », « Moyen » ou « Bon », une barre `role="progressbar"` et `aria-valuetext`. À l'inscription : « Bon : 4 critères sur 4 ». Seule la longueur bloque l'API, comme avant.

Les erreurs sont rendues sous chaque champ et reliées par `aria-describedby`. À la soumission invalide, le focus va sur le premier champ fautif. Cas vérifiés : nom, e-mail et mot de passe vides ; confirmation vide ; confirmation différente. Le message de connexion « E-mail ou mot de passe incorrect. » porte `role="alert"` et disparaît dès que la saisie change.

La récupération distingue trois tonalités. Succès : « Si un compte correspond à cette adresse et si l'envoi est disponible, des instructions seront transmises. » avec `role="status"`. Erreur réseau ou serveur : message avec `role="alert"`. Le champ est marqué invalide seulement en cas d'erreur.

La mise à jour du mot de passe exige 12 caractères, comme l'API. Le bouton s'adapte au parcours : « Activer mon compte », « Réinitialiser le mot de passe » ou « Enregistrer le nouveau mot de passe ». Sans lien valide, `/reset-password` et `/auth/complete-account` renvoient vers une explication et des liens de secours.

Sous l'inscription, les mentions légales et la politique de confidentialité sont liées. Les exemples d'adresse montrent `vous@exemple.fr`, plus l'adresse personnelle du créateur.

La marque du panneau mesurait 346 px à 360 px de large et forçait un débordement de 26 px. Sa taille de texte devient fluide sous 900 px. Mesures : 320 px sans débordement (marque 265 px), 360 px (305 px), 414 px (359 px).

Vérifié : `tsc --noEmit` propre, `npm test` 39/39, build de production réussi. Inscription réelle : `POST /api/auth/signup` répond `{"ok":true,"needsConfirmation":false}` puis redirige vers `/dashboard`. Connexion : mot de passe erroné refusé avec alerte, puis `/account/security` atteint. Lighthouse sur `/signup` et `/login` : 100 accessibilité, 100 bonnes pratiques, 100 SEO. Aucune erreur console. Comptes de test supprimés après contrôle.