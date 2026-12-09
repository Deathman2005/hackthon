"use client";

import { useBriefReadySession } from "@/hooks/useBriefReadySession";
import { RequestWorkspace } from "@/components/editor/RequestWorkspace";
import { AnalysisWorkspace } from "@/components/review/AnalysisWorkspace";

export default function HomePage() {
  const session = useBriefReadySession();

  if (session.analysis && session.editedBrief) {
    return (
      <AnalysisWorkspace
        analysis={session.analysis}
        editedBrief={session.editedBrief}
        editedSectionKeys={session.editedSectionKeys}
        checklistItems={session.checklistItems}
        questions={session.questions}
        activeHighlight={session.activeHighlight}
        hasUnsavedUserEdits={session.hasUnsavedUserEdits}
        onSelectHighlight={session.setActiveHighlight}
        onUpdateBriefSection={session.updateBriefSection}
        onResetBriefSection={session.resetBriefSection}
        onResetAllBriefEdits={session.resetAllBriefEdits}
        onToggleChecklistItem={session.toggleChecklistItem}
        onUpdateChecklistItem={session.updateChecklistItem}
        onAddChecklistItem={session.addChecklistItem}
        onRemoveChecklistItem={session.removeChecklistItem}
        onUpdateQuestionText={session.updateQuestionText}
        onStartNewReview={session.startNewReview}
      />
    );
  }

  return (
    <RequestWorkspace
      inputText={session.inputText}
      loadedSampleLabel={session.loadedSampleLabel}
      persistDraftOptIn={session.persistDraftOptIn}
      hasSavedDraft={session.hasSavedDraft}
      isAnalyzing={session.isAnalyzing}
      errorState={session.errorState}
      onChangeInput={session.updateInputText}
      onLoadSample={session.loadSampleRequest}
      onClearInput={session.clearInput}
      onTogglePersistDraft={session.togglePersistDraft}
      onDeleteSavedDraft={session.deleteSavedDraft}
      onAnalyze={() => void session.runAnalysis()}
      onCancel={session.cancelAnalysis}
    />
  );
}
