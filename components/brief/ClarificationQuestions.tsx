"use client";

import { Check, Copy, Mail, Pencil } from "lucide-react";
import type {
  EditableQuestionItem,
  PriorityLevel,
  RequirementItem,
} from "@/types/analysis";
import {
  formatAllQuestions,
  formatClientClarificationMessage,
  formatSingleQuestion,
} from "@/lib/export/formatters";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/ui/status-badge";

const PRIORITY_GROUPS: ReadonlyArray<{
  priority: PriorityLevel;
  title: string;
  subtitle: string;
}> = [
  {
    priority: "critical",
    title: "Critical",
    subtitle: "Blocks accurate scoping, pricing, or delivery commitment",
  },
  {
    priority: "important",
    title: "Important",
    subtitle: "Resolves key functional, design, or content ambiguities",
  },
  {
    priority: "optional",
    title: "Optional",
    subtitle: "Helpful refinements that can follow initial agreement",
  },
];

export function ClarificationQuestions({
  projectTitle,
  questions,
  requirements,
  copiedId,
  onUpdateQuestion,
  onCopyText,
}: {
  projectTitle: string;
  questions: ReadonlyArray<EditableQuestionItem>;
  requirements: ReadonlyArray<RequirementItem>;
  copiedId: string | null;
  onUpdateQuestion: (id: string, text: string) => void;
  onCopyText: (id: string, text: string, label: string) => void;
}) {
  const reqMap = new Map(requirements.map((r) => [r.id, r]));

  return (
    <div className="space-y-5">
      {/* Actions header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E7ED] bg-[#F9FAFB] px-4 py-3">
        <div>
          <p className="text-xs font-medium text-[#18212B]">
            Prioritized clarification questions ({questions.length})
          </p>
          <p className="mt-0.5 text-xs text-[#667085]">
            Edit any question before copying individual items or a complete
            client-ready message.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              onCopyText(
                "all-questions",
                formatAllQuestions(questions),
                "All clarification questions",
              )
            }
            disabled={questions.length === 0}
          >
            {copiedId === "all-questions" ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied all
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy all questions
              </>
            )}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              onCopyText(
                "client-message",
                formatClientClarificationMessage({ projectTitle, questions }),
                "Client clarification message",
              )
            }
            disabled={questions.length === 0}
          >
            {copiedId === "client-message" ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied message
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Copy as client message
              </>
            )}
          </Button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-lg border border-[#E3E7ED] bg-white p-6 text-center text-sm text-[#667085]">
          No clarification questions were generated for this request.
        </div>
      ) : (
        PRIORITY_GROUPS.map((group) => {
          const groupQuestions = questions.filter(
            (q) => q.priority === group.priority,
          );
          if (groupQuestions.length === 0) {
            return null;
          }

          return (
            <section
              key={group.priority}
              aria-label={`${group.title} clarification questions`}
              className="space-y-2.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={group.priority} />
                  <h3 className="text-sm font-semibold text-[#18212B]">
                    {group.title} ({groupQuestions.length})
                  </h3>
                </div>
                <span className="text-xs text-[#667085]">{group.subtitle}</span>
              </div>

              <ul className="space-y-2.5">
                {groupQuestions.map((q) => {
                  const isCopied = copiedId === `q-${q.id}`;
                  const linkedReqs = q.relatedRequirementIds
                    .map((id) => reqMap.get(id))
                    .filter((r): r is RequirementItem => Boolean(r));

                  return (
                    <li
                      key={q.id}
                      className="rounded-lg border border-[#E3E7ED] bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`question-input-${q.id}`}
                            className="text-xs font-medium text-[#525D6D]"
                          >
                            Question text
                          </label>
                          {q.isEdited ? (
                            <span className="inline-flex items-center gap-1 rounded border border-[#B7D5CC] bg-[#ECF4F1] px-1.5 py-0.5 text-[11px] font-medium text-[#1B473E]">
                              <Pencil
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                              />
                              Edited
                            </span>
                          ) : null}
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            onCopyText(
                              `q-${q.id}`,
                              formatSingleQuestion(q),
                              "Clarification question",
                            )
                          }
                        >
                          {isCopied ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-[#185C3D]"
                                aria-hidden="true"
                              />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Copy question
                            </>
                          )}
                        </Button>
                      </div>

                      <textarea
                        id={`question-input-${q.id}`}
                        value={q.questionText}
                        onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                        rows={2}
                        className="mt-1.5 w-full resize-y rounded-md border border-[#D4DAE3] bg-[#FCFDFE] px-3 py-2 text-sm text-[#18212B] focus:border-[#245C50] focus:bg-white focus:outline-none"
                      />

                      <p className="mt-2 text-xs leading-relaxed text-[#525D6D]">
                        <strong className="font-medium text-[#18212B]">
                          Why it matters:{" "}
                        </strong>
                        {q.reasonForAsking}
                      </p>

                      {linkedReqs.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {linkedReqs.map((req) => (
                            <span
                              key={req.id}
                              className="rounded border border-[#E3E7ED] bg-[#F7F8FA] px-2 py-0.5 text-[11px] text-[#475467]"
                            >
                              Ref: {req.title}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
