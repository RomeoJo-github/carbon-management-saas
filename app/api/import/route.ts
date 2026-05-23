import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_TO_SCOPE } from "@/lib/pcf";
import * as XLSX from "xlsx";

interface ActivityRow {
  date: string;
  activityType: string;
  description: string;
  quantity: number;
  unit: string;
}

function parseActivityType(raw: string): string | null {
  const map: Record<string, string> = {
    전기: "전기",
    electricity: "전기",
    원소재: "원소재",
    material: "원소재",
    운송: "운송",
    transport: "운송",
    transportation: "운송",
  };
  return map[raw?.toLowerCase?.().trim()] ?? null;
}

function parseDate(raw: unknown): string | null {
  if (!raw) return null;
  if (typeof raw === "number") {
    const date = XLSX.SSF.parse_date_code(raw);
    if (date) {
      return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
    }
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "파일이 없습니다. Excel 파일을 업로드해주세요" },
        { status: 400 }
      );
    }

    const allowedTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.xlsx?$/i)) {
      return NextResponse.json(
        { error: ".xlsx 또는 .xls 파일만 업로드 가능합니다" },
        { status: 400 }
      );
    }

    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array", cellDates: true });

    // "과제용 데이터" 시트 우선, 없으면 첫 번째 시트
    const targetSheet =
      wb.SheetNames.find((n) => n.includes("데이터")) ?? wb.SheetNames[0];
    const ws = wb.Sheets[targetSheet];

    const rows = XLSX.utils.sheet_to_json(ws, {
      header: 1,
      defval: "",
    }) as unknown[][];

    const imported: ActivityRow[] = [];
    const errors: string[] = [];

    // 헤더 행(row 0, 1, 2) 스킵 - 실제 데이터는 row 3부터
    for (let i = 3; i < rows.length; i++) {
      const row = rows[i] as unknown[];
      if (!row || row.every((c) => c === "" || c == null)) continue;

      // 배출계수 참고 컬럼(6번 이후)은 무시, 앞 5컬럼만 사용
      const [rawDate, rawType, rawDesc, rawQty, rawUnit] = row;

      const dateStr = parseDate(rawDate);
      if (!dateStr) {
        errors.push(`행 ${i + 1}: 날짜 형식 오류 (${rawDate})`);
        continue;
      }

      const activityType = parseActivityType(String(rawType));
      if (!activityType) {
        errors.push(`행 ${i + 1}: 알 수 없는 활동 유형 (${rawType})`);
        continue;
      }

      const quantity = parseFloat(String(rawQty));
      if (isNaN(quantity) || quantity <= 0) {
        errors.push(`행 ${i + 1}: 수량 오류 (${rawQty})`);
        continue;
      }

      imported.push({
        date: dateStr,
        activityType,
        description: String(rawDesc).trim(),
        quantity,
        unit: String(rawUnit).trim(),
      });
    }

    if (imported.length === 0) {
      return NextResponse.json(
        {
          error: "임포트 가능한 데이터가 없습니다",
          parseErrors: errors,
        },
        { status: 400 }
      );
    }

    // DB 저장
    const created = await prisma.$transaction(
      imported.map((row) =>
        prisma.activityData.create({
          data: {
            date: new Date(row.date),
            activityType: row.activityType,
            description: row.description,
            quantity: row.quantity,
            unit: row.unit,
            ghgScope: ACTIVITY_TO_SCOPE[row.activityType],
            productId: "CT-045",
          },
        })
      )
    );

    return NextResponse.json(
      {
        message: `${created.length}건의 데이터가 성공적으로 임포트되었습니다`,
        importedCount: created.length,
        parseErrors: errors,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/import]", error);
    return NextResponse.json(
      { error: "파일 처리 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
