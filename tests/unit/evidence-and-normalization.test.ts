import { describe, expect, it } from "vitest";
import {
  locateQuotationInSource,
  verifyRequirementEvidence,
} from "@/lib/requirements/evidence";
import { normalizeAnalysisResult } from "@/lib/requirements/normalize";
import {
  formatAllQuestions,
  formatClientClarificationMessage,
  formatCompleteBrief,
  formatDeliverablesChecklist,
  formatSingleQuestion,
} from "@/lib/export/formatters";
import type { RawAiExtraction } from "@/lib/validation/ai-schema";

describe("evidence verification and normalization", () => {
  it("computes exact UTF-16 source offsets for verbatim quotes", () => {
    const source =
      "We need a mobile-friendly website.\nI will provide the product images.";
    const match = locateQuotationInSource(
      source,
      "I will provide the product images.",
    );

    expect(match).not.toBeNull();
    expect(source.slice(match!.startOffset, match!.endOffset)).toBe(
      "I will provide the product images.",
    );
  });

  it("handles repeated phrases by resolving distinct spans sequentially", () => {
    const source = "Phase 1 needs login. Phase 2 also needs login later.";
    const used: Array<{ start: number; end: number }> = [];

    const first = locateQuotationInSource(source, "needs login", used);
    const second = locateQuotationInSource(source, "needs login", used);

    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(first!.startOffset).not.toBe(second!.startOffset);
    expect(source.slice(first!.startOffset, first!.endOffset)).toBe(
      "needs login",
    );
    expect(source.slice(second!.startOffset, second!.endOffset)).toBe(
      "needs login",
    );
  });

  it("handles Unicode and multiline text safely", () => {
    const source =
      "Design brief for Café Lumière:\n  Primary logo in SVG\n  Budget: €2,000";
    const match = locateQuotationInSource(
      source,
      "Primary logo in SVG\n  Budget: €2,000",
    );
    expect(match).not.toBeNull();
    expect(source.slice(match!.startOffset, match!.endOffset)).toBe(
      "Primary logo in SVG\n  Budget: €2,000",
    );
  });

  it("rejects fabricated quotations and downgrades unsupported confirmed claims", () => {
    const source = "I need an e-commerce website with payment integration.";
    const { requirements, warnings } = verifyRequirementEvidence(
      [
        {
          id: "req-1",
          title: "Use Stripe and React",
          category: "technical",
          status: "confirmed",
          description: "Must be built with React and Stripe.",
          sourceQuotation: "Built with React and Stripe",
          ambiguityExplanation: null,
          priority: "critical",
          relatedQuestionIds: [],
        },
        {
          id: "req-2",
          title: "Hosting budget",
          category: "budget",
          status: "missing",
          description: "Hosting budget is not stated.",
          sourceQuotation: "Hosting costs $50/mo",
          ambiguityExplanation: "Budget is missing.",
          priority: "important",
          relatedQuestionIds: [],
        },
      ],
      source,
    );

    expect(requirements[0]?.status).toBe("unclear");
    expect(requirements[0]?.evidenceStatus).toBe("downgraded_unverified");
    expect(requirements[0]?.sourceQuotation).toBeNull();
    expect(requirements[0]?.sourceStartOffset).toBeNull();

    // Missing requirement must strip any fabricated quotation
    expect(requirements[1]?.status).toBe("missing");
    expect(requirements[1]?.sourceQuotation).toBeNull();
    expect(requirements[1]?.evidenceStatus).toBe("not_applicable");
    expect(warnings.length).toBeGreaterThanOrEqual(2);
  });

  it("downgrades optional, conditional, example, and flipped-negation items", () => {
    const source = [
      "Build a booking site.",
      "Do not include a blog.",
      "Push notifications would be nice to have.",
      "If time permits, add dark mode.",
      "Design should be similar to Airbnb.",
    ].join("\n");

    const { requirements } = verifyRequirementEvidence(
      [
        {
          id: "req-neg-ok",
          title: "Exclude blog",
          category: "scope",
          status: "confirmed",
          description: "Do not include a blog in this project.",
          sourceQuotation: "Do not include a blog.",
          ambiguityExplanation: null,
          priority: "important",
          relatedQuestionIds: [],
        },
        {
          id: "req-neg-flipped",
          title: "Include blog",
          category: "features",
          status: "confirmed",
          description: "Build a blog section.",
          sourceQuotation: "Do not include a blog.",
          ambiguityExplanation: null,
          priority: "important",
          relatedQuestionIds: [],
        },
        {
          id: "req-opt",
          title: "Push notifications",
          category: "features",
          status: "confirmed",
          description: "Send push notifications.",
          sourceQuotation: "Push notifications would be nice to have.",
          ambiguityExplanation: null,
          priority: "optional",
          relatedQuestionIds: [],
        },
        {
          id: "req-cond",
          title: "Dark mode",
          category: "design",
          status: "confirmed",
          description: "Implement dark mode.",
          sourceQuotation: "If time permits, add dark mode.",
          ambiguityExplanation: null,
          priority: "optional",
          relatedQuestionIds: [],
        },
        {
          id: "req-ex",
          title: "Airbnb design",
          category: "design",
          status: "confirmed",
          description: "Match Airbnb style.",
          sourceQuotation: "Design should be similar to Airbnb.",
          ambiguityExplanation: null,
          priority: "important",
          relatedQuestionIds: [],
        },
      ],
      source,
    );

    expect(requirements[0]?.status).toBe("confirmed");
    expect(requirements[1]?.status).toBe("unclear");
    expect(requirements[1]?.evidenceStatus).toBe("flagged_semantic_caution");
    expect(requirements[2]?.status).toBe("unclear");
    expect(requirements[3]?.status).toBe("unclear");
    expect(requirements[4]?.status).toBe("unclear");
  });

  it("deduplicates requirements and questions, sorts priorities, and builds grounded brief and checklist", () => {
    const source =
      "I need a modern e-commerce website with payment integration. It should be mobile-friendly and completed ASAP. I will provide the product images.";

    const raw: RawAiExtraction = {
      projectTitle: "Modern E-Commerce Website",
      projectSummary: "An e-commerce website with payment integration.",
      requirements: [
        {
          id: "req-1",
          title: "E-commerce website",
          category: "project_type",
          status: "confirmed",
          description: "Client wants an e-commerce website.",
          sourceQuotation: "e-commerce website",
          ambiguityExplanation: null,
          priority: "critical",
          relatedQuestionIds: ["q-2"],
        },
        {
          id: "req-1-dup",
          title: "E-commerce website",
          category: "project_type",
          status: "confirmed",
          description: "Duplicate entry.",
          sourceQuotation: "e-commerce website",
          ambiguityExplanation: null,
          priority: "important",
          relatedQuestionIds: ["q-1"],
        },
        {
          id: "req-2",
          title: "Payment integration",
          category: "integrations",
          status: "confirmed",
          description: "Requires payment integration.",
          sourceQuotation: "payment integration",
          ambiguityExplanation: null,
          priority: "critical",
          relatedQuestionIds: ["q-1"],
        },
        {
          id: "req-3",
          title: "ASAP deadline",
          category: "deadline",
          status: "unclear",
          description: "ASAP does not specify an exact date.",
          sourceQuotation: "completed ASAP",
          ambiguityExplanation: "No target launch date is stated.",
          priority: "critical",
          relatedQuestionIds: ["q-2"],
        },
        {
          id: "req-4",
          title: "Budget",
          category: "budget",
          status: "missing",
          description: "No budget is mentioned.",
          sourceQuotation: null,
          ambiguityExplanation: "Budget range is missing.",
          priority: "critical",
          relatedQuestionIds: ["q-3"],
        },
      ],
      confirmedDeliverables: [
        {
          id: "deliv-1",
          title: "E-commerce website",
          description: "Website with payment integration",
          sourceQuotation: "e-commerce website",
          requirementId: "req-1",
        },
        {
          id: "deliv-bad",
          title: "Admin dashboard",
          description: "Unconfirmed dashboard",
          sourceQuotation: "admin dashboard",
          requirementId: "req-missing",
        },
      ],
      clarificationQuestions: [
        {
          id: "q-3",
          questionText: "What optional design references do you like?",
          priority: "optional",
          reasonForAsking: "Helps align visual direction.",
          relatedRequirementIds: ["req-4"],
        },
        {
          id: "q-1",
          questionText: "Which payment gateway do you prefer?",
          priority: "critical",
          reasonForAsking: "Payment integration was requested without a provider.",
          relatedRequirementIds: ["req-2"],
        },
        {
          id: "q-1-dup",
          questionText: "Which payment gateway do you prefer?",
          priority: "important",
          reasonForAsking: "Duplicate phrasing.",
          relatedRequirementIds: ["req-1"],
        },
        {
          id: "q-2",
          questionText: "What is your target launch date?",
          priority: "critical",
          reasonForAsking: "ASAP needs a concrete date.",
          relatedRequirementIds: ["req-3"],
        },
      ],
      analysisWarnings: [],
    };

    const normalized = normalizeAnalysisResult({
      raw,
      originalRequest: source,
      requestId: "req-test-1",
      model: "openai/gpt-oss-120b",
      latencyMs: 120,
      repairAttempted: false,
    });

    // Deduplicated requirements
    expect(normalized.requirements).toHaveLength(4);
    // Unverified deliverable moved to unresolvedDeliverables
    expect(normalized.confirmedDeliverables).toHaveLength(1);
    expect(normalized.confirmedDeliverables[0]?.title).toBe(
      "E-commerce website",
    );
    expect(normalized.unresolvedDeliverables).toHaveLength(1);
    expect(normalized.unresolvedDeliverables[0]?.title).toBe(
      "Admin dashboard",
    );
    // Deduplicated & sorted questions
    expect(normalized.clarificationQuestions).toHaveLength(3);
    expect(normalized.clarificationQuestions[0]?.priority).toBe("critical");
    expect(normalized.clarificationQuestions[2]?.priority).toBe("optional");
    // Unresolved brief fields say To be confirmed
    expect(normalized.briefSections.budget).toBe("To be confirmed");
    expect(normalized.briefSections.timeline).toBe("To be confirmed");
    expect(normalized.briefSections.functionalRequirements).toContain(
      "Payment integration",
    );
  });

  it("formats brief, checklist, and questions cleanly for clipboard copy", () => {
    const brief = formatCompleteBrief({
      projectTitle: "Test Project",
      briefSections: {
        projectOverview: "- Web app",
        projectObjectives: "To be confirmed",
        confirmedScope: "To be confirmed",
        confirmedDeliverables: "- Storefront",
        functionalRequirements: "To be confirmed",
        designRequirements: "To be confirmed",
        technicalConstraints: "To be confirmed",
        timeline: "To be confirmed",
        budget: "To be confirmed",
        responsibilities: "To be confirmed",
        acceptanceCriteria: "To be confirmed",
        outstandingDecisions: "- [Missing] Budget",
      },
      editedKeys: new Set(["projectOverview"]),
    });

    expect(brief).toContain("# Test Project — Project Brief");
    expect(brief).toContain("## Project Overview (Edited)");
    expect(brief).toContain("## Budget\nTo be confirmed");

    const checklist = formatDeliverablesChecklist({
      projectTitle: "Test Project",
      items: [
        {
          id: "d-1",
          title: "Storefront",
          description: "Main site",
          sourceQuotation: "e-commerce website",
          sourceStartOffset: 0,
          sourceEndOffset: 18,
          requirementId: "req-1",
          completed: true,
        },
      ],
    });
    expect(checklist).toContain("- [x] Storefront");
    expect(checklist).toContain('Source: "e-commerce website"');

    const questions = [
      {
        id: "q-1",
        questionText: "What is the target deadline?",
        priority: "critical" as const,
        reasonForAsking: "ASAP is ambiguous.",
        relatedRequirementIds: ["req-1"],
      },
    ];
    expect(formatSingleQuestion(questions[0]!)).toBe(
      "[Critical] What is the target deadline?",
    );
    expect(formatAllQuestions(questions)).toContain("## Critical");
    expect(
      formatClientClarificationMessage({
        projectTitle: "Test Project",
        questions,
      }),
    ).toContain("Thank you for sharing the details for Test Project");
  });
});
