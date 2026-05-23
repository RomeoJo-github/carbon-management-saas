"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getScopeBadgeVariant } from "@/components/ui/Badge";
import { GHG_SCOPE_LABELS, ACTIVITY_TYPE_UNITS, ACTIVITY_TO_SCOPE } from "@/lib/pcf";
import { Plus, Trash2, Pencil, X, Check } from "lucide-react";
import { useRouter } from "next/navigation";

interface Activity {
  id: number;
  date: string;
  activityType: string;
  description: string;
  quantity: number;
  unit: string;
  ghgScope: string;
}

interface Props {
  initialActivities: Activity[];
  total: number;
}

const formSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식: YYYY-MM-DD"),
  activityType: z.enum(["전기", "원소재", "운송"]),
  description: z.string().min(1, "설명을 입력해주세요"),
  quantity: z
    .string()
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
      message: "0보다 큰 숫자를 입력해주세요",
    }),
  unit: z.string().min(1, "단위를 입력해주세요"),
});

type FormData = z.infer<typeof formSchema>;

const DESCRIPTION_PRESETS: Record<string, string[]> = {
  전기: ["한국전력"],
  원소재: ["플라스틱 1", "플라스틱 2"],
  운송: ["트럭"],
};

export default function ActivityClient({ initialActivities, total }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [activities, setActivities] = useState(initialActivities);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      activityType: "전기",
      unit: "kWh",
    },
  });

  const watchedType = watch("activityType");

  const handleTypeChange = (type: string) => {
    setValue("activityType", type as "전기" | "원소재" | "운송");
    setValue("unit", ACTIVITY_TYPE_UNITS[type] ?? "");
    setValue("description", DESCRIPTION_PRESETS[type]?.[0] ?? "");
  };

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    const payload = {
      ...data,
      quantity: parseFloat(data.quantity),
    };

    const res = await fetch(
      editingId ? `/api/activities/${editingId}` : "/api/activities",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const err = await res.json();
      setServerError(err.error ?? "저장 중 오류가 발생했습니다");
      return;
    }

    reset();
    setShowForm(false);
    setEditingId(null);
    startTransition(() => router.refresh());
  };

  const handleDelete = async (id: number) => {
    if (!confirm("이 데이터를 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/activities/${id}`, { method: "DELETE" });
    if (!res.ok) {
      alert("삭제 중 오류가 발생했습니다");
      return;
    }
    startTransition(() => router.refresh());
  };

  const handleEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setValue("date", activity.date.slice(0, 10));
    setValue("activityType", activity.activityType as "전기" | "원소재" | "운송");
    setValue("description", activity.description);
    setValue("quantity", String(activity.quantity));
    setValue("unit", activity.unit);
    setShowForm(true);
  };

  const inputCls =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent";
  const errorCls = "text-xs text-red-500 mt-1";

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">활동 데이터</h1>
          <p className="text-gray-500 text-sm mt-1">
            총 {total}건의 활동 데이터 · CT-045
          </p>
        </div>
        <Button
          onClick={() => {
            reset({ activityType: "전기", unit: "kWh", description: "한국전력" });
            setEditingId(null);
            setShowForm(true);
          }}
        >
          <Plus size={16} />
          데이터 추가
        </Button>
      </div>

      {/* 입력 폼 */}
      {showForm && (
        <Card className="mb-6 border-emerald-200 bg-emerald-50">
          <CardHeader className="bg-emerald-50 rounded-t-xl">
            <div className="flex items-center justify-between">
              <CardTitle className="text-emerald-800">
                {editingId ? "데이터 수정" : "새 활동 데이터 입력"}
              </CardTitle>
              <button
                onClick={() => { setShowForm(false); setEditingId(null); reset(); }}
                className="text-gray-400 hover:text-gray-600"
              >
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
                {/* 날짜 */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    날짜 <span className="text-red-500">*</span>
                  </label>
                  <input type="date" {...register("date")} className={inputCls} />
                  {errors.date && <p className={errorCls}>{errors.date.message}</p>}
                </div>

                {/* 활동 유형 */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    활동 유형 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    {(["전기", "원소재", "운송"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleTypeChange(type)}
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
                  {errors.activityType && (
                    <p className={errorCls}>{errors.activityType.message}</p>
                  )}
                </div>

                {/* 설명 */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    설명 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register("description")}
                    placeholder={DESCRIPTION_PRESETS[watchedType]?.join(", ")}
                    className={inputCls}
                    list={`desc-${watchedType}`}
                  />
                  <datalist id={`desc-${watchedType}`}>
                    {DESCRIPTION_PRESETS[watchedType]?.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                  {errors.description && (
                    <p className={errorCls}>{errors.description.message}</p>
                  )}
                </div>

                {/* 수량 */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    수량 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register("quantity")}
                    placeholder="예: 110"
                    className={inputCls}
                  />
                  {errors.quantity && (
                    <p className={errorCls}>{errors.quantity.message}</p>
                  )}
                </div>

                {/* 단위 */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    단위 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register("unit")}
                    className={inputCls}
                    readOnly
                  />
                  {errors.unit && <p className={errorCls}>{errors.unit.message}</p>}
                </div>

                {/* GHG Scope (자동) */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    GHG Scope (자동 분류)
                  </label>
                  <div className="px-3 py-2 bg-gray-100 rounded-lg text-sm text-gray-600 border border-gray-200">
                    {GHG_SCOPE_LABELS[ACTIVITY_TO_SCOPE[watchedType]] ?? "-"}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" loading={isSubmitting}>
                  <Check size={16} />
                  {editingId ? "수정 완료" : "저장"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => { setShowForm(false); setEditingId(null); reset(); }}
                >
                  취소
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 데이터 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>활동 데이터 목록</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">날짜</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">유형</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">설명</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">수량</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">단위</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GHG Scope</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {initialActivities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400 text-sm">
                    데이터가 없습니다. 위 버튼을 눌러 추가해주세요.
                  </td>
                </tr>
              ) : (
                initialActivities.map((activity) => (
                  <tr key={activity.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700 font-mono text-xs">
                      {activity.date.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-800">
                        {activity.activityType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{activity.description}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-800">
                      {activity.quantity.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{activity.unit}</td>
                    <td className="px-4 py-3">
                      <Badge variant={getScopeBadgeVariant(activity.ghgScope)}>
                        {activity.ghgScope.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(activity)}
                          className="text-gray-400 hover:text-blue-500 transition-colors"
                          title="수정"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(activity.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                          title="삭제"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
