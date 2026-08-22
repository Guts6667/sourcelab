# Évaluation 2 — réseau Compose et persistance

Ce checkpoint contient un seul défaut : depuis le container `api`, la
`DATABASE_URL` vise `localhost` au lieu du service PostgreSQL. Le volume, la
migration et l’image runtime sont valides ; ne les reconstruisez pas.

Commencez par conserver la configuration résolue et les logs de readiness :

```bash
docker compose config
docker compose up --build -d
docker compose ps -a
docker compose logs --no-color api
```

Après la correction limitée à l’hôte de connexion, prouvez :

```bash
docker compose up -d --wait api
curl -i http://localhost:3000/health/ready
docker image inspect --format '{{.Config.User}}' sourcelab-checkpoints-api
```

Créez ensuite un projet, recréez uniquement `api` avec `--no-deps` et relisez
la même ligne dans PostgreSQL. Ne lancez pas `docker compose down -v` pendant la
preuve de persistance.
