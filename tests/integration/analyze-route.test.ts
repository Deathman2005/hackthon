import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeProjectRequest } from "@/lib/ai/analyze-request";
import { AnalyzeServiceError } from "@/lib/security/errors";
import { analyzeRateLimiter } from "@/lib/security/rate-limit";
import { MAX_REQUEST_CHARS } from "@/lib/validation/input-schema";

const mockCreate = vi.fn();

vi.mock("groq-sdk", () => {
  class MockAPIError extends Error {
    status: number;
    constructor(
      status: number,
      error?: unknown,
      message?: string,
      headers?: unknown,
    ) {
      super(message ?? "API Error");
      this.status = status;
      void error;
      void headers;
    }
  }
  class MockAuthenticationError extends MockAPIError {
    constructor(
      status = 401,
      error: unknown = {},
      message = "Invalid API key",
      headers: unknown = new Headers(),
    ) {
      super(status, error, message, headers);
    }
  }
  class MockRateLimitError extends MockAPIError {
    constructor(
      status = 429,
      error: unknown = {},
      message = "Rate limit exceeded",
      headers: unknown = new Headers(),
    ) {
      super(status, error, message, headers);
    }
  }
  class MockAPIConnectionTimeoutError extends Error {}
  class MockAPIConnectionError extends Error {}
  class MockAPIUserAbortError extends Error {}
  class MockBadRequestError extends MockAPIError {
    constructor(
      status = 400,
      error: unknown = {},
      message = "Bad request",
      headers: unknown = new Headers(),
    ) {
      super(status, error, message, headers);
    }
  }

  class MockGroq {
    chat = {
      completions: {
        create: mockCreate,
      },
    };
  }

  return {
    default: MockGroq,
    Groq: MockGroq,
    APIError: MockAPIError,
    AuthenticationError: MockAuthenticationError,
    RateLimitError: MockRateLimitError,
    APIConnectionTimeoutError: MockAPIConnectionTimeoutError,
    APIConnectionError: MockAPIConnectionError,
    APIUserAbortError: MockAPIUserAbortError,
    BadRequestError: MockBadRequestError,
  };
});

import { POST } from "@/app/api/analyze/route";

describe("POST /api/analyze integration tests (mocked Groq SDK)", () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalModel = process.env.GROQ_MODEL;

  beforeEach(() => {
    vi.clearAllMocks();
    analyzeRateLimiter.reset();
    process.env.GROQ_API_KEY = "gsk_test_dummy_secret_key_never_expose";
    process.env.GROQ_MODEL = "openai/gpt-oss-120b";
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
    if (originalModel === undefined) {
      delete process.env.GROQ_MODEL;
    } else {
      process.env.GROQ_MODEL = originalModel;
    }
  });

  it("returns 200 with verified offsets for a valid request", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              projectTitle: "E-Commerce Website",
              projectSummary: "E-commerce site with payment integration.",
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
                  relatedQuestionIds: [],
                },
                {
                  id: "req-2",
                  title: "Unsupported React claim",
                  category: "technical",
                  status: "confirmed",
                  description: "Must use React.",
                  sourceQuotation: "Use React framework",
                  ambiguityExplanation: null,
                  priority: "important",
                  relatedQuestionIds: [],
                },
              ],
              confirmedDeliverables: [
                {
                  id: "deliv-1",
                  title: "E-commerce website",
                  description: "Storefront",
                  sourceQuotation: "e-commerce website",
                  requirementId: "req-1",
                },
              ],
              clarificationQuestions: [],
              analysisWarnings: [],
            }),
          },
        },
      ],
    });

    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.0.1",
      },
      body: JSON.stringify({
        projectRequest: "I need an e-commerce website.",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.requestId).toBeTruthy();
    expect(data.requirements[0].status).toBe("confirmed");
    expect(data.requirements[0].sourceStartOffset).toBe(10);
    // Unsupported quote must be downgraded
    expect(data.requirements[1].status).toBe("unclear");
    expect(data.requirements[1].evidenceStatus).toBe("downgraded_unverified");
  });

  it("rejects empty request with 400 EMPTY_INPUT", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRequest: "   \n " }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("EMPTY_INPUT");
  });

  it("rejects invalid JSON body with 400 INVALID_JSON", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-valid-json",
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("INVALID_JSON");
  });

  it("rejects oversized input with 413 INPUT_TOO_LONG", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectRequest: "x".repeat(MAX_REQUEST_CHARS + 10),
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(413);
    const data = await res.json();
    expect(data.error.code).toBe("INPUT_TOO_LONG");
  });

  it("returns 503 MISSING_API_CONFIG without exposing secret state when GROQ_API_KEY is missing", async () => {
    delete process.env.GROQ_API_KEY;
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRequest: "Build a website." }),
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
    const text = await res.text();
    const data = JSON.parse(text);
    expect(data.error.code).toBe("MISSING_API_CONFIG");
    expect(text).not.toContain("gsk_");
  });

  it("maps provider timeout errors to 504 PROVIDER_TIMEOUT", async () => {
    const groqMod = await import("groq-sdk");
    mockCreate.mockRejectedValueOnce(new groqMod.APIConnectionTimeoutError());

    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRequest: "Build a website." }),
    });

    const res = await POST(req);
    expect(res.status).toBe(504);
    const data = await res.json();
    expect(data.error.code).toBe("PROVIDER_TIMEOUT");
  });

  it("never leaks API key on authentication errors", async () => {
    const groqMod = await import("groq-sdk");
    mockCreate.mockRejectedValueOnce(
      new groqMod.AuthenticationError(
        401,
        {},
        "Incorrect API key gsk_test_dummy_secret_key_never_expose",
        new Headers(),
      ),
    );

    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectRequest: "Build a website." }),
    });

    const res = await POST(req);
    expect(res.status).toBe(502);
    const rawText = await res.text();
    expect(rawText).not.toContain("gsk_test_dummy_secret_key_never_expose");
    expect(JSON.parse(rawText).error.code).toBe(
      "INVALID_PROVIDER_CREDENTIALS",
    );
  });

  it("performs at most one controlled repair attempt on malformed AI JSON and succeeds if repaired", async () => {
    let calls = 0;
    const result = await analyzeProjectRequest({
      projectRequest: "Need a mobile app.",
      requestId: "repair-ok",
      provider: {
        async completeJson() {
          calls += 1;
          if (calls === 1) {
            return "{broken json";
          }
          return JSON.stringify({
            projectTitle: "Mobile App",
            projectSummary: "Mobile app request.",
            requirements: [
              {
                id: "r1",
                title: "Mobile app",
                category: "project_type",
                status: "confirmed",
                description: "Client wants a mobile app.",
                sourceQuotation: "mobile app",
                ambiguityExplanation: null,
                priority: "critical",
                relatedQuestionIds: [],
              },
            ],
            confirmedDeliverables: [],
            clarificationQuestions: [],
            analysisWarnings: [],
          });
        },
      },
    });

    expect(calls).toBe(2);
    expect(result.processingMetadata.repairAttempted).toBe(true);
  });

  it("fails cleanly with INVALID_AI_RESPONSE if repair also fails", async () => {
    let calls = 0;
    await expect(
      analyzeProjectRequest({
        projectRequest: "Need a mobile app.",
        requestId: "repair-fail",
        provider: {
          async completeJson() {
            calls += 1;
            return "not json at all";
          },
        },
      }),
    ).rejects.toBeInstanceOf(AnalyzeServiceError);

    expect(calls).toBe(2);
  });

  it("enforces rate limit and returns 429 with Retry-After", async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              projectTitle: "Site",
              projectSummary: "Site summary.",
              requirements: [
                {
                  id: "r1",
                  title: "Website",
                  category: "project_type",
                  status: "confirmed",
                  description: "Build a website.",
                  sourceQuotation: "website",
                  ambiguityExplanation: null,
                  priority: "critical",
                  relatedQuestionIds: [],
                },
              ],
              confirmedDeliverables: [],
              clarificationQuestions: [],
              analysisWarnings: [],
            }),
          },
        },
      ],
    });

    const ip = "203.0.113.9";
    for (let i = 0; i < 15; i += 1) {
      const okRes = await POST(
        new Request("http://localhost/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({ projectRequest: "Need a website." }),
        }),
      );
      expect(okRes.status).toBe(200);
    }

    const limitedRes = await POST(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": ip,
        },
        body: JSON.stringify({ projectRequest: "Need a website." }),
      }),
    );

    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get("Retry-After")).toBeTruthy();
    const body = await limitedRes.json();
    expect(body.error.code).toBe("RATE_LIMITED");
  });
});
