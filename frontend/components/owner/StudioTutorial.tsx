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
  /** Force the choice screen (e.g. Replay tutorial). */
  forceOpen?: boolean;
  onForceOpenConsumed?: () => void;
  /** Called when a step highlights a chrome target. */
  onTargetChange?: (target: StudioTutorialTarget | null) => void;
  /** True when a Guide plan exists so that step still makes sense. */
  hasGuide?: boolean;
}

/**
 * Game-style studio onboarding: choose New user → press-to-continue beats
 * with a pulsing spotlight on toolbar targets.
 */
export function StudioTutorial({
  forceOpen = false,
  onForceOpenConsumed,
  onTargetChange,
  hasGuide = true,
}: StudioTutorialProps) {
  const [phase, setPhase] = useState<Phase>("off");
  const [stepIndex, setStepIndex] = useState(0);
  const [entered, setEntered] = useState(false);

  const onForceOpenConsumedRef = useRef(onForceOpenConsumed);
  const onTargetChangeRef = useRef(onTargetChange);
  onForceOpenConsumedRef.current = onForceOpenConsumed;
  onTargetChangeRef.current = onTargetChange;

  const steps = hasGuide
    ? STUDIO_TUTORIAL_STEPS
    : STUDIO_TUTORIAL_STEPS.filter((item) => item.id !== "guide");
  const step = steps[stepIndex] ?? null;
  const stepsLength = steps.length;

  useEffect(() => {
    if (forceOpen) {
      setPhase("choice");
      setStepIndex(0);
      setEntered(false);
      onForceOpenConsumedRef.current?.();
      return;
    }
    if (readTutorialPreference() === "pending") {
      setPhase("choice");
    }
  }, [forceOpen]);

  useEffect(() => {
    if (phase !== "steps" || !step) {
      onTargetChangeRef.current?.(null);
      return;
    }
    onTargetChangeRef.current?.(step.target ?? null);
    setEntered(false);
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(frame);
  }, [phase, step]);

  useEffect(() => {
    if (phase === "off") {
      return;
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        writeTutorialPreference("skipped");
        onTargetChangeRef.current?.(null);
        setPhase("off");
        return;
      }
      if (phase !== "steps") return;
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      setStepIndex((current) => {
        if (current >= stepsLength - 1) {
          writeTutorialPreference("done");
          onTargetChangeRef.current?.(null);
          setPhase("off");
          return current;
        }
        return current + 1;
      });
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, stepsLength]);

  function finish(pref: "done" | "skipped") {
    writeTutorialPreference(pref);
    onTargetChangeRef.current?.(null);
    setPhase("off");
  }

  function advance() {
    if (stepIndex >= stepsLength - 1) {
      finish("done");
      return;
    }
    setStepIndex((value) => value + 1);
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
            A short press-to-continue walkthrough — like a game tutorial — shows
            where to start. Or skip and explore on your own.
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
              I’m new — show me
            </button>
            <button
              type="button"
              className="owner-btn-ghost flex-1"
              onClick={() => finish("skipped")}
            >
              I’ve done this
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#94a3b8]">
            Esc skips · you can replay anytime from Tutorial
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
        className={`studio-tutorial-card ${entered ? "studio-tutorial-card-enter" : ""}`}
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
            Skip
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
          <button
            type="button"
            className="owner-btn-primary !py-2 text-sm"
            onClick={advance}
          >
            {stepIndex >= stepsLength - 1 ? "Start building" : "Continue"}
          </button>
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
