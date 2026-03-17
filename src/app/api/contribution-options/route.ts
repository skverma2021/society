import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [units, contributionHeads, individuals, periods] = await Promise.all([
    prisma.unit.findMany({
      select: {
        id: true,
        description: true,
        block: { select: { description: true } },
      },
      orderBy: [{ block: { description: "asc" } }, { description: "asc" }],
    }),
    prisma.contributionHead.findMany({
      select: { id: true, description: true, period: true },
      orderBy: { description: "asc" },
    }),
    prisma.individual.findMany({
      select: { id: true, fName: true, sName: true },
      orderBy: [{ fName: "asc" }, { sName: "asc" }],
    }),
    prisma.contributionPeriod.findMany({
      select: { id: true, refMonth: true, refYear: true },
      orderBy: [{ refYear: "asc" }, { refMonth: "asc" }],
    }),
  ]);

  return NextResponse.json({
    units: units.map((unit) => ({
      id: unit.id,
      label: `${unit.block.description} - ${unit.description}`,
    })),
    contributionHeads: contributionHeads.map((head) => ({
      id: head.id,
      label: `${head.description} (${head.period})`,
    })),
    individuals: individuals.map((person) => ({
      id: person.id,
      label: `${person.fName} ${person.sName}`,
    })),
    periods,
  });
}
