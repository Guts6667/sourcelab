# Micro-actions bornées du parcours

Chaque ligne porte une seule intention. Son contrôle doit être vert avant de
passer à la suivante.

## Leçon 1 — requête visible

- Ajouter le middleware de request ID avant les routes.
- Vérifier le même identifiant dans le header et le log.
- Contrôler séparément succès, route absente et mauvaise méthode.
- Lancer `pnpm check`.

## Leçon 2 — configuration et contrat Project

- Tester `PORT` absent, valide et invalide.
- Créer le schéma Zod `CreateProjectInput`.
- Isoler le stockage derrière `ProjectRepository`.
- Injecter le repository dans `createApp`.
- Prouver qu’un JSON invalide ou un titre vide ne crée rien.

## Leçon 3 — image API

- Réduire le contexte avec `.dockerignore`.
- Séparer installation, build et runtime dans le Dockerfile.
- Exécuter l’image finale avec l’utilisateur `node`.
- Injecter `PORT` au runtime puis contrôler le healthcheck.
- Vérifier l’absence de `.env` et de `src` dans l’image finale.

## Leçon 4 — PostgreSQL et Compose

- Relier `api` et `migrate` à `db:5432`.
- Distinguer liveness et readiness.
- Versionner la migration `Project`.
- Remplacer le repository mémoire par Prisma sans changer le contrat HTTP.
- Recréer uniquement `api` puis retrouver la même ligne PostgreSQL.

## Leçon 5 — source versionnée et job

- Attribuer chaque donnée à `Source`, `SourceVersion` ou `ProcessingJob`.
- Versionner la migration des trois modèles.
- Valider l’import Markdown avant toute écriture.
- Créer source, version et job dans une transaction courte.
- Forcer l’échec de création du job puis prouver l’absence d’orphelin.

## Leçon 6 — worker simple

- Normaliser les fins de ligne et espaces terminaux.
- Verrouiller un SHA-256 connu.
- Persister `PROCESSING` sur job et version.
- Finaliser ensemble contenu, checksum et états `READY`.
- Forcer une normalisation en échec et contrôler `NORMALIZATION_FAILED`.
- Nommer les limites de concurrence, retry et crash.

## Leçon 7 — preuves de livraison

- Relier chaque risque à un test ciblé, une intégration ou un smoke.
- Traverser API, PostgreSQL et worker dans le test d’intégration.
- Attendre la readiness avec un smoke borné.
- Exécuter la CI sans permission de publication.
- Publier GHCR uniquement depuis un tag `v*` vérifié.
- Conserver tag, SHA et digest, puis rejouer le smoke sur le digest antérieur.
