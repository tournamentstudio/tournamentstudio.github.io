export const workspaceSections = [
  "overview",
  "participants",
  "structure",
  "matches",
  "bracket",
  "standings",
  "schedule",
  "statistics",
  "rules",
  "theme",
  "presentation",
  "share",
  "exports",
  "registration",
  "history",
  "settings",
] as const;
export type WorkspaceSection = (typeof workspaceSections)[number];
export type WorkspacePreferences = {
  tab: WorkspaceSection;
  filter: "ready" | "completed" | "all";
  search: string;
  stageId: string;
  matchStageId: string;
  resourceId: string;
  referee: string;
  date: string;
  fromTime: string;
  toTime: string;
  order: "round" | "schedule";
};
export const defaultWorkspacePreferences: WorkspacePreferences = {
  tab: "overview",
  filter: "ready",
  search: "",
  stageId: "",
  matchStageId: "",
  resourceId: "",
  referee: "",
  date: "",
  fromTime: "",
  toTime: "",
  order: "round",
};
const key = "tournastudio-workspace-views-v1";
type ViewStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type SavedViews = {
  version: 1;
  entries: { id: string; value: WorkspacePreferences }[];
};
function validate(value: unknown): WorkspacePreferences | undefined {
  if (!value || typeof value !== "object") return;
  const input = value as Record<string, unknown>;
  const text = (name: string, max: number) =>
    typeof input[name] === "string" && input[name].length <= max;
  if (
    !workspaceSections.includes(input.tab as WorkspaceSection) ||
    !["ready", "completed", "all"].includes(String(input.filter)) ||
    !["round", "schedule"].includes(String(input.order)) ||
    !["search", "referee"].every((name) => text(name, 240)) ||
    !["stageId", "matchStageId", "resourceId"].every((name) =>
      text(name, 160),
    ) ||
    !text("date", 10) ||
    !/^(?:\d{4}-\d{2}-\d{2})?$/.test(String(input.date)) ||
    !["fromTime", "toTime"].every(
      (name) =>
        text(name, 5) &&
        /^(?:(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(String(input[name])),
    )
  )
    return;
  return Object.fromEntries(
    Object.keys(defaultWorkspacePreferences).map((name) => [name, input[name]]),
  ) as WorkspacePreferences;
}
function read(storage: ViewStorage): SavedViews {
  const raw = storage.getItem(key);
  if (!raw || raw.length > 100000) return { version: 1, entries: [] };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { version: 1, entries: [] };
  }
  if (
    data?.version !== 1 ||
    !Array.isArray(data.entries) ||
    data.entries.length > 50
  )
    return { version: 1, entries: [] };
  return {
    version: 1,
    entries: data.entries.flatMap(
      (entry: { id?: unknown; value?: unknown }) => {
        const value = validate(entry?.value);
        return typeof entry?.id === "string" && entry.id.length <= 160 && value
          ? [{ id: entry.id, value }]
          : [];
      },
    ),
  };
}
export function loadWorkspacePreferences(
  id: string,
  protectedMode: boolean,
  storage?: ViewStorage,
): WorkspacePreferences {
  if (protectedMode) return { ...defaultWorkspacePreferences };
  try {
    return (
      read(storage ?? globalThis.localStorage).entries.find(
        (entry) => entry.id === id,
      )?.value ?? { ...defaultWorkspacePreferences }
    );
  } catch {
    return { ...defaultWorkspacePreferences };
  }
}
export function saveWorkspacePreferences(
  id: string,
  value: WorkspacePreferences,
  protectedMode: boolean,
  storage?: ViewStorage,
): void {
  try {
    const target = storage ?? globalThis.localStorage;
    const data = read(target);
    data.entries = data.entries.filter((entry) => entry.id !== id);
    const safe = validate(value);
    if (!protectedMode && safe && id.length <= 160)
      data.entries.unshift({ id, value: safe });
    data.entries = data.entries.slice(0, 50);
    if (data.entries.length) target.setItem(key, JSON.stringify(data));
    else target.removeItem(key);
  } catch {
    /* View preferences are optional when browser storage is unavailable. */
  }
}
