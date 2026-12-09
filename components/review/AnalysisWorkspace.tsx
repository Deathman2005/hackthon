"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckSquare,
  FileSpreadsheet,
  ListChecks,
  MessageSquareMore,
  PlusCircle,
  ScrollText,
} from "lucide-react";
import type {
  AnalysisResult,
  BriefSectionKey,
  BriefSections,
  ChecklistStateItem,
  EditableQuestionItem,
} from "@/types/analysis";
import type { ActiveHighlight } from "@/hooks/useBriefReadySession";
import { useClipboardCopy } from "@/hooks/useClipboardCopy";
import { BrandHeader } from "@/components/editor/BrandHeader";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ClipboardFallbackDialog } from "@/components/ui/clipboard-fallback-dialog";
import { OriginalRequestViewer } from "./OriginalRequestViewer";
import { RequirementsPanel } from "./RequirementsPanel";
import { BriefEditor } from "@/components/brief/BriefEditor";
import { DeliverablesChecklist } from "@/components/brief/DeliverablesChecklist";
import { ClarificationQuestions } from "@/components/brief/ClarificationQuestions";
import { cn } from "@/lib/utils";

type WorkspaceTab =
  | "requirements"
  | "brief"
  | "checklist"
  | "questions"
  | "source";

export interface AnalysisWorkspaceProps {
  analysis: AnalysisResult;
  editedBrief: BriefSections;
  editedSectionKeys: ReadonlySet<BriefSectionKey>;
  checklistItems: ReadonlyArray<ChecklistStateItem>;
  questions: ReadonlyArray<EditableQuestionItem>;
  activeHighlight: ActiveHighlight | null;
  hasUnsavedUserEdits: boolean;
  onSelectHighlight: (highlight: ActiveHighlight | null) => void;
  onUpdateBriefSection: (key: BriefSectionKey, value: string) => void;
  onResetBriefSection: (key: BriefSectionKey) => void;
  onResetAllBriefEdits: () => void;
  onToggleChecklistItem: (id: string) => void;
  onUpdateChecklistItem: (
    id: string,
    patch: { title?: string; description?: string },
  ) => void;
  onAddChecklistItem: (title: string, description: string) => void;
  onRemoveChecklistItem: (id: string) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onStartNewReview: () => void;
}

export function AnalysisWorkspace({
  analysis,
  editedBrief,
  editedSectionKeys,
  checklistItems,
  questions,
  activeHighlight,
  hasUnsavedUserEdits,
  onSelectHighlight,
  onUpdateBriefSection,
  onResetBriefSection,
  onResetAllBriefEdits,
  onToggleChecklistItem,
  onUpdateChecklistItem,
  onAddChecklistItem,
  onRemoveChecklistItem,
  onUpdateQuestionText,
  onStartNewReview,
}: AnalysisWorkspaceProps) {
  const [activeTab, setActiveTab] =
    React.useState<WorkspaceTab>("requirements");
  const [confirmNewReviewOpen, setConfirmNewReviewOpen] =
    React.useState(false);

  const { copiedId, copyText, fallbackState, dismissFallback } =
    useClipboardCopy();

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const media = window.matchMedia("(min-width: 1024px)");
    const handleChange = () => {
      if (media.matches) {
        setActiveTab((current) =>
          current === "source" ? "requirements" : current,
        );
      }
    };
    handleChange();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const handleHighlightFromCard = React.useCallback(
    (highlight: ActiveHighlight) => {
      onSelectHighlight(highlight);
      // On smaller screens where split pane is stacked/tabbed, switch to Source tab
      if (
        typeof window !== "undefined" &&
        window.innerWidth < 1024
      ) {
        setActiveTab("source");
      }
    },
    [onSelectHighlight],
  );

  const handleNewReviewClick = () => {
    if (hasUnsavedUserEdits) {
      setConfirmNewReviewOpen(true);
      return;
    }
    onStartNewReview();
  };

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    count?: number;
    Icon: typeof ListChecks;
    mobileOnly?: boolean;
  }> = [
    {
      id: "requirements",
      label: "Requirements",
      count: analysis.requirements.length,
      Icon: ListChecks,
    },
    {
      id: "brief",
      label: "Project Brief",
      Icon: FileSpreadsheet,
    },
    {
      id: "checklist",
      label: "Deliverables",
      count: checklistItems.length,
      Icon: CheckSquare,
    },
    {
      id: "questions",
      label: "Client Questions",
      count: questions.length,
      Icon: MessageSquareMore,
    },
    {
      id: "source",
      label: "Original Request",
      Icon: ScrollText,
      mobileOnly: true,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <BrandHeader
        rightSlot={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleNewReviewClick}
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Start new review
          </Button>
        }
      />

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6"
      >
        {/* Project review header */}
        <section
          aria-label="Analysis summary"
          className="mb-5 rounded-lg border border-[#E3E7ED] bg-white p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                <span className="rounded border border-[#B8DFC9] bg-[#EBF6F0] px-2 py-0.5 font-medium text-[#185C3D]">
                  Analysis complete
                </span>
                <span>Model: {analysis.processingMetadata.model}</span>
                <span aria-hidden="true">·</span>
                <span>{analysis.processingMetadata.latencyMs} ms</span>
                <span aria-hidden="true">·</span>
                <span>Schema v{analysis.schemaVersion}</span>
              </div>

              <h1 className="mt-2 text-xl font-semibold tracking-tight text-[#18212B]">
                {analysis.projectTitle}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-[#525D6D]">
                {analysis.projectSummary}
              </p>
            </div>

            {/* Compact summary counts */}
            <dl className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-md border border-[#B8DFC9] bg-[#EBF6F0] px-3 py-2 text-center">
                <dt className="text-[11px] font-medium text-[#185C3D]">
                  Confirmed
                </dt>
                <dd className="mt-0.5 text-lg font-semibold text-[#185C3D]">
                  {analysis.processingMetadata.counts.confirmed}
                </dd>
              </div>
              <div className="rounded-md border border-[#EBD197] bg-[#FEF7E6] px-3 py-2 text-center">
                <dt className="text-[11px] font-medium text-[#854D0E]">
                  Unclear
                </dt>
                <dd className="mt-0.5 text-lg font-semibold text-[#854D0E]">
                  {analysis.processingMetadata.counts.unclear}
                </dd>
              </div>
              <div className="rounded-md border border-[#EABDBD] bg-[#FDF0F0] px-3 py-2 text-center">
                <dt className="text-[11px] font-medium text-[#992B2B]">
                  Missing
                </dt>
                <dd className="mt-0.5 text-lg font-semibold text-[#992B2B]">
                  {analysis.processingMetadata.counts.missing}
                </dd>
              </div>
            </dl>
          </div>

          {analysis.analysisWarnings.length > 0 ? (
            <div
              role="note"
              aria-label="Evidence verification warnings"
              className="mt-4 rounded-md border border-[#EBD197] bg-[#FEF9EC] p-3"
            >
              <div className="flex items-start gap-2 text-xs text-[#71460B]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#6B440E]">
                    Evidence verification notices (
                    {analysis.analysisWarnings.length})
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {analysis.analysisWarnings.map((warning, idx) => (
                      <li key={idx}>{warning}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Split-pane review layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Desktop left pane: immutable original request */}
          <div className="hidden lg:col-span-5 lg:block">
            <OriginalRequestViewer
              originalRequest={analysis.originalRequest}
              activeHighlight={activeHighlight}
              onClearHighlight={() => onSelectHighlight(null)}
            />
          </div>

          {/* Right pane: structured analysis workspace */}
          <div className="min-w-0 lg:col-span-7">
            {/* Workspace tabs */}
            <nav
              aria-label="Workspace sections"
              className="mb-4 flex overflow-x-auto rounded-lg border border-[#E3E7ED] bg-white p-1"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm",
                      tab.mobileOnly && "lg:hidden",
                      isActive
                        ? "bg-[#245C50] text-white"
                        : "text-[#525D6D] hover:bg-[#F7F8FA] hover:text-[#18212B]",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {typeof tab.count === "number" ? (
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.2 text-[11px]",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-[#F1F3F6] text-[#525D6D]",
                        )}
                      >
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Active workspace panel */}
            <div className="min-w-0">
              {activeTab === "requirements" ? (
                <RequirementsPanel
                  requirements={analysis.requirements}
                  questions={questions}
                  activeHighlight={activeHighlight}
                  onSelectHighlight={handleHighlightFromCard}
                  onJumpToQuestions={() => setActiveTab("questions")}
                />
              ) : null}

              {activeTab === "brief" ? (
                <BriefEditor
                  projectTitle={analysis.projectTitle}
                  briefSections={editedBrief}
                  editedSectionKeys={editedSectionKeys}
                  copiedId={copiedId}
                  onUpdateSection={onUpdateBriefSection}
                  onResetSection={onResetBriefSection}
                  onResetAllEdits={onResetAllBriefEdits}
                  onCopyBrief={(text) =>
                    void copyText(
                      "complete-brief",
                      text,
                      "Complete Project Brief",
                    )
                  }
                />
              ) : null}

              {activeTab === "checklist" ? (
                <DeliverablesChecklist
                  projectTitle={analysis.projectTitle}
                  items={checklistItems}
                  unresolvedDeliverables={analysis.unresolvedDeliverables}
                  copiedId={copiedId}
                  onToggleItem={onToggleChecklistItem}
                  onUpdateItem={onUpdateChecklistItem}
                  onAddItem={onAddChecklistItem}
                  onRemoveItem={onRemoveChecklistItem}
                  onHighlightSource={handleHighlightFromCard}
                  onCopyChecklist={(text) =>
                    void copyText(
                      "deliverables-checklist",
                      text,
                      "Deliverables Checklist",
                    )
                  }
                />
              ) : null}

              {activeTab === "questions" ? (
                <ClarificationQuestions
                  projectTitle={analysis.projectTitle}
                  questions={questions}
                  requirements={analysis.requirements}
                  copiedId={copiedId}
                  onUpdateQuestion={onUpdateQuestionText}
                  onCopyText={(id, text, label) =>
                    void copyText(id, text, label)
                  }
                />
              ) : null}

              {activeTab === "source" ? (
                <div className="lg:hidden">
                  <OriginalRequestViewer
                    originalRequest={analysis.originalRequest}
                    activeHighlight={activeHighlight}
                    onClearHighlight={() => onSelectHighlight(null)}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={confirmNewReviewOpen}
        title="Start a new review?"
        description="Starting a new review clears the current brief, checklist, and edited clarification questions from browser memory."
        confirmLabel="Start new review"
        destructive
        onCancel={() => setConfirmNewReviewOpen(false)}
        onConfirm={() => {
          setConfirmNewReviewOpen(false);
          onStartNewReview();
        }}
      />

      {fallbackState ? (
        <ClipboardFallbackDialog
          label={fallbackState.label}
          text={fallbackState.text}
          onClose={dismissFallback}
        />
      ) : null}
    </div>
  );
}
