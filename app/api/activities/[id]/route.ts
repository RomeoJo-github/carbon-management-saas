import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { ACTIVITY_TO_SCOPE } from "@/lib/pcf";

const updateActivitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식은 YYYY-MM-DD 이어야 합니다").optional(),
  activityType: z.enum(["전기", "원소재", "운송"]).optional(),
  description: z.string().min(1, "설명을 입력해주세요").optional(),
  quantity: z.number().positive("수량은 0보다 커야 합니다").optional(),
  unit: z.string().min(1, "단위를 입력해주세요").optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const activity = await prisma.activityData.findUnique({
      where: { id: parseInt(id) },
    });

    if (!activity) {
      return NextResponse.json(
        { error: "해당 데이터를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    return NextResponse.json(activity);
  } catch (error) {
    console.error("[GET /api/activities/:id]", error);
    return NextResponse.json(
      { error: "데이터 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateActivitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "입력값이 올바르지 않습니다", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.activityData.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "해당 데이터를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.date) {
      updateData.date = new Date(parsed.data.date);
    }
    if (parsed.data.activityType) {
      updateData.ghgScope = ACTIVITY_TO_SCOPE[parsed.data.activityType];
    }

    const activity = await prisma.activityData.update({
      where: { id: parseInt(id) },
      data: updateData,
    });

    return NextResponse.json(activity);
  } catch (error) {
    console.error("[PATCH /api/activities/:id]", error);
    return NextResponse.json(
      { error: "데이터 수정 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.activityData.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "해당 데이터를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    await prisma.activityData.delete({ where: { id: parseInt(id) } });

    return NextResponse.json({ message: "삭제되었습니다" });
  } catch (error) {
    console.error("[DELETE /api/activities/:id]", error);
    return NextResponse.json(
      { error: "데이터 삭제 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
