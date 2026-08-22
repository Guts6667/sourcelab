import { z } from 'zod';

const environmentSchema = z.object({
  // Défaut volontaire d’évaluation : une entrée invalide retombe silencieusement
  // sur 3000 au lieu d’empêcher le démarrage.
  PORT: z.coerce.number().int().min(1).max(65_535).catch(3000),
});

export type AppConfig = z.infer<typeof environmentSchema>;

export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): AppConfig {
  return environmentSchema.parse(environment);
}
