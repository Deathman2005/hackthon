"use client";

import { FileCheck2 } from "lucide-react";

export function BrandHeader({
  rightSlot,
}: {
  rightSlot?: React.ReactNode;
}) {
  return (
    <header className="border-b border-[#E3E7ED] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#B7D5CC] bg-[#ECF4F1] text-[#245C50]">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-semibold tracking-tight text-[#18212B]">
                BriefReady
              </span>
              <span className="hidden text-xs text-[#667085] sm:inline">
                From vague requests to clear commitments
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden rounded border border-[#E3E7ED] bg-[#F7F8FA] px-2 py-1 text-xs text-[#525D6D] md:inline-block">
            No sign-in required
          </span>
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
