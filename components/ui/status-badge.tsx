"use client";

import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import type { PriorityLevel, RequirementStatus } from "@/types/analysis";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  RequirementStatus,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    label: "Confirmed",
    classes: "bg-[#EBF6F0] text-[#185C3D] border-[#B8DFC9]",
    Icon: CheckCircle2,
  },
  unclear: {
    label: "Unclear",
    classes: "bg-[#FEF7E6] text-[#854D0E] border-[#EBD197]",
    Icon: AlertTriangle,
  },
  missing: {
    label: "Missing",
    classes: "bg-[#FDF0F0] text-[#992B2B] border-[#EABDBD]",
    Icon: HelpCircle,
  },
};

export function RequirementStatusBadge({
  status,
  className,
}: {
  status: RequirementStatus;
  className?: string;
}) {
  const { label, classes, Icon } = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium",
        classes,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

const PRIORITY_META: Record<
  PriorityLevel,
  {
    label: string;
    classes: string;
  }
> = {
  critical: {
    label: "Critical",
    classes: "bg-[#FDF0F0] text-[#992B2B] border-[#EABDBD]",
  },
  important: {
    label: "Important",
    classes: "bg-[#FEF7E6] text-[#854D0E] border-[#EBD197]",
  },
  optional: {
    label: "Optional",
    classes: "bg-[#F3F5F8] text-[#475467] border-[#DCE1E8]",
  },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: PriorityLevel;
  className?: string;
}) {
  const { label, classes } = PRIORITY_META[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium",
        classes,
        className,
      )}
    >
      {label}
    </span>
  );
}
