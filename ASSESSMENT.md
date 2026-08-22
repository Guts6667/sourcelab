# Évaluation 1 — configuration et contrat

Ce checkpoint contient exactement deux défauts indépendants déjà étudiés :

- un `PORT` non numérique n’arrête plus le démarrage ;
- `POST /projects` accepte un titre vide après normalisation.

Ne reconstruisez ni les routes ni le repository. Commencez par lancer les tests
et conservez les échecs. Réparez d’abord uniquement la frontière de
configuration, puis uniquement le contrat `Project`.

Preuves attendues :

```bash
pnpm test -- config projects
PORT=not-a-port pnpm exec tsx src/api/server.ts
pnpm check
```

Le résultat final doit refuser le port avant toute ligne `listening`, répondre
`400 VALIDATION_ERROR` au titre vide, ne créer aucun projet et conserver le
request ID.
