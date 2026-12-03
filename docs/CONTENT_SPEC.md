# Standard de contenu — NETWORKING LEVEL UP

Niveau visé : **CCNA 200-301**. Une leçon doit pouvoir servir de support de révision seul,
sans vidéo ni professeur.

## Format d'une leçon

Ordre obligatoire des blocs :

1. **Objectifs** — 3 à 5 acquis vérifiables, formulés « À la fin, tu sais … ».
2. **Prérequis** — leçons ou notions nécessaires, en une ligne.
3. **Théorie** — 1 800 à 2 500 mots. Définir avant d'utiliser. Un terme par notion.
4. **Schéma** — une topologie, une encapsulation ou un tableau ASCII, dans un bloc de code.
5. **Exemple chiffré** — un calcul complet, unités explicites, résultat annoncé.
6. **Commandes** — CLI réelle avec la sortie attendue, dans un bloc de code.
7. **Erreurs fréquentes** — 3 pièges classiques, expliqués en une phrase chacun.
8. **Résumé** — 5 à 7 puces, sans notion nouvelle.
9. **Vérifie ta compréhension** — 3 questions, réponses justifiées en fin de leçon.

## Contraintes techniques

- Markdown supporté : `#`/`##`/`###`, gras, italique, code inline, ` ``` `, listes, citations, `---`, liens http(s).
- **Pas de tableaux `|`**, **pas d'images `![]()`** : le rendu ne les gère pas. Utiliser un bloc de code ASCII.
- Pas de HTML.
- Accents corrects en UTF-8. Un terme technique garde son orthographe d'origine (switch, subnetting…).

## Exactitude

- Chaque calcul est vérifié à la main avant publication.
- Les unités sont toujours écrites : Mb/s et Mo ne sont pas interchangeables.
- Une approximation est annoncée comme telle.
- Les commandes sont testées ou issues de la documentation officielle.

## Un quiz de fin de cours

- 10 questions minimum, mélange `single_choice` et `short_answer`.
- Chaque question porte une **explication** (pourquoi la réponse est juste, pourquoi les autres sont fausses).
- Une question par notion clé du cours, pas de doublon.
- Pas de question dont la réponse est dans l'énoncé.

## Critère de fini

Une leçon est terminée quand : blocs 1 à 9 présents, calcul vérifié, schéma lisible,
orthographe relue, et le texte tient debout pour quelqu'un qui n'a jamais vu la notion.
