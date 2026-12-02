import { useEffect, useRef, useState } from "react";
import type { Match, Tournament } from "../domain/types";
import {
  createMatchDraftStore,
  matchDraftSource,
  recoverMatchDraft,
  sameMatchDraft,
  type MatchDraft,
  type MatchDraftStore,
  type MatchDraftValues,
} from "./match-drafts";

export function useMatchDraftStore(onDirtyChange?: (dirty: boolean) => void) {
  const [store] = useState(createMatchDraftStore);
  const callback = useRef(onDirtyChange);
  useEffect(() => {
    callback.current = onDirtyChange;
    onDirtyChange?.(store.size() > 0);
  }, [onDirtyChange, store]);
  useEffect(() => {
    const unsubscribe = store.subscribe(() =>
      callback.current?.(store.size() > 0),
    );
    const leaving = (event: BeforeUnloadEvent) => {
      if (!store.size()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", leaving);
    return () => {
      unsubscribe();
      window.removeEventListener("beforeunload", leaving);
      store.clear();
      callback.current?.(false);
    };
  }, [store]);
  return store;
}

export function useMatchEditorDraft<T extends MatchDraftValues>(
  doc: Tournament,
  match: Match,
  baseline: T,
  store?: MatchDraftStore,
  stale = false,
) {
  const source = matchDraftSource(doc, match);
  const [initial] = useState(() => {
    const saved = store?.get(match.id);
    return recoverMatchDraft(saved, source, baseline);
  });
  const [values, setValues] = useState(initial.values);
  const [conflict, setConflict] = useState(initial.conflict);
  const [restored, setRestored] = useState(initial.restored);
  const settled = useRef(false);
  const dirty = Boolean(conflict) || !sameMatchDraft(values, baseline);
  const record: MatchDraft = {
    source,
    revision: doc.revision,
    names: match.slots.map(
      (slot) =>
        doc.participants.find((entrant) => entrant.id === slot.participantId)
          ?.name ?? "",
    ),
    entrantIds: match.slots.map((slot) => slot.participantId ?? ""),
    metricDefinitions: doc.rules.metricDefinitions ?? [],
    values,
  };
  useEffect(() => {
    if (!store || settled.current || conflict || stale) return;
    if (dirty) store.set(match.id, record);
    else store.delete(match.id);
  });
  useEffect(() => {
    if (store || !dirty) return;
    const leaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", leaving);
    return () => window.removeEventListener("beforeunload", leaving);
  }, [store, dirty]);
  return {
    values,
    update: (patch: Partial<T>) =>
      setValues((current) => ({ ...current, ...patch })),
    dirty,
    conflict,
    restored,
    keep: () => {
      if (store && dirty && !conflict && !stale) store.set(match.id, record);
    },
    discard: () => {
      store?.delete(match.id);
      setValues(structuredClone(baseline));
      setConflict(undefined);
      setRestored(false);
    },
    finish: () => {
      settled.current = true;
      store?.delete(match.id);
    },
  };
}
