"use client";

import * as React from "react";
import { Check, Copy, Pencil, RotateCcw } from "lucide-react";
import {
  BRIEF_SECTION_KEYS,
  type BriefSectionKey,
  type BriefSections,
} from "@/types/analysis";
import {
  BRIEF_SECTION_LABELS,
  formatCompleteBrief,
} from "@/lib/export/formatters";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function BriefEditor({
  projectTitle,
  briefSections,
  editedSectionKeys,
  copiedId,
  onUpdateSection,
  onResetSection,
  onResetAllEdits,
  onCopyBrief,
}: {
  projectTitle: string;
  briefSections: BriefSections;
  editedSectionKeys: ReadonlySet<BriefSectionKey>;
  copiedId: string | null;
  onUpdateSection: (key: BriefSectionKey, value: string) => void;
  onResetSection: (key: BriefSectionKey) => void;
  onResetAllEdits: () => void;
  onCopyBrief: (text: string) => void;
}) {
  const [confirmResetOpen, setConfirmResetOpen] = React.useState(false);

  const hasEdits = editedSectionKeys.size > 0;
  const isCopied = copiedId === "complete-brief";

  return (
    <div>
      {/* Brief actions bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E7ED] bg-[#F9FAFB] px-4 py-3">
        <div>
          <p className="text-xs font-medium text-[#18212B]">
            Evidence-grounded project brief
            {hasEdits ? (
              <span className="ml-2 rounded border border-[#B7D5CC] bg-[#ECF4F1] px-2 py-0.5 text-[11px] text-[#1B473E]">
                {editedSectionKeys.size} edited{" "}
                {editedSectionKeys.size === 1 ? "section" : "sections"}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-[#667085]">
            Only confirmed items appear as established commitments. Edits never
            modify the immutable original request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            disabled={!hasEdits}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset edits
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              onCopyBrief(
                formatCompleteBrief({
                  projectTitle,
                  briefSections,
                  editedKeys: editedSectionKeys,
                }),
              )
            }
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied brief
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy complete brief
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Structured brief sections */}
      <div className="space-y-4">
        {BRIEF_SECTION_KEYS.map((key) => {
          const label = BRIEF_SECTION_LABELS[key];
          const value = briefSections[key];
          const isEdited = editedSectionKeys.has(key);
          const isUnresolved = value.trim() === "To be confirmed";
          const textareaId = `brief-section-${key}`;

          const lineCount = value.split("\n").length;
          const rows = Math.min(8, Math.max(2, lineCount + 1));

          return (
            <div
              key={key}
              className="rounded-lg border border-[#E3E7ED] bg-white p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor={textareaId}
                    className="text-sm font-semibold text-[#18212B]"
                  >
                    {label}
                  </label>

                  {isEdited ? (
                    <span className="inline-flex items-center gap-1 rounded border border-[#B7D5CC] bg-[#ECF4F1] px-2 py-0.5 text-[11px] font-medium text-[#1B473E]">
                      <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                      User-edited
                    </span>
                  ) : isUnresolved ? (
                    <span className="rounded border border-[#EBD197] bg-[#FEF7E6] px-2 py-0.5 text-[11px] font-medium text-[#854D0E]">
                      To be confirmed
                    </span>
                  ) : key === "outstandingDecisions" ? (
                    <span className="rounded border border-[#DCE1E8] bg-[#F7F8FA] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                      AI-extracted gaps
                    </span>
                  ) : (
                    <span className="rounded border border-[#B8DFC9] bg-[#EBF6F0] px-2 py-0.5 text-[11px] font-medium text-[#185C3D]">
                      AI-extracted (Confirmed)
                    </span>
                  )}
                </div>

                {isEdited ? (
                  <button
                    type="button"
                    onClick={() => onResetSection(key)}
                    className="text-xs font-medium text-[#525D6D] hover:text-[#18212B] cursor-pointer"
                  >
                    Reset section
                  </button>
                ) : null}
              </div>

              <textarea
                id={textareaId}
                value={value}
                onChange={(e) => onUpdateSection(key, e.target.value)}
                rows={rows}
                className="w-full resize-y rounded-md border border-[#D4DAE3] bg-[#FCFDFE] px-3 py-2 text-sm leading-relaxed text-[#18212B] focus:border-[#245C50] focus:bg-white focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all brief edits?"
        description="This will revert all user-edited brief sections back to the verified AI-extracted values. The original client request remains unchanged."
        confirmLabel="Reset all edits"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetAllEdits();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
