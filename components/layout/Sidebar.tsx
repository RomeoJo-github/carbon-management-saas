"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListChecks,
  FlaskConical,
  FileBarChart,
  Upload,
  Leaf,
} from "lucide-react";

const navItems = [
  { href: "/", label: "대시보드", icon: LayoutDashboard },
  { href: "/activities", label: "활동 데이터", icon: ListChecks },
  { href: "/emission-factors", label: "배출계수 관리", icon: FlaskConical },
  { href: "/report", label: "PCF 보고서", icon: FileBarChart },
  { href: "/import", label: "데이터 임포트", icon: Upload },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      {/* 로고 */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500 rounded-lg flex items-center justify-center">
            <Leaf size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">탄소 관리</h1>
            <p className="text-xs text-gray-400">CT-045 PCF 대시보드</p>
          </div>
        </div>
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-emerald-600 text-white font-medium"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* 제품 정보 */}
      <div className="p-4 border-t border-gray-700">
        <div className="bg-gray-800 rounded-lg p-3">
          <p className="text-xs text-gray-400 mb-1">분석 대상 제품</p>
          <p className="text-sm font-medium text-emerald-400">CT-045</p>
          <p className="text-xs text-gray-400">컴퓨터 화면</p>
        </div>
      </div>
    </aside>
  );
}
