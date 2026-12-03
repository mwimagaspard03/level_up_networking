<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Projet

Plateforme d'apprentissage réseau (Next.js App Router + TypeScript + Supabase, déployée sur Vercel).
Interface en français, identité dark navy / or, styles scopés sous `.nl-app` (`src/styles/*.css`).
Auth et rôles `OWNER` / `ADMIN` / `STUDENT` ; la logique de rôle est côté serveur uniquement.
Écritures privilégiées : RPC Supabase (`submit_quiz`, etc.) et routes `app/api/admin/*` sécurisées par `getRequestIdentity`.
Migrations SQL : `supabase/migrations/`, toujours additives et réversibles.

## Commandes

```powershell
npm run dev          # Next.js 16 + Turbopack
npm test             # node --test tests/*.test.mjs (28 tests)
npx tsc --noEmit     # typage strict
$env:NODE_OPTIONS="--max-old-space-size=4096"; npm run build
```

Sous Windows, préférer `& "C:\Program Files\nodejs\npm.cmd" ...` si les scripts PowerShell sont bloqués.
`next.config.ts` ignore les erreurs de build : lancer `npx tsc --noEmit` en plus du build.

## Skills à privilégier

- `ponytail` — plus petit correctif qui résout le problème, pas de sur-ingénierie.
- `surgical-patch` — bug ou petit changement au layer le plus étroit, avec preuve de non-régression.
- `verify-and-stop` — vérifier tests + typage + build avant de conclure, sans élargir le scope.
- `ship` — build, commit, push, bump de version.
- `caveman-commit` / `caveman-review` — messages de commit courts et revue condensée.
- `investigate-first` — pour un bug dont la cause n'est pas connue.
- `safe-refactor` / `lean-build` — refactor ou feature ciblée.
- `migration` — toute évolution de schéma Supabase.
- `pr-review` — revue des PRs du dépôt.

## Skills à ne pas utiliser ici

`rtk-tdd`, `tdd-rust`, `code-simplifier`, `design-patterns`, `security-guardian`, `performance` (spécifiques Rust/RTK),
`rea-*` et `reverse-engineer-anything` (rétro-ingénierie), `caveman-*` Cloud (`setup`, `stats`, `manage`, `optimize`,
`discover`, `evidence-review`, `learn`, `compress`), `megacave`, `ultracave`.
