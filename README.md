# SourceLab

SourceLab est le projet fil rouge du parcours LearnX **SourceLab — Docker, API
et socle d’ingestion**. Ce dépôt est indépendant de LearnX : chaque leçon
complète la même verticale jusqu’à obtenir une stack locale prête pour le futur
programme RAG.

## État du starter

Le checkpoint initial fournit uniquement :

- une API Hono/TypeScript démarrable sur l’hôte ;
- `GET /health/live` ;
- une configuration de port validée avec Zod ;
- un test vert ;
- les emplacements futurs de l’API, des contrats, du worker et de Prisma.

Il ne fournit volontairement pas le Dockerfile, Compose, le modèle métier, la
file de traitement ou la CI. Ces briques seront construites et vérifiées dans
le parcours.

## Prérequis

- Node.js 22 ou plus récent ;
- pnpm 10 ;
- Git ;
- Docker Desktop à partir de l’étape 2.

## Démarrage

```bash
cp .env.example .env
pnpm install
pnpm dev
```

Dans un second terminal :

```bash
curl -i http://localhost:3000/health/live
pnpm test
```

## Règle du fil rouge

Ne recréez jamais une nouvelle application entre deux leçons. Chaque activité
part du checkpoint précédent, modifie une liste bornée de fichiers et conserve
les preuves produites par les tests ou commandes demandés.

La carte des checkpoints et la frontière du programme sont décrites dans
[`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md) et
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
