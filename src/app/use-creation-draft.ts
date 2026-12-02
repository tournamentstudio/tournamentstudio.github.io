import { useEffect, useRef, useState } from "react";
import {
  clearCreationDraft,
  readCreationDraft,
  writeCreationDraft,
  type CreationSetupDraft,
} from "./creation-draft";

export function useCreationDraft(
  setup: CreationSetupDraft,
  {
    protectedMode,
    secretEntered,
    busy,
    onDirtyChange,
  }: {
    protectedMode: boolean;
    secretEntered: boolean;
    busy: boolean;
    onDirtyChange?: (dirty: boolean) => void;
  },
) {
  const [recovery, setRecovery] = useState(readCreationDraft);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const fingerprint = JSON.stringify(setup);
  const baseline = useRef(fingerprint);
  const dirty =
    fingerprint !== baseline.current || secretEntered || protectedMode;
  const releasing = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const stored = useRef(
    recovery.kind === "available" || recovery.kind === "invalid",
  );
  const pending = recovery.kind === "available" || recovery.kind === "invalid";
  const current = useRef(setup);
  current.current = setup;
  const persistence = useRef({ enabled, protectedMode, busy, pending, dirty });
  persistence.current = { enabled, protectedMode, busy, pending, dirty };
  const flush = () => {
    const state = persistence.current;
    if (
      state.enabled &&
      !state.protectedMode &&
      !state.busy &&
      !state.pending &&
      state.dirty &&
      !releasing.current
    ) {
      writeCreationDraft(current.current);
      stored.current = true;
    }
  };

  useEffect(() => {
    onDirtyChange?.(dirty && !releasing.current);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (releasing.current) return;
      try {
        flush();
      } catch {
        setStatus("error");
      }
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      try {
        flush();
      } catch {
        /* The leaving confirmation still warns about unsubmitted setup. */
      }
    },
    [],
  );
  useEffect(() => {
    if (!enabled || protectedMode || busy || pending || !dirty) return;
    setStatus("saving");
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      try {
        writeCreationDraft(current.current);
        stored.current = true;
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }, 200);
    return () => window.clearTimeout(timer.current);
  }, [fingerprint, enabled, protectedMode, busy, pending, dirty]);

  function cancelPendingWrite() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }
  function removeStored() {
    cancelPendingWrite();
    try {
      if (stored.current) clearCreationDraft();
      stored.current = false;
      setRecovery({ kind: "empty" });
      setEnabled(false);
      setStatus("idle");
      return true;
    } catch {
      setEnabled(false);
      setStatus("error");
      return false;
    }
  }
  function enable(value: boolean) {
    if (!value) return removeStored();
    if (protectedMode || pending) return false;
    setEnabled(true);
    return true;
  }
  function restore() {
    if (recovery.kind !== "available") return;
    const restored = recovery.draft.setup;
    setRecovery({ kind: "empty" });
    setEnabled(true);
    setStatus("saved");
    return restored;
  }
  function prepareCreate() {
    cancelPendingWrite();
    if (enabled && !protectedMode && dirty) {
      try {
        writeCreationDraft(current.current);
        stored.current = true;
      } catch {
        setStatus("error");
      }
    }
  }
  function created() {
    releasing.current = true;
    onDirtyChange?.(false);
    try {
      if (stored.current) clearCreationDraft();
      stored.current = false;
    } catch {
      // A retained draft must not turn a confirmed tournament save into a failure.
    }
  }
  function createFailed() {
    releasing.current = false;
    onDirtyChange?.(dirty);
  }
  function leave() {
    cancelPendingWrite();
    try {
      if (enabled && !protectedMode && dirty) {
        writeCreationDraft(current.current);
        stored.current = true;
      }
      releasing.current = true;
      onDirtyChange?.(false);
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }
  return {
    dirty,
    enabled,
    status,
    recovery,
    pending,
    enable,
    restore,
    removeStored,
    prepareCreate,
    created,
    createFailed,
    leave,
  };
}
