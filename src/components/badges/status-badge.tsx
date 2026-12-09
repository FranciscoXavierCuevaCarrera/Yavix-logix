import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface BadgeStyleConfig {
  label: string;
  className: string;
}

interface StatusBadgeProps {
  label: string;
  toneClassName: string;
  className?: string;
  children?: ReactNode;
}

export function StatusBadge({
  label,
  toneClassName,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClassName,
        className
      )}
    >
      {label}
    </span>
  );
}
