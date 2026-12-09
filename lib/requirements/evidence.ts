import type {
  EvidenceStatus,
  RequirementItem,
  RequirementStatus,
} from "@/types/analysis";
import type { RawRequirement } from "@/lib/validation/ai-schema";

export interface QuotationMatch {
  matchedText: string;
  startOffset: number;
  endOffset: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function overlapsExisting(
  start: number,
  end: number,
  usedRanges: ReadonlyArray<{ start: number; end: number }>,
): boolean {
  return usedRanges.some((range) => start < range.end && end > range.start);
}

/**
 * Finds an exact match (or whitespace-folded exact token match) of `quotation`
 * in `originalRequest`, preferring unused spans when phrases repeat.
 */
export function locateQuotationInSource(
  originalRequest: string,
  quotation: string | null | undefined,
  usedRanges: Array<{ start: number; end: number }> = [],
): QuotationMatch | null {
  if (!quotation) {
    return null;
  }

  const trimmed = quotation.trim();
  if (!trimmed) {
    return null;
  }

  // 1. Exact substring search (preferring unused occurrences for repeated phrases)
  let searchFrom = 0;
  let firstExactIndex = -1;

  while (searchFrom <= originalRequest.length) {
    const idx = originalRequest.indexOf(trimmed, searchFrom);
    if (idx === -1) {
      break;
    }
    if (firstExactIndex === -1) {
      firstExactIndex = idx;
    }
    const end = idx + trimmed.length;
    if (!overlapsExisting(idx, end, usedRanges)) {
      usedRanges.push({ start: idx, end });
      return {
        matchedText: originalRequest.slice(idx, end),
        startOffset: idx,
        endOffset: end,
      };
    }
    searchFrom = idx + 1;
  }

  if (firstExactIndex !== -1) {
    const end = firstExactIndex + trimmed.length;
    return {
      matchedText: originalRequest.slice(firstExactIndex, end),
      startOffset: firstExactIndex,
      endOffset: end,
    };
  }

  // 2. Whitespace-folded fallback for multiline/indentation wraps ONLY
  // All non-whitespace characters must match verbatim in the exact order.
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length > 0) {
    const pattern = tokens.map(escapeRegExp).join("\\s+");
    const regex = new RegExp(pattern, "g");
    let firstMatch: RegExpExecArray | null = null;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(originalRequest)) !== null) {
      if (!firstMatch) {
        firstMatch = match;
      }
      const start = match.index;
      const end = start + match[0].length;
      if (!overlapsExisting(start, end, usedRanges)) {
        usedRanges.push({ start, end });
        return {
          matchedText: originalRequest.slice(start, end),
          startOffset: start,
          endOffset: end,
        };
      }
    }

    if (firstMatch) {
      const start = firstMatch.index;
      const end = start + firstMatch[0].length;
      return {
        matchedText: originalRequest.slice(start, end),
        startOffset: start,
        endOffset: end,
      };
    }
  }

  return null;
}

const OPTIONAL_CUES =
  /\b(maybe|might|possibly|could|nice[- ]to[- ]have|optional|perhaps|would be great|ideally|bonus|tentative|if possible)\b/i;

const CONDITIONAL_CUES =
  /\b(if time permits|if budget allows|depending on|subject to|if needed|provided that|unless|in case|should we decide)\b/i;

const EXAMPLE_CUES =
  /\b(for example|e\.g\.|such as|similar to)\b/i;

const NEGATION_CUES =
  /\b(do not|don't|doesn't|did not|didn't|not needed|not required|no\b|without|exclude|excluding|omit|skip|won't need|never|avoid)\b/i;

const PRESERVED_EXCLUSION_CUES =
  /\b(no\b|not\b|without|exclude|excluded|excluding|exclusion|omit|omitted|out of scope|do not|don't|never|avoid|skip|prohibit|prohibited|must not|cannot|won't)\b/i;

function extractSentenceWindow(
  text: string,
  start: number,
  end: number,
): string {
  let left = start;
  while (left > 0) {
    const ch = text[left - 1];
    if (ch === "\n" || ch === "." || ch === "!" || ch === "?") {
      break;
    }
    left -= 1;
  }

  let right = end;
  while (right < text.length) {
    const ch = text[right];
    if (ch === "\n" || ch === "." || ch === "!" || ch === "?") {
      break;
    }
    right += 1;
  }

  return text.slice(left, right).trim();
}

export interface SemanticCheckResult {
  status: RequirementStatus;
  evidenceStatus: EvidenceStatus;
  verificationNote: string | null;
  ambiguityExplanation: string | null;
  warning: string | null;
}

export function runConservativeSemanticCheck(
  raw: RawRequirement,
  originalRequest: string,
  match: QuotationMatch,
): SemanticCheckResult {
  if (raw.status !== "confirmed") {
    return {
      status: raw.status,
      evidenceStatus: "verified",
      verificationNote: null,
      ambiguityExplanation:
        raw.ambiguityExplanation?.trim() ||
        (raw.status === "unclear"
          ? "Mentioned in the request without concrete specification; requires client clarification."
          : null),
      warning: null,
    };
  }

  const quote = match.matchedText;
  const sentence = extractSentenceWindow(
    originalRequest,
    match.startOffset,
    match.endOffset,
  );
  const requirementSummary = `${raw.title} ${raw.description}`;

  // Check negation preservation first
  if (
    (NEGATION_CUES.test(quote) || NEGATION_CUES.test(sentence)) &&
    !PRESERVED_EXCLUSION_CUES.test(requirementSummary)
  ) {
    const note =
      "Source sentence contains negation or exclusion wording that was not clearly preserved in the extracted requirement.";
    return {
      status: "unclear",
      evidenceStatus: "flagged_semantic_caution",
      verificationNote: note,
      ambiguityExplanation:
        raw.ambiguityExplanation?.trim() ||
        "The source text includes a negation or exclusion around this item. Confirm with the client whether this item is excluded or required.",
      warning: `Requirement "${raw.title}" was downgraded from Confirmed to Unclear: ${note}`,
    };
  }

  if (CONDITIONAL_CUES.test(quote) || CONDITIONAL_CUES.test(sentence)) {
    const note =
      "Source wording expresses a conditional statement rather than an unconditional commitment.";
    return {
      status: "unclear",
      evidenceStatus: "flagged_semantic_caution",
      verificationNote: note,
      ambiguityExplanation:
        raw.ambiguityExplanation?.trim() ||
        "This item appears conditional in the source request. Confirm whether it is in committed scope.",
      warning: `Requirement "${raw.title}" was downgraded from Confirmed to Unclear: ${note}`,
    };
  }

  if (OPTIONAL_CUES.test(quote) || OPTIONAL_CUES.test(sentence)) {
    const note =
      "Source wording uses optional or tentative phrasing rather than an explicit commitment.";
    return {
      status: "unclear",
      evidenceStatus: "flagged_semantic_caution",
      verificationNote: note,
      ambiguityExplanation:
        raw.ambiguityExplanation?.trim() ||
        "This item uses tentative or optional wording. Confirm whether it is required for delivery.",
      warning: `Requirement "${raw.title}" was downgraded from Confirmed to Unclear: ${note}`,
    };
  }

  if (EXAMPLE_CUES.test(quote) || EXAMPLE_CUES.test(sentence)) {
    const note =
      "Source wording presents an example or comparison rather than an explicit specification.";
    return {
      status: "unclear",
      evidenceStatus: "flagged_semantic_caution",
      verificationNote: note,
      ambiguityExplanation:
        raw.ambiguityExplanation?.trim() ||
        "The source references an example or comparison. Confirm the exact requirements with the client.",
      warning: `Requirement "${raw.title}" was downgraded from Confirmed to Unclear: ${note}`,
    };
  }

  return {
    status: "confirmed",
    evidenceStatus: "verified",
    verificationNote: null,
    ambiguityExplanation: null,
    warning: null,
  };
}

export function verifyRequirementEvidence(
  rawRequirements: RawRequirement[],
  originalRequest: string,
): {
  requirements: RequirementItem[];
  warnings: string[];
} {
  const usedRanges: Array<{ start: number; end: number }> = [];
  const warnings: string[] = [];

  const verified: RequirementItem[] = rawRequirements.map((raw) => {
    if (raw.status === "missing") {
      if (raw.sourceQuotation && raw.sourceQuotation.trim().length > 0) {
        warnings.push(
          `Removed unexpected source quotation on missing requirement "${raw.title}".`,
        );
      }
      return {
        id: raw.id,
        title: raw.title.trim(),
        category: raw.category,
        status: "missing",
        description: raw.description.trim(),
        sourceQuotation: null,
        sourceStartOffset: null,
        sourceEndOffset: null,
        ambiguityExplanation: raw.ambiguityExplanation?.trim() || null,
        priority: raw.priority,
        relatedQuestionIds: raw.relatedQuestionIds,
        evidenceStatus: "not_applicable",
        verificationNote: null,
      };
    }

    const match = locateQuotationInSource(
      originalRequest,
      raw.sourceQuotation,
      usedRanges,
    );

    if (!match) {
      const wasConfirmed = raw.status === "confirmed";
      const note = wasConfirmed
        ? "Downgraded from Confirmed because the quoted text could not be matched verbatim in the original request."
        : "Source quotation could not be verified verbatim in the original request.";

      warnings.push(
        wasConfirmed
          ? `Requirement "${raw.title}" could not be verified verbatim in the source text and was downgraded from Confirmed to Unclear.`
          : `Requirement "${raw.title}" had an unverified source quotation removed.`,
      );

      return {
        id: raw.id,
        title: raw.title.trim(),
        category: raw.category,
        status: "unclear",
        description: raw.description.trim(),
        sourceQuotation: null,
        sourceStartOffset: null,
        sourceEndOffset: null,
        ambiguityExplanation:
          raw.ambiguityExplanation?.trim() ||
          "No verifiable exact source quotation was found for this item; confirm directly with the client.",
        priority: raw.priority,
        relatedQuestionIds: raw.relatedQuestionIds,
        evidenceStatus: "downgraded_unverified",
        verificationNote: note,
      };
    }

    const semantic = runConservativeSemanticCheck(raw, originalRequest, match);
    if (semantic.warning) {
      warnings.push(semantic.warning);
    }

    return {
      id: raw.id,
      title: raw.title.trim(),
      category: raw.category,
      status: semantic.status,
      description: raw.description.trim(),
      sourceQuotation: match.matchedText,
      sourceStartOffset: match.startOffset,
      sourceEndOffset: match.endOffset,
      ambiguityExplanation: semantic.ambiguityExplanation,
      priority: raw.priority,
      relatedQuestionIds: raw.relatedQuestionIds,
      evidenceStatus: semantic.evidenceStatus,
      verificationNote: semantic.verificationNote,
    };
  });

  // Basic contradiction check across same-category confirmed statements
  const confirmedByCategory = new Map<string, RequirementItem[]>();
  for (const item of verified) {
    if (item.status === "confirmed") {
      const list = confirmedByCategory.get(item.category) ?? [];
      list.push(item);
      confirmedByCategory.set(item.category, list);
    }
  }

  for (const category of ["deadline", "budget"] as const) {
    const items = confirmedByCategory.get(category) ?? [];
    if (items.length > 1) {
      warnings.push(
        `Multiple confirmed ${category} statements detected (${items.map((i) => `"${i.title}"`).join(", ")}). Verify there is no conflict in the request.`,
      );
    }
  }

  return { requirements: verified, warnings };
}
