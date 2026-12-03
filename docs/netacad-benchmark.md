# Benchmarks NetAcad → NETWORKING LEVEL UP

Comparaison des fonctionnalités visibles sur Cisco Networking Academy (NetAcad) avec l'état actuel
de la plateforme, et ce qui est transposable en UX/UI dans notre stack (Next.js + Supabase).

> Méthode : structure publique de NetAcad (catalogue, parcours, modules, quiz/examens, labs Packet Tracer,
> relevé de notes, certificats, badges Credly, outils formateur). Aucun accès à un compte NetAcad n'a été
> utilisé pour ce document. L'objectif n'est pas de copier NetAcad, mais de reprendre les patterns qui
> servent l'apprentissage.

## Légende

- **Effort** : XS < 0,5 j · S 0,5–1 j · M 2–4 j · L 5 j+
- **Priorité** : P1 = fort impact / faible coût, P2 = confort, P3 = différenciation

## 1. Découverte et orientation

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Catalogue filtrable (thème, niveau, durée, langue) | Recherche texte + filtre catégorie | Pas de niveau, durée ni tri | Filtres à facettes (niveau, durée, thème) + tri « recommandé / récent / court » ; compteurs par filtre | S | P1 |
| Fiche cours : objectifs, prérequis, volume horaire | Description + liste des leçons | Objectifs et prérequis non structurés | Bloc « Ce que tu vas apprendre » (3–6 puces), prérequis, durée estimée, niveau, nombre de quiz | S | P1 |
| Aperçu gratuit d'une leçon | Tout est verrouillé sans compte | Pas d'essai avant inscription | Leçon 1 lisible en aperçu (lecture seule), CTA « Créer un compte pour continuer » en fin d'article | S | P1 |
| Parcours métier / career pathways | Recommandations sur le dashboard | Pas de regroupement par objectif | Section « Parcours » : Technicien réseau, Cyber, Débutant — 2–4 cours par parcours | M | P2 |
| Recherche globale | Recherche locale au catalogue | Pas de recherche leçons/quiz | Palette de recherche (Ctrl+K) : cours, leçons, notions | M | P2 |

## 2. Apprentissage

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Découpage en modules/chapitres | Leçons à plat (`sort_order`) | Pas de niveau intermédiaire | Table `modules` (cours → modules → leçons), accordéon avec progression par module | M | P1 |
| Contenus multimédias (vidéo, animations) | Markdown + images | Pas de vidéo ni d'embed | Bloc vidéo (URL/YouTube), transcription repliable, légende | M | P1 |
| « Check Your Understanding » en cours de leçon | Quiz uniquement en fin de cours | Aucune question intégrée au contenu | Directive Markdown `:::check` → mini-question instantanée, sans XP | M | P1 |
| Labs Packet Tracer / sandbox | Absent | Moteur de simulation non transposable | « Ateliers pratiques » : énoncé, topologie en image, étapes cochables, fichier `.pkt` à télécharger | M | P2 |
| Sommaire de leçon (TOC) + lecture confortable | Navigation précédent/suivant présente | Pas de sommaire ni d'ancres | TOC collante à droite (desktop), barre de progression de lecture | S | P2 |
| Notes personnelles / surlignage | Absent | — | Notes privées par leçon (panneau latéral), surlignage local | M | P3 |
| Reprise de lecture précise | « Reprendre » au niveau du cours | Pas d'ancre de reprise | Sauvegarde de la position de scroll + « Continuer où j'étais » | S | P2 |

## 3. Évaluation

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Quiz par module + examen final | Un quiz par cours | Pas de distinction quiz/examen | Champ `kind` (`quiz`/`exam`), écran d'intro avec règles et durée | M | P1 |
| Feedback détaillé + explication | Correct/incorrect + score | Ni bonne réponse ni explication | Révéler la bonne réponse et une explication par question (option admin) | M | P1 |
| Politique de tentatives | Historique 5, XP anti-farm | Pas de limite ni de note retenue | Paramètres : max tentatives, note retenue (meilleure/dernière), cooldown | S | P1 |
| Minuteur et date limite | Absents | — | Chrono optionnel, date limite, états « bientôt » / « en retard » | M | P2 |
| Banque de questions / tirage aléatoire | Questions fixes par quiz | Pas de pool | Pool par notion + tirage N questions, ordre aléatoire | L | P3 |
| Examens pratiques (skills assessment) | Absent | — | Checklist d'atelier validée par l'apprenant, sans note | S | P3 |

## 4. Progression et récompenses

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Progression par cours et statut | Barres de progression, leçons cochées | Statut de cours non explicite | Badge « Non commencé / En cours / Terminé » + anneau de progression | S | P1 |
| Certificat de fin de cours (PDF) | Absent | — | Page certificat + PDF, numéro vérifiable, bouton « Ajouter à LinkedIn » | M | P1 |
| Badges numériques partageables | 6 badges internes automatiques | Pas de page publique ni d'image de partage | Page `/badges/[slug]` publique + image OG dynamique | M | P2 |
| Relevé d'apprentissage / transcript | Résumé sur le dashboard | Pas de vue détaillée exportable | Page « Mon relevé » : cours, scores, dates, export PDF | M | P2 |
| Objectifs hebdomadaires + rappels | Série de jours uniquement | Pas d'objectif ni de rappel | Objectif « X leçons / semaine », anneau, email de rappel opt-in | S | P2 |
| Classement / dimension sociale | Absent | — | Classement hebdomadaire opt-in (pseudo uniquement) | M | P3 |

## 5. Compte, accessibilité, plateforme

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Profil apprenant (avatar, bio) | Nom affiché + sécurité du compte | Pas de profil public | Page `/account/profile` : avatar, bio, préférences | S | P2 |
| Accessibilité (contraste, clavier, motion) | Dark navy/or, `aria-*` partiels | Pas de réglages ni d'audit | Menu accessibilité (taille, contraste, réduction d'animation) + audit WCAG AA | M | P1 |
| Notifications / rappels | Absent | — | Préférences email : reprise, streak, nouveau cours | M | P2 |
| Multilingue FR/EN | FR uniquement | — | i18n (`next-intl`), sélecteur de langue | L | P3 |
| Thème clair / sombre | Dark uniquement | — | Toggle thème via tokens CSS | M | P2 |
| PWA / mobile | Responsive | Pas d'installation ni d'offline | Manifest + service worker, cache des leçons lues | M | P3 |

## 6. Administration / formateur

| Fonction NetAcad | État actuel | Écart | Adaptation UX/UI proposée | Effort | Prio |
|---|---|---|---|---|---|
| Relevé de notes pondéré | Export CSV des tentatives | Pas de pondération ni de note de cours | Tableau de notes par apprenant/cours, poids par évaluation, moyenne | M | P1 |
| Suivi individuel de l'apprenant | Rôles, invitations, export | Pas de fiche apprenant | Fiche : leçons terminées, scores, dernière activité, série | M | P1 |
| Cohortes / classes | Invitations + rôles | Pas de groupes | Groupes avec code d'invitation, cours affectés, progression agrégée | L | P2 |
| Annonces de cours | Absent | — | Bandeau d'annonce par cours, géré en admin | S | P2 |
| Qualité des questions | Export brut | Pas d'analyse | Taux de réussite par question, questions les plus ratées | M | P2 |

## 7. Ce qui n'est pas transposable (et l'alternative)

| NetAcad | Pourquoi | Alternative réaliste ici |
|---|---|---|
| Simulateur Packet Tracer intégré | Moteur de simulation lourd, hors périmètre web | Ateliers guidés + fichier `.pkt` à ouvrir localement |
| Examens surveillés / proctoring | Logistique et conformité | Quiz chronométré, banque de questions, tentatives limitées |
| Certification Cisco officielle | Hors de notre autorité | Certificat de la plateforme, clairement non officiel Cisco |
| Badges Credly | Dépendance externe | Badges internes + partage LinkedIn/OG |
| Sessions instructor-led planifiées | Nécessite calendrier et visio | Cohorte + annonces + dates limites |

## 8. Plan recommandé

### Lot A — « Parité pédagogique » (P1, ~1 semaine)
1. Fiche cours enrichie (objectifs, prérequis, durée, niveau).
2. Aperçu de la leçon 1 sans compte.
3. Modules + progression par module.
4. Quiz : type quiz/examen, feedback avec bonne réponse et explication, politique de tentatives.
5. Certificat de fin de cours + statut de cours.

### Lot B — « Confort d'apprentissage » (P1/P2, ~1 semaine)
6. Filtres à facettes du catalogue.
7. Sommaire de leçon + reprise de lecture.
8. Accessibilité : menu de réglages + audit WCAG.
9. Relevé de notes admin (pondération) et fiche apprenant.

### Lot C — « Engagement » (P2/P3)
10. Objectifs hebdo + rappels email.
11. Badges publics partageables.
12. Ateliers pratiques Packet Tracer.
13. Recherche globale (Ctrl+K).

## 9. Points d'attention

- **Ne pas dupliquer NetAcad** : la force actuelle est la progression gamifiée et la simplicité.
  Chaque ajout doit rester optionnel (module, minuteur, pondération) pour ne pas alourdir l'UX.
- **Cohérence visuelle** : tout nouveau composant doit rester sous `.nl-app` et réutiliser les tokens
  (`--nl2-*`) et les classes existantes (`nl-card`, `nl-btn`, `nl-eyebrow`).
- **Sécurité** : les nouvelles données (notes, certificats, tentatives) doivent passer par RLS + RPC,
  jamais par des écritures client directes.
- **Accessibilité** : le contraste or sur navy est bon pour les titres, à vérifier pour le texte courant
  (`--nl2-steel` sur fond sombre).
