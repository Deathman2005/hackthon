import { describe, expect, it } from "vitest";
import {
  GROQ_EXTRACTION_JSON_SCHEMA,
  RawAiExtractionSchema,
} from "@/lib/validation/ai-schema";

describe("ai-schema validation", () => {
  it("validates a well-formed raw AI extraction payload", () => {
    const result = RawAiExtractionSchema.safeParse({
      projectTitle: "E-Commerce Storefront",
      projectSummary: "Client requests a mobile-friendly e-commerce website.",
      requirements: [
        {
          id: "req-1",
          title: "E-commerce website",
          category: "project_type",
          status: "confirmed",
          description: "Build an e-commerce website.",
          sourceQuotation: "e-commerce website",
          ambiguityExplanation: null,
          priority: "critical",
          relatedQuestionIds: [],
        },
      ],
      confirmedDeliverables: [
        {
          id: "deliv-1",
          title: "E-commerce website",
          description: "Storefront with payment integration",
          sourceQuotation: "e-commerce website",
          requirementId: "req-1",
        },
      ],
      clarificationQuestions: [
        {
          id: "q-1",
          questionText: "Which payment gateway should be integrated?",
          priority: "critical",
          reasonForAsking: "Payment gateway was not specified.",
          relatedRequirementIds: ["req-1"],
        },
      ],
      analysisWarnings: [],
    });

    expect(result.success).toBe(true);
  });

  it("rejects invalid requirement statuses and empty requirements", () => {
    const invalidStatus = RawAiExtractionSchema.safeParse({
      projectTitle: "Test",
      projectSummary: "Test summary",
      requirements: [
        {
          id: "req-1",
          title: "Feature",
          category: "features",
          status: "assumed",
          description: "Invalid status",
          sourceQuotation: null,
          ambiguityExplanation: null,
          priority: "important",
          relatedQuestionIds: [],
        },
      ],
      confirmedDeliverables: [],
      clarificationQuestions: [],
      analysisWarnings: [],
    });

    expect(invalidStatus.success).toBe(false);

    const emptyReqs = RawAiExtractionSchema.safeParse({
      projectTitle: "Test",
      projectSummary: "Test summary",
      requirements: [],
      confirmedDeliverables: [],
      clarificationQuestions: [],
      analysisWarnings: [],
    });

    expect(emptyReqs.success).toBe(false);
  });

  it("keeps GROQ_EXTRACTION_JSON_SCHEMA compatible with strict mode", () => {
    expect(GROQ_EXTRACTION_JSON_SCHEMA.strict).toBe(true);
    const rootSchema = GROQ_EXTRACTION_JSON_SCHEMA.schema;
    expect(rootSchema.additionalProperties).toBe(false);
    expect(rootSchema.required).toEqual(Object.keys(rootSchema.properties));
  });
});
