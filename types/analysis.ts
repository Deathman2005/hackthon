export const ANALYSIS_SCHEMA_VERSION = "2.0.0" as const;

export const REQUIREMENT_CATEGORIES = [
  "project_type",
  "objectives",
  "scope",
  "deliverables",
  "pages_screens",
  "features",
  "design",
  "technical",
  "integrations",
  "deadline",
  "budget",
  "content_responsibilities",
  "client_responsibilities",
  "acceptance_criteria",
  "constraints",
  "dependencies",
  "other",
] as const;

export type RequirementCategory = (typeof REQUIREMENT_CATEGORIES)[number];

export const REQUIREMENT_STATUSES = ["confirmed", "unclear", "missing"] as const;
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

export const PRIORITY_LEVELS = ["critical", "important", "optional"] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const EVIDENCE_STATUSES = [
  "verified",
  "not_applicable",
  "downgraded_unverified",
  "flagged_semantic_caution",
] as const;
export type EvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export interface RequirementItem {
  id: string;
  title: string;
  category: RequirementCategory;
  status: RequirementStatus;
  description: string;
  sourceQuotation: string | null;
  sourceStartOffset: number | null;
  sourceEndOffset: number | null;
  ambiguityExplanation: string | null;
  priority: PriorityLevel;
  relatedQuestionIds: string[];
  evidenceStatus: EvidenceStatus;
  verificationNote: string | null;
}

export interface ConfirmedDeliverable {
  id: string;
  title: string;
  description: string;
  sourceQuotation: string;
  sourceStartOffset: number | null;
  sourceEndOffset: number | null;
  requirementId: string;
}

export interface UnresolvedDeliverable {
  id: string;
  title: string;
  reason: string;
  requirementId: string;
}

export interface ClarificationQuestion {
  id: string;
  questionText: string;
  priority: PriorityLevel;
  reasonForAsking: string;
  relatedRequirementIds: string[];
}

export const BRIEF_SECTION_KEYS = [
  "projectOverview",
  "projectObjectives",
  "confirmedScope",
  "confirmedDeliverables",
  "functionalRequirements",
  "designRequirements",
  "technicalConstraints",
  "timeline",
  "budget",
  "responsibilities",
  "acceptanceCriteria",
  "outstandingDecisions",
] as const;

export type BriefSectionKey = (typeof BRIEF_SECTION_KEYS)[number];

export type BriefSections = Record<BriefSectionKey, string>;

export interface AnalysisCounts {
  confirmed: number;
  unclear: number;
  missing: number;
  deliverables: number;
  questions: number;
}

export interface ProcessingMetadata {
  model: string;
  latencyMs: number;
  analyzedAt: string;
  repairAttempted: boolean;
  counts: AnalysisCounts;
}

export interface AnalysisResult {
  schemaVersion: typeof ANALYSIS_SCHEMA_VERSION;
  requestId: string;
  projectTitle: string;
  projectSummary: string;
  originalRequest: string;
  requirements: RequirementItem[];
  confirmedDeliverables: ConfirmedDeliverable[];
  unresolvedDeliverables: UnresolvedDeliverable[];
  clarificationQuestions: ClarificationQuestion[];
  briefSections: BriefSections;
  analysisWarnings: string[];
  processingMetadata: ProcessingMetadata;
}

export interface ChecklistStateItem extends ConfirmedDeliverable {
  completed: boolean;
  isCustom?: boolean;
  isEdited?: boolean;
}

export interface EditableQuestionItem extends ClarificationQuestion {
  isEdited?: boolean;
}

export interface AnalyzeApiErrorPayload {
  error: {
    code:
      | "INVALID_JSON"
      | "EMPTY_INPUT"
      | "INPUT_TOO_LONG"
      | "MISSING_API_CONFIG"
      | "INVALID_PROVIDER_CREDENTIALS"
      | "RATE_LIMITED"
      | "QUOTA_EXCEEDED"
      | "PROVIDER_TIMEOUT"
      | "INVALID_AI_RESPONSE"
      | "PROVIDER_ERROR"
      | "INTERNAL_ERROR";
    message: string;
    retryable: boolean;
  };
  requestId: string;
}
