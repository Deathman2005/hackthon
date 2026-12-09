import {
  ANALYSIS_SCHEMA_VERSION,
  type AnalysisResult,
  type BriefSections,
  type ClarificationQuestion,
  type ConfirmedDeliverable,
  type PriorityLevel,
  type RequirementCategory,
  type RequirementItem,
  type UnresolvedDeliverable,
} from "@/types/analysis";
import type { RawAiExtraction } from "@/lib/validation/ai-schema";
import { locateQuotationInSource, verifyRequirementEvidence } from "./evidence";

const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  critical: 0,
  important: 1,
  optional: 2,
};

const EXCLUSION_PATTERN =
  /\b(no\b|not\b|without|exclude|excluded|excluding|exclusion|omit|omitted|out of scope|do not|don't|never|avoid|skip|won't)\b/i;

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function deduplicateRequirements(
  items: RequirementItem[],
): { deduplicated: RequirementItem[]; duplicateCount: number } {
  const seen = new Map<string, RequirementItem>();
  let duplicateCount = 0;

  for (const item of items) {
    const key = `${item.category}::${normalizeKey(item.title)}`;
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, item);
      continue;
    }

    duplicateCount += 1;
    const mergedQuestionIds = Array.from(
      new Set([...existing.relatedQuestionIds, ...item.relatedQuestionIds]),
    );
    // Keep the existing item (or upgrade priority if higher)
    const higherPriority =
      PRIORITY_ORDER[item.priority] < PRIORITY_ORDER[existing.priority]
        ? item.priority
        : existing.priority;

    seen.set(key, {
      ...existing,
      priority: higherPriority,
      relatedQuestionIds: mergedQuestionIds,
    });
  }

  return {
    deduplicated: Array.from(seen.values()),
    duplicateCount,
  };
}

function deduplicateAndSortQuestions(
  rawQuestions: RawAiExtraction["clarificationQuestions"],
  validReqIds: Set<string>,
): {
  questions: ClarificationQuestion[];
  idRemap: Map<string, string>;
} {
  const byText = new Map<string, ClarificationQuestion>();
  const idRemap = new Map<string, string>();

  for (const q of rawQuestions) {
    const text = q.questionText.trim();
    const key = normalizeKey(text);
    const filteredReqIds = q.relatedRequirementIds.filter((id) =>
      validReqIds.has(id),
    );

    const existing = byText.get(key);
    if (!existing) {
      const normalized: ClarificationQuestion = {
        id: q.id,
        questionText: text,
        priority: q.priority,
        reasonForAsking: q.reasonForAsking.trim(),
        relatedRequirementIds: Array.from(new Set(filteredReqIds)),
      };
      byText.set(key, normalized);
      idRemap.set(q.id, q.id);
      continue;
    }

    idRemap.set(q.id, existing.id);
    const higherPriority =
      PRIORITY_ORDER[q.priority] < PRIORITY_ORDER[existing.priority]
        ? q.priority
        : existing.priority;

    byText.set(key, {
      ...existing,
      priority: higherPriority,
      relatedRequirementIds: Array.from(
        new Set([...existing.relatedRequirementIds, ...filteredReqIds]),
      ),
    });
  }

  const questions = Array.from(byText.values()).sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  );

  return { questions, idRemap };
}

function reconcileDeliverables(
  rawDeliverables: RawAiExtraction["confirmedDeliverables"],
  requirements: RequirementItem[],
  originalRequest: string,
): {
  confirmedDeliverables: ConfirmedDeliverable[];
  unresolvedDeliverables: UnresolvedDeliverable[];
  warnings: string[];
} {
  const reqById = new Map(requirements.map((r) => [r.id, r]));
  const confirmed: ConfirmedDeliverable[] = [];
  const unresolved: UnresolvedDeliverable[] = [];
  const warnings: string[] = [];
  const seenTitles = new Set<string>();
  const seenRequirementIds = new Set<string>();

  for (const item of rawDeliverables) {
    const title = item.title.trim();
    const key = normalizeKey(title);
    if (seenTitles.has(key)) {
      continue;
    }

    const linkedReq = reqById.get(item.requirementId);
    if (linkedReq && linkedReq.status !== "confirmed") {
      seenTitles.add(key);
      seenRequirementIds.add(linkedReq.id);
      unresolved.push({
        id: item.id,
        title,
        reason:
          linkedReq.ambiguityExplanation ||
          linkedReq.verificationNote ||
          "Linked requirement is not confirmed.",
        requirementId: linkedReq.id,
      });
      continue;
    }

    // Verify exclusion safety
    if (EXCLUSION_PATTERN.test(`${title} ${item.description}`)) {
      warnings.push(
        `Excluded negative/out-of-scope item "${title}" from confirmed deliverables checklist.`,
      );
      continue;
    }

    const quoteMatch = locateQuotationInSource(
      originalRequest,
      item.sourceQuotation,
    );
    if (!quoteMatch) {
      seenTitles.add(key);
      seenRequirementIds.add(item.requirementId);
      unresolved.push({
        id: item.id,
        title,
        reason:
          "Deliverable quotation could not be verified verbatim in the original request.",
        requirementId: item.requirementId,
      });
      warnings.push(
        `Deliverable "${title}" could not be verified verbatim in the original request and was moved to unresolved items.`,
      );
      continue;
    }

    seenTitles.add(key);
    const resolvedReqId = linkedReq ? linkedReq.id : item.requirementId;
    seenRequirementIds.add(resolvedReqId);
    confirmed.push({
      id: item.id,
      title,
      description: item.description.trim(),
      sourceQuotation: quoteMatch.matchedText,
      sourceStartOffset: quoteMatch.startOffset,
      sourceEndOffset: quoteMatch.endOffset,
      requirementId: resolvedReqId,
    });
  }

  // Ensure verified confirmed deliverables/pages_screens not already listed appear in confirmed checklist
  for (const req of requirements) {
    if (seenRequirementIds.has(req.id)) {
      continue;
    }
    if (
      req.status === "confirmed" &&
      (req.category === "deliverables" || req.category === "pages_screens") &&
      req.sourceQuotation &&
      !EXCLUSION_PATTERN.test(`${req.title} ${req.description}`)
    ) {
      const key = normalizeKey(req.title);
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        seenRequirementIds.add(req.id);
        confirmed.push({
          id: `deliv-${req.id}`,
          title: req.title,
          description: req.description,
          sourceQuotation: req.sourceQuotation,
          sourceStartOffset: req.sourceStartOffset,
          sourceEndOffset: req.sourceEndOffset,
          requirementId: req.id,
        });
      }
    } else if (
      req.status === "unclear" &&
      (req.category === "deliverables" || req.category === "pages_screens")
    ) {
      const key = normalizeKey(req.title);
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        seenRequirementIds.add(req.id);
        unresolved.push({
          id: `unresolved-${req.id}`,
          title: req.title,
          reason:
            req.ambiguityExplanation ??
            "Requires confirmation before adding to deliverables.",
          requirementId: req.id,
        });
      }
    }
  }

  return {
    confirmedDeliverables: confirmed,
    unresolvedDeliverables: unresolved,
    warnings,
  };
}

function formatConfirmedLines(
  requirements: RequirementItem[],
  categories: ReadonlyArray<RequirementCategory>,
): string {
  const matches = requirements.filter(
    (r) => r.status === "confirmed" && categories.includes(r.category),
  );
  if (matches.length === 0) {
    return "To be confirmed";
  }
  return matches
    .map((r) => `- ${r.title}: ${r.description} (Source: "${r.sourceQuotation}")`)
    .join("\n");
}

export function buildGroundedBriefSections(
  requirements: RequirementItem[],
  confirmedDeliverables: ConfirmedDeliverable[],
): BriefSections {
  const confirmedAll = requirements.filter((r) => r.status === "confirmed");
  const overviewItems = confirmedAll.filter(
    (r) =>
      r.category === "project_type" ||
      r.category === "scope" ||
      r.category === "objectives",
  );

  const projectOverview =
    overviewItems.length > 0
      ? overviewItems.map((r) => `- ${r.title}: ${r.description}`).join("\n")
      : confirmedAll.length > 0
        ? confirmedAll
            .slice(0, 3)
            .map((r) => `- ${r.title}: ${r.description}`)
            .join("\n")
        : "To be confirmed";

  const confirmedDeliverablesText =
    confirmedDeliverables.length > 0
      ? confirmedDeliverables
          .map((d) =>
            d.description
              ? `- ${d.title}: ${d.description}`
              : `- ${d.title}`,
          )
          .join("\n")
      : "To be confirmed";

  const unresolved = requirements.filter((r) => r.status !== "confirmed");
  const outstandingDecisions =
    unresolved.length > 0
      ? unresolved
          .map((r) => {
            const tag = r.status === "unclear" ? "Unclear" : "Missing";
            const detail =
              r.ambiguityExplanation ?? r.description;
            return `- [${tag}] ${r.title}: ${detail}`;
          })
          .join("\n")
      : "No outstanding decisions identified.";

  return {
    projectOverview,
    projectObjectives: formatConfirmedLines(requirements, ["objectives"]),
    confirmedScope: formatConfirmedLines(requirements, [
      "project_type",
      "scope",
      "pages_screens",
    ]),
    confirmedDeliverables: confirmedDeliverablesText,
    functionalRequirements: formatConfirmedLines(requirements, [
      "features",
      "integrations",
    ]),
    designRequirements: formatConfirmedLines(requirements, ["design"]),
    technicalConstraints: formatConfirmedLines(requirements, [
      "technical",
      "constraints",
      "dependencies",
    ]),
    timeline: formatConfirmedLines(requirements, ["deadline"]),
    budget: formatConfirmedLines(requirements, ["budget"]),
    responsibilities: formatConfirmedLines(requirements, [
      "content_responsibilities",
      "client_responsibilities",
    ]),
    acceptanceCriteria: formatConfirmedLines(requirements, [
      "acceptance_criteria",
    ]),
    outstandingDecisions,
  };
}

export function normalizeAnalysisResult(params: {
  raw: RawAiExtraction;
  originalRequest: string;
  requestId: string;
  model: string;
  latencyMs: number;
  repairAttempted: boolean;
}): AnalysisResult {
  const { raw, originalRequest, requestId, model, latencyMs, repairAttempted } =
    params;

  // 1. Deterministic quotation verification & conservative semantic checks
  const { requirements: verifiedReqs, warnings: evidenceWarnings } =
    verifyRequirementEvidence(raw.requirements, originalRequest);

  // 2. Deduplicate requirements
  const { deduplicated: reqs, duplicateCount } =
    deduplicateRequirements(verifiedReqs);

  const validReqIds = new Set(reqs.map((r) => r.id));

  // 3. Deduplicate & sort clarification questions
  const { questions, idRemap } = deduplicateAndSortQuestions(
    raw.clarificationQuestions,
    validReqIds,
  );

  // Remap question IDs on requirements and ensure bidirectional linkage
  const validQuestionIds = new Set(questions.map((q) => q.id));
  const reconciledReqs: RequirementItem[] = reqs.map((req) => {
    const mappedQIds = req.relatedQuestionIds
      .map((qid) => idRemap.get(qid) ?? qid)
      .filter((qid) => validQuestionIds.has(qid));

    const reverseLinked = questions
      .filter((q) => q.relatedRequirementIds.includes(req.id))
      .map((q) => q.id);

    return {
      ...req,
      relatedQuestionIds: Array.from(new Set([...mappedQIds, ...reverseLinked])),
    };
  });

  // 4. Reconcile deliverables strictly from confirmed requirements & verified quotes
  const {
    confirmedDeliverables,
    unresolvedDeliverables,
    warnings: deliverableWarnings,
  } = reconcileDeliverables(
    raw.confirmedDeliverables,
    reconciledReqs,
    originalRequest,
  );

  // 5. Build grounded brief sections
  const briefSections = buildGroundedBriefSections(
    reconciledReqs,
    confirmedDeliverables,
  );

  const analysisWarnings = Array.from(
    new Set([
      ...raw.analysisWarnings.map((w) => w.trim()).filter(Boolean),
      ...evidenceWarnings,
      ...deliverableWarnings,
      ...(duplicateCount > 0
        ? [
            `Merged ${duplicateCount} duplicate requirement ${duplicateCount === 1 ? "entry" : "entries"} during validation.`,
          ]
        : []),
    ]),
  );

  const confirmedCount = reconciledReqs.filter(
    (r) => r.status === "confirmed",
  ).length;
  const unclearCount = reconciledReqs.filter(
    (r) => r.status === "unclear",
  ).length;
  const missingCount = reconciledReqs.filter(
    (r) => r.status === "missing",
  ).length;

  return {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    requestId,
    projectTitle: raw.projectTitle.trim(),
    projectSummary: raw.projectSummary.trim(),
    originalRequest,
    requirements: reconciledReqs,
    confirmedDeliverables,
    unresolvedDeliverables,
    clarificationQuestions: questions,
    briefSections,
    analysisWarnings,
    processingMetadata: {
      model,
      latencyMs,
      analyzedAt: new Date().toISOString(),
      repairAttempted,
      counts: {
        confirmed: confirmedCount,
        unclear: unclearCount,
        missing: missingCount,
        deliverables: confirmedDeliverables.length,
        questions: questions.length,
      },
    },
  };
}
