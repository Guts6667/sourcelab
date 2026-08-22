# Checkpoints du parcours

| Checkpoint                          | Brique obtenue                              | Contrôle minimal                          |
| ----------------------------------- | ------------------------------------------- | ----------------------------------------- |
| `checkpoint-00-starter`             | API de santé et test initial                | `pnpm check`                              |
| `checkpoint-01-request-visible`     | Request ID et trajet observable             | `pnpm test -- health`                     |
| `checkpoint-02-project-contract`    | Contrat et route `Project` en mémoire       | `pnpm test -- projects config`            |
| `checkpoint-03-api-container`       | Image API reproductible et non-root         | `docker build --target runtime .`         |
| `checkpoint-04-postgres-project`    | API et `Project` persistants                | `docker compose up --build -d --wait api` |
| `checkpoint-05-source-queued`       | Source versionnée et job `QUEUED` atomiques | `pnpm test -- imports`                    |
| `checkpoint-06-rag-ready-local`     | Version normalisée, traçable et `READY`     | `pnpm test -- normalization`              |
| `checkpoint-07-continuous-delivery` | intégration, smoke, CI et release           | `pnpm check && pnpm test:integration`     |

Chaque leçon LearnX indique le checkpoint de départ, les fichiers à modifier,
les commandes de preuve et les limites à ne pas dépasser. Pour comparer sans
écraser sa tentative :

```bash
git fetch origin --tags
git diff checkpoint-05-source-queued..checkpoint-06-rag-ready-local
```

## Checkpoints d’évaluation

| Tag                                    | Défaut ou cas fourni                                        |
| -------------------------------------- | ----------------------------------------------------------- |
| `assessment-01-broken-config-contract` | `PORT` mal validé et titre vide accepté                     |
| `assessment-02-broken-compose-network` | l’API vise PostgreSQL avec `localhost`                      |
| `assessment-03-final-rag-ready`        | corpus nominal et import à faire échouer de façon contrôlée |

Les défauts sont intentionnels et limités à des notions déjà enseignées. Le
README de chaque état précise les preuves attendues sans dévoiler la correction.

## Récupération sans perte

```bash
git branch sauvegarde-ma-tentative
git switch -c reprise checkpoint-05-source-queued
```

Si des fichiers sont encore modifiés, créez d’abord un commit local ou utilisez
une autre copie du dépôt ; ne lancez pas de commande destructive.
