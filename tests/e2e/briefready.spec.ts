import { expect, test } from "@playwright/test";

const SAMPLE_INPUT =
  "I need a modern e-commerce website with payment integration. It should be mobile-friendly and completed ASAP. I will provide the product images.";

function buildMockAnalysisResponse(originalRequest: string) {
  const ecomStart = originalRequest.indexOf("e-commerce website");
  const payStart = originalRequest.indexOf("payment integration");
  const asapStart = originalRequest.indexOf("completed ASAP");
  const imagesStart = originalRequest.indexOf("provide the product images");

  return {
    schemaVersion: "2.0.0",
    requestId: "e2e-req-1",
    projectTitle: "E-Commerce Website with Payment Integration",
    projectSummary:
      "Mobile-friendly e-commerce website with payment integration where the client supplies product images.",
    originalRequest,
    requirements: [
      {
        id: "req-1",
        title: "E-commerce website",
        category: "project_type",
        status: "confirmed",
        description: "Build an e-commerce website.",
        sourceQuotation: "e-commerce website",
        sourceStartOffset: ecomStart,
        sourceEndOffset: ecomStart + "e-commerce website".length,
        ambiguityExplanation: null,
        priority: "critical",
        relatedQuestionIds: [],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "req-2",
        title: "Payment integration",
        category: "integrations",
        status: "confirmed",
        description: "Integrate payment processing.",
        sourceQuotation: "payment integration",
        sourceStartOffset: payStart,
        sourceEndOffset: payStart + "payment integration".length,
        ambiguityExplanation: null,
        priority: "critical",
        relatedQuestionIds: ["q-1"],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "req-3",
        title: "Product images responsibility",
        category: "content_responsibilities",
        status: "confirmed",
        description: "Client will provide product images.",
        sourceQuotation: "provide the product images",
        sourceStartOffset: imagesStart,
        sourceEndOffset: imagesStart + "provide the product images".length,
        ambiguityExplanation: null,
        priority: "important",
        relatedQuestionIds: [],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "req-4",
        title: "Target delivery deadline (ASAP)",
        category: "deadline",
        status: "unclear",
        description: "Requested completion ASAP without an exact date.",
        sourceQuotation: "completed ASAP",
        sourceStartOffset: asapStart,
        sourceEndOffset: asapStart + "completed ASAP".length,
        ambiguityExplanation: "ASAP does not specify a target launch date.",
        priority: "critical",
        relatedQuestionIds: ["q-2"],
        evidenceStatus: "verified",
        verificationNote: null,
      },
      {
        id: "req-5",
        title: "Project budget",
        category: "budget",
        status: "missing",
        description: "Budget is not stated in the request.",
        sourceQuotation: null,
        sourceStartOffset: null,
        sourceEndOffset: null,
        ambiguityExplanation: "Confirm budget range before committing.",
        priority: "critical",
        relatedQuestionIds: ["q-3"],
        evidenceStatus: "not_applicable",
        verificationNote: null,
      },
    ],
    confirmedDeliverables: [
      {
        id: "deliv-1",
        title: "E-commerce website with payment integration",
        description: "Mobile-friendly storefront with payment integration.",
        sourceQuotation: "e-commerce website",
        sourceStartOffset: ecomStart,
        sourceEndOffset: ecomStart + "e-commerce website".length,
        requirementId: "req-1",
      },
    ],
    unresolvedDeliverables: [],
    clarificationQuestions: [
      {
        id: "q-1",
        questionText: "Which payment gateway should be integrated?",
        priority: "critical",
        reasonForAsking: "Payment integration is required without a provider.",
        relatedRequirementIds: ["req-2"],
      },
      {
        id: "q-2",
        questionText: "What exact launch date does ASAP refer to?",
        priority: "critical",
        reasonForAsking: "ASAP is subjective.",
        relatedRequirementIds: ["req-4"],
      },
      {
        id: "q-3",
        questionText: "What is your target budget range for this build?",
        priority: "important",
        reasonForAsking: "Budget was not specified.",
        relatedRequirementIds: ["req-5"],
      },
    ],
    briefSections: {
      projectOverview: "- E-commerce website: Build an e-commerce website.",
      projectObjectives: "To be confirmed",
      confirmedScope:
        '- E-commerce website: Build an e-commerce website. (Source: "e-commerce website")',
      confirmedDeliverables:
        "- E-commerce website with payment integration: Mobile-friendly storefront with payment integration.",
      functionalRequirements:
        '- Payment integration: Integrate payment processing. (Source: "payment integration")',
      designRequirements: "To be confirmed",
      technicalConstraints: "To be confirmed",
      timeline: "To be confirmed",
      budget: "To be confirmed",
      responsibilities:
        '- Product images responsibility: Client will provide product images. (Source: "provide the product images")',
      acceptanceCriteria: "To be confirmed",
      outstandingDecisions:
        "- [Unclear] Target delivery deadline (ASAP): ASAP does not specify a target launch date.\n- [Missing] Project budget: Confirm budget range before committing.",
    },
    analysisWarnings: [],
    processingMetadata: {
      model: "openai/gpt-oss-120b",
      latencyMs: 185,
      analyzedAt: "2026-12-09T18:00:00.000Z",
      repairAttempted: false,
      counts: {
        confirmed: 3,
        unclear: 1,
        missing: 1,
        deliverables: 1,
        questions: 3,
      },
    },
  };
}

test.describe("BriefReady End-to-End Workflow (mocked /api/analyze)", () => {
  test("completes full user journey on desktop including clipboard copy and new review", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    await page.route("**/api/analyze", async (route) => {
      const body = route.request().postDataJSON() as { projectRequest: string };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockAnalysisResponse(body.projectRequest)),
      });
    });

    await page.goto("/");

    // 1. Open app without sign-in and load or type request
    await expect(page.getByText("BriefReady", { exact: true })).toBeVisible();
    const editor = page.getByLabel("Client project request");
    await editor.fill(SAMPLE_INPUT);

    // 2. Analyze request
    await page.getByRole("button", { name: /analyze request/i }).click();

    // 3. View classification & counts
    await expect(
      page.getByRole("heading", {
        name: "E-Commerce Website with Payment Integration",
      }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Unclear/i }).click();
    await expect(
      page.getByText("Target delivery deadline (ASAP)"),
    ).toBeVisible();
    await page.getByRole("tab", { name: /^All/i }).click();

    // 4. Inspect source quotation -> highlights immutable Original Request
    await page
      .getByRole("button", { name: /source quotation.*payment integration/i })
      .click();
    const mark = page
      .getByRole("region", { name: /immutable original project request/i })
      .getByTestId("source-highlight");
    await expect(mark).toHaveText("payment integration");

    // 5. Edit generated brief without modifying original request
    await page.getByRole("button", { name: /project brief/i }).click();
    const budgetField = page.getByLabel("Budget");
    await expect(budgetField).toHaveValue("To be confirmed");
    await budgetField.fill("$3,000 - $4,500");
    await expect(page.getByText("User-edited")).toBeVisible();

    // 6. Copy brief
    await page.getByRole("button", { name: /copy complete brief/i }).click();
    await expect(
      page.getByRole("button", { name: /copied brief/i }),
    ).toBeVisible();
    const copiedBrief = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(copiedBrief).toContain("## Budget (Edited)");
    expect(copiedBrief).toContain("$3,000 - $4,500");

    // 7. Interact with deliverables checklist
    await page.getByRole("button", { name: /deliverables/i }).click();
    const checkbox = page.getByRole("checkbox", {
      name: /mark "e-commerce website with payment integration" as completed/i,
    });
    await checkbox.check();
    await expect(checkbox).toBeChecked();

    // 8. Copy client questions
    await page.getByRole("button", { name: /client questions/i }).click();
    await page
      .getByRole("button", { name: /copy as client message/i })
      .click();
    const copiedMsg = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(copiedMsg).toContain("Which payment gateway should be integrated?");

    // 9. Start a new review (with confirmation since edits were made)
    await page.getByRole("button", { name: /start new review/i }).click();
    const dialog = page.getByRole("dialog", { name: /start a new review/i });
    await dialog.getByRole("button", { name: /start new review/i }).click();

    await expect(page.getByLabel("Client project request")).toHaveValue("");
  });

  test("handles API failure recovery, prevents duplicate submissions, and supports keyboard navigation", async ({
    page,
  }) => {
    let callCount = 0;
    await page.route("**/api/analyze", async (route) => {
      callCount += 1;
      if (callCount === 1) {
        await new Promise((r) => setTimeout(r, 250));
        await route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({
            requestId: "err-1",
            error: {
              code: "PROVIDER_ERROR",
              message: "Temporary provider outage.",
              retryable: true,
            },
          }),
        });
        return;
      }

      const body = route.request().postDataJSON() as { projectRequest: string };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockAnalysisResponse(body.projectRequest)),
      });
    });

    await page.goto("/");
    const editor = page.getByLabel("Client project request");
    await editor.fill(SAMPLE_INPUT);

    const analyzeBtn = page.getByRole("button", { name: /analyze request/i });
    await analyzeBtn.click();

    // Repeated submission is blocked while in-flight
    await expect(page.getByRole("button", { name: /analyzing/i })).toBeDisabled();

    // Original input is preserved after failure
    await expect(
      page.getByRole("alert").filter({ hasText: "Temporary provider outage." }),
    ).toBeVisible();
    await expect(editor).toHaveValue(SAMPLE_INPUT);

    // Retry succeeds
    await page.getByRole("button", { name: /retry analysis/i }).click();
    await expect(
      page.getByRole("heading", {
        name: "E-Commerce Website with Payment Integration",
      }),
    ).toBeVisible();
    expect(callCount).toBe(2);

    // Keyboard navigation across filter tabs
    const allTab = page.getByRole("tab", { name: /^All/i });
    await allTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /^Confirmed/i })).toBeFocused();
  });

  test("supports mobile viewport without horizontal overflow and handles clipboard permission failure", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Force clipboard failure to verify fallback dialog
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: () => Promise.reject(new Error("Permission denied")),
        },
      });
    });

    await page.route("**/api/analyze", async (route) => {
      const body = route.request().postDataJSON() as { projectRequest: string };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockAnalysisResponse(body.projectRequest)),
      });
    });

    await page.goto("/");
    await page.getByLabel("Client project request").fill(SAMPLE_INPUT);
    await page.getByRole("button", { name: /analyze request/i }).click();

    await expect(
      page.getByRole("heading", {
        name: "E-Commerce Website with Payment Integration",
      }),
    ).toBeVisible();

    // Verify no horizontal overflow on mobile
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    // Clicking source quotation switches to mobile Original Request view and highlights
    await page
      .getByRole("button", { name: /source quotation.*e-commerce website/i })
      .click();
    await expect(
      page
        .getByRole("region", { name: /immutable original project request/i })
        .getByTestId("source-highlight"),
    ).toHaveText("e-commerce website");

    // Test clipboard fallback dialog
    await page.getByRole("button", { name: /project brief/i }).click();
    await page.getByRole("button", { name: /copy complete brief/i }).click();
    await expect(
      page.getByRole("dialog", { name: /manual copy required/i }),
    ).toBeVisible();
  });

  test("clears in-memory state on refresh by default and supports opt-in draft persistence", async ({
    page,
  }) => {
    await page.goto("/");

    const editor = page.getByLabel("Client project request");
    await editor.fill("Temporary unsaved draft");
    await page.reload();

    // Default in-memory state does not persist across refresh
    await expect(page.getByLabel("Client project request")).toHaveValue("");

    // Opt-in local draft persistence
    const optInCheckbox = page.getByLabel(/save draft locally/i);
    await optInCheckbox.check();
    await page.getByLabel("Client project request").fill("Opted-in draft text");
    await page.reload();

    await expect(page.getByLabel("Client project request")).toHaveValue(
      "Opted-in draft text",
    );

    // Explicit deletion removes persisted draft
    await page.getByRole("button", { name: /delete saved draft/i }).click();
    await page.reload();
    await expect(page.getByLabel("Client project request")).toHaveValue("");
  });
});
