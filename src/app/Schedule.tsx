import { useMemo, useState } from "react";
import {
  CalendarDays,
  Plus,
  Trash2,
  Download,
  WandSparkles,
} from "lucide-react";
import { uid } from "../domain/types";
import type { ScheduleSettings } from "../domain/types";
import { hasMatchEvidence } from "../engine/match-evidence";
import { assignedKnockoutVenue } from "../engine/venue-distance";
import {
  autoSchedule,
  detectConflicts,
  estimateDuration,
  scheduleHasStarted,
} from "../scheduling";
import { exportCalendar, exportCSV } from "../export";
import { Field, Notice, ErrorText } from "../components/ui";
import { Pagination, usePagination } from "../components/Pagination";
import { useI18n, generatedMatchLabel, localizedDiagnostic } from "../i18n";
import type { EditorProps } from "./Participants";
import { ResourceLocationFields } from "./ResourceLocationFields";
import { ScheduleTimeline } from "../scheduling/ScheduleTimeline";
import { LegScheduleEditor } from "../scheduling/LegScheduleEditor";
import { legCount } from "../scheduling/legs";
import { TravelPlanner } from "../scheduling/TravelPlanner";
import { RouteNetworkStudio } from "../scheduling/RouteNetworkStudio";
import {
  updateDirectBooking,
  updateScheduleSettings,
} from "../scheduling/settings";
import { dateTimeInputToIso, localDateTime } from "../scheduling/local-time";

export function Schedule({ tournament: doc, onChange }: EditorProps) {
  const { t, locale } = useI18n();
  const [draft, setDraft] = useState<{
    revision: number;
    settings: ScheduleSettings;
  }>();
  const settings = draft?.settings ?? doc.schedule;
  const stale = !!draft && draft.revision !== doc.revision;
  function setSettings(value: ScheduleSettings) {
    setDraft({ revision: draft?.revision ?? doc.revision, settings: value });
  }
  const [error, setError] = useState<unknown>();
  const [search, setSearch] = useState("");
  const participants = useMemo(
    () =>
      new Map(
        doc.participants.map((participant) => [participant.id, participant]),
      ),
    [doc.participants],
  );
  const resources = useMemo(
    () =>
      new Map(
        doc.schedule.resources.map((resource) => [resource.id, resource]),
      ),
    [doc.schedule.resources],
  );
  const conflicts = useMemo(() => detectConflicts(doc, locale), [doc, locale]);
  const estimate = useMemo(
    () => estimateDuration({ ...doc, schedule: settings }),
    [doc, settings],
  );
  const filtered = useMemo(() => {
    const query = search.normalize("NFKC").toLocaleLowerCase(locale);
    return doc.matches
      .filter((match) => match.status !== "bye" && match.status !== "canceled")
      .filter(
        (match) =>
          !query ||
          [
            generatedMatchLabel(match, locale),
            match.referee ?? "",
            resources.get(match.resourceId ?? "")?.name ?? "",
            ...match.slots.map(
              (slot) => participants.get(slot.participantId ?? "")?.name ?? "",
            ),
          ].some((value) =>
            value.normalize("NFKC").toLocaleLowerCase(locale).includes(query),
          ),
      )
      .sort((a, b) =>
        (a.scheduledAt ?? "z").localeCompare(b.scheduledAt ?? "z"),
      );
  }, [doc.matches, search, locale, resources, participants]);
  const { visible, pagination } = usePagination(
    filtered,
    JSON.stringify([doc.id, search]),
  );
  const referencedResources = new Set([
    ...doc.matches.flatMap((match) => [
      ...(match.resourceId ? [match.resourceId] : []),
      ...(match.legSchedule ?? []).flatMap((b) =>
        b.resourceId ? [b.resourceId] : [],
      ),
    ]),
    ...doc.stages.flatMap((stage) =>
      stage.config.knockoutDraw?.version === 6
        ? stage.config.knockoutDraw.venueRules.map((rule) => rule.resourceId)
        : [],
    ),
  ]);
  function saveSettings(generate: boolean) {
    try {
      if (stale)
        throw new Error(
          t(
            "Reload the changed schedule before saving.",
            "پیش از ذخیره، برنامه تغییرکرده را بازخوانی کنید.",
          ),
        );
      if (
        [...referencedResources].some(
          (id) => !settings.resources.some((resource) => resource.id === id),
        )
      )
        throw new Error(
          t(
            "A resource used by a draw or saved match cannot be removed.",
            "منبعی که در قرعه یا دیدار ذخیره‌شده استفاده شده قابل حذف نیست.",
          ),
        );
      const next = updateScheduleSettings(doc, settings);
      onChange(
        generate ? autoSchedule(next, locale) : next,
        generate
          ? t("Schedule matches", "زمان‌بندی دیدارها")
          : t("Save schedule settings", "ذخیره تنظیمات برنامه"),
      );
      setDraft(undefined);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }
  function updateBooking(
    id: string,
    change: { scheduledAt?: string; resourceId?: string },
    description: string,
  ) {
    try {
      onChange(updateDirectBooking(doc, id, change), description);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }
  return (
    <div className="panel-content">
      <div className="section-heading">
        <div>
          <h2>
            {t("A place and time for every match", "زمان و مکان هر دیدار")}
          </h2>
          <p>
            {t(
              "Schedule around resources, dependencies, and rest periods.",
              "زمان‌بندی با توجه به منابع، وابستگی‌ها و استراحت.",
            )}
          </p>
        </div>
        <div className="button-row">
          <button
            className="button secondary"
            onClick={() => exportCSV(doc, "matches", locale)}
          >
            <Download size={15} />
            CSV
          </button>
          <button
            className="button secondary"
            onClick={() => exportCalendar(doc, locale)}
          >
            <CalendarDays size={16} />
            {t("Calendar file", "فایل تقویم")}
          </button>
        </div>
      </div>
      <ErrorText error={error} />
      <ScheduleTimeline tournament={doc} onChange={onChange} />
      <LegScheduleEditor tournament={doc} onChange={onChange} />
      <TravelPlanner tournament={doc} onChange={onChange} />
      <RouteNetworkStudio tournament={doc} onChange={onChange} />
      {stale && (
        <Notice danger>
          <p>
            {t(
              "The tournament changed while these settings were being edited. Reload the saved settings before applying this draft.",
              "هنگام ویرایش این تنظیمات، مسابقات تغییر کرده است. پیش از اعمال پیش‌نویس، تنظیمات ذخیره‌شده را بازخوانی کنید.",
            )}
          </p>
          <button
            className="button secondary"
            onClick={() => {
              setDraft(undefined);
              setError(undefined);
            }}
          >
            {t("Reload schedule settings", "بازخوانی تنظیمات برنامه")}
          </button>
        </Notice>
      )}
      <div className="schedule-layout">
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            saveSettings(
              (event.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) === "generate",
            );
          }}
        >
          <h3>{t("Schedule setup", "تنظیم برنامه")}</h3>
          <Field
            label={t(
              "Start time (device timezone)",
              "زمان شروع (منطقه زمانی دستگاه)",
            )}
          >
            <input
              type="datetime-local"
              value={localDateTime(settings.startAt)}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  startAt: dateTimeInputToIso(e.target.value),
                })
              }
            />
          </Field>
          <div className="two-columns">
            <Field label={t("Match minutes", "دقایق دیدار")}>
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.matchMinutes}
                disabled={scheduleHasStarted(doc)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    matchMinutes: Number(e.target.value),
                  })
                }
              />
            </Field>
            <Field label={t("Rest minutes", "دقایق استراحت")}>
              <input
                type="number"
                min={0}
                max={1440}
                value={settings.restMinutes}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    restMinutes: Number(e.target.value),
                  })
                }
              />
            </Field>
          </div>
          {scheduleHasStarted(doc) && (
            <p className="muted">
              {t(
                "Default match duration is locked after play starts. Review individual unfinished bookings instead.",
                "پس از شروع بازی، مدت پیش‌فرض دیدار قفل می‌شود. رزروهای ناتمام را جداگانه بررسی کنید.",
              )}
            </p>
          )}
          <div className="section-heading">
            <h4>
              {t("Courts, tables, or rooms", "زمین‌ها، میزها یا اتاق‌ها")}
            </h4>
            <button
              className="icon-button"
              type="button"
              title={t("Add resource", "افزودن منبع")}
              onClick={() =>
                setSettings({
                  ...settings,
                  resources: [
                    ...settings.resources,
                    {
                      id: uid(),
                      name: `${t("Court", "زمین")} ${settings.resources.length + 1}`,
                    },
                  ],
                })
              }
            >
              <Plus size={17} />
            </button>
          </div>
          {settings.resources.map((r) => (
            <div className="resource-edit" key={r.id}>
              <input
                aria-label={t("Resource name", "نام منبع")}
                required
                maxLength={240}
                value={r.name}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    resources: settings.resources.map((x) =>
                      x.id === r.id ? { ...x, name: e.target.value } : x,
                    ),
                  })
                }
              />
              <button
                className="icon-button"
                type="button"
                aria-label={t("Remove resource", "حذف منبع")}
                disabled={referencedResources.has(r.id)}
                title={
                  referencedResources.has(r.id)
                    ? t(
                        "Used by a draw or saved match",
                        "در قرعه یا دیدار ذخیره‌شده استفاده شده",
                      )
                    : undefined
                }
                onClick={() =>
                  setSettings({
                    ...settings,
                    resources: settings.resources.filter((x) => x.id !== r.id),
                  })
                }
              >
                <Trash2 size={15} />
              </button>
              <ResourceLocationFields
                key={`${doc.revision}:${r.id}`}
                label={r.name}
                value={r.location}
                onChange={(location) => {
                  setSettings({
                    ...settings,
                    resources: settings.resources.map((resource) => {
                      if (resource.id !== r.id) return resource;
                      const next = { ...resource };
                      if (location) next.location = location;
                      else delete next.location;
                      return next;
                    }),
                  });
                }}
              />
              <details>
                <summary>{t("Availability", "دسترسی")}</summary>
                <Field label={t("Available from", "در دسترس از")}>
                  <input
                    type="datetime-local"
                    value={localDateTime(r.availableFrom)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        resources: settings.resources.map((x) =>
                          x.id === r.id
                            ? {
                                ...x,
                                availableFrom:
                                  dateTimeInputToIso(e.target.value) ||
                                  undefined,
                              }
                            : x,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label={t("Available until", "در دسترس تا")}>
                  <input
                    type="datetime-local"
                    value={localDateTime(r.availableUntil)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        resources: settings.resources.map((x) =>
                          x.id === r.id
                            ? {
                                ...x,
                                availableUntil:
                                  dateTimeInputToIso(e.target.value) ||
                                  undefined,
                              }
                            : x,
                        ),
                      })
                    }
                  />
                </Field>
              </details>
            </div>
          ))}
          <button
            type="submit"
            value="save"
            className="button secondary full-width"
            disabled={stale}
          >
            {t("Save schedule settings", "ذخیره تنظیمات برنامه")}
          </button>
          <button
            type="submit"
            value="generate"
            className="button primary full-width"
            disabled={stale || scheduleHasStarted(doc)}
          >
            <WandSparkles size={16} />
            {t("Generate schedule", "ساخت برنامه")}
          </button>
          {scheduleHasStarted(doc) && (
            <Notice>
              {t(
                "Automatic regeneration is locked after play starts. Edit unfinished bookings or review a propagated delay.",
                "پس از شروع بازی، ساخت دوباره خودکار قفل می‌شود. رزروهای ناتمام را ویرایش کنید یا انتشار تأخیر را بررسی کنید.",
              )}
            </Notice>
          )}
          <p className="muted">
            {t(
              "Unknown future opponents are reserved conservatively. The estimate excludes delays and cannot predict future dynamic rounds.",
              "برای حریفان آینده زمان با احتیاط رزرو می‌شود. برآورد شامل تأخیر یا دورهای پویای آینده نیست.",
            )}
          </p>
          <dl className="estimate-details">
            <div>
              <dt>{t("Generated matches", "دیدارهای ساخته شده")}</dt>
              <dd>{estimate.matches.toLocaleString(locale)}</dd>
            </div>
            <div>
              <dt>{t("Playing resources", "منابع بازی")}</dt>
              <dd>{estimate.resources.toLocaleString(locale)}</dd>
            </div>
            <div>
              <dt>{t("Minimum playing time", "حداقل زمان بازی")}</dt>
              <dd>
                {estimate.minimumMinutes.toLocaleString(locale)}{" "}
                {t("minutes", "دقیقه")}
              </dd>
            </div>
            {estimate.scheduledMinutes !== undefined && (
              <div>
                <dt>{t("Saved schedule span", "مدت برنامه ذخیره شده")}</dt>
                <dd>
                  {estimate.scheduledMinutes.toLocaleString(locale)}{" "}
                  {t("minutes", "دقیقه")}
                </dd>
              </div>
            )}
          </dl>
          <p className="muted">
            {t(
              "The minimum divides total playing time by available resources. Rest and qualification dependencies can extend it.",
              "حداقل زمان از تقسیم زمان بازی بر منابع محاسبه می‌شود. استراحت و وابستگی صعود می‌توانند آن را افزایش دهند.",
            )}
          </p>
        </form>
        <div>
          {conflicts.length > 0 ? (
            <Notice danger>
              <b>{t("Schedule conflicts", "تعارض برنامه")}</b>
              <ul>
                {conflicts.map((c, i) => (
                  <li key={i}>{localizedDiagnostic(c, locale)}</li>
                ))}
              </ul>
            </Notice>
          ) : (
            <Notice>
              {t(
                "No conflicts detected in the saved schedule.",
                "در برنامه ذخیره شده تعارضی یافت نشد.",
              )}
            </Notice>
          )}
          <Field label={t("Search schedule", "جستجوی برنامه")}>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("Match", "دیدار")}</th>
                  <th>{t("Start time", "زمان شروع")}</th>
                  <th>{t("Resource", "منبع")}</th>
                  <th>{t("Referee", "داور")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <b>{generatedMatchLabel(m, locale)}</b>
                      {legCount(doc, m) > 1 && (
                        <small>
                          {t(
                            "Edit each leg in Aggregate leg bookings above.",
                            "هر بازی را در زمان‌بندی رفت‌وبرگشت بالا ویرایش کنید.",
                          )}
                        </small>
                      )}
                      <small className="table-subline">
                        {m.slots
                          .map(
                            (s) =>
                              participants.get(s.participantId ?? "")?.name ??
                              t("TBD", "نامشخص"),
                          )
                          .join(" / ")}
                      </small>
                    </td>
                    <td>
                      <input
                        type="datetime-local"
                        disabled={legCount(doc, m) > 1 || hasMatchEvidence(m)}
                        aria-label={`${t("Start time", "زمان شروع")} ${generatedMatchLabel(m, locale)}`}
                        value={
                          m.scheduledAt
                            ? new Date(
                                new Date(m.scheduledAt).getTime() -
                                  new Date(m.scheduledAt).getTimezoneOffset() *
                                    60000,
                              )
                                .toISOString()
                                .slice(0, 16)
                            : ""
                        }
                        onChange={(e) => {
                          updateBooking(
                            m.id,
                            {
                              scheduledAt: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : undefined,
                            },
                            t("Reschedule match", "زمان‌بندی دوباره دیدار"),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <select
                        aria-label={`${t("Resource", "منبع")} ${generatedMatchLabel(m, locale)}`}
                        value={m.resourceId ?? ""}
                        disabled={
                          legCount(doc, m) > 1 ||
                          hasMatchEvidence(m) ||
                          !!assignedKnockoutVenue(
                            doc.stages.find((stage) => stage.id === m.stageId)!,
                            m,
                          )
                        }
                        onChange={(e) => {
                          updateBooking(
                            m.id,
                            { resourceId: e.target.value || undefined },
                            t("Assign resource", "تخصیص منبع"),
                          );
                        }}
                      >
                        <option value="">
                          {t("Unassigned", "تعیین نشده")}
                        </option>
                        {doc.schedule.resources.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                      {assignedKnockoutVenue(
                        doc.stages.find((stage) => stage.id === m.stageId)!,
                        m,
                      ) && (
                        <small className="table-subline">
                          {t(
                            "Venue fixed by draw rules. Reset the unplayed stage to change it.",
                            "محل با قوانین قرعه ثابت شده است. برای تغییر، مرحله بازی‌نشده را بازنشانی کنید.",
                          )}
                        </small>
                      )}
                    </td>
                    <td>
                      <input
                        aria-label={`${t("Referee", "داور")} ${generatedMatchLabel(m, locale)}`}
                        defaultValue={m.referee ?? ""}
                        onBlur={(e) => {
                          if (e.target.value === (m.referee ?? "")) return;
                          const next = structuredClone(doc);
                          next.matches.find((x) => x.id === m.id)!.referee =
                            e.target.value;
                          onChange(next, t("Assign referee", "تعیین داور"));
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            label={t("Schedule pages", "صفحه‌های برنامه")}
          />
        </div>
      </div>
    </div>
  );
}
