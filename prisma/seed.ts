import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 시드 데이터 삽입 시작...");

  await prisma.activityData.deleteMany();
  await prisma.emissionFactor.deleteMany();

  // 배출계수 데이터 (버전 1 - 기본값)
  // GHG 배출계수 출처: 한국환경산업기술원(KEITI), 환경부 온실가스종합정보센터
  await prisma.emissionFactor.createMany({
    data: [
      {
        item: "전기_한국전력기본값",
        activityType: "전기",
        description: "전기 (한국전력 기본값)",
        factor: 0.456,
        unit: "kgCO₂e / kWh",
        version: 1,
        source: "한국 전력거래소 2023",
        isActive: true,
        effectiveFrom: new Date("2025-01-01"),
      },
      {
        item: "원소재_플라스틱1",
        activityType: "원소재",
        description: "원소재 (플라스틱 1)",
        factor: 2.3,
        unit: "kgCO₂e / kg",
        version: 1,
        source: "KEITI 탄소발자국 데이터베이스 2023",
        isActive: true,
        effectiveFrom: new Date("2025-01-01"),
      },
      {
        item: "원소재_플라스틱2",
        activityType: "원소재",
        description: "원소재 (플라스틱 2)",
        factor: 3.2,
        unit: "kgCO₂e / kg",
        version: 1,
        source: "KEITI 탄소발자국 데이터베이스 2023",
        isActive: true,
        effectiveFrom: new Date("2025-01-01"),
      },
      {
        item: "운송_트럭",
        activityType: "운송",
        description: "운송 (트럭)",
        factor: 3.5,
        unit: "kgCO₂e / ton-km",
        version: 1,
        source: "환경부 온실가스종합정보센터 2023",
        isActive: true,
        effectiveFrom: new Date("2025-01-01"),
      },
    ],
  });

  // GHG Scope 매핑:
  // - 전기: Scope 2 (간접 에너지 배출 - 구입 전기 사용)
  // - 원소재: Scope 3 Upstream (공급망 원자재 생산 단계)
  // - 운송: Scope 3 Downstream (제품 유통/운송 단계)
  const activityDataRows = [
    { date: "2025-01-01", activityType: "전기", description: "한국전력", quantity: 110, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-02-01", activityType: "전기", description: "한국전력", quantity: 112, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-03-01", activityType: "전기", description: "한국전력", quantity: 115, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-04-01", activityType: "전기", description: "한국전력", quantity: 130, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-05-01", activityType: "전기", description: "한국전력", quantity: 120, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-06-01", activityType: "전기", description: "한국전력", quantity: 110, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-07-01", activityType: "전기", description: "한국전력", quantity: 120, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-08-01", activityType: "전기", description: "한국전력", quantity: 111, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-05-01", activityType: "전기", description: "한국전력", quantity: 101, unit: "kWh", ghgScope: "Scope2" },
    { date: "2025-01-01", activityType: "원소재", description: "플라스틱 1", quantity: 230, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-02-01", activityType: "원소재", description: "플라스틱 1", quantity: 340, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-03-01", activityType: "원소재", description: "플라스틱 2", quantity: 23, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-03-01", activityType: "원소재", description: "플라스틱 1", quantity: 430, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-04-01", activityType: "원소재", description: "플라스틱 1", quantity: 510, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-05-01", activityType: "원소재", description: "플라스틱 1", quantity: 424, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-05-01", activityType: "원소재", description: "플라스틱 2", quantity: 40, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-06-01", activityType: "원소재", description: "플라스틱 1", quantity: 450, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-07-01", activityType: "원소재", description: "플라스틱 1", quantity: 340, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-07-01", activityType: "원소재", description: "플라스틱 2", quantity: 43, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-08-01", activityType: "원소재", description: "플라스틱 1", quantity: 230, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-05-01", activityType: "원소재", description: "플라스틱 1", quantity: 232, unit: "kg", ghgScope: "Scope3_upstream" },
    { date: "2025-01-01", activityType: "운송", description: "트럭", quantity: 41, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-02-01", activityType: "운송", description: "트럭", quantity: 211, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-03-01", activityType: "운송", description: "트럭", quantity: 123, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-04-01", activityType: "운송", description: "트럭", quantity: 42, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-05-01", activityType: "운송", description: "트럭", quantity: 123, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-06-01", activityType: "운송", description: "트럭", quantity: 123, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-07-01", activityType: "운송", description: "트럭", quantity: 41, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-08-01", activityType: "운송", description: "트럭", quantity: 123, unit: "ton-km", ghgScope: "Scope3_downstream" },
    { date: "2025-05-01", activityType: "운송", description: "트럭", quantity: 12, unit: "ton-km", ghgScope: "Scope3_downstream" },
  ];

  for (const row of activityDataRows) {
    await prisma.activityData.create({
      data: { ...row, date: new Date(row.date), productId: "CT-045" },
    });
  }

  const activityCount = await prisma.activityData.count();
  const factorCount = await prisma.emissionFactor.count();
  console.log(`✅ 활동 데이터 ${activityCount}건, 배출계수 ${factorCount}건 삽입 완료`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
