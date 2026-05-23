/**
 * PCF (Product Carbon Footprint) 계산 모듈
 *
 * GHG Protocol 기반 전과정(Life Cycle) 탄소 배출량 계산
 * - Scope 2: 간접 에너지 (구입 전기)
 * - Scope 3 Upstream: 원자재 생산 단계 배출
 * - Scope 3 Downstream: 유통/운송 단계 배출
 *
 * PCF 계산식: 배출량(kgCO₂e) = 활동량 × 배출계수
 */

export const GHG_SCOPE_LABELS: Record<string, string> = {
  Scope2: "Scope 2 (에너지 간접)",
  Scope3_upstream: "Scope 3 Upstream (원자재)",
  Scope3_downstream: "Scope 3 Downstream (운송)",
};

export const GHG_SCOPE_COLORS: Record<string, string> = {
  Scope2: "#3b82f6",
  Scope3_upstream: "#10b981",
  Scope3_downstream: "#f59e0b",
};

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  전기: "전기 사용",
  원소재: "원자재 투입",
  운송: "물류/운송",
};

// 활동 유형 → GHG Scope 자동 매핑
export const ACTIVITY_TO_SCOPE: Record<string, string> = {
  전기: "Scope2",
  원소재: "Scope3_upstream",
  운송: "Scope3_downstream",
};

// 활동 유형 → 기본 단위
export const ACTIVITY_TYPE_UNITS: Record<string, string> = {
  전기: "kWh",
  원소재: "kg",
  운송: "ton-km",
};

export interface EmissionResult {
  activityDataId: number;
  date: Date;
  activityType: string;
  description: string;
  quantity: number;
  unit: string;
  ghgScope: string;
  factor: number;
  factorUnit: string;
  emission: number; // kgCO₂e
  emissionTon: number; // tCO₂e
}

export interface PCFSummary {
  totalEmission: number; // kgCO₂e
  totalEmissionTon: number; // tCO₂e
  byScope: Record<string, number>;
  byActivityType: Record<string, number>;
  byMonth: Record<string, number>;
  byDescription: Record<string, number>;
  details: EmissionResult[];
}

/**
 * 배출계수 조회 키 생성
 * 활동 유형과 설명을 조합해 해당 배출계수를 찾는다
 */
export function getEmissionFactorKey(
  activityType: string,
  description: string
): string {
  const normalizedDesc = description.replace(/\s/g, "_");
  if (activityType === "전기") return "전기_한국전력기본값";
  if (activityType === "원소재") {
    if (description.includes("1")) return "원소재_플라스틱1";
    if (description.includes("2")) return "원소재_플라스틱2";
  }
  if (activityType === "운송") return "운송_트럭";
  return `${activityType}_${normalizedDesc}`;
}

/**
 * PCF 집계 계산
 * 활동 데이터 배열과 배출계수 맵을 받아 PCFSummary 반환
 */
export function calculatePCF(
  activities: Array<{
    id: number;
    date: Date;
    activityType: string;
    description: string;
    quantity: number;
    unit: string;
    ghgScope: string;
  }>,
  factorMap: Map<string, { factor: number; unit: string }>
): PCFSummary {
  const details: EmissionResult[] = [];
  const byScope: Record<string, number> = {};
  const byActivityType: Record<string, number> = {};
  const byMonth: Record<string, number> = {};
  const byDescription: Record<string, number> = {};

  for (const activity of activities) {
    const factorKey = getEmissionFactorKey(
      activity.activityType,
      activity.description
    );
    const factorData = factorMap.get(factorKey);

    if (!factorData) continue;

    const emission = activity.quantity * factorData.factor;
    const emissionTon = emission / 1000;
    const monthKey = new Date(activity.date).toISOString().slice(0, 7); // YYYY-MM

    details.push({
      activityDataId: activity.id,
      date: activity.date,
      activityType: activity.activityType,
      description: activity.description,
      quantity: activity.quantity,
      unit: activity.unit,
      ghgScope: activity.ghgScope,
      factor: factorData.factor,
      factorUnit: factorData.unit,
      emission,
      emissionTon,
    });

    byScope[activity.ghgScope] = (byScope[activity.ghgScope] ?? 0) + emission;
    byActivityType[activity.activityType] =
      (byActivityType[activity.activityType] ?? 0) + emission;
    byMonth[monthKey] = (byMonth[monthKey] ?? 0) + emission;
    byDescription[activity.description] =
      (byDescription[activity.description] ?? 0) + emission;
  }

  const totalEmission = Object.values(byScope).reduce((a, b) => a + b, 0);

  return {
    totalEmission,
    totalEmissionTon: totalEmission / 1000,
    byScope,
    byActivityType,
    byMonth,
    byDescription,
    details,
  };
}

export function formatEmission(value: number, decimals = 1): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(decimals)} tCO₂e`;
  }
  return `${value.toFixed(decimals)} kgCO₂e`;
}
