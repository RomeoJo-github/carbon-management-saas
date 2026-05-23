import { prisma } from "@/lib/prisma";
import {
  calculatePCF,
  GHG_SCOPE_LABELS,
  GHG_SCOPE_COLORS,
  formatEmission,
} from "@/lib/pcf";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge, getScopeBadgeVariant } from "@/components/ui/Badge";
import { FileBarChart, Info } from "lucide-react";

export const dynamic = "force-dynamic";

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
  return { pcf: calculatePCF(activities, factorMap), factors };
}

export default async function ReportPage() {
  const { pcf, factors } = await getPCFData();

  const serializedDetails = pcf.details.map((d) => ({
    ...d,
    date: d.date instanceof Date ? d.date.toISOString() : String(d.date),
  }));

  const scopeEntries = Object.entries(pcf.byScope).sort(([, a], [, b]) => b - a);

  return (
    <div className="p-8">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <FileBarChart size={24} className="text-emerald-600" />
          <h1 className="text-2xl font-bold text-gray-900">PCF 전과정 보고서</h1>
        </div>
        <p className="text-gray-500 text-sm">
          제품: CT-045 컴퓨터 화면 · GHG Protocol 기반 전과정(LCA) 탄소 발자국 분석
        </p>
      </div>

      {/* 요약 섹션 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <Card className="lg:col-span-1 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white border-0">
          <CardContent className="p-6">
            <p className="text-emerald-200 text-xs font-medium uppercase tracking-wide mb-2">
              총 제품 탄소 발자국 (PCF)
            </p>
            <p className="text-5xl font-bold mb-1">
              {pcf.totalEmissionTon.toFixed(3)}
            </p>
            <p className="text-emerald-200 text-lg">tCO₂e</p>
            <div className="mt-4 pt-4 border-t border-emerald-500">
              <p className="text-emerald-200 text-xs">
                = {pcf.totalEmission.toFixed(1)} kgCO₂e
              </p>
              <p className="text-emerald-200 text-xs mt-1">
                활동 데이터 {pcf.details.length}건 기반
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>GHG Scope별 배출량 분류</CardTitle>
            <p className="text-xs text-gray-400 mt-0.5">GHG Protocol Corporate Standard 기반</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {scopeEntries.map(([scope, value]) => {
              const pct = pcf.totalEmission > 0 ? (value / pcf.totalEmission) * 100 : 0;
              return (
                <div key={scope}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">
                      {GHG_SCOPE_LABELS[scope] ?? scope}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-gray-800">
                        {value.toFixed(1)} kgCO₂e
                      </span>
                      <span className="text-xs text-gray-500 w-10 text-right">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div
                      className="h-2.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: GHG_SCOPE_COLORS[scope] ?? "#6b7280",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* 설명별 배출량 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>항목별 배출량</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(pcf.byDescription)
              .sort(([, a], [, b]) => b - a)
              .map(([desc, value]) => {
                const pct =
                  pcf.totalEmission > 0
                    ? (value / pcf.totalEmission) * 100
                    : 0;
                return (
                  <div key={desc} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700 w-28">{desc}</span>
                    <div className="flex-1 mx-3">
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-gray-700 w-20 text-right">
                      {formatEmission(value)}
                    </span>
                    <span className="text-xs text-gray-400 w-12 text-right">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
          </CardContent>
        </Card>

        {/* 배출계수 참고표 */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>적용 배출계수</CardTitle>
              <Info size={14} className="text-gray-400" />
            </div>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="pb-2 text-left text-xs text-gray-500">항목</th>
                  <th className="pb-2 text-right text-xs text-gray-500">계수</th>
                  <th className="pb-2 text-left text-xs text-gray-500 pl-3">단위</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {factors.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2 text-gray-700">{f.description}</td>
                    <td className="py-2 text-right font-mono font-semibold text-emerald-700">
                      {f.factor}
                    </td>
                    <td className="py-2 text-gray-400 text-xs pl-3">{f.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* 상세 내역 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>전과정 배출량 상세 내역</CardTitle>
          <p className="text-xs text-gray-400 mt-0.5">
            배출량 = 활동량 × 배출계수 (kgCO₂e)
          </p>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">날짜</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">항목</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GHG Scope</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">활동량</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">배출계수</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">배출량 (kgCO₂e)</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">배출량 (tCO₂e)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {serializedDetails.map((d) => (
                <tr key={d.activityDataId} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-gray-600 font-mono text-xs">
                    {d.date.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2.5 text-gray-800">
                    <span className="font-medium">{d.activityType}</span>
                    <span className="text-gray-400 ml-1 text-xs">({d.description})</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={getScopeBadgeVariant(d.ghgScope)}>
                      {d.ghgScope.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right text-gray-700 font-mono">
                    {d.quantity.toLocaleString()} {d.unit}
                  </td>
                  <td className="px-4 py-2.5 text-right text-gray-500 font-mono text-xs">
                    {d.factor}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-gray-800 font-mono">
                    {d.emission.toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-gray-500 font-mono text-xs">
                    {d.emissionTon.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-200 bg-emerald-50">
                <td colSpan={5} className="px-4 py-3 text-sm font-bold text-gray-800">
                  합계
                </td>
                <td className="px-4 py-3 text-right font-bold text-emerald-700 font-mono">
                  {pcf.totalEmission.toFixed(2)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-emerald-700 font-mono text-xs">
                  {pcf.totalEmissionTon.toFixed(4)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
}
