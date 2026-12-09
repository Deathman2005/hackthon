"use client";

import * as React from "react";
import { Button } from "./button";

export function ClipboardFallbackDialog({
  label,
  text,
  onClose,
}: {
  label: string;
  text: string;
  onClose: () => void;
}) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    textareaRef.current?.focus();
    textareaRef.current?.select();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18212B]/40 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg rounded-lg border border-[#E3E7ED] bg-white p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="text-base font-semibold text-[#18212B]">
          Manual copy required — {label}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#525D6D]">
          Browser clipboard access was unavailable. The text below is selected
          for you — press Ctrl+C (or Cmd+C) to copy it.
        </p>
        <textarea
          ref={textareaRef}
          readOnly
          value={text}
          rows={9}
          aria-label={`Copyable text for ${label}`}
          className="mt-3 w-full rounded-md border border-[#D4DAE3] bg-[#F9FAFB] p-3 font-mono text-xs leading-relaxed text-[#18212B]"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => textareaRef.current?.select()}
          >
            Select all
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
