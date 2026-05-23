import { prisma } from "@/lib/prisma";
import { calculatePCF, GHG_SCOPE_LABELS, formatEmission } from "@/lib/pcf";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import ScopePieChart from "@/components/charts/ScopePieChart";
import MonthlyBarChart from "@/components/charts/MonthlyBarChart";
import ActivityStackedBar from "@/components/charts/ActivityStackedBar";
import Link from "next/link";
import { ArrowRight, TrendingUp, Zap, Box, Truck, AlertCircle } from "lucide-react";

async function getPCFData() {
  const [activities, factors] = await Promise.all([
    prisma.activityData.findMany({
      where: { productId: "CT-045" },
      orderBy: { date: "asc" },
    }),
    prisma.emissionFactor.findMany({ where: { isActive: true } }),
  ]);

  const factorMap = new Map(
    factors.map((f) => [f.item, { factor: f.factor, unit: f.unit }])
  );

  return calculatePCF(activities, factorMap);
}

const SCOPE_ICONS: Record<string, React.ReactNode> = {
  Scope2: <Zap size={16} className="text-blue-500" />,
  Scope3_upstream: <Box size={16} className="text-emerald-500" />,
  Scope3_downstream: <Truck size={16} className="text-amber-500" />,
};

const SCOPE_COLORS: Record<string, string> = {
  Scope2: "bg-blue-50 border-blue-200",
  Scope3_upstream: "bg-emerald-50 border-emerald-200",
  Scope3_downstream: "bg-amber-50 border-amber-200",
};

export default async function DashboardPage() {
  const pcf = await getPCFData();

  const serializedDetails = pcf.details.map((d) => ({
    ...d,
    date: d.date instanceof Date ? d.date.toISOString() : d.date,
  }));

  const totalKg = pcf.totalEmission;
  const totalTon = pcf.totalEmissionTon;

  // 가장 많이 배출되는 scope
  const dominantScope = Object.entries(pcf.byScope).sort(
    ([, a], [, b]) => b - a
  )[0];

  return (
    <div className="p-8">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">PCF 대시보드</h1>
            <p className="text-gray-500 mt-1 text-sm">
              CT-045 컴퓨터 화면 · 전과정(LCA) 탄소 발자국 현황
            </p>
          </div>
          <Link
            href="/report"
            className="flex items-center gap-2 text-sm text-emerald-600 font-medium hover:underline"
          >
            상세 보고서 보기
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* KPI 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {/* 총 PCF */}
        <Card className="col-span-1">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
                  총 탄소 발자국 (PCF)
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {totalTon.toFixed(2)}
                </p>
                <p className="text-sm text-gray-500">tCO₂e</p>
              </div>
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <TrendingUp size={20} className="text-emerald-600" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              = {totalKg.toFixed(0)} kgCO₂e
            </p>
          </CardContent>
        </Card>

        {/* Scope별 KPI */}
        {Object.entries(pcf.byScope).map(([scope, value]) => (
          <Card key={scope} className={`border ${SCOPE_COLORS[scope]}`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide flex items-center gap-1">
                    {SCOPE_ICONS[scope]}
                    {scope === "Scope2"
                      ? "Scope 2"
                      : scope === "Scope3_upstream"
                      ? "Scope 3 Upstream"
                      : "Scope 3 Downstream"}
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {value.toFixed(1)}
                  </p>
                  <p className="text-sm text-gray-500">kgCO₂e</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-gray-600 bg-white px-2 py-1 rounded-full border">
                    {totalKg > 0
                      ? `${((value / totalKg) * 100).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* GHG Scope 설명 배너 */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8 flex items-start gap-3">
        <AlertCircle size={18} className="text-blue-500 mt-0.5 shrink-0" />
        <div className="text-sm text-blue-800">
          <span className="font-semibold">GHG Protocol 기반 Scope 분류</span>
          <span className="text-blue-600 ml-2">
            Scope 2: 구입 전기 사용 (간접 에너지) ·{" "}
            Scope 3 Upstream: 원자재 생산 ·{" "}
            Scope 3 Downstream: 물류/운송
          </span>
        </div>
      </div>

      {/* 차트 섹션 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>GHG Scope별 배출 비중</CardTitle>
            <p className="text-xs text-gray-400 mt-0.5">
              전체 PCF 대비 각 Scope 기여도
            </p>
          </CardHeader>
          <CardContent>
            <ScopePieChart byScope={pcf.byScope} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>월별 총 배출량 추이</CardTitle>
            <p className="text-xs text-gray-400 mt-0.5">
              진한 색상 = 최고 배출 월
            </p>
          </CardHeader>
          <CardContent>
            <MonthlyBarChart byMonth={pcf.byMonth} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>활동 유형별 월별 배출량 (누적 막대)</CardTitle>
          <p className="text-xs text-gray-400 mt-0.5">
            전기·원소재·운송 기여분을 월별로 비교
          </p>
        </CardHeader>
        <CardContent>
          <ActivityStackedBar details={serializedDetails} />
        </CardContent>
      </Card>

      {/* 빠른 이동 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {[
          {
            href: "/activities",
            title: "활동 데이터 관리",
            desc: "전기·원소재·운송 사용량 입력 및 조회",
            color: "text-blue-600",
          },
          {
            href: "/emission-factors",
            title: "배출계수 관리",
            desc: "버전 이력 포함 배출계수 조회 및 업데이트",
            color: "text-emerald-600",
          },
          {
            href: "/import",
            title: "Excel 데이터 임포트",
            desc: "과제 제공 Excel 파일을 그대로 업로드",
            color: "text-amber-600",
          },
        ].map(({ href, title, desc, color }) => (
          <Link key={href} href={href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-5">
                <p className={`text-sm font-semibold ${color}`}>{title}</p>
                <p className="text-xs text-gray-500 mt-1">{desc}</p>
                <div className={`flex items-center gap-1 mt-3 text-xs font-medium ${color}`}>
                  바로가기 <ArrowRight size={12} />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
