"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Eraser,
  FileText,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples/sample-requests";
import { MAX_REQUEST_CHARS } from "@/lib/validation/input-schema";
import type { AnalysisErrorState } from "@/hooks/useBriefReadySession";
import { Button } from "@/components/ui/button";
import { BrandHeader } from "./BrandHeader";

export interface RequestWorkspaceProps {
  inputText: string;
  loadedSampleLabel: string | null;
  persistDraftOptIn: boolean;
  hasSavedDraft: boolean;
  isAnalyzing: boolean;
  errorState: AnalysisErrorState | null;
  onChangeInput: (value: string) => void;
  onLoadSample: (label: string, text: string) => void;
  onClearInput: () => void;
  onTogglePersistDraft: (enabled: boolean) => void;
  onDeleteSavedDraft: () => void;
  onAnalyze: () => void;
  onCancel: () => void;
}

export function RequestWorkspace({
  inputText,
  loadedSampleLabel,
  persistDraftOptIn,
  hasSavedDraft,
  isAnalyzing,
  errorState,
  onChangeInput,
  onLoadSample,
  onClearInput,
  onTogglePersistDraft,
  onDeleteSavedDraft,
  onAnalyze,
  onCancel,
}: RequestWorkspaceProps) {
  const [samplesOpen, setSamplesOpen] = React.useState(false);
  const textareaId = React.useId();
  const charCountId = React.useId();
  const privacyId = React.useId();

  const charCount = inputText.length;
  const isOverLimit = charCount > MAX_REQUEST_CHARS;
  const isEmpty = inputText.trim().length === 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (!isAnalyzing) {
        onAnalyze();
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <BrandHeader />

      <main
        id="main-content"
        className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10"
      >
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#18212B] sm:text-[26px]">
            Turn a client request into an evidence-backed project brief
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#525D6D]">
            Paste an email, chat message, or discovery note. BriefReady
            separates confirmed commitments from unclear wording and missing
            decisions without inventing scope.
          </p>
        </div>

        <section
          aria-label="Project request input"
          className="rounded-lg border border-[#E3E7ED] bg-white"
        >
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E7ED] px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <label
                htmlFor={textareaId}
                className="text-sm font-medium text-[#18212B]"
              >
                Client project request
              </label>
              {loadedSampleLabel ? (
                <span className="rounded border border-[#DCE1E8] bg-[#F7F8FA] px-2 py-0.5 text-xs text-[#525D6D]">
                  Sample: {loadedSampleLabel}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSamplesOpen((open) => !open)}
                aria-expanded={samplesOpen}
                aria-controls="sample-requests-drawer"
                disabled={isAnalyzing}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Load example request
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearInput}
                disabled={isAnalyzing || inputText.length === 0}
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear input
              </Button>
            </div>
          </div>

          {/* Sample requests drawer */}
          {samplesOpen ? (
            <div
              id="sample-requests-drawer"
              className="border-b border-[#E3E7ED] bg-[#F9FAFB] px-4 py-3.5 sm:px-5"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-xs text-[#525D6D]">
                  Synthetic sample requests for evaluation (not real customer
                  data). Select one to populate the editor:
                </p>
                <button
                  type="button"
                  onClick={() => setSamplesOpen(false)}
                  className="text-xs font-medium text-[#525D6D] hover:text-[#18212B] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      onLoadSample(sample.label, sample.text);
                      setSamplesOpen(false);
                    }}
                    className="flex flex-col items-start rounded-md border border-[#E3E7ED] bg-white p-3 text-left transition-colors hover:border-[#245C50] hover:bg-[#FAFDFC] cursor-pointer"
                  >
                    <span className="text-[11px] font-medium uppercase tracking-wide text-[#245C50]">
                      {sample.category}
                    </span>
                    <span className="mt-0.5 text-sm font-medium text-[#18212B]">
                      {sample.label}
                    </span>
                    <span className="mt-1 text-xs leading-snug text-[#667085]">
                      {sample.summary}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Editor area */}
          <div className="p-4 sm:p-5">
            <textarea
              id={textareaId}
              value={inputText}
              onChange={(e) => onChangeInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isAnalyzing}
              rows={11}
              aria-describedby={`${charCountId} ${privacyId}`}
              aria-invalid={
                isOverLimit || errorState?.code === "EMPTY_INPUT"
                  ? true
                  : undefined
              }
              placeholder="Paste the client's message, email, or project inquiry here..."
              className="w-full resize-y rounded-md border border-[#D4DAE3] bg-white p-3.5 text-sm leading-relaxed text-[#18212B] placeholder:text-[#8A94A6] focus:border-[#245C50] focus:outline-none disabled:bg-[#F7F8FA] disabled:text-[#667085]"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                id={charCountId}
                className={
                  isOverLimit
                    ? "font-medium text-[#992B2B]"
                    : "text-[#667085]"
                }
              >
                {charCount.toLocaleString("en-US")} /{" "}
                {MAX_REQUEST_CHARS.toLocaleString("en-US")} characters
              </span>

              <span className="text-[#667085]">
                Tip: Press Ctrl+Enter (or Cmd+Enter) to analyze
              </span>
            </div>

            {/* Validation / API Error Banner */}
            {errorState ? (
              <div
                role="alert"
                className="mt-4 flex flex-col gap-3 rounded-md border border-[#EABDBD] bg-[#FDF0F0] p-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#992B2B]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#7A2020]">
                      Unable to complete analysis
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#8C2B2B]">
                      {errorState.message}
                    </p>
                  </div>
                </div>
                {errorState.retryable ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onAnalyze}
                    disabled={isAnalyzing || isEmpty || isOverLimit}
                    className="shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry analysis
                  </Button>
                ) : null}
              </div>
            ) : null}

            {/* Loading status announcement */}
            {isAnalyzing ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#B7D5CC] bg-[#ECF4F1] px-3.5 py-3"
              >
                <div className="flex items-center gap-2.5 text-sm text-[#1B473E]">
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                  <span>
                    Extracting requirements and verifying source quotations...
                  </span>
                </div>
                <Button variant="secondary" size="sm" onClick={onCancel}>
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel analysis
                </Button>
              </div>
            ) : null}

            {/* Action bar + Privacy notice */}
            <div className="mt-5 flex flex-col gap-4 border-t border-[#E3E7ED] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs leading-relaxed text-[#525D6D]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#245C50]"
                  aria-hidden="true"
                />
                <p id={privacyId}>
                  <strong className="font-medium text-[#18212B]">
                    Privacy notice:
                  </strong>{" "}
                  Your text stays in browser memory by default and is not
                  stored on our server. Selecting Analyze request sends the text
                  to our API and Groq (external AI provider) to extract and
                  verify requirements.
                </p>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2">
                <Button
                  variant="primary"
                  onClick={onAnalyze}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Analyze request
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Opt-in local draft persistence */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F3F6] pt-3 text-xs text-[#667085]">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={persistDraftOptIn}
                  onChange={(e) => onTogglePersistDraft(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#CDD4DF] accent-[#245C50]"
                />
                <span>
                  Save draft locally in this browser (optional, off by default)
                </span>
              </label>

              {persistDraftOptIn || hasSavedDraft ? (
                <button
                  type="button"
                  onClick={onDeleteSavedDraft}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#992B2B] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Delete saved draft
                </button>
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
