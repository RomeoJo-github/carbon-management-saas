import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { ACTIVITY_TO_SCOPE } from "@/lib/pcf";

const createActivitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식은 YYYY-MM-DD 이어야 합니다"),
  activityType: z.enum(["전기", "원소재", "운송"], {
    errorMap: () => ({ message: "활동 유형은 전기, 원소재, 운송 중 하나여야 합니다" }),
  }),
  description: z.string().min(1, "설명을 입력해주세요"),
  quantity: z.number().positive("수량은 0보다 커야 합니다"),
  unit: z.string().min(1, "단위를 입력해주세요"),
  productId: z.string().optional().default("CT-045"),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId") ?? "CT-045";
    const activityType = searchParams.get("activityType");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");

    const where = {
      productId,
      ...(activityType ? { activityType } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.activityData.findMany({
        where,
        orderBy: [{ date: "asc" }, { activityType: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.activityData.count({ where }),
    ]);

    return NextResponse.json({ data, total, page, limit });
  } catch (error) {
    console.error("[GET /api/activities]", error);
    return NextResponse.json(
      { error: "데이터 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createActivitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "입력값이 올바르지 않습니다", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { date, activityType, description, quantity, unit, productId } =
      parsed.data;

    const ghgScope = ACTIVITY_TO_SCOPE[activityType];

    const activity = await prisma.activityData.create({
      data: {
        date: new Date(date),
        activityType,
        description,
        quantity,
        unit,
        ghgScope,
        productId,
      },
    });

    return NextResponse.json(activity, { status: 201 });
  } catch (error) {
    console.error("[POST /api/activities]", error);
    return NextResponse.json(
      { error: "데이터 저장 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
