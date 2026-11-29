# Mise en ligne — NETWORKING LEVEL UP

Ce document décrit les étapes pour faire tourner la nouvelle version en local
puis en production.

---

## 1. Variables d'environnement

Le projet utilise quatre variables :

| Variable | Rôle | Où la trouver |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique (anon/publishable) | Supabase → Project Settings → API |
| `SUPABASE_SECRET_KEY` | Clé secrète (service role) — **jamais exposée au navigateur** | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SITE_URL` | URL publique du site (ex. `https://level-up-networking.vercel.app`) | Vercel |

### Récupérer les variables depuis Vercel

```powershell
cd D:\Dev\level_up_networking
npx vercel login      # ouvre le navigateur
npx vercel link       # relie le dossier au projet Vercel
npx vercel env pull .env.local
```

> Le CLI Vercel doit être connecté. Si `npx vercel whoami` répond
> « Logged out », relance `npx vercel login`.

### Ou les créer à la main

Crée un fichier `.env.local` à la racine :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

En production, `NEXT_PUBLIC_SITE_URL` doit être l'URL Vercel.

---

## 2. Base de données

Les migrations doivent être appliquées **dans l'ordre chronologique**.

### Option A — SQL Editor (le plus simple)

Dans Supabase → **SQL Editor**, exécute dans cet ordre :

1. `supabase/migrations/20261119000100_database_foundation_v1.sql`
2. `supabase/migrations/20261121000100_authentication_v1.sql`
3. `supabase/migrations/20261123000100_learning_experience_v1.sql`
4. `supabase/migrations/20261123000200_atomic_assessment_writes.sql`
5. `supabase/migrations/20261128000100_gamification_v1.sql`
6. `supabase/seed_courses.sql`

> Si les migrations 1 à 4 sont déjà appliquées sur ton projet, il suffit
> d'exécuter la **5** puis la **6**.

### Option B — Supabase CLI

```powershell
npx supabase login
npx supabase link --project-ref <ref-du-projet>
npx supabase db push
```

Puis exécute `supabase/seed_courses.sql` dans le SQL Editor.

### Vérifier

```sql
select count(*) from public.courses where status = 'published'; -- 3
select count(*) from public.lessons where status = 'published'; -- 12
select count(*) from public.assessments where status = 'published'; -- 3
select count(*) from public.badges; -- 6
```

---

## 3. Authentification Supabase

Dans Supabase → **Authentication** → **Providers** → **Email** :

- **Enable Email provider** : activé.
- **Allow new users to sign up** : activé (l'inscription est désormais publique).
- **Confirm email** : au choix.
  - Activé : l'utilisateur reçoit un lien de confirmation.
  - Désactivé : il est connecté immédiatement après l'inscription.

Dans **Authentication** → **URL Configuration** :

- **Site URL** : l'URL du site (`http://localhost:3000` en local, l'URL Vercel en prod).
- **Redirect URLs** : ajoute
  - `http://localhost:3000/auth/callback`
  - `https://<ton-domaine>/auth/callback`

---

## 4. Lancer en local

```powershell
cd D:\Dev\level_up_networking
npm run dev
```

Puis ouvre `http://localhost:3000`.

> Node n'est pas toujours dans le PATH sur cette machine. Si `npm` n'est pas
> reconnu :
> ```powershell
> cmd /c "set PATH=C:\Program Files\nodejs;%PATH% && npm run dev"
> ```

### Scénario de test complet

1. `/signup` → créer un compte.
2. `/dashboard` → niveau 1, 0 XP, badges verrouillés.
3. `/courses` → ouvrir un cours → **S'inscrire gratuitement**.
4. Ouvrir une leçon → **Marquer comme terminée** → +10 XP.
5. Terminer les 4 leçons → badge « Premier pas ».
6. Lancer le **Quiz final** → score immédiat, XP, feedback par question.
7. Revenir au dashboard → niveau, XP, série et badges mis à jour.

---

## 5. Déployer sur Vercel

```powershell
npx vercel --prod
```

Ou simplement pousser sur la branche connectée à Vercel.

Après le déploiement :

- vérifie que les quatre variables existent dans **Vercel → Settings → Environment Variables** ;
- mets à jour **Site URL** et **Redirect URLs** dans Supabase avec le domaine de production ;
- refais le scénario de test sur le site en ligne.

---

## 6. Points d'attention

- **Ne jamais** exposer `SUPABASE_SECRET_KEY` côté client (aucun préfixe `NEXT_PUBLIC_`).
- Les réponses des quiz ne sont **jamais** envoyées au navigateur : la correction
  se fait dans la fonction SQL `public.submit_quiz`.
- Le script `supabase/seed_courses.sql` est idempotent : on peut le relancer
  sans créer de doublons.
- Les anciennes invitations restent disponibles pour les administrateurs, mais
  ne sont plus nécessaires à l'inscription.
