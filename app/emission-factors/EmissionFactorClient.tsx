"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Plus, X, Check, History, ChevronDown, ChevronUp } from "lucide-react";
import { useRouter } from "next/navigation";

interface EmissionFactor {
  id: number;
  item: string;
  activityType: string;
  description: string;
  factor: number;
  unit: string;
  version: number;
  source: string;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
}

interface Props {
  factors: EmissionFactor[];
}

const formSchema = z.object({
  item: z.string().min(1, "항목 키를 입력해주세요"),
  activityType: z.enum(["전기", "원소재", "운송"]),
  description: z.string().min(1, "설명을 입력해주세요"),
  factor: z
    .string()
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
      message: "0보다 큰 숫자를 입력해주세요",
    }),
  unit: z.string().min(1, "단위를 입력해주세요"),
  source: z.string().optional(),
  effectiveFrom: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const UNIT_PRESETS: Record<string, string> = {
  전기: "kgCO₂e / kWh",
  원소재: "kgCO₂e / kg",
  운송: "kgCO₂e / ton-km",
};

const ITEM_PRESETS: Record<string, string[]> = {
  전기: ["전기_한국전력기본값"],
  원소재: ["원소재_플라스틱1", "원소재_플라스틱2"],
  운송: ["운송_트럭"],
};

export default function EmissionFactorClient({ factors }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { activityType: "전기", unit: UNIT_PRESETS["전기"] },
  });

  const watchedType = watch("activityType");

  const handleTypeChange = (type: string) => {
    setValue("activityType", type as "전기" | "원소재" | "운송");
    setValue("unit", UNIT_PRESETS[type] ?? "");
    setValue("item", ITEM_PRESETS[type]?.[0] ?? "");
  };

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    const res = await fetch("/api/emission-factors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, factor: parseFloat(data.factor) }),
    });

    if (!res.ok) {
      const err = await res.json();
      setServerError(err.error ?? "저장 중 오류가 발생했습니다");
      return;
    }

    reset();
    setShowForm(false);
    startTransition(() => router.refresh());
  };

  const activeFactors = factors.filter((f) => f.isActive);
  const historyFactors = factors.filter((f) => !f.isActive);

  const inputCls =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const errorCls = "text-xs text-red-500 mt-1";

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">배출계수 관리</h1>
          <p className="text-gray-500 text-sm mt-1">
            활성 배출계수 {activeFactors.length}건 · 버전 이력 {historyFactors.length}건
          </p>
        </div>
        <Button onClick={() => { reset({ activityType: "전기", unit: UNIT_PRESETS["전기"], item: "전기_한국전력기본값" }); setShowForm(true); }}>
          <Plus size={16} />
          새 배출계수 추가 (버전 업)
        </Button>
      </div>

      {/* 배출계수 개념 안내 */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 text-sm text-emerald-800">
        <p className="font-semibold mb-1">배출계수(Emission Factor)란?</p>
        <p className="text-emerald-700 text-xs">
          단위 활동량당 온실가스 배출량을 나타내는 계수입니다. 예를 들어 전기 1 kWh 사용 시 0.456 kgCO₂e가 배출됩니다.
          새 버전을 추가하면 기존 계수는 자동으로 비활성화되어 이력으로 관리됩니다.
        </p>
      </div>

      {/* 입력 폼 */}
      {showForm && (
        <Card className="mb-6 border-emerald-200 bg-emerald-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-emerald-800">새 배출계수 등록 (버전 자동 증가)</CardTitle>
              <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                  {serverError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">활동 유형</label>
                  <div className="flex gap-2">
                    {(["전기", "원소재", "운송"] as const).map((type) => (
                      <button key={type} type="button" onClick={() => handleTypeChange(type)}
                        className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                          watchedType === type
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-gray-700 border-gray-300 hover:border-emerald-400"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">항목 키 *</label>
                  <input {...register("item")} className={inputCls} placeholder="예: 전기_한국전력기본값" list="item-list" />
                  <datalist id="item-list">
                    {ITEM_PRESETS[watchedType]?.map((i) => <option key={i} value={i} />)}
                  </datalist>
                  {errors.item && <p className={errorCls}>{errors.item.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">표시 설명 *</label>
                  <input {...register("description")} className={inputCls} placeholder="예: 전기 (한국전력 기본값)" />
                  {errors.description && <p className={errorCls}>{errors.description.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">배출계수 값 *</label>
                  <input type="number" step="any" {...register("factor")} className={inputCls} placeholder="예: 0.456" />
                  {errors.factor && <p className={errorCls}>{errors.factor.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">단위 *</label>
                  <input {...register("unit")} className={inputCls} />
                  {errors.unit && <p className={errorCls}>{errors.unit.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">출처</label>
                  <input {...register("source")} className={inputCls} placeholder="예: KEITI 2023" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">적용 시작일</label>
                  <input type="date" {...register("effectiveFrom")} className={inputCls} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" loading={isSubmitting}>
                  <Check size={16} /> 저장
                </Button>
                <Button type="button" variant="secondary" onClick={() => { setShowForm(false); reset(); }}>
                  취소
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 활성 배출계수 */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>활성 배출계수 (현재 적용 중)</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">항목</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">유형</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">계수 값</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">단위</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">버전</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">출처</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">적용일</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {activeFactors.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{f.description}</td>
                  <td className="px-4 py-3 text-gray-600">{f.activityType}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700">{f.factor}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{f.unit}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant="success">v{f.version}</Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{f.source || "-"}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{f.effectiveFrom.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant="success">활성</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 버전 이력 */}
      {historyFactors.length > 0 && (
        <Card>
          <CardHeader>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center gap-2">
                <History size={16} className="text-gray-500" />
                <CardTitle>버전 이력 ({historyFactors.length}건)</CardTitle>
              </div>
              {showHistory ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </button>
          </CardHeader>
          {showHistory && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">항목</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">계수 값</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-400 uppercase">버전</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">적용 기간</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-400 uppercase">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {historyFactors.map((f) => (
                    <tr key={f.id} className="text-gray-400">
                      <td className="px-4 py-3">{f.description}</td>
                      <td className="px-4 py-3 text-right font-mono">{f.factor}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="default">v{f.version}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {f.effectiveFrom.slice(0, 10)} → {f.effectiveTo?.slice(0, 10) ?? "현재"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="warning">비활성</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
