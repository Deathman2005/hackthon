"use client";

import * as React from "react";
import { Check, Copy, Plus, Quote, Trash2 } from "lucide-react";
import type { ActiveHighlight } from "@/hooks/useBriefReadySession";
import type {
  ChecklistStateItem,
  UnresolvedDeliverable,
} from "@/types/analysis";
import { formatDeliverablesChecklist } from "@/lib/export/formatters";
import { Button } from "@/components/ui/button";

export function DeliverablesChecklist({
  projectTitle,
  items,
  unresolvedDeliverables,
  copiedId,
  onToggleItem,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  onHighlightSource,
  onCopyChecklist,
}: {
  projectTitle: string;
  items: ReadonlyArray<ChecklistStateItem>;
  unresolvedDeliverables: ReadonlyArray<UnresolvedDeliverable>;
  copiedId: string | null;
  onToggleItem: (id: string) => void;
  onUpdateItem: (
    id: string,
    patch: { title?: string; description?: string },
  ) => void;
  onAddItem: (title: string, description: string) => void;
  onRemoveItem: (id: string) => void;
  onHighlightSource: (highlight: ActiveHighlight) => void;
  onCopyChecklist: (text: string) => void;
}) {
  const [newTitle, setNewTitle] = React.useState("");
  const [newDesc, setNewDesc] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const completedCount = items.filter((i) => i.completed).length;
  const isCopied = copiedId === "deliverables-checklist";

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      return;
    }
    onAddItem(newTitle, newDesc);
    setNewTitle("");
    setNewDesc("");
  };

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E7ED] bg-[#F9FAFB] px-4 py-3">
        <div>
          <p className="text-xs font-medium text-[#18212B]">
            Confirmed deliverables ({completedCount} of {items.length} checked)
          </p>
          <p className="mt-0.5 text-xs text-[#667085]">
            Generated from confirmed deliverables only. Checking off an item
            tracks execution without altering whether it was confirmed.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() =>
            onCopyChecklist(
              formatDeliverablesChecklist({ projectTitle, items }),
            )
          }
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied checklist
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy checklist
            </>
          )}
        </Button>
      </div>

      {/* Confirmed checklist items */}
      {items.length === 0 ? (
        <div className="rounded-lg border border-[#E3E7ED] bg-white p-6 text-center text-sm text-[#667085]">
          No confirmed deliverables were explicitly committed in the request.
          Confirm deliverables with the client or add agreed items below.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const hasOffsets =
              !item.isCustom &&
              item.sourceStartOffset !== null &&
              item.sourceEndOffset !== null;

            return (
              <li
                key={item.id}
                className="rounded-lg border border-[#E3E7ED] bg-white p-3.5"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id={`deliv-check-${item.id}`}
                    checked={item.completed}
                    onChange={() => onToggleItem(item.id)}
                    aria-label={`Mark "${item.title}" as completed`}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[#CDD4DF] accent-[#245C50] cursor-pointer"
                  />

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            onUpdateItem(item.id, { title: e.target.value })
                          }
                          aria-label="Deliverable title"
                          className="w-full rounded border border-[#D4DAE3] px-2.5 py-1.5 text-sm font-medium text-[#18212B] focus:border-[#245C50] focus:outline-none"
                        />
                        <textarea
                          value={item.description}
                          onChange={(e) =>
                            onUpdateItem(item.id, {
                              description: e.target.value,
                            })
                          }
                          rows={2}
                          aria-label="Deliverable description"
                          placeholder="Optional description"
                          className="w-full rounded border border-[#D4DAE3] px-2.5 py-1.5 text-xs text-[#475467] focus:border-[#245C50] focus:outline-none"
                        />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          Done editing
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`deliv-check-${item.id}`}
                            className={`text-sm font-medium cursor-pointer ${
                              item.completed
                                ? "line-through text-[#667085]"
                                : "text-[#18212B]"
                            }`}
                          >
                            {item.title}
                          </label>

                          <div className="flex items-center gap-2">
                            {item.isCustom ? (
                              <span className="rounded border border-[#B7D5CC] bg-[#ECF4F1] px-1.5 py-0.5 text-[11px] text-[#1B473E]">
                                User-added
                              </span>
                            ) : item.isEdited ? (
                              <span className="rounded border border-[#B7D5CC] bg-[#ECF4F1] px-1.5 py-0.5 text-[11px] text-[#1B473E]">
                                Edited
                              </span>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => setEditingId(item.id)}
                              className="text-xs font-medium text-[#525D6D] hover:text-[#18212B] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              aria-label={`Remove deliverable "${item.title}"`}
                              className="text-[#667085] hover:text-[#992B2B] cursor-pointer"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>

                        {item.description ? (
                          <p className="mt-1 text-xs leading-relaxed text-[#525D6D]">
                            {item.description}
                          </p>
                        ) : null}

                        {hasOffsets ? (
                          <button
                            type="button"
                            onClick={() =>
                              onHighlightSource({
                                deliverableId: item.id,
                                startOffset: item.sourceStartOffset!,
                                endOffset: item.sourceEndOffset!,
                                quotation: item.sourceQuotation,
                              })
                            }
                            className="mt-2 inline-flex items-center gap-1.5 text-left text-xs text-[#245C50] hover:underline cursor-pointer"
                          >
                            <Quote
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="italic">
                              Source: &ldquo;{item.sourceQuotation}&rdquo;
                            </span>
                          </button>
                        ) : item.sourceQuotation ? (
                          <p className="mt-1.5 text-xs text-[#667085]">
                            {item.sourceQuotation}
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add custom deliverable */}
      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-dashed border-[#CDD4DF] bg-[#FAFBFD] p-4"
      >
        <p className="text-xs font-semibold text-[#18212B]">
          Add deliverable item
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Deliverable title"
            aria-label="New deliverable title"
            className="rounded-md border border-[#D4DAE3] bg-white px-3 py-1.5 text-sm text-[#18212B] placeholder:text-[#8A94A6] focus:border-[#245C50] focus:outline-none"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description (optional)"
            aria-label="New deliverable description"
            className="rounded-md border border-[#D4DAE3] bg-white px-3 py-1.5 text-sm text-[#18212B] placeholder:text-[#8A94A6] focus:border-[#245C50] focus:outline-none"
          />
        </div>
        <div className="mt-2.5 flex justify-end">
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={!newTitle.trim()}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add item
          </Button>
        </div>
      </form>

      {/* Unresolved / proposed deliverables kept strictly separate */}
      {unresolvedDeliverables.length > 0 ? (
        <section
          aria-label="Unresolved proposed deliverables"
          className="rounded-lg border border-[#EBD197] bg-[#FEF9EC] p-4"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#854D0E]">
            Unresolved / Proposed Items (Excluded from Confirmed Checklist)
          </h3>
          <ul className="mt-2.5 space-y-2">
            {unresolvedDeliverables.map((item) => (
              <li
                key={item.id}
                className="rounded border border-[#F0E2BD] bg-white px-3 py-2 text-xs"
              >
                <p className="font-medium text-[#18212B]">{item.title}</p>
                <p className="mt-0.5 text-[#71460B]">{item.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
