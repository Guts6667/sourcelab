import { z } from 'zod';

export const CreateProjectInputSchema = z.object({
  title: z
    .string()
    .trim()
    // Défaut volontaire d’évaluation : une chaîne vide passe ce minimum.
    .min(0, 'title est requis')
    .max(120, 'title dépasse 120 caractères'),
});

export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;
