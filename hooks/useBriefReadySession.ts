"use client";

import * as React from "react";
import {
  BRIEF_SECTION_KEYS,
  type AnalysisResult,
  type AnalyzeApiErrorPayload,
  type BriefSectionKey,
  type BriefSections,
  type ChecklistStateItem,
  type EditableQuestionItem,
} from "@/types/analysis";
import {
  MAX_REQUEST_CHARS,
  normalizeLineEndings,
} from "@/lib/validation/input-schema";

const OPTIN_DRAFT_KEY = "briefready.optin.draft.v1";
const OPTIN_PREF_KEY = "briefready.optin.enabled.v1";
const DRAFT_STORE_EVENT = "briefready:draft-store";

function subscribeDraftStore(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(DRAFT_STORE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DRAFT_STORE_EVENT, onChange);
  };
}

function getOptInSnapshot(): boolean {
  try {
    return window.localStorage.getItem(OPTIN_PREF_KEY) === "true";
  } catch {
    return false;
  }
}

function getSavedDraftSnapshot(): string {
  try {
    return window.localStorage.getItem(OPTIN_DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function notifyDraftStore(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DRAFT_STORE_EVENT));
  }
}

export interface ActiveHighlight {
  requirementId?: string;
  deliverableId?: string;
  startOffset: number;
  endOffset: number;
  quotation: string;
}

export interface AnalysisErrorState {
  code: string;
  message: string;
  retryable: boolean;
}

export function useBriefReadySession() {
  const persistDraftOptIn = React.useSyncExternalStore(
    subscribeDraftStore,
    getOptInSnapshot,
    () => false,
  );
  const savedDraftText = React.useSyncExternalStore(
    subscribeDraftStore,
    getSavedDraftSnapshot,
    () => "",
  );

  const [draftInput, setDraftInput] = React.useState<string | null>(null);
  const inputText =
    draftInput !== null
      ? draftInput
      : persistDraftOptIn
        ? savedDraftText
        : "";
  const hasSavedDraft = persistDraftOptIn && savedDraftText.length > 0;

  const [loadedSampleLabel, setLoadedSampleLabel] = React.useState<
    string | null
  >(null);

  const [isAnalyzing, setIsAnalyzing] = React.useState<boolean>(false);
  const [errorState, setErrorState] = React.useState<AnalysisErrorState | null>(
    null,
  );
  const [analysis, setAnalysis] = React.useState<AnalysisResult | null>(null);

  // Editable state decoupled from immutable originalRequest
  const [editedBrief, setEditedBrief] = React.useState<BriefSections | null>(
    null,
  );
  const [checklistItems, setChecklistItems] = React.useState<
    ChecklistStateItem[]
  >([]);
  const [questions, setQuestions] = React.useState<EditableQuestionItem[]>([]);
  const [activeHighlight, setActiveHighlight] =
    React.useState<ActiveHighlight | null>(null);

  const abortControllerRef = React.useRef<AbortController | null>(null);
  const attemptSeqRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (!persistDraftOptIn) {
      return;
    }
    try {
      window.localStorage.setItem(OPTIN_DRAFT_KEY, inputText);
      notifyDraftStore();
    } catch {
      // Ignore quota/storage errors
    }
  }, [inputText, persistDraftOptIn]);

  const togglePersistDraft = React.useCallback(
    (enabled: boolean) => {
      try {
        if (enabled) {
          window.localStorage.setItem(OPTIN_PREF_KEY, "true");
          window.localStorage.setItem(OPTIN_DRAFT_KEY, inputText);
        } else {
          window.localStorage.removeItem(OPTIN_PREF_KEY);
          window.localStorage.removeItem(OPTIN_DRAFT_KEY);
        }
        notifyDraftStore();
      } catch {
        // Ignore storage errors
      }
    },
    [inputText],
  );

  const deleteSavedDraft = React.useCallback(() => {
    try {
      window.localStorage.removeItem(OPTIN_DRAFT_KEY);
      window.localStorage.removeItem(OPTIN_PREF_KEY);
      notifyDraftStore();
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateInputText = React.useCallback((value: string) => {
    setDraftInput(value);
    setErrorState(null);
  }, []);

  const loadSampleRequest = React.useCallback((label: string, text: string) => {
    setDraftInput(text);
    setLoadedSampleLabel(label);
    setErrorState(null);
  }, []);

  const clearInput = React.useCallback(() => {
    setDraftInput("");
    setLoadedSampleLabel(null);
    setErrorState(null);
  }, []);

  const initializeWorkspaceFromResult = React.useCallback(
    (result: AnalysisResult) => {
      setAnalysis(result);
      setEditedBrief({ ...result.briefSections });
      setChecklistItems(
        result.confirmedDeliverables.map((d) => ({
          ...d,
          completed: false,
        })),
      );
      setQuestions(
        result.clarificationQuestions.map((q) => ({
          ...q,
          isEdited: false,
        })),
      );
      setActiveHighlight(null);
    },
    [],
  );

  const cancelAnalysis = React.useCallback(() => {
    attemptSeqRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsAnalyzing(false);
  }, []);

  const runAnalysis = React.useCallback(async () => {
    if (isAnalyzing) {
      return;
    }

    const normalized = normalizeLineEndings(inputText);
    if (normalized.trim().length === 0) {
      setErrorState({
        code: "EMPTY_INPUT",
        message: "Please paste a project request before running analysis.",
        retryable: false,
      });
      return;
    }

    if (normalized.length > MAX_REQUEST_CHARS) {
      setErrorState({
        code: "INPUT_TOO_LONG",
        message: `Project request must not exceed ${MAX_REQUEST_CHARS.toLocaleString("en-US")} characters.`,
        retryable: false,
      });
      return;
    }

    const currentAttempt = ++attemptSeqRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    setErrorState(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ projectRequest: normalized }),
        signal: controller.signal,
      });

      if (attemptSeqRef.current !== currentAttempt) {
        return;
      }

      if (!response.ok) {
        let errorPayload: AnalyzeApiErrorPayload | null = null;
        try {
          errorPayload = (await response.json()) as AnalyzeApiErrorPayload;
        } catch {
          // Non-JSON error response
        }

        setErrorState({
          code: errorPayload?.error?.code ?? "PROVIDER_ERROR",
          message:
            errorPayload?.error?.message ??
            `Analysis failed with status ${response.status}. Please try again.`,
          retryable: errorPayload?.error?.retryable ?? true,
        });
        return;
      }

      const data = (await response.json()) as AnalysisResult;
      if (attemptSeqRef.current !== currentAttempt) {
        return;
      }

      initializeWorkspaceFromResult(data);
    } catch (err) {
      if (attemptSeqRef.current !== currentAttempt) {
        return;
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorState({
        code: "NETWORK_ERROR",
        message:
          "Network error while contacting the analysis service. Check your connection and try again.",
        retryable: true,
      });
    } finally {
      if (attemptSeqRef.current === currentAttempt) {
        abortControllerRef.current = null;
        setIsAnalyzing(false);
      }
    }
  }, [initializeWorkspaceFromResult, inputText, isAnalyzing]);

  const editedSectionKeys = React.useMemo(() => {
    const edited = new Set<BriefSectionKey>();
    if (!analysis || !editedBrief) {
      return edited;
    }
    for (const key of BRIEF_SECTION_KEYS) {
      if (editedBrief[key] !== analysis.briefSections[key]) {
        edited.add(key);
      }
    }
    return edited;
  }, [analysis, editedBrief]);

  const updateBriefSection = React.useCallback(
    (key: BriefSectionKey, value: string) => {
      setEditedBrief((prev) => (prev ? { ...prev, [key]: value } : prev));
    },
    [],
  );

  const resetBriefSection = React.useCallback(
    (key: BriefSectionKey) => {
      if (!analysis) {
        return;
      }
      setEditedBrief((prev) =>
        prev ? { ...prev, [key]: analysis.briefSections[key] } : prev,
      );
    },
    [analysis],
  );

  const resetAllBriefEdits = React.useCallback(() => {
    if (!analysis) {
      return;
    }
    setEditedBrief({ ...analysis.briefSections });
  }, [analysis]);

  const toggleChecklistItem = React.useCallback((id: string) => {
    setChecklistItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    );
  }, []);

  const updateChecklistItem = React.useCallback(
    (id: string, patch: { title?: string; description?: string }) => {
      setChecklistItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                title: patch.title ?? item.title,
                description: patch.description ?? item.description,
                isEdited: true,
              }
            : item,
        ),
      );
    },
    [],
  );

  const addChecklistItem = React.useCallback(
    (title: string, description: string) => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) {
        return;
      }
      const newItem: ChecklistStateItem = {
        id: `custom-deliv-${Date.now()}`,
        title: trimmedTitle,
        description: description.trim(),
        sourceQuotation: "User-added deliverable item",
        sourceStartOffset: null,
        sourceEndOffset: null,
        requirementId: "user-added",
        completed: false,
        isCustom: true,
        isEdited: true,
      };
      setChecklistItems((prev) => [...prev, newItem]);
    },
    [],
  );

  const removeChecklistItem = React.useCallback((id: string) => {
    setChecklistItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuestionText = React.useCallback((id: string, text: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id ? { ...q, questionText: text, isEdited: true } : q,
      ),
    );
  }, []);

  const startNewReview = React.useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    attemptSeqRef.current += 1;
    setIsAnalyzing(false);
    setAnalysis(null);
    setEditedBrief(null);
    setChecklistItems([]);
    setQuestions([]);
    setActiveHighlight(null);
    setErrorState(null);
    setDraftInput("");
    setLoadedSampleLabel(null);
  }, []);

  const hasUnsavedUserEdits = React.useMemo(() => {
    const briefEdited = editedSectionKeys.size > 0;
    const questionsEdited = questions.some((q) => q.isEdited);
    const checklistEdited = checklistItems.some(
      (item) => item.isEdited || item.completed,
    );
    return briefEdited || questionsEdited || checklistEdited;
  }, [checklistItems, editedSectionKeys.size, questions]);

  return {
    inputText,
    loadedSampleLabel,
    persistDraftOptIn,
    hasSavedDraft,
    isAnalyzing,
    errorState,
    analysis,
    editedBrief,
    editedSectionKeys,
    checklistItems,
    questions,
    activeHighlight,
    hasUnsavedUserEdits,
    updateInputText,
    loadSampleRequest,
    clearInput,
    togglePersistDraft,
    deleteSavedDraft,
    runAnalysis,
    cancelAnalysis,
    updateBriefSection,
    resetBriefSection,
    resetAllBriefEdits,
    toggleChecklistItem,
    updateChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    updateQuestionText,
    setActiveHighlight,
    startNewReview,
  };
}
