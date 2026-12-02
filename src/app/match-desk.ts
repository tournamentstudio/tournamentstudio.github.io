import type { Locale, Match, Tournament } from "../domain/types";
import { orderFixtures } from "./match-order";
import type { WorkspacePreferences } from "./workspace-preferences";

type Booking = { scheduledAt?: string; resourceId?: string };
type Filters = Pick<
  WorkspacePreferences,
  | "filter"
  | "search"
  | "matchStageId"
  | "resourceId"
  | "referee"
  | "date"
  | "fromTime"
  | "toTime"
  | "order"
>;
function bookings(match: Match): Booking[] {
  return match.legSchedule?.length
    ? match.legSchedule.map((leg) => ({
        ...leg,
        resourceId: leg.resourceId ?? match.resourceId,
      }))
    : [{ scheduledAt: match.scheduledAt, resourceId: match.resourceId }];
}
function localParts(value: string, formatter: Intl.DateTimeFormat) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return;
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}
function clock(timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    calendar: "iso8601",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}
function eligibleBookings(
  match: Match,
  filters: Partial<Filters>,
  formatter: Intl.DateTimeFormat,
) {
  return bookings(match).filter((booking) => {
    if (filters.resourceId && booking.resourceId !== filters.resourceId)
      return false;
    if (!filters.date && !filters.fromTime && !filters.toTime) return true;
    const local =
      booking.scheduledAt && localParts(booking.scheduledAt, formatter);
    return (
      !!local &&
      (!filters.date || local.date === filters.date) &&
      (!filters.fromTime || local.time >= filters.fromTime) &&
      (!filters.toTime || local.time <= filters.toTime)
    );
  });
}
export function matchDeskBooking(
  match: Match,
  timeZone: string,
  filters: Partial<Filters> = {},
): Booking | undefined {
  return eligibleBookings(match, filters, clock(timeZone)).sort((a, b) => {
    const first = a.scheduledAt ? Date.parse(a.scheduledAt) : Infinity;
    const second = b.scheduledAt ? Date.parse(b.scheduledAt) : Infinity;
    return first === second ? 0 : first < second ? -1 : 1;
  })[0];
}
export function filterMatchDesk(
  doc: Tournament,
  filters: Filters,
  locale: Locale,
): Match[] {
  const names = new Map(
    doc.participants.map((p) => [p.id, p.name.toLocaleLowerCase(locale)]),
  );
  const search = filters.search.toLocaleLowerCase(locale);
  const formatter = clock(doc.timezone);
  const timestamps = new Map<string, number>();
  const selected = doc.matches.filter((match) => {
    if (
      (filters.matchStageId && match.stageId !== filters.matchStageId) ||
      (filters.referee && match.referee !== filters.referee) ||
      (filters.filter !== "all" &&
        (filters.filter === "ready"
          ? !["ready", "live"].includes(match.status)
          : match.status !== filters.filter)) ||
      (search &&
        !match.slots.some((slot) =>
          names.get(slot.participantId ?? "")?.includes(search),
        ))
    )
      return false;
    const eligible = eligibleBookings(match, filters, formatter);
    if (!eligible.length) return false;
    timestamps.set(
      match.id,
      Math.min(
        ...eligible
          .map((booking) =>
            booking.scheduledAt ? Date.parse(booking.scheduledAt) : Infinity,
          )
          .filter((time) => !Number.isNaN(time)),
      ),
    );
    return true;
  });
  const ordered = orderFixtures(selected, doc.stages);
  return filters.order === "round"
    ? ordered
    : ordered.sort((a, b) => {
        const first = timestamps.get(a.id) ?? Infinity,
          second = timestamps.get(b.id) ?? Infinity;
        return first === second ? 0 : first < second ? -1 : 1;
      });
}
export function nextDeskMatch(
  doc: Tournament,
  currentId: string,
  filters: Filters,
  locale: Locale,
): Match | undefined {
  if (filters.filter === "completed") return;
  const ordered = filterMatchDesk(doc, { ...filters, filter: "all" }, locale);
  const current = ordered.findIndex((match) => match.id === currentId);
  const candidates = [
    ...ordered.slice(current + 1),
    ...ordered.slice(0, current < 0 ? 0 : current),
  ];
  return candidates.find(
    (match) =>
      match.id !== currentId && ["ready", "live"].includes(match.status),
  );
}
