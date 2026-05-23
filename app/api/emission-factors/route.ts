import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createFactorSchema = z.object({
  item: z.string().min(1, "항목 키를 입력해주세요"),
  activityType: z.enum(["전기", "원소재", "운송"]),
  description: z.string().min(1, "설명을 입력해주세요"),
  factor: z.number().positive("배출계수는 0보다 커야 합니다"),
  unit: z.string().min(1, "단위를 입력해주세요"),
  source: z.string().optional().default(""),
  effectiveFrom: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") !== "false";
    const activityType = searchParams.get("activityType");

    const factors = await prisma.emissionFactor.findMany({
      where: {
        ...(activeOnly ? { isActive: true } : {}),
        ...(activityType ? { activityType } : {}),
      },
      orderBy: [{ item: "asc" }, { version: "desc" }],
    });

    return NextResponse.json(factors);
  } catch (error) {
    console.error("[GET /api/emission-factors]", error);
    return NextResponse.json(
      { error: "배출계수 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createFactorSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "입력값이 올바르지 않습니다", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { item, activityType, description, factor, unit, source, effectiveFrom } =
      parsed.data;

    // 기존 버전 조회 후 새 버전 번호 결정
    const latestFactor = await prisma.emissionFactor.findFirst({
      where: { item },
      orderBy: { version: "desc" },
    });

    const newVersion = latestFactor ? latestFactor.version + 1 : 1;

    // 기존 활성 배출계수 비활성화 (버전 이력 관리)
    if (latestFactor?.isActive) {
      await prisma.emissionFactor.update({
        where: { id: latestFactor.id },
        data: { isActive: false, effectiveTo: new Date() },
      });
    }

    const newFactor = await prisma.emissionFactor.create({
      data: {
        item,
        activityType,
        description,
        factor,
        unit,
        source,
        version: newVersion,
        isActive: true,
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
      },
    });

    return NextResponse.json(newFactor, { status: 201 });
  } catch (error) {
    console.error("[POST /api/emission-factors]", error);
    return NextResponse.json(
      { error: "배출계수 저장 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
