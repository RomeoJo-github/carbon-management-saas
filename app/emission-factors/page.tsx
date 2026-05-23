import { prisma } from "@/lib/prisma";
import EmissionFactorClient from "./EmissionFactorClient";

export const dynamic = "force-dynamic";

export default async function EmissionFactorsPage() {
  const factors = await prisma.emissionFactor.findMany({
    orderBy: [{ item: "asc" }, { version: "desc" }],
  });

  const serialized = factors.map((f) => ({
    ...f,
    effectiveFrom: f.effectiveFrom.toISOString(),
    effectiveTo: f.effectiveTo?.toISOString() ?? null,
    createdAt: f.createdAt.toISOString(),
  }));

  return <EmissionFactorClient factors={serialized} />;
}
