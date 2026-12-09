import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RequestWorkspace } from "@/components/editor/RequestWorkspace";

describe("RequestWorkspace component", () => {
  it("renders editor, character counter, privacy notice, and handles sample loading", async () => {
    const user = userEvent.setup();
    const onChangeInput = vi.fn();
    const onLoadSample = vi.fn();
    const onAnalyze = vi.fn();

    render(
      <RequestWorkspace
        inputText=""
        loadedSampleLabel={null}
        persistDraftOptIn={false}
        hasSavedDraft={false}
        isAnalyzing={false}
        errorState={null}
        onChangeInput={onChangeInput}
        onLoadSample={onLoadSample}
        onClearInput={vi.fn()}
        onTogglePersistDraft={vi.fn()}
        onDeleteSavedDraft={vi.fn()}
        onAnalyze={onAnalyze}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("BriefReady")).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 15,000 characters/)).toBeInTheDocument();
    expect(screen.getByText(/Privacy notice:/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /load example request/i }),
    );
    await user.click(screen.getByText("E-Commerce Storefront"));

    expect(onLoadSample).toHaveBeenCalledTimes(1);
    expect(onLoadSample.mock.calls[0]?.[0]).toBe("E-Commerce Storefront");
  });

  it("shows loading state with cancel action and error state with retry action", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onAnalyze = vi.fn();

    const { rerender } = render(
      <RequestWorkspace
        inputText="Build a website."
        loadedSampleLabel={null}
        persistDraftOptIn={false}
        hasSavedDraft={false}
        isAnalyzing={true}
        errorState={null}
        onChangeInput={vi.fn()}
        onLoadSample={vi.fn()}
        onClearInput={vi.fn()}
        onTogglePersistDraft={vi.fn()}
        onDeleteSavedDraft={vi.fn()}
        onAnalyze={onAnalyze}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      /Extracting requirements/i,
    );
    expect(
      screen.getByRole("button", { name: /analyzing/i }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /cancel analysis/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(
      <RequestWorkspace
        inputText="Build a website."
        loadedSampleLabel={null}
        persistDraftOptIn={false}
        hasSavedDraft={false}
        isAnalyzing={false}
        errorState={{
          code: "PROVIDER_ERROR",
          message: "Provider unavailable. Please retry.",
          retryable: true,
        }}
        onChangeInput={vi.fn()}
        onLoadSample={vi.fn()}
        onClearInput={vi.fn()}
        onTogglePersistDraft={vi.fn()}
        onDeleteSavedDraft={vi.fn()}
        onAnalyze={onAnalyze}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Provider unavailable. Please retry.",
    );
    await user.click(screen.getByRole("button", { name: /retry analysis/i }));
    expect(onAnalyze).toHaveBeenCalledTimes(1);
  });
});
