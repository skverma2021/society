"use server";

import { prisma } from "@/lib/prisma";
import { createContributionSchema } from "@/lib/validation/schemas";

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string; issues?: string[] };

type ContributionPeriodRow = { id: number; refMonth: number; refYear: number };
type TxClient = Parameters<typeof prisma.$transaction>[0] extends (
  tx: infer T,
) => Promise<unknown>
  ? T
  : never;

function zodIssues(error: unknown): string[] | undefined {
  if (error && typeof error === "object" && "issues" in error) {
    return (error as { issues: Array<{ message: string }> }).issues.map((i) => i.message);
  }

  return undefined;
}

export async function createContributionAction(
  input: unknown,
): Promise<ActionResult<{ contributionId: number; periodCount: number; totalAmount: string }>> {
  try {
    const payload = createContributionSchema.parse(input);

    const result = await prisma.$transaction(
      async (tx: TxClient) => {
        const lockKey = `contribution:${payload.unitId}:${payload.contributionHeadId}`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

        const head = await tx.contributionHead.findUnique({
          where: { id: payload.contributionHeadId },
          select: { id: true, payUnit: true, period: true },
        });
        if (!head) {
          throw new Error("Contribution head not found.");
        }

        const depositor = await tx.individual.findUnique({
          where: { id: payload.depositedBy },
          select: { id: true },
        });
        if (!depositor) {
          throw new Error("DepositedBy must reference a valid individual.");
        }

        const unit = await tx.unit.findUnique({
          where: { id: payload.unitId },
          select: { id: true, sqFt: true },
        });
        if (!unit) {
          throw new Error("Unit not found.");
        }

        const periods: ContributionPeriodRow[] = await tx.contributionPeriod.findMany({
          where: { id: { in: payload.contributionPeriodIds } },
          select: { id: true, refMonth: true, refYear: true },
        });
        if (periods.length !== payload.contributionPeriodIds.length) {
          throw new Error("One or more contribution periods are invalid.");
        }

        const txYear = payload.transactionDateTime.getUTCFullYear();
        const years = new Set(periods.map((p) => p.refYear));
        if (years.size !== 1 || !years.has(txYear)) {
          throw new Error("Payments are allowed only for periods in the transaction year.");
        }

        if (head.period.toLowerCase() === "year") {
          if (periods.length !== 1 || periods[0].refMonth !== 0) {
            throw new Error("Yearly contribution must use one period with refMonth=0.");
          }
        } else {
          const hasInvalidMonth = periods.some((p) => p.refMonth < 1 || p.refMonth > 12);
          if (hasInvalidMonth) {
            throw new Error("Monthly contribution must use periods with refMonth 1..12.");
          }
        }

        const duplicate = await tx.contributionDetail.findFirst({
          where: {
            contributionPeriodId: { in: payload.contributionPeriodIds },
            contribution: {
              unitId: payload.unitId,
              contributionHeadId: payload.contributionHeadId,
            },
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new Error("Duplicate payment detected for selected unit, head, and period.");
        }

        let quantity = 1;
        if (head.payUnit === 1) {
          quantity = unit.sqFt;
        }

        if (head.payUnit === 2) {
          quantity = await tx.unitResident.count({
            where: { unitId: payload.unitId, toDt: null },
          });
        }

        if (quantity <= 0) {
          throw new Error("Derived quantity must be greater than zero.");
        }

        const rate = await tx.contributionRate.findFirst({
          where: {
            contributionHeadId: payload.contributionHeadId,
            fromDt: { lte: payload.transactionDateTime },
            OR: [{ toDt: null }, { toDt: { gte: payload.transactionDateTime } }],
          },
          orderBy: { fromDt: "desc" },
          select: { amt: true },
        });
        if (!rate) {
          throw new Error("No active contribution rate found for transaction date.");
        }

        const amountPerPeriod = Number(rate.amt) * quantity;

        const contribution = await tx.contribution.create({
          data: {
            unitId: payload.unitId,
            contributionHeadId: payload.contributionHeadId,
            quantity,
            periodCount: periods.length,
            transactionId: payload.transactionId,
            transactionDateTime: payload.transactionDateTime,
            depositedBy: payload.depositedBy,
          },
          select: { id: true },
        });

        await tx.contributionDetail.createMany({
          data: periods.map((period) => ({
            contributionId: contribution.id,
            contributionPeriodId: period.id,
            amt: amountPerPeriod,
          })),
        });

        return {
          contributionId: contribution.id,
          periodCount: periods.length,
          totalAmount: (amountPerPeriod * periods.length).toFixed(2),
        };
      },
    );

    return { ok: true, data: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create contribution.",
      issues: zodIssues(error),
    };
  }
}
