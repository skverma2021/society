import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const createContributionSchema = z.object({
  unitId: uuidSchema,
  contributionHeadId: z.number().int().positive(),
  contributionPeriodIds: z.array(z.number().int().positive()).min(1),
  transactionId: z.string().trim().min(1).max(100),
  transactionDateTime: z.coerce.date(),
  depositedBy: uuidSchema,
});

export type CreateContributionInput = z.infer<typeof createContributionSchema>;
