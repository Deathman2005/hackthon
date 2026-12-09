import { z } from "zod";

export const MAX_REQUEST_CHARS = 15000;
export const MIN_REQUEST_CHARS = 1;

export function normalizeLineEndings(input: string): string {
  return input.replace(/\r\n?/g, "\n");
}

export const AnalyzeRequestSchema = z.object({
  projectRequest: z
    .string({
      error: "Project request must be a text string.",
    })
    .transform(normalizeLineEndings)
    .refine((val) => val.trim().length >= MIN_REQUEST_CHARS, {
      message: "Please paste a project request before running analysis.",
    })
    .refine((val) => val.length <= MAX_REQUEST_CHARS, {
      message: `Project request must not exceed ${MAX_REQUEST_CHARS.toLocaleString("en-US")} characters.`,
    }),
});

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;
