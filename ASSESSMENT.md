# Évaluation finale — verticale prête pour le RAG

Ce checkpoint part de la verticale complète mais contient deux incohérences du
worker, toutes deux couvertes par le parcours. Elles rendent les preuves
d’intégration rouges sans empêcher les tests ciblés de démarrer.

Utilisez `assessment/final-case.json` comme source de vérité. Commencez par :

```bash
pnpm check
docker compose up --build -d --wait api
pnpm test:integration
bash scripts/smoke.sh
```

Le livrable doit relier les identifiants du projet, de la source, de la version
et du job. Pour le cas nominal, comparez le contenu normalisé puis recalculez
le SHA-256 sur ses octets. Pour l’erreur injectée par le test d’intégration,
exigez `FAILED` sur le job et la version, `NORMALIZATION_FAILED` sur le job,
contenu brut conservé et champs produits nuls.

Après réparation, produisez le journal de livraison : dépôt, tag, SHA, digest
GHCR réel et smoke vert. Le rollback doit sélectionner un digest antérieur
vérifié ; n’utilisez pas de valeur fictive.
