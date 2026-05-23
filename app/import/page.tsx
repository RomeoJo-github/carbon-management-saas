"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X } from "lucide-react";

interface ImportResult {
  message?: string;
  importedCount?: number;
  parseErrors?: string[];
  error?: string;
}

export default function ImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.xlsx?$/i)) {
      setResult({ error: ".xlsx 또는 .xls 파일만 업로드 가능합니다" });
      return;
    }
    setFile(f);
    setResult(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/import", { method: "POST", body: formData });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ error: "업로드 중 네트워크 오류가 발생했습니다" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Excel 데이터 임포트</h1>
        <p className="text-gray-500 text-sm mt-1">
          과제 제공 Excel 파일을 그대로 업로드하면 자동으로 파싱하여 DB에 저장합니다
        </p>
      </div>

      {/* 안내 */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm text-blue-800">
        <p className="font-semibold mb-2">지원 형식 안내</p>
        <ul className="list-disc list-inside space-y-1 text-blue-700 text-xs">
          <li>파일 형식: .xlsx, .xls</li>
          <li>
            <strong>과제용 데이터</strong> 시트를 자동으로 감지합니다 (없으면 첫 번째 시트 사용)
          </li>
          <li>컬럼 순서: 일자 | 활동 유형 | 설명 | 량 | 단위</li>
          <li>상위 3행(헤더/설명)은 자동으로 건너뜁니다</li>
          <li>활동 유형은 "전기", "원소재", "운송" 또는 영문 대응어 허용</li>
        </ul>
      </div>

      {/* 업로드 영역 */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`
              border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors
              ${dragging
                ? "border-emerald-400 bg-emerald-50"
                : file
                ? "border-emerald-300 bg-emerald-50"
                : "border-gray-300 hover:border-emerald-300 hover:bg-gray-50"
              }
            `}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />

            {file ? (
              <div className="flex flex-col items-center gap-3">
                <FileSpreadsheet size={48} className="text-emerald-500" />
                <div>
                  <p className="font-semibold text-gray-800">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setResult(null);
                  }}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-gray-400">
                <Upload size={48} />
                <div>
                  <p className="font-medium text-gray-600">
                    파일을 드래그하거나 클릭하여 업로드
                  </p>
                  <p className="text-sm mt-1">.xlsx, .xls 파일 지원</p>
                </div>
              </div>
            )}
          </div>

          {file && (
            <div className="mt-4 flex justify-center">
              <Button
                onClick={handleImport}
                loading={loading}
                size="lg"
                disabled={!file || loading}
              >
                <Upload size={18} />
                임포트 시작
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 결과 */}
      {result && (
        <Card
          className={`border ${
            result.error
              ? "border-red-200 bg-red-50"
              : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              {result.error ? (
                <AlertCircle size={20} className="text-red-500 mt-0.5 shrink-0" />
              ) : (
                <CheckCircle size={20} className="text-emerald-500 mt-0.5 shrink-0" />
              )}
              <div className="flex-1">
                {result.error ? (
                  <p className="text-red-700 font-medium">{result.error}</p>
                ) : (
                  <>
                    <p className="text-emerald-700 font-semibold text-lg">
                      {result.message}
                    </p>
                    <p className="text-emerald-600 text-sm mt-1">
                      총 {result.importedCount}건이 데이터베이스에 저장되었습니다.
                    </p>
                  </>
                )}

                {result.parseErrors && result.parseErrors.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-amber-700">
                      파싱 경고 ({result.parseErrors.length}건):
                    </p>
                    <ul className="mt-1 space-y-1">
                      {result.parseErrors.map((err, i) => (
                        <li key={i} className="text-xs text-amber-600 flex items-center gap-1">
                          <AlertCircle size={12} /> {err}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!result.error && (
                  <div className="mt-4">
                    <a
                      href="/activities"
                      className="text-sm text-emerald-600 font-medium hover:underline"
                    >
                      활동 데이터 목록에서 확인하기 →
                    </a>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
