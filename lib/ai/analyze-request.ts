import {
  AnalysisResultSchema,
  RawAiExtractionSchema,
  type RawAiExtraction,
} from "@/lib/validation/ai-schema";
import { normalizeAnalysisResult } from "@/lib/requirements/normalize";
import { AnalyzeServiceError } from "@/lib/security/errors";
import type { AnalysisResult } from "@/types/analysis";
import {
  ANALYSIS_SYSTEM_PROMPT,
  buildRepairPrompt,
  buildUntrustedUserPrompt,
} from "./prompts";
import {
  DEFAULT_ANALYZE_TIMEOUT_MS,
  DEFAULT_GROQ_MODEL,
  getGroqConfig,
  GroqCompletionProvider,
  type LlmCompletionClient,
} from "./groq-provider";

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return trimmed;
}

function parseAndValidateRawExtraction(rawText: string): {
  ok: true;
  data: RawAiExtraction;
} | {
  ok: false;
  reason: string;
} {
  const jsonText = extractJsonText(rawText);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      reason: "Response was not valid JSON.",
    };
  }

  const result = RawAiExtractionSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path.join(".") || "root";
    const msg = firstIssue?.message || "Schema validation failed";
    return {
      ok: false,
      reason: `${path}: ${msg}`,
    };
  }

  return { ok: true, data: result.data };
}

export async function analyzeProjectRequest(params: {
  projectRequest: string;
  requestId: string;
  signal?: AbortSignal;
  provider?: LlmCompletionClient;
  model?: string;
  timeoutMs?: number;
}): Promise<AnalysisResult> {
  const startedAt = Date.now();

  let provider = params.provider;
  let model = params.model ?? DEFAULT_GROQ_MODEL;
  let timeoutMs = params.timeoutMs ?? DEFAULT_ANALYZE_TIMEOUT_MS;

  if (!provider) {
    const config = getGroqConfig();
    model = params.model ?? config.model;
    timeoutMs = params.timeoutMs ?? config.timeoutMs;
    provider = new GroqCompletionProvider(config.apiKey, timeoutMs);
  }

  const rawText = await provider.completeJson({
    model,
    timeoutMs,
    signal: params.signal,
    messages: [
      { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
      {
        role: "user",
        content: buildUntrustedUserPrompt(params.projectRequest),
      },
    ],
  });

  let repairAttempted = false;
  let validation = parseAndValidateRawExtraction(rawText);

  if (!validation.ok) {
    // At most one controlled repair attempt
    repairAttempted = true;
    const repairedText = await provider.completeJson({
      model,
      timeoutMs,
      signal: params.signal,
      messages: [
        { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
        {
          role: "user",
          content: buildRepairPrompt({
            projectRequest: params.projectRequest,
            previousOutput: rawText,
            validationIssue: validation.reason,
          }),
        },
      ],
    });

    validation = parseAndValidateRawExtraction(repairedText);
    if (!validation.ok) {
      throw new AnalyzeServiceError({
        code: "INVALID_AI_RESPONSE",
        message:
          "The AI response did not conform to the required evidence-backed structure after one repair attempt. Please try again.",
        statusCode: 502,
        retryable: true,
      });
    }
  }

  const normalized = normalizeAnalysisResult({
    raw: validation.data,
    originalRequest: params.projectRequest,
    requestId: params.requestId,
    model,
    latencyMs: Math.max(0, Date.now() - startedAt),
    repairAttempted,
  });

  const finalCheck = AnalysisResultSchema.safeParse(normalized);
  if (!finalCheck.success) {
    throw new AnalyzeServiceError({
      code: "INVALID_AI_RESPONSE",
      message: "Normalized analysis output failed structural verification.",
      statusCode: 500,
      retryable: true,
    });
  }

  return finalCheck.data;
}
