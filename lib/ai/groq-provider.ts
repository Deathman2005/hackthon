import Groq, {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
  AuthenticationError,
  BadRequestError,
  RateLimitError,
} from "groq-sdk";
import type { ChatCompletionCreateParamsNonStreaming } from "groq-sdk/resources/chat/completions";
import { GROQ_EXTRACTION_JSON_SCHEMA } from "@/lib/validation/ai-schema";
import { AnalyzeServiceError } from "@/lib/security/errors";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_ANALYZE_TIMEOUT_MS = 25_000;

export interface LlmMessage {
  role: "system" | "user";
  content: string;
}

export interface LlmCompletionClient {
  completeJson(params: {
    messages: LlmMessage[];
    model: string;
    signal?: AbortSignal;
    timeoutMs: number;
  }): Promise<string>;
}

/**
 * Models on Groq known to support strict `json_schema` constrained decoding.
 * Other production models (e.g. llama-3.3-70b-versatile, llama-3.1-8b-instant)
 * use `json_object` mode paired with Zod validation and controlled repair.
 */
export function supportsStrictJsonSchema(model: string): boolean {
  const normalized = model.trim().toLowerCase();
  return (
    normalized.startsWith("openai/gpt-oss-") ||
    normalized.startsWith("meta-llama/llama-4-") ||
    normalized.startsWith("moonshotai/") ||
    normalized.startsWith("qwen/")
  );
}

export function getGroqConfig(): {
  apiKey: string;
  model: string;
  timeoutMs: number;
} {
  const apiKey = process.env.GROQ_API_KEY?.trim() ?? "";
  if (!apiKey) {
    throw new AnalyzeServiceError({
      code: "MISSING_API_CONFIG",
      message:
        "AI analysis is not configured on this server (missing GROQ_API_KEY). Add a valid server-side key to enable analysis.",
      statusCode: 503,
      retryable: false,
    });
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  const parsedTimeout = Number.parseInt(
    process.env.ANALYZE_TIMEOUT_MS ?? "",
    10,
  );
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 2000
      ? Math.min(parsedTimeout, 55_000)
      : DEFAULT_ANALYZE_TIMEOUT_MS;

  return { apiKey, model, timeoutMs };
}

function mapGroqError(err: unknown): AnalyzeServiceError {
  if (err instanceof AnalyzeServiceError) {
    return err;
  }

  if (err instanceof AuthenticationError) {
    return new AnalyzeServiceError({
      code: "INVALID_PROVIDER_CREDENTIALS",
      message:
        "The configured AI provider credentials were rejected. Check the server GROQ_API_KEY configuration.",
      statusCode: 502,
      retryable: false,
    });
  }

  if (err instanceof RateLimitError) {
    return new AnalyzeServiceError({
      code: "QUOTA_EXCEEDED",
      message:
        "The AI provider rate limit or quota was reached. Please wait a moment and try again.",
      statusCode: 429,
      retryable: true,
    });
  }

  if (
    err instanceof APIConnectionTimeoutError ||
    err instanceof APIUserAbortError
  ) {
    return new AnalyzeServiceError({
      code: "PROVIDER_TIMEOUT",
      message:
        "The analysis request timed out or was cancelled before the AI provider responded.",
      statusCode: 504,
      retryable: true,
    });
  }

  if (err instanceof APIConnectionError) {
    return new AnalyzeServiceError({
      code: "PROVIDER_ERROR",
      message:
        "Could not reach the AI provider due to a network error. Please try again.",
      statusCode: 502,
      retryable: true,
    });
  }

  if (err instanceof BadRequestError) {
    return new AnalyzeServiceError({
      code: "PROVIDER_ERROR",
      message:
        "The AI provider rejected the request configuration. Verify that GROQ_MODEL is a supported model.",
      statusCode: 502,
      retryable: false,
    });
  }

  if (err instanceof APIError) {
    const status = typeof err.status === "number" ? err.status : 502;
    return new AnalyzeServiceError({
      code: "PROVIDER_ERROR",
      message:
        "The AI provider returned an unexpected error. Please try again shortly.",
      statusCode: status >= 500 ? 502 : 400,
      retryable: status >= 500,
    });
  }

  if (err instanceof Error && err.name === "AbortError") {
    return new AnalyzeServiceError({
      code: "PROVIDER_TIMEOUT",
      message:
        "The analysis request was cancelled or exceeded the configured timeout.",
      statusCode: 504,
      retryable: true,
    });
  }

  return new AnalyzeServiceError({
    code: "PROVIDER_ERROR",
    message: "Failed to complete AI analysis. Please try again.",
    statusCode: 502,
    retryable: true,
  });
}

export class GroqCompletionProvider implements LlmCompletionClient {
  private readonly client: Groq;

  constructor(apiKey: string, timeoutMs: number) {
    this.client = new Groq({
      apiKey,
      timeout: timeoutMs,
      maxRetries: 1,
    });
  }

  async completeJson(params: {
    messages: LlmMessage[];
    model: string;
    signal?: AbortSignal;
    timeoutMs: number;
  }): Promise<string> {
    const useJsonSchema = supportsStrictJsonSchema(params.model);

    const buildBody = (
      mode: "json_schema" | "json_object",
    ): ChatCompletionCreateParamsNonStreaming => ({
      model: params.model,
      messages: params.messages,
      temperature: 0.1,
      max_completion_tokens: 4096,
      response_format:
        mode === "json_schema"
          ? {
              type: "json_schema",
              json_schema: {
                name: GROQ_EXTRACTION_JSON_SCHEMA.name,
                strict: GROQ_EXTRACTION_JSON_SCHEMA.strict,
                schema: GROQ_EXTRACTION_JSON_SCHEMA.schema as unknown as Record<
                  string,
                  unknown
                >,
              },
            }
          : { type: "json_object" },
    });

    try {
      const response = await this.client.chat.completions.create(
        buildBody(useJsonSchema ? "json_schema" : "json_object"),
        {
          signal: params.signal,
          timeout: params.timeoutMs,
        },
      );

      const content = response.choices[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AnalyzeServiceError({
          code: "INVALID_AI_RESPONSE",
          message: "The AI provider returned an empty response.",
          statusCode: 502,
          retryable: true,
        });
      }
      return content;
    } catch (err) {
      // Fallback once to json_object if a custom model rejects json_schema format
      if (
        useJsonSchema &&
        err instanceof BadRequestError &&
        /response_format|json_schema/i.test(err.message)
      ) {
        try {
          const fallbackResponse = await this.client.chat.completions.create(
            buildBody("json_object"),
            {
              signal: params.signal,
              timeout: params.timeoutMs,
            },
          );
          const fallbackContent = fallbackResponse.choices[0]?.message?.content;
          if (!fallbackContent || typeof fallbackContent !== "string") {
            throw new AnalyzeServiceError({
              code: "INVALID_AI_RESPONSE",
              message: "The AI provider returned an empty response.",
              statusCode: 502,
              retryable: true,
            });
          }
          return fallbackContent;
        } catch (fallbackErr) {
          throw mapGroqError(fallbackErr);
        }
      }

      throw mapGroqError(err);
    }
  }
}
