import { z } from "zod";
import {
  ANALYSIS_SCHEMA_VERSION,
  BRIEF_SECTION_KEYS,
  EVIDENCE_STATUSES,
  PRIORITY_LEVELS,
  REQUIREMENT_CATEGORIES,
  REQUIREMENT_STATUSES,
} from "@/types/analysis";

export const RawRequirementSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  category: z.enum(REQUIREMENT_CATEGORIES),
  status: z.enum(REQUIREMENT_STATUSES),
  description: z.string().min(1).max(1200),
  sourceQuotation: z.string().nullable(),
  ambiguityExplanation: z.string().nullable(),
  priority: z.enum(PRIORITY_LEVELS),
  relatedQuestionIds: z.array(z.string().min(1).max(64)).max(20),
});

export const RawDeliverableSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  description: z.string().max(800),
  sourceQuotation: z.string(),
  requirementId: z.string().min(1).max(64),
});

export const RawQuestionSchema = z.object({
  id: z.string().min(1).max(64),
  questionText: z.string().min(1).max(600),
  priority: z.enum(PRIORITY_LEVELS),
  reasonForAsking: z.string().min(1).max(600),
  relatedRequirementIds: z.array(z.string().min(1).max(64)).max(20),
});

export const RawAiExtractionSchema = z.object({
  projectTitle: z.string().min(1).max(200),
  projectSummary: z.string().min(1).max(1500),
  requirements: z.array(RawRequirementSchema).min(1).max(60),
  confirmedDeliverables: z.array(RawDeliverableSchema).max(40),
  clarificationQuestions: z.array(RawQuestionSchema).max(30),
  analysisWarnings: z.array(z.string().max(400)).max(20),
});

export type RawAiExtraction = z.infer<typeof RawAiExtractionSchema>;
export type RawRequirement = z.infer<typeof RawRequirementSchema>;
export type RawDeliverable = z.infer<typeof RawDeliverableSchema>;
export type RawQuestion = z.infer<typeof RawQuestionSchema>;

export const VerifiedRequirementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(REQUIREMENT_CATEGORIES),
  status: z.enum(REQUIREMENT_STATUSES),
  description: z.string().min(1),
  sourceQuotation: z.string().nullable(),
  sourceStartOffset: z.number().int().nonnegative().nullable(),
  sourceEndOffset: z.number().int().nonnegative().nullable(),
  ambiguityExplanation: z.string().nullable(),
  priority: z.enum(PRIORITY_LEVELS),
  relatedQuestionIds: z.array(z.string().min(1)),
  evidenceStatus: z.enum(EVIDENCE_STATUSES),
  verificationNote: z.string().nullable(),
});

export const ConfirmedDeliverableSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  sourceQuotation: z.string().min(1),
  sourceStartOffset: z.number().int().nonnegative().nullable(),
  sourceEndOffset: z.number().int().nonnegative().nullable(),
  requirementId: z.string().min(1),
});

export const UnresolvedDeliverableSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  reason: z.string().min(1),
  requirementId: z.string().min(1),
});

export const ClarificationQuestionSchema = z.object({
  id: z.string().min(1),
  questionText: z.string().min(1),
  priority: z.enum(PRIORITY_LEVELS),
  reasonForAsking: z.string().min(1),
  relatedRequirementIds: z.array(z.string().min(1)),
});

const briefSectionShape = Object.fromEntries(
  BRIEF_SECTION_KEYS.map((key) => [key, z.string().min(1)]),
) as Record<(typeof BRIEF_SECTION_KEYS)[number], z.ZodString>;

export const AnalysisResultSchema = z.object({
  schemaVersion: z.literal(ANALYSIS_SCHEMA_VERSION),
  requestId: z.string().min(1),
  projectTitle: z.string().min(1),
  projectSummary: z.string().min(1),
  originalRequest: z.string().min(1),
  requirements: z.array(VerifiedRequirementSchema),
  confirmedDeliverables: z.array(ConfirmedDeliverableSchema),
  unresolvedDeliverables: z.array(UnresolvedDeliverableSchema),
  clarificationQuestions: z.array(ClarificationQuestionSchema),
  briefSections: z.object(briefSectionShape),
  analysisWarnings: z.array(z.string()),
  processingMetadata: z.object({
    model: z.string().min(1),
    latencyMs: z.number().nonnegative(),
    analyzedAt: z.string().min(1),
    repairAttempted: z.boolean(),
    counts: z.object({
      confirmed: z.number().int().nonnegative(),
      unclear: z.number().int().nonnegative(),
      missing: z.number().int().nonnegative(),
      deliverables: z.number().int().nonnegative(),
      questions: z.number().int().nonnegative(),
    }),
  }),
});

/**
 * JSON Schema formatted for Groq Structured Outputs (`strict: true`).
 * All object properties are required and `additionalProperties` is false.
 */
export const GROQ_EXTRACTION_JSON_SCHEMA = {
  name: "briefready_requirement_extraction",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "projectTitle",
      "projectSummary",
      "requirements",
      "confirmedDeliverables",
      "clarificationQuestions",
      "analysisWarnings",
    ],
    properties: {
      projectTitle: { type: "string" },
      projectSummary: { type: "string" },
      requirements: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "id",
            "title",
            "category",
            "status",
            "description",
            "sourceQuotation",
            "ambiguityExplanation",
            "priority",
            "relatedQuestionIds",
          ],
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            category: {
              type: "string",
              enum: [...REQUIREMENT_CATEGORIES],
            },
            status: {
              type: "string",
              enum: [...REQUIREMENT_STATUSES],
            },
            description: { type: "string" },
            sourceQuotation: { type: ["string", "null"] },
            ambiguityExplanation: { type: ["string", "null"] },
            priority: {
              type: "string",
              enum: [...PRIORITY_LEVELS],
            },
            relatedQuestionIds: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
      },
      confirmedDeliverables: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "id",
            "title",
            "description",
            "sourceQuotation",
            "requirementId",
          ],
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            sourceQuotation: { type: "string" },
            requirementId: { type: "string" },
          },
        },
      },
      clarificationQuestions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "id",
            "questionText",
            "priority",
            "reasonForAsking",
            "relatedRequirementIds",
          ],
          properties: {
            id: { type: "string" },
            questionText: { type: "string" },
            priority: {
              type: "string",
              enum: [...PRIORITY_LEVELS],
            },
            reasonForAsking: { type: "string" },
            relatedRequirementIds: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
      },
      analysisWarnings: {
        type: "array",
        items: { type: "string" },
      },
    },
  },
} as const;
