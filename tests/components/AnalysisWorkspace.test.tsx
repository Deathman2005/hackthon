import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { AnalysisWorkspace } from "@/components/review/AnalysisWorkspace";
import type {
  AnalysisResult,
  BriefSectionKey,
  BriefSections,
  ChecklistStateItem,
  EditableQuestionItem,
} from "@/types/analysis";
import type { ActiveHighlight } from "@/hooks/useBriefReadySession";

function buildFixtureAnalysis(): AnalysisResult {
  const originalRequest =
    'Need an e-commerce website with <script>alert("xss")</script> and payment integration ASAP.';
  const quoteStart = originalRequest.indexOf("e-commerce website");
  const quoteEnd = quoteStart + "e-commerce website".length;

  return {
    schemaVersion: "2.0.0",
    requestId: "req-ui-1",
    projectTitle: "E-Commerce Website",
    projectSummary: "E-commerce storefront with payment integration.",
    originalRequest,
    requirements: [
      {
        id: "r1",
        title: "E-commerce website",
        category: "project_type",
        status: "confirmed",
        description: "Build an e-commerce website.",
        sourceQuotation: "e-commerce website",
        sourceStartOffset: quoteStart,
        sourceEndOffset: quoteEnd,
        ambiguityExplanation: null,
        priority: "critical",
        relatedQuestionIds: [],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "r2",
        title: "ASAP deadline",
        category: "deadline",
        status: "unclear",
        description: "Deadline is ASAP.",
        sourceQuotation: "ASAP",
        sourceStartOffset: originalRequest.indexOf("ASAP"),
        sourceEndOffset: originalRequest.indexOf("ASAP") + 4,
        ambiguityExplanation: "No exact target date was given.",
        priority: "critical",
        relatedQuestionIds: ["q1"],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "r3",
        title: "Budget",
        category: "budget",
        status: "missing",
        description: "Budget is not stated.",
        sourceQuotation: null,
        sourceStartOffset: null,
        sourceEndOffset: null,
        ambiguityExplanation: "No budget range was specified.",
        priority: "critical",
        relatedQuestionIds: ["q2"],
        evidenceStatus: "not_applicable",
        verificationNote: null,
      },
    ],
    confirmedDeliverables: [
      {
        id: "d1",
        title: "E-commerce storefront",
        description: "Storefront with payment integration",
        sourceQuotation: "e-commerce website",
        sourceStartOffset: quoteStart,
        sourceEndOffset: quoteEnd,
        requirementId: "r1",
      },
    ],
    unresolvedDeliverables: [
      {
        id: "ud1",
        title: "Mobile companion app",
        reason: "Not explicitly committed.",
        requirementId: "r2",
      },
    ],
    clarificationQuestions: [
      {
        id: "q1",
        questionText: "What is your exact target launch date?",
        priority: "critical",
        reasonForAsking: "ASAP is ambiguous.",
        relatedRequirementIds: ["r2"],
      },
    ],
    briefSections: {
      projectOverview: "- E-commerce website",
      projectObjectives: "To be confirmed",
      confirmedScope: "- E-commerce website",
      confirmedDeliverables: "- E-commerce storefront",
      functionalRequirements: "To be confirmed",
      designRequirements: "To be confirmed",
      technicalConstraints: "To be confirmed",
      timeline: "To be confirmed",
      budget: "To be confirmed",
      responsibilities: "To be confirmed",
      acceptanceCriteria: "To be confirmed",
      outstandingDecisions: "- [Unclear] ASAP deadline\n- [Missing] Budget",
    },
    analysisWarnings: [],
    processingMetadata: {
      model: "openai/gpt-oss-120b",
      latencyMs: 250,
      analyzedAt: "2026-12-09T18:00:00.000Z",
      repairAttempted: false,
      counts: {
        confirmed: 1,
        unclear: 1,
        missing: 1,
        deliverables: 1,
        questions: 1,
      },
    },
  };
}

function StatefulWorkspaceHarness({
  onStartNewReview = vi.fn(),
}: {
  onStartNewReview?: () => void;
}) {
  const analysis = React.useMemo(() => buildFixtureAnalysis(), []);
  const [editedBrief, setEditedBrief] = React.useState<BriefSections>({
    ...analysis.briefSections,
  });
  const [checklistItems, setChecklistItems] = React.useState<
    ChecklistStateItem[]
  >(analysis.confirmedDeliverables.map((d) => ({ ...d, completed: false })));
  const [questions, setQuestions] = React.useState<EditableQuestionItem[]>(
    analysis.clarificationQuestions.map((q) => ({ ...q, isEdited: false })),
  );
  const [activeHighlight, setActiveHighlight] =
    React.useState<ActiveHighlight | null>(null);

  const editedKeys = React.useMemo(() => {
    const keys = new Set<BriefSectionKey>();
    (Object.keys(editedBrief) as BriefSectionKey[]).forEach((k) => {
      if (editedBrief[k] !== analysis.briefSections[k]) {
        keys.add(k);
      }
    });
    return keys;
  }, [analysis.briefSections, editedBrief]);

  return (
    <AnalysisWorkspace
      analysis={analysis}
      editedBrief={editedBrief}
      editedSectionKeys={editedKeys}
      checklistItems={checklistItems}
      questions={questions}
      activeHighlight={activeHighlight}
      hasUnsavedUserEdits={editedKeys.size > 0}
      onSelectHighlight={setActiveHighlight}
      onUpdateBriefSection={(key, value) =>
        setEditedBrief((prev) => ({ ...prev, [key]: value }))
      }
      onResetBriefSection={(key) =>
        setEditedBrief((prev) => ({
          ...prev,
          [key]: analysis.briefSections[key],
        }))
      }
      onResetAllBriefEdits={() => setEditedBrief({ ...analysis.briefSections })}
      onToggleChecklistItem={(id) =>
        setChecklistItems((prev) =>
          prev.map((i) =>
            i.id === id ? { ...i, completed: !i.completed } : i,
          ),
        )
      }
      onUpdateChecklistItem={(id, patch) =>
        setChecklistItems((prev) =>
          prev.map((i) =>
            i.id === id ? { ...i, ...patch, isEdited: true } : i,
          ),
        )
      }
      onAddChecklistItem={(title, description) =>
        setChecklistItems((prev) => [
          ...prev,
          {
            id: "custom-1",
            title,
            description,
            sourceQuotation: "User-added deliverable item",
            sourceStartOffset: null,
            sourceEndOffset: null,
            requirementId: "user-added",
            completed: false,
            isCustom: true,
          },
        ])
      }
      onRemoveChecklistItem={(id) =>
        setChecklistItems((prev) => prev.filter((i) => i.id !== id))
      }
      onUpdateQuestionText={(id, text) =>
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === id ? { ...q, questionText: text, isEdited: true } : q,
          ),
        )
      }
      onStartNewReview={onStartNewReview}
    />
  );
}

describe("AnalysisWorkspace component", () => {
  it("filters requirements, highlights quoted text safely, and renders XSS payload as literal text", async () => {
    const user = userEvent.setup();
    render(<StatefulWorkspaceHarness />);

    // Renders script tag as literal inert text inside original request viewer
    const viewer = screen.getByRole("region", {
      name: /immutable original project request/i,
    });
    expect(viewer.querySelector("script")).toBeNull();
    expect(viewer).toHaveTextContent('<script>alert("xss")</script>');

    // Filter tabs work
    const tablist = screen.getByRole("tablist", {
      name: /filter requirements by status/i,
    });
    await user.click(within(tablist).getByRole("tab", { name: /missing/i }));
    expect(screen.getByRole("heading", { name: "Budget" })).toBeInTheDocument();
    expect(screen.queryByText("ASAP deadline")).not.toBeInTheDocument();

    await user.click(within(tablist).getByRole("tab", { name: /all/i }));

    // Clicking source quotation highlights text in OriginalRequestViewer
    await user.click(
      screen.getByRole("button", { name: /source quotation.*e-commerce website/i }),
    );
    const mark = screen.getByTestId("source-highlight");
    expect(mark).toHaveTextContent("e-commerce website");
  });

  it("supports brief editing, reset confirmation, checklist toggles, and clipboard fallback", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Clipboard denied")),
      },
    });

    render(<StatefulWorkspaceHarness />);

    // Brief editing
    await user.click(screen.getByRole("button", { name: /project brief/i }));
    const budgetInput = screen.getByLabelText("Budget");
    expect(budgetInput).toHaveValue("To be confirmed");

    await user.clear(budgetInput);
    await user.type(budgetInput, "$5,000 fixed");
    expect(screen.getByText("User-edited")).toBeInTheDocument();

    // Copying brief triggers accessible fallback dialog when clipboard rejects
    await user.click(
      screen.getByRole("button", { name: /copy complete brief/i }),
    );
    expect(
      screen.getByRole("dialog", { name: /manual copy required/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /done/i }));

    // Reset edits requires confirmation
    await user.click(screen.getByRole("button", { name: /reset edits/i }));
    const confirmDialog = screen.getByRole("dialog", {
      name: /reset all brief edits/i,
    });
    await user.click(
      within(confirmDialog).getByRole("button", { name: /reset all edits/i }),
    );
    expect(screen.getByLabelText("Budget")).toHaveValue("To be confirmed");

    // Deliverables checklist
    await user.click(screen.getByRole("button", { name: /deliverables/i }));
    const checkbox = screen.getByRole("checkbox", {
      name: /mark "e-commerce storefront" as completed/i,
    });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByText("Mobile companion app")).toBeInTheDocument();
  });
});
