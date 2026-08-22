# SourceLab

SourceLab est le projet fil rouge du parcours LearnX **SourceLab — Docker, API
et socle d’ingestion**. Ce dépôt est indépendant de LearnX : chaque leçon
complète la même verticale jusqu’à obtenir une stack locale prête pour le futur
programme RAG.

## État du parcours

Le checkpoint initial fournit uniquement :

- une API Hono/TypeScript démarrable sur l’hôte ;
- `GET /health/live` ;
- une configuration de port validée avec Zod ;
- un test vert ;
- les emplacements futurs de l’API, des contrats, du worker et de Prisma.

Les tags `checkpoint-01-request-visible` à
`checkpoint-07-continuous-delivery` matérialisent ensuite chaque solution :
requêtes corrélées, contrat Project, image, PostgreSQL, import atomique, worker,
tests et livraison. Une solution sert de filet de sécurité après une première
tentative ; elle ne remplace pas l’explication LearnX.

## Prérequis

- Node.js 22 ou plus récent ;
- pnpm 10 ;
- Git ;
- Docker Desktop à partir de l’étape 2 ;
- `jq` pour les commandes qui extraient les identifiants JSON.

## Démarrage

```bash
pnpm install
pnpm check
docker compose up --build -d --wait api
bash scripts/smoke.sh
docker compose ps -a
```

## Règle du fil rouge

Ne recréez jamais une nouvelle application entre deux leçons. Chaque activité
part du checkpoint précédent, modifie une liste bornée de fichiers et conserve
les preuves produites par les tests ou commandes demandés.

La carte des checkpoints et la récupération sans perte sont décrites dans
[`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md). Les actions bornées se trouvent
dans [`docs/LEARNING_TASKS.md`](docs/LEARNING_TASKS.md) et la frontière
technique dans [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Récupérer ou comparer une solution

```bash
git fetch origin --tags
git switch -c mon-travail-01 checkpoint-00-starter
git diff checkpoint-02-project-contract..checkpoint-03-api-container
```

Ne travaillez pas directement sur un tag détaché. Pour reprendre après un
blocage, conservez votre branche puis créez-en une nouvelle depuis la solution
précédente :

```bash
git status --short
git switch -c reprise-04 checkpoint-03-api-container
```

## Créer un projet et traiter une source

```bash
PROJECT_JSON="$(curl --fail --silent --show-error \
  -X POST http://localhost:3000/projects \
  -H 'content-type: application/json' \
  -d '{"title":"Corpus architecture"}')"
export PROJECT_ID="$(printf '%s' "$PROJECT_JSON" | jq -r '.data.id')"

IMPORT_JSON="$(curl --fail --silent --show-error \
  -X POST "http://localhost:3000/projects/$PROJECT_ID/imports" \
  -H 'content-type: application/json' \
  -d '{
    "title":"Architecture du corpus",
    "origin":"internal://architecture.md",
    "versionLabel":"v1",
    "markdownText":"# Architecture\n\nVersion initiale."
  }')"
export SOURCE_ID="$(printf '%s' "$IMPORT_JSON" | jq -r '.data.sourceId')"
export JOB_ID="$(printf '%s' "$IMPORT_JSON" | jq -r '.data.jobId')"

curl --fail --silent --show-error "http://localhost:3000/imports/$JOB_ID"
docker compose run --rm worker
curl --fail --silent --show-error "http://localhost:3000/imports/$JOB_ID"
curl --fail --silent --show-error \
  "http://localhost:3000/sources/$SOURCE_ID/versions"
```

La première lecture doit montrer `QUEUED`. Après une itération du worker, le job
et la version doivent être `READY`; la version contient le texte normalisé et
un `checksumSha256` de 64 caractères hexadécimaux.

## Vérifier les données, l’image et les tests

```bash
docker compose exec -T db psql -U sourcelab -d sourcelab \
  -P pager=off -P "null=<NULL>" -x -c '
SELECT s.title, s.origin, sv."versionLabel", sv.status,
       sv."checksumSha256", pj.status, pj."errorCode"
FROM "Source" s
JOIN "SourceVersion" sv ON sv."sourceId" = s.id
JOIN "ProcessingJob" pj ON pj."sourceVersionId" = sv.id;'

pnpm test
pnpm test:integration
bash scripts/smoke.sh

docker build --target runtime -t sourcelab-api:local .
docker image inspect --format '{{.Config.User}}' sourcelab-api:local
docker run --rm sourcelab-api:local \
  sh -lc 'test ! -e /app/.env && test ! -d /app/src'
```

L’utilisateur inspecté doit être `node`; la dernière commande ne produit rien
et sort avec le code `0`. Le test d’intégration traverse API, PostgreSQL et
worker, force aussi un rollback transactionnel et un état `FAILED` contrôlé.

## Publication et rollback par digest

`ci.yml` vérifie les pull requests et `main` sans droit de publication.
`release.yml` ne publie sur GHCR qu’après un tag `v*`, avec `contents: read` et
`packages: write`.

```bash
export GHCR_IMAGE="ghcr.io/<proprietaire>/<depot>"
docker buildx imagetools inspect "$GHCR_IMAGE:<tag>"
export PREVIOUS_DIGEST='sha256:<64-caracteres-verifies>'
printf '%s\n' "$PREVIOUS_DIGEST" | grep -Eq '^sha256:[0-9a-f]{64}$'

export SOURCELAB_IMAGE="$GHCR_IMAGE@$PREVIOUS_DIGEST"
docker compose -f compose.yaml -f compose.release.yaml pull api
docker compose -f compose.yaml -f compose.release.yaml up -d --wait api
SOURCELAB_URL=http://localhost:3000 bash scripts/smoke.sh
```

Ne remplacez jamais le digest par un exemple inventé. Le journal de livraison
relie dépôt, tag Git, SHA du commit, digest GHCR et sortie du smoke.

## Limites assumées

Le worker traite un seul job par invocation. Il ne garantit ni exclusion
mutuelle entre workers, ni retry automatique, ni reprise après crash. Le
parcours s’arrête à une `SourceVersion READY` Markdown normalisée et munie d’un
SHA-256 ; chunks, embeddings, pgvector et retrieval appartiennent au programme
suivant.
