import { useId, useState } from "react";
import { ArrowUpRight, Clock, Users } from "lucide-react";
import type { FormatId } from "../domain/types";
import { Field, Notice } from "../components/ui";
import { useI18n, formatName } from "../i18n";
import { advisorPlans, type AdvisorPlan } from "./advisor-plans";
import { parseParticipantCount } from "./participant-count";

export function FormatAdvisor({
  onCreate,
}: {
  onCreate: (format: FormatId, plan?: AdvisorPlan) => void;
}) {
  const { t, locale, number } = useI18n();
  const [countInput, setCountInput] = useState("16");
  const count = parseParticipantCount(countInput);
  const countErrorId = useId();
  const [minutes, setMinutes] = useState(15);
  const [hours, setHours] = useState(4);
  const [resources, setResources] = useState(2);
  const [minimum, setMinimum] = useState(2);
  const [preferGroups, setPreferGroups] = useState(false);
  const [preferFinals, setPreferFinals] = useState(false);
  const options =
    count === undefined ? [] : advisorPlans(count, minutes, resources);
  const notes: Record<string, string> = {
    single: t(
      "A decisive finish with the fewest matches. One loss ends an entrant’s run.",
      "با کمترین تعداد دیدار به قهرمان می‌رسید. هر شرکت‌کننده با یک باخت حذف می‌شود.",
    ),
    double: t(
      "A second chance for every entrant, with more time needed for the final rounds.",
      "فرصت دوم برای همه، با زمان بیشتر برای دورهای پایانی.",
    ),
    league: t(
      "Everyone meets everyone. Strong comparison, but match count grows quickly.",
      "هر شرکت‌کننده با همه حریفان بازی می‌کند. مقایسه عملکرد آسان‌تر است، اما تعداد دیدارها به‌سرعت افزایش می‌یابد.",
    ),
    swiss: t(
      "Pair by points over a fixed number of rounds. Rankings can remain tied.",
      "شرکت‌کنندگان در تعداد دور مشخص و بر پایه امتیاز روبه‌روی هم قرار می‌گیرند. رتبه‌ها ممکن است همچنان برابر بمانند.",
    ),
    "groups-finals": t(
      "Balanced groups feed the top two into knockout playoffs. Uneven groups can give entrants different match totals.",
      "دو شرکت‌کننده برتر هر گروه به مرحله حذفی صعود می‌کنند. اگر تعداد اعضای گروه‌ها برابر نباشد، تعداد دیدارهای شرکت‌کنندگان هم متفاوت خواهد بود.",
    ),
    "swiss-finals": t(
      "Swiss standings seed a knockout final stage. Qualification ties need a valid tie-break or a manual decision.",
      "رتبه‌های سوئیسی، سیدبندی مرحله حذفی پایانی را تعیین می‌کنند. تساوی در مرز صعود به معیار معتبر یا تصمیم دستی نیاز دارد.",
    ),
  };
  return (
    <div className="content-page">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            {t("FIND YOUR FORMAT", "قالب مناسب شما")}
          </div>
          <h1>{t("Find a tournament format", "انتخاب قالب مسابقات")}</h1>
          <p>
            {t(
              "A local estimate based on your time, space, and playing goals.",
              "برآوردی در همین مرورگر، بر پایه زمان، محل‌های بازی و هدف شما از برگزاری مسابقات.",
            )}
          </p>
        </div>
      </header>
      <div className="advisor-inputs panel">
        <Field label={t("Participants", "شرکت‌کنندگان")}>
          <input
            type="number"
            min={2}
            max={512}
            step={1}
            value={countInput}
            aria-invalid={count === undefined}
            aria-describedby={count === undefined ? countErrorId : undefined}
            onChange={(e) => setCountInput(e.target.value)}
          />
        </Field>
        <Field label={t("Match minutes", "مدت هر دیدار (دقیقه)")}>
          <input
            type="number"
            min={1}
            max={1440}
            value={minutes}
            onChange={(e) =>
              setMinutes(
                Math.min(1440, Math.max(1, Number(e.target.value) || 1)),
              )
            }
          />
        </Field>
        <Field label={t("Available hours", "زمان در دسترس (ساعت)")}>
          <input
            type="number"
            min={1}
            value={hours}
            onChange={(e) => setHours(Math.max(1, Number(e.target.value)))}
          />
        </Field>
        <Field label={t("Playing resources", "تعداد زمین یا میز")}>
          <input
            type="number"
            min={1}
            max={64}
            value={resources}
            onChange={(e) =>
              setResources(
                Math.max(1, Math.min(64, Math.floor(Number(e.target.value)))),
              )
            }
          />
        </Field>
        <Field
          label={t("Minimum matches per entrant", "حداقل دیدار برای هر شرکت‌کننده")}
        >
          <input
            type="number"
            min={1}
            value={minimum}
            onChange={(e) => setMinimum(Math.max(1, Number(e.target.value)))}
          />
        </Field>
      </div>
      {count === undefined && (
        <div id={countErrorId}>
          <Notice danger>
            {t(
              "Enter a whole number from 2 to 512 to see format estimates.",
              "برای دیدن برآورد قالب‌ها، یک عدد صحیح از ۲ تا ۵۱۲ وارد کنید.",
            )}
          </Notice>
        </div>
      )}
      <div className="button-row">
        <label className="check-row">
          <input
            type="checkbox"
            checked={preferGroups}
            onChange={(event) => setPreferGroups(event.target.checked)}
          />
          {t("Prefer group play", "ترجیح مرحله گروهی")}
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={preferFinals}
            onChange={(event) => setPreferFinals(event.target.checked)}
          />
          {t("Require knockout finals", "نیاز به مرحله حذفی پایانی")}
        </label>
      </div>
      <div className="advisor-grid">
        {options.map((o) => {
          const duration =
            Math.max(Math.ceil(o.matches / resources), o.rounds) * minutes;
          const fits =
            duration <= hours * 60 &&
            o.minimum >= minimum &&
            (!preferGroups || o.plan.format === "groups") &&
            (!preferFinals ||
              o.plan.playoffs ||
              o.plan.format.endsWith("elimination"));
          return (
            <article className="panel advisor-card" key={o.id}>
              <span className={`badge ${fits ? "status-ready" : ""}`}>
                {fits
                  ? t("Fits your brief", "متناسب با برنامه")
                  : t("Consider the tradeoff", "نیازمند بررسی")}
              </span>
              <h2>
                {formatName(o.plan.format, locale)}
                {o.plan.playoffs ? t(" + playoffs", " + مرحله حذفی") : ""}
              </h2>
              <p>{notes[o.id]}</p>
              <div>
                <Users size={16} />
                {number(o.matches)} {t("matches", "دیدار")}
                <span>·</span>
                <Clock size={16} />
                {number(duration / 60, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}{" "}
                {t("hours minimum", "ساعت (حداقل)")}
              </div>
              <button
                className="text-button"
                onClick={() => onCreate(o.plan.format, o.plan)}
              >
                {t("Open builder", "ساخت با این قالب")}
                <ArrowUpRight size={16} />
              </button>
            </article>
          );
        })}
      </div>
      <p className="muted">
        {t(
          "Estimates assume equal match lengths and continuously available resources. Rest periods, venue hours, score ties, and scheduling dependencies can extend the event. Double elimination includes a possible final reset.",
          "این برآورد، مدت دیدارها را برابر و محل‌های بازی را همیشه در دسترس فرض می‌کند. استراحت، ساعت کار محل، نتیجه مساوی و وابستگی دیدارها به هم می‌تواند مسابقات را طولانی‌تر کند. در دوحذفی، زمان تکرار احتمالی فینال هم محاسبه شده است.",
        )}
      </p>
    </div>
  );
}
