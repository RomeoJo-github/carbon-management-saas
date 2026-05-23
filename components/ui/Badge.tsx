import { ReactNode } from "react";

type BadgeVariant = "default" | "scope2" | "scope3up" | "scope3down" | "success" | "warning" | "danger";

const variants: Record<BadgeVariant, string> = {
  default: "bg-gray-100 text-gray-700",
  scope2: "bg-blue-100 text-blue-700",
  scope3up: "bg-emerald-100 text-emerald-700",
  scope3down: "bg-amber-100 text-amber-700",
  success: "bg-green-100 text-green-700",
  warning: "bg-yellow-100 text-yellow-700",
  danger: "bg-red-100 text-red-700",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = "default", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function getScopeBadgeVariant(scope: string): BadgeVariant {
  if (scope === "Scope2") return "scope2";
  if (scope === "Scope3_upstream") return "scope3up";
  if (scope === "Scope3_downstream") return "scope3down";
  return "default";
}
