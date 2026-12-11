import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { analyzeProjectRequest } from "@/lib/ai/analyze-request";
import { AnalyzeServiceError, toSafeErrorPayload } from "@/lib/security/errors";
import {
  analyzeRateLimiter,
  extractClientIdentifier,
} from "@/lib/security/rate-limit";
import {
  AnalyzeRequestSchema,
  MAX_REQUEST_CHARS,
} from "@/lib/validation/input-schema";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_JSON_BODY_BYTES = MAX_REQUEST_CHARS * 4 + 4096;

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();

  // Rate limiting safeguard (process-local in serverless; see rate-limit.ts)
  const clientId = extractClientIdentifier(request.headers);
  const rateDecision = analyzeRateLimiter.check(clientId);

  if (!rateDecision.allowed) {
    const err = new AnalyzeServiceError({
      code: "RATE_LIMITED",
      message: `Too many analysis requests. Please wait ${rateDecision.retryAfterSeconds} seconds and try again.`,
      statusCode: 429,
      retryable: true,
    });
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: {
        "Retry-After": String(rateDecision.retryAfterSeconds),
        "X-RateLimit-Limit": String(rateDecision.limit),
        "X-RateLimit-Remaining": "0",
        "Cache-Control": "no-store",
      },
    });
  }

  // Enforce raw payload byte limit before parsing
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
      const err = new AnalyzeServiceError({
        code: "INPUT_TOO_LONG",
        message: `Request payload exceeds the maximum allowed size.`,
        statusCode: 413,
        retryable: false,
      });
      const { statusCode, payload } = toSafeErrorPayload(err, requestId);
      return NextResponse.json(payload, {
        status: statusCode,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    const err = new AnalyzeServiceError({
      code: "INVALID_JSON",
      message: "Unable to read the request body.",
      statusCode: 400,
      retryable: false,
    });
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_JSON_BODY_BYTES) {
    const err = new AnalyzeServiceError({
      code: "INPUT_TOO_LONG",
      message: `Request payload exceeds the maximum allowed size.`,
      statusCode: 413,
      retryable: false,
    });
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBodyText);
  } catch {
    const err = new AnalyzeServiceError({
      code: "INVALID_JSON",
      message: "Request body must be valid JSON.",
      statusCode: 400,
      retryable: false,
    });
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const inputValidation = AnalyzeRequestSchema.safeParse(parsedBody);
  if (!inputValidation.success) {
    const firstIssue = inputValidation.error.issues[0];
    const message =
      firstIssue?.message ?? "Invalid project request input.";
    const isTooLong = message.includes("exceed");
    const isEmpty = message.includes("paste a project request");

    const err = new AnalyzeServiceError({
      code: isTooLong
        ? "INPUT_TOO_LONG"
        : isEmpty
          ? "EMPTY_INPUT"
          : "INVALID_JSON",
      message,
      statusCode: isTooLong ? 413 : 400,
      retryable: false,
    });
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }

  // Link client disconnect signal with server-side timeout signal
  const timeoutController = new AbortController();
  const parsedTimeout = Number.parseInt(
    process.env.ANALYZE_TIMEOUT_MS ?? "",
    10,
  );
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 2000
      ? Math.min(parsedTimeout, 55_000)
      : 25_000;

  const timer = setTimeout(() => {
    timeoutController.abort();
  }, timeoutMs + 2000);

  const onRequestAbort = () => {
    timeoutController.abort();
  };
  request.signal.addEventListener("abort", onRequestAbort, { once: true });

  try {
    const analysis = await analyzeProjectRequest({
      projectRequest: inputValidation.data.projectRequest,
      requestId,
      signal: timeoutController.signal,
    });

    return NextResponse.json(analysis, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
        "X-RateLimit-Limit": String(rateDecision.limit),
        "X-RateLimit-Remaining": String(rateDecision.remaining),
      },
    });
  } catch (err) {
    const { statusCode, payload } = toSafeErrorPayload(err, requestId);
    return NextResponse.json(payload, {
      status: statusCode,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
      },
    });
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener("abort", onRequestAbort);
  }
}
