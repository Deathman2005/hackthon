"use client";

import * as React from "react";

export interface ClipboardFallbackState {
  label: string;
  text: string;
}

export function useClipboardCopy() {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [fallbackState, setFallbackState] =
    React.useState<ClipboardFallbackState | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copyText = React.useCallback(
    async (id: string, text: string, label: string): Promise<boolean> => {
      try {
        if (
          typeof navigator !== "undefined" &&
          navigator.clipboard &&
          typeof navigator.clipboard.writeText === "function"
        ) {
          await navigator.clipboard.writeText(text);
          setCopiedId(id);
          if (timerRef.current) {
            clearTimeout(timerRef.current);
          }
          timerRef.current = setTimeout(() => {
            setCopiedId((current) => (current === id ? null : current));
          }, 2200);
          return true;
        }
      } catch {
        // Fall through to accessible manual copy fallback
      }

      setFallbackState({ label, text });
      return false;
    },
    [],
  );

  const dismissFallback = React.useCallback(() => {
    setFallbackState(null);
  }, []);

  return {
    copiedId,
    copyText,
    fallbackState,
    dismissFallback,
  };
}
