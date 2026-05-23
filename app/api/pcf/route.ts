import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculatePCF, getEmissionFactorKey } from "@/lib/pcf";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId") ?? "CT-045";

    const [activities, factors] = await Promise.all([
      prisma.activityData.findMany({
        where: { productId },
        orderBy: { date: "asc" },
      }),
      prisma.emissionFactor.findMany({
        where: { isActive: true },
      }),
    ]);

    // 배출계수 맵 구성 (item → { factor, unit })
    const factorMap = new Map(
      factors.map((f) => [f.item, { factor: f.factor, unit: f.unit }])
    );

    const pcfSummary = calculatePCF(activities, factorMap);

    // 직렬화를 위해 Date 객체를 ISO 문자열로 변환
    const serialized = {
      ...pcfSummary,
      details: pcfSummary.details.map((d) => ({
        ...d,
        date: d.date instanceof Date ? d.date.toISOString() : d.date,
      })),
    };

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("[GET /api/pcf]", error);
    return NextResponse.json(
      { error: "PCF 계산 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
