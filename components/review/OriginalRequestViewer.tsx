"use client";

import * as React from "react";
import { Lock, X } from "lucide-react";
import type { ActiveHighlight } from "@/hooks/useBriefReadySession";

export function OriginalRequestViewer({
  originalRequest,
  activeHighlight,
  onClearHighlight,
}: {
  originalRequest: string;
  activeHighlight: ActiveHighlight | null;
  onClearHighlight: () => void;
}) {
  const markRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (!activeHighlight || !markRef.current) {
      return;
    }
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    markRef.current.scrollIntoView?.({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
  }, [activeHighlight]);

  const hasValidRange =
    activeHighlight !== null &&
    activeHighlight.startOffset >= 0 &&
    activeHighlight.endOffset > activeHighlight.startOffset &&
    activeHighlight.endOffset <= originalRequest.length;

  const before = hasValidRange
    ? originalRequest.slice(0, activeHighlight.startOffset)
    : originalRequest;
  const highlighted = hasValidRange
    ? originalRequest.slice(
        activeHighlight.startOffset,
        activeHighlight.endOffset,
      )
    : "";
  const after = hasValidRange
    ? originalRequest.slice(activeHighlight.endOffset)
    : "";

  return (
    <section
      aria-label="Immutable original project request"
      className="flex flex-col rounded-lg border border-[#E3E7ED] bg-white lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E7ED] px-4 py-3">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-[#525D6D]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#18212B]">
            Original Request
          </h2>
          <span className="rounded border border-[#E3E7ED] bg-[#F7F8FA] px-1.5 py-0.5 text-[11px] font-medium text-[#525D6D]">
            Immutable
          </span>
        </div>

        {hasValidRange ? (
          <button
            type="button"
            onClick={onClearHighlight}
            className="inline-flex items-center gap-1 rounded border border-[#DCE1E8] bg-[#F7F8FA] px-2 py-0.5 text-xs font-medium text-[#475467] hover:bg-[#EEF1F5] cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Clear highlight
          </button>
        ) : null}
      </div>

      {hasValidRange ? (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[#F1E4C3] bg-[#FEF9EC] px-4 py-2 text-xs text-[#6B440E]"
        >
          Highlighting verified source quotation (characters{" "}
          {activeHighlight.startOffset}–{activeHighlight.endOffset})
        </div>
      ) : (
        <div className="border-b border-[#F1F3F6] bg-[#FAFBFD] px-4 py-2 text-xs text-[#667085]">
          Select any quoted evidence card to highlight its exact span here.
        </div>
      )}

      <div className="overflow-y-auto p-4">
        <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#18212B]">
          {hasValidRange ? (
            <>
              {before}
              <mark
                ref={markRef}
                data-testid="source-highlight"
                className="rounded-xs bg-[#FDE68A] px-0.5 text-[#18212B] ring-1 ring-[#D97706]"
              >
                {highlighted}
              </mark>
              {after}
            </>
          ) : (
            originalRequest
          )}
        </pre>
      </div>
    </section>
  );
}
