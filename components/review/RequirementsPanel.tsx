"use client";

import * as React from "react";
import { Info, Quote, ShieldAlert } from "lucide-react";
import type { ActiveHighlight } from "@/hooks/useBriefReadySession";
import type {
  ClarificationQuestion,
  RequirementCategory,
  RequirementItem,
  RequirementStatus,
} from "@/types/analysis";
import {
  PriorityBadge,
  RequirementStatusBadge,
} from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

type FilterValue = "all" | RequirementStatus;

const CATEGORY_LABELS: Record<RequirementCategory, string> = {
  project_type: "Project Type",
  objectives: "Objectives",
  scope: "Scope",
  deliverables: "Deliverables",
  pages_screens: "Pages / Screens",
  features: "Features",
  design: "Design",
  technical: "Technical",
  integrations: "Integrations",
  deadline: "Deadline",
  budget: "Budget",
  content_responsibilities: "Content Responsibilities",
  client_responsibilities: "Client Responsibilities",
  acceptance_criteria: "Acceptance Criteria",
  constraints: "Constraints",
  dependencies: "Dependencies",
  other: "Other",
};

export function RequirementsPanel({
  requirements,
  questions,
  activeHighlight,
  onSelectHighlight,
  onJumpToQuestions,
}: {
  requirements: ReadonlyArray<RequirementItem>;
  questions: ReadonlyArray<ClarificationQuestion>;
  activeHighlight: ActiveHighlight | null;
  onSelectHighlight: (highlight: ActiveHighlight) => void;
  onJumpToQuestions: () => void;
}) {
  const [filter, setFilter] = React.useState<FilterValue>("all");

  const counts = React.useMemo(
    () => ({
      all: requirements.length,
      confirmed: requirements.filter((r) => r.status === "confirmed").length,
      unclear: requirements.filter((r) => r.status === "unclear").length,
      missing: requirements.filter((r) => r.status === "missing").length,
    }),
    [requirements],
  );

  const filtered = React.useMemo(() => {
    if (filter === "all") {
      return requirements;
    }
    return requirements.filter((r) => r.status === filter);
  }, [filter, requirements]);

  const questionMap = React.useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions],
  );

  const filterOptions: Array<{ value: FilterValue; label: string; count: number }> = [
    { value: "all", label: "All", count: counts.all },
    { value: "confirmed", label: "Confirmed", count: counts.confirmed },
    { value: "unclear", label: "Unclear", count: counts.unclear },
    { value: "missing", label: "Missing", count: counts.missing },
  ];

  const handleFilterKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }
    event.preventDefault();
    const nextIndex =
      event.key === "ArrowRight"
        ? (index + 1) % filterOptions.length
        : (index - 1 + filterOptions.length) % filterOptions.length;
    const nextOpt = filterOptions[nextIndex];
    if (nextOpt) {
      setFilter(nextOpt.value);
      const sibling = event.currentTarget.parentElement?.children[
        nextIndex
      ] as HTMLButtonElement | undefined;
      sibling?.focus();
    }
  };

  return (
    <div>
      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Filter requirements by status"
        className="mb-4 flex flex-wrap gap-1.5 border-b border-[#E3E7ED] pb-3"
      >
        {filterOptions.map((opt, index) => {
          const active = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(opt.value)}
              onKeyDown={(e) => handleFilterKeyDown(e, index)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "border-[#245C50] bg-[#ECF4F1] text-[#1B473E]"
                  : "border-[#E3E7ED] bg-white text-[#525D6D] hover:bg-[#F7F8FA]",
              )}
            >
              <span>{opt.label}</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.2 text-[11px]",
                  active
                    ? "bg-white text-[#1B473E]"
                    : "bg-[#F1F3F6] text-[#525D6D]",
                )}
              >
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-md border border-[#E3E7ED] bg-[#F9FAFB] p-6 text-center text-sm text-[#667085]">
          No requirements in this category.
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((req) => {
            const hasVerifiedQuote =
              req.sourceQuotation !== null &&
              req.sourceStartOffset !== null &&
              req.sourceEndOffset !== null;

            const isHighlighted =
              hasVerifiedQuote &&
              activeHighlight?.requirementId === req.id;

            const linkedQuestions = req.relatedQuestionIds
              .map((qid) => questionMap.get(qid))
              .filter((q): q is ClarificationQuestion => Boolean(q));

            return (
              <li
                key={req.id}
                className={cn(
                  "rounded-lg border bg-white p-4 transition-colors",
                  isHighlighted
                    ? "border-[#245C50] ring-1 ring-[#245C50]"
                    : "border-[#E3E7ED]",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <RequirementStatusBadge status={req.status} />
                      <span className="rounded border border-[#E3E7ED] bg-[#F7F8FA] px-2 py-0.5 text-xs font-medium text-[#475467]">
                        {CATEGORY_LABELS[req.category]}
                      </span>
                      <PriorityBadge priority={req.priority} />
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-[#18212B]">
                      {req.title}
                    </h3>
                  </div>
                </div>

                <p className="mt-1.5 text-sm leading-relaxed text-[#475467]">
                  {req.description}
                </p>

                {hasVerifiedQuote && req.sourceQuotation ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectHighlight({
                        requirementId: req.id,
                        startOffset: req.sourceStartOffset!,
                        endOffset: req.sourceEndOffset!,
                        quotation: req.sourceQuotation!,
                      })
                    }
                    className={cn(
                      "mt-3 flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                      isHighlighted
                        ? "border-[#245C50] bg-[#ECF4F1] text-[#18212B]"
                        : "border-[#E3E7ED] bg-[#F9FAFB] text-[#344054] hover:border-[#245C50] hover:bg-[#FAFDFC]",
                    )}
                  >
                    <Quote
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#245C50]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-medium text-[#245C50]">
                        Source quotation (click to highlight):{" "}
                      </span>
                      <span className="italic">&ldquo;{req.sourceQuotation}&rdquo;</span>
                    </span>
                  </button>
                ) : null}

                {req.ambiguityExplanation ? (
                  <div className="mt-2.5 flex items-start gap-2 rounded-md border border-[#F0E2BD] bg-[#FEF9EC] px-3 py-2 text-xs leading-relaxed text-[#71460B]">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium">
                        {req.status === "missing"
                          ? "Why this matters: "
                          : "Needs clarification: "}
                      </strong>
                      {req.ambiguityExplanation}
                    </span>
                  </div>
                ) : null}

                {req.verificationNote ? (
                  <div className="mt-2 flex items-start gap-2 rounded-md border border-[#EABDBD] bg-[#FDF5F5] px-3 py-2 text-xs leading-relaxed text-[#7A2020]">
                    <ShieldAlert
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium">
                        Evidence verification note:{" "}
                      </strong>
                      {req.verificationNote}
                    </span>
                  </div>
                ) : null}

                {linkedQuestions.length > 0 ? (
                  <div className="mt-3 border-t border-[#F1F3F6] pt-2.5 text-xs text-[#525D6D]">
                    <span className="font-medium text-[#18212B]">
                      Related question{linkedQuestions.length > 1 ? "s" : ""}:{" "}
                    </span>
                    {linkedQuestions.map((q, index) => (
                      <React.Fragment key={q.id}>
                        {index > 0 ? " · " : ""}
                        <button
                          type="button"
                          onClick={onJumpToQuestions}
                          className="text-left text-[#245C50] underline-offset-2 hover:underline cursor-pointer"
                        >
                          {q.questionText}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
