# Frontière architecturale du starter

Le parcours construit progressivement cette verticale locale :

```text
client HTTP
  → API Hono
  → PostgreSQL
  → ProcessingJob
  → worker simple
  → SourceVersion READY
```

Le programme s’arrête à une `SourceVersion` texte ou Markdown normalisée,
versionnée et munie d’un checksum SHA-256. Le programme RAG suivant ajoutera
le découpage en passages, les embeddings, l’indexation et le retrieval.

Sont hors périmètre du starter : déploiement cloud, concurrence entre workers,
retry automatique, reprise après crash, stockage binaire, embeddings, pgvector,
génération LLM et décision pédagogique LearnX.
