import { z } from "zod";

export const ImportSourceInputSchema = z.object({
  title: z.string().trim().min(1),
  origin: z.string().trim().min(1),
  versionLabel: z.string().trim().min(1),
  markdownText: z.string().min(1),
});

export type ImportSourceInput = z.infer<typeof ImportSourceInputSchema>;
