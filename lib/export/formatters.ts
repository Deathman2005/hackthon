import {
  BRIEF_SECTION_KEYS,
  type BriefSectionKey,
  type BriefSections,
  type ChecklistStateItem,
  type EditableQuestionItem,
  type PriorityLevel,
} from "@/types/analysis";

export const BRIEF_SECTION_LABELS: Record<BriefSectionKey, string> = {
  projectOverview: "Project Overview",
  projectObjectives: "Project Objectives",
  confirmedScope: "Confirmed Scope",
  confirmedDeliverables: "Confirmed Deliverables",
  functionalRequirements: "Functional Requirements",
  designRequirements: "Design Requirements",
  technicalConstraints: "Technical Constraints",
  timeline: "Timeline",
  budget: "Budget",
  responsibilities: "Responsibilities",
  acceptanceCriteria: "Acceptance Criteria",
  outstandingDecisions: "Outstanding Decisions",
};

const PRIORITY_HEADINGS: Record<PriorityLevel, string> = {
  critical: "Critical",
  important: "Important",
  optional: "Optional",
};

export function formatCompleteBrief(params: {
  projectTitle: string;
  briefSections: BriefSections;
  editedKeys?: ReadonlySet<BriefSectionKey>;
}): string {
  const lines: string[] = [`# ${params.projectTitle} — Project Brief`, ""];

  for (const key of BRIEF_SECTION_KEYS) {
    const label = BRIEF_SECTION_LABELS[key];
    const editedSuffix = params.editedKeys?.has(key) ? " (Edited)" : "";
    const content = params.briefSections[key].trim() || "To be confirmed";

    lines.push(`## ${label}${editedSuffix}`);
    lines.push(content);
    lines.push("");
  }

  return lines.join("\n").trim();
}

export function formatDeliverablesChecklist(params: {
  projectTitle: string;
  items: ReadonlyArray<ChecklistStateItem>;
}): string {
  const lines: string[] = [
    `# ${params.projectTitle} — Confirmed Deliverables Checklist`,
    "",
  ];

  if (params.items.length === 0) {
    lines.push("No confirmed deliverables have been established yet.");
    return lines.join("\n");
  }

  for (const item of params.items) {
    const box = item.completed ? "[x]" : "[ ]";
    lines.push(`- ${box} ${item.title}`);
    if (item.description.trim()) {
      lines.push(`  ${item.description.trim()}`);
    }
    if (item.sourceQuotation.trim()) {
      lines.push(`  Source: "${item.sourceQuotation.trim()}"`);
    }
  }

  return lines.join("\n");
}

export function formatSingleQuestion(question: EditableQuestionItem): string {
  return `[${PRIORITY_HEADINGS[question.priority]}] ${question.questionText.trim()}`;
}

export function formatAllQuestions(
  questions: ReadonlyArray<EditableQuestionItem>,
): string {
  if (questions.length === 0) {
    return "No clarification questions generated.";
  }

  const lines: string[] = [];
  for (const priority of ["critical", "important", "optional"] as const) {
    const group = questions.filter((q) => q.priority === priority);
    if (group.length === 0) {
      continue;
    }
    lines.push(`## ${PRIORITY_HEADINGS[priority]}`);
    group.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.questionText.trim()}`);
      if (q.reasonForAsking.trim()) {
        lines.push(`   Why it matters: ${q.reasonForAsking.trim()}`);
      }
    });
    lines.push("");
  }

  return lines.join("\n").trim();
}

export function formatClientClarificationMessage(params: {
  projectTitle: string;
  questions: ReadonlyArray<EditableQuestionItem>;
}): string {
  if (params.questions.length === 0) {
    return `Hi,\n\nThank you for sharing the details for ${params.projectTitle}. Everything needed to begin is currently clear.\n\nBest regards,`;
  }

  const lines: string[] = [
    "Hi,",
    "",
    `Thank you for sharing the details for ${params.projectTitle}. To ensure we align on scope, timeline, and deliverables before locking in commitments, could you please clarify the following points?`,
    "",
  ];

  let counter = 1;
  for (const priority of ["critical", "important", "optional"] as const) {
    const group = params.questions.filter((q) => q.priority === priority);
    if (group.length === 0) {
      continue;
    }
    lines.push(`${PRIORITY_HEADINGS[priority]} questions:`);
    for (const q of group) {
      lines.push(`${counter}. ${q.questionText.trim()}`);
      counter += 1;
    }
    lines.push("");
  }

  lines.push(
    "Once these details are confirmed, we can finalize the project brief and timeline.",
    "",
    "Best regards,",
  );

  return lines.join("\n");
}
