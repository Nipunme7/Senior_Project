"use client";

import { useEffect, useRef, useState } from "react";
import {
  STUDIO_TUTORIAL_STEPS,
  readTutorialPreference,
  writeTutorialPreference,
  type StudioTutorialTarget,
} from "@/lib/owner/studio-tutorial";

type Phase = "choice" | "steps" | "off";

interface StudioTutorialProps {
  /** Parent set this true when the user presses Tutorial. */
  open?: boolean;
  onClose?: () => void;
  onTargetChange?: (target: StudioTutorialTarget | null) => void;
  hasGuide?: boolean;
}

/**
 * Studio walkthrough. First visit can choose; Tutorial always starts the steps.
 */
export function StudioTutorial({
  open = false,
  onClose,
  onTargetChange,
  hasGuide = true,
}: StudioTutorialProps) {
  const [phase, setPhase] = useState<Phase>(() =>
    typeof window !== "undefined" && readTutorialPreference() === "pending"
      ? "choice"
      : "off",
  );
  const [stepIndex, setStepIndex] = useState(0);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  const onTargetChangeRef = useRef(onTargetChange);
  useEffect(() => {
    onCloseRef.current = onClose;
    onTargetChangeRef.current = onTargetChange;
  });

  const steps = hasGuide
    ? STUDIO_TUTORIAL_STEPS
    : STUDIO_TUTORIAL_STEPS.filter((item) => item.id !== "guide");
  const step = steps[stepIndex] ?? null;
  const stepsLength = steps.length;

  useEffect(() => {
    if (open && !openRef.current) {
      setStepIndex(0);
      setPhase("steps");
    }
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    if (phase !== "steps" || !step) {
      onTargetChangeRef.current?.(null);
      return;
    }
    onTargetChangeRef.current?.(step.target ?? null);
  }, [phase, step]);

  useEffect(() => {
    if (phase === "off") {
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        finish("skipped");
        return;
      }
      if (phase !== "steps") return;
      if (event.key !== " " && event.key !== "Enter") return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.closest("input, textarea, select, [contenteditable='true']") ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      advance();
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // finish/advance are stable enough via refs + latest phase in this effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stepIndex, stepsLength]);

  function finish(pref: "done" | "skipped") {
    writeTutorialPreference(pref);
    onTargetChangeRef.current?.(null);
    setPhase("off");
    onCloseRef.current?.();
  }

  function advance() {
    if (stepIndex >= stepsLength - 1) {
      finish("done");
      return;
    }
    setStepIndex((value) => value + 1);
  }

  function back() {
    setStepIndex((value) => Math.max(0, value - 1));
  }

  if (phase === "off") return null;

  if (phase === "choice") {
    return (
      <div className="studio-tutorial-root" role="dialog" aria-modal="true">
        <div className="studio-tutorial-scrim" />
        <div className="studio-tutorial-card studio-tutorial-card-enter">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#0f766e]">
            Studio tutorial
          </p>
          <h2 className="owner-heading mt-2 text-2xl text-[#0f172a]">
            First time here?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            A short walkthrough covers preview, devices, editing, photos, and
            saving. You can open it anytime from Tutorial.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="owner-btn-primary flex-1"
              onClick={() => {
                setStepIndex(0);
                setPhase("steps");
              }}
            >
              Show me around
            </button>
            <button
              type="button"
              className="owner-btn-ghost flex-1"
              onClick={() => finish("skipped")}
            >
              I’ll explore
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#94a3b8]">
            Esc closes · Tutorial in the toolbar replays this
          </p>
        </div>
      </div>
    );
  }

  if (!step) return null;

  return (
    <div className="studio-tutorial-root" role="dialog" aria-modal="true">
      <button
        type="button"
        className="studio-tutorial-scrim"
        aria-label="Continue tutorial"
        onClick={advance}
      />
      <div
        key={stepIndex}
        className="studio-tutorial-card studio-tutorial-card-enter"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#0f766e]">
            Step {stepIndex + 1} of {stepsLength}
          </p>
          <button
            type="button"
            className="text-[11px] text-[#64748b] underline"
            onClick={() => finish("skipped")}
          >
            Close
          </button>
        </div>
        <h2 className="owner-heading mt-2 text-xl text-[#0f172a] sm:text-2xl">
          {step.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">{step.body}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="studio-tutorial-press text-xs font-medium text-[#0f766e]">
            {step.hint ?? "Press to continue"}
          </p>
          <div className="flex gap-2">
            {stepIndex > 0 ? (
              <button
                type="button"
                className="owner-btn-ghost !py-2 text-sm"
                onClick={back}
              >
                Back
              </button>
            ) : null}
            <button
              type="button"
              className="owner-btn-primary !py-2 text-sm"
              onClick={advance}
            >
              {stepIndex >= stepsLength - 1 ? "Got it" : "Continue"}
            </button>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {steps.map((item, index) => (
            <span
              key={item.id}
              className={`h-1 flex-1 rounded-full transition ${
                index <= stepIndex ? "bg-[#0f766e]" : "bg-[#e2e8f0]"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
