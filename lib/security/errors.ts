import type { AnalyzeApiErrorPayload } from "@/types/analysis";

export type AnalyzeErrorCode = AnalyzeApiErrorPayload["error"]["code"];

export class AnalyzeServiceError extends Error {
  readonly code: AnalyzeErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(params: {
    code: AnalyzeErrorCode;
    message: string;
    statusCode: number;
    retryable: boolean;
  }) {
    super(params.message);
    this.name = "AnalyzeServiceError";
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.retryable = params.retryable;
  }
}

export function toSafeErrorPayload(
  err: unknown,
  requestId: string,
): { statusCode: number; payload: AnalyzeApiErrorPayload } {
  if (err instanceof AnalyzeServiceError) {
    return {
      statusCode: err.statusCode,
      payload: {
        error: {
          code: err.code,
          message: err.message,
          retryable: err.retryable,
        },
        requestId,
      },
    };
  }

  return {
    statusCode: 500,
    payload: {
      error: {
        code: "INTERNAL_ERROR",
        message:
          "An unexpected server error occurred while analyzing the request. Please try again.",
        retryable: true,
      },
      requestId,
    },
  };
}
