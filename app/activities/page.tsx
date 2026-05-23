import { prisma } from "@/lib/prisma";
import ActivityClient from "./ActivityClient";

export const dynamic = "force-dynamic";

export default async function ActivitiesPage() {
  const [activities, total] = await Promise.all([
    prisma.activityData.findMany({
      where: { productId: "CT-045" },
      orderBy: [{ date: "asc" }, { activityType: "asc" }],
    }),
    prisma.activityData.count({ where: { productId: "CT-045" } }),
  ]);

  const serialized = activities.map((a) => ({
    ...a,
    date: a.date.toISOString(),
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }));

  return <ActivityClient initialActivities={serialized} total={total} />;
}
