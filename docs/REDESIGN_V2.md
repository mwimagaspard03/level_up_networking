# Refonte V2 — cahier des charges appliqué

Document de référence de la refonte « NETWORKING LEVEL UP V2 ».
Il décrit ce qui a été livré, les règles fonctionnelles et ce qu'il reste à faire.

---

## 1. Objectif

Passer d'un site vitrine incomplet (catalogue vide, aucune progression, inscription
sur invitation) à une **plateforme d'apprentissage réseau gamifiée** :

- parcours guidés, cours et leçons lisibles ;
- quiz auto-corrigés ;
- XP, niveaux, séries et badges ;
- inscription ouverte à tous ;
- identité **dark navy + or** conservée, mais rendue professionnelle.

---

## 2. Design system

Fichiers :

| Fichier | Portée |
|---|---|
| `src/styles/landing-v2.css` | tokens `--nl2-*`, accueil, boutons, cartes |
| `src/styles/auth-v2.css` | connexion, inscription, mot de passe |
| `src/styles/learning-v2.css` | dashboard, catalogue, cours, leçon, quiz, admin |

Les trois feuilles sont importées dans `app/layout.tsx`. Les styles de l'espace
connecté sont **scopés sous `.nl-app`** pour éviter toute collision avec
l'accueil.

Principes :

- fond `#060b14`, surfaces `#0d1626` / `#122036`, bordures translucides ;
- or `#e8bd63` réservé aux actions et aux récompenses, bleu `#4c9eeb` pour les
  accents informatifs ;
- titres en `Space Grotesk`, texte en `Inter` ;
- icônes `lucide-react` (plus aucun caractère Unicode décoratif) ;
- rayons 10 / 16 / 24 px, transitions 220 ms ;
- mobile : header replié, navigation horizontale défilante, grilles en une colonne.

---

## 3. Parcours utilisateur

```
/                     accueil public
/signup               inscription libre
/login                connexion
/forgot-password      mot de passe oublié
/reset-password       nouveau mot de passe

/dashboard            tableau de bord gamifié
/dashboard/learning   mes parcours (en cours / terminés)
/courses              catalogue + recherche + filtres
/courses/[slug]       détail d'un cours, programme, quiz final
/courses/[slug]/[lessonSlug]   lecture d'une leçon

/dashboard/management                    centre de gestion (OWNER/ADMIN)
/dashboard/management/courses/[courseId] cours, leçons, évaluations
```

Règles d'accès :

- pages publiques : accueil, `/signup`, `/login`, `/forgot-password`,
  `/reset-password`, `/courses` ;
- pages membres : dashboard, leçons, quiz, inscription à un cours ;
- pages admin : `OWNER` et `ADMIN` uniquement (`requireRole`).

---

## 4. Gamification

### XP

| Action | XP |
|---|---|
| Terminer une leçon (une seule fois par leçon) | 10 |
| Quiz réussi (score ≥ 60 %) | 20 |
| Quiz parfait (100 %) | 35 |

L'XP d'un quiz n'est versée que si le score dépasse la **meilleure tentative
précédente** : impossible de farmer en rejouant le même quiz.

### Niveaux

Formule identique côté SQL (`app_private.level_for_xp`) et TypeScript
(`src/lib/gamification/levels.ts`) :

```
niveau = floor((1 + sqrt(1 + 8 × xp / 100)) / 2), minimum 1
xp requis pour le niveau n = 100 × n × (n − 1) / 2
```

Titres : Novice, Apprenti, Technicien, Administrateur, Ingénieur, Architecte,
Expert, Maître réseau.

### Série (streak)

Calculée en SQL sur le fuseau `Africa/Douala` : +1 si la dernière activité date
d'hier, remise à 1 sinon, inchangée si déjà comptée aujourd'hui.

### Badges

| Slug | Nom | Condition |
|---|---|---|
| `first-lesson` | Premier pas | 1 leçon terminée |
| `ten-lessons` | Marathon | 10 leçons terminées |
| `first-quiz` | Premier quiz | 1 tentative soumise |
| `perfect-quiz` | Quiz parfait | un score de 100 % |
| `streak-7` | 7 jours | série de 7 jours |
| `course-complete` | Cours terminé | toutes les leçons d'un cours publié |

---

## 5. Quiz auto-corrigés

- Les questions sont stockées dans `assessments.questions` ; les réponses dans
  une table séparée, **jamais envoyées au navigateur**.
- Le client envoie uniquement `assessment_id` + réponses.
- La RPC `public.submit_quiz` valide l'inscription, calcule le score, écrit la
  tentative, verse l'XP et évalue les badges.
- Le client reçoit : score /100, nombre de bonnes réponses, feedback par
  question (correct / incorrect) et XP gagnée.
- L'API `app/api/student/assessments/submit/route.ts` valide strictement la
  forme des réponses avant d'appeler la RPC.

---

## 6. Base de données

Migration `supabase/migrations/20261128000100_gamification_v1.sql` :

- `user_stats` : XP, niveau, série, dernière activité ;
- `badges`, `user_badges` ;
- colonnes `max_score`, `correct_count`, `question_count`, `xp_awarded` sur
  `assessment_attempts` ;
- colonne `xp_awarded` sur `lesson_progress` (anti double récompense) ;
- fonctions internes `level_for_xp`, `xp_for_level`, `award_xp`, `touch_streak`,
  `evaluate_badges` ;
- triggers : création des stats à l'inscription, récompense à la première
  complétion d'une leçon ;
- RPC `submit_quiz` ;
- RLS : chaque étudiant ne lit que ses stats, badges et tentatives ; les admins
  lisent tout.

Contenu de départ `supabase/seed_courses.sql` (idempotent) :

- 3 cours publiés : bases des réseaux, IPv4 & subnetting, Packet Tracer ;
- 12 leçons ;
- 3 quiz auto-corrigés.

---

## 7. Administration

Les pages de gestion utilisent désormais la coquille `.nl-app` (header commun,
titre de page, panneaux). Les composants historiques (`ManagementPanel`,
`LessonManager`, `AssessmentManager`) sont conservés et re-thémés via des
surcharges CSS dans `learning-v2.css`.

Reste à faire pour le lot 4 :

- édition du contenu des leçons en Markdown assisté ;
- création/édition des quiz depuis l'interface (actuellement JSON) ;
- modération des tentatives et export CSV ;
- gestion des badges personnalisés.

---

## 8. Reste à faire

1. `.env.local` (4 variables Supabase) puis test du parcours complet.
2. Appliquer la migration de gamification et le seed sur le projet Supabase.
3. Activer l'inscription e-mail dans Supabase et renseigner les URLs de
   redirection (voir `docs/MISE_EN_LIGNE.md`).
4. Lot 4 : administration avancée.
5. Finitions : page 404, `sitemap.ts`, `robots.ts`, Open Graph.
