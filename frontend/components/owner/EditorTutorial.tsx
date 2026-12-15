"use client";

import { useEffect, useState } from "react";
import { EDITOR_TUTORIAL_STEPS } from "@/lib/owner/editor-tutorial";

interface EditorTutorialProps {
  open: boolean;
  onClose: () => void;
}

export function EditorTutorial({ open, onClose }: EditorTutorialProps) {
  if (!open) return null;
  return <EditorTutorialDialog onClose={onClose} />;
}

function EditorTutorialDialog({ onClose }: { onClose: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = EDITOR_TUTORIAL_STEPS;
  const step = steps[stepIndex];

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          (target.closest("input, textarea, select") || target.isContentEditable)
        ) {
          return;
        }
        event.preventDefault();
        if (stepIndex >= steps.length - 1) onClose();
        else setStepIndex((value) => value + 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, stepIndex, steps.length]);

  if (!step) return null;

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col justify-end bg-slate-900/40 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-help-title"
    >
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            {stepIndex + 1} / {steps.length}
          </p>
          <button
            type="button"
            className="text-xs text-slate-500 underline"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <h3
          id="editor-help-title"
          className="mt-2 text-base font-medium text-slate-900"
        >
          {step.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {step.body}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          {stepIndex > 0 ? (
            <button
              type="button"
              className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
              onClick={() => setStepIndex((value) => value - 1)}
            >
              Back
            </button>
          ) : null}
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white"
            onClick={() => {
              if (stepIndex >= steps.length - 1) onClose();
              else setStepIndex((value) => value + 1);
            }}
          >
            {stepIndex >= steps.length - 1 ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
