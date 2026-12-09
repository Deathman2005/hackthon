import { describe, expect, it } from "vitest";
import {
  AnalyzeRequestSchema,
  MAX_REQUEST_CHARS,
  normalizeLineEndings,
} from "@/lib/validation/input-schema";

describe("input-schema validation", () => {
  it("normalizes CRLF and CR line endings to LF", () => {
    expect(normalizeLineEndings("line1\r\nline2\rline3\n")).toBe(
      "line1\nline2\nline3\n",
    );
  });

  it("accepts a valid project request and preserves content", () => {
    const res = AnalyzeRequestSchema.safeParse({
      projectRequest: "Need a 3-page portfolio website.\r\nDeadline: 20 Jan.",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.projectRequest).toBe(
        "Need a 3-page portfolio website.\nDeadline: 20 Jan.",
      );
    }
  });

  it("rejects empty or whitespace-only requests", () => {
    expect(AnalyzeRequestSchema.safeParse({ projectRequest: "" }).success).toBe(
      false,
    );
    expect(
      AnalyzeRequestSchema.safeParse({ projectRequest: "   \n\t  " }).success,
    ).toBe(false);
  });

  it("accepts input at exact MAX_REQUEST_CHARS and rejects above it", () => {
    const atLimit = "a".repeat(MAX_REQUEST_CHARS);
    expect(
      AnalyzeRequestSchema.safeParse({ projectRequest: atLimit }).success,
    ).toBe(true);

    const overLimit = "a".repeat(MAX_REQUEST_CHARS + 1);
    expect(
      AnalyzeRequestSchema.safeParse({ projectRequest: overLimit }).success,
    ).toBe(false);
  });

  it("handles Unicode, emojis, and special characters safely", () => {
    const unicodeInput =
      "Café website — €2,500 budget, bilingual (日本語 & English) <tag> & \"quotes\".";
    const res = AnalyzeRequestSchema.safeParse({
      projectRequest: unicodeInput,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.projectRequest).toBe(unicodeInput);
    }
  });
});
