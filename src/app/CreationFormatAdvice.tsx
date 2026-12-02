import { useState } from "react";
import { Field, Notice } from "../components/ui";
import { useI18n, formatName } from "../i18n";
import { creationFormatHelp } from "./creation-guidance";
import { creationAdvice } from "./creation-advice";
import type { AdvisorPlan } from "./advisor-plans";

export function CreationFormatAdvice({
  count,
  initialPlan,
  onChoose,
}: {
  count: number | undefined;
  initialPlan?: AdvisorPlan;
  onChoose: (plan: AdvisorPlan) => void;
}) {
  const { t, number, locale } = useI18n();
  const [minutes, setMinutes] = useState(
    String(initialPlan?.matchMinutes ?? 15),
  );
  const [resources, setResources] = useState(
    String(initialPlan?.resources ?? 1),
  );
  const options = creationAdvice(count, Number(minutes), Number(resources));
  return (
    <details className="creation-advisor">
      <summary>{t("Compare formats", "مقایسه قالب‌ها")}</summary>
      <div className="two-columns">
        <Field label={t("Match minutes", "دقایق هر دیدار")}>
          <input
            type="number"
            min={1}
            max={1440}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
          />
        </Field>
        <Field label={t("Playing resources", "زمین یا میز")}>
          <input
            type="number"
            min={1}
            max={64}
            step={1}
            value={resources}
            onChange={(event) => setResources(event.target.value)}
          />
        </Field>
      </div>
      {!options.length && (
        <Notice>
          {t(
            "Enter valid participant, time, and resource counts.",
            "تعداد شرکت‌کنندگان، زمان و تعداد منابع را به‌درستی وارد کنید.",
          )}
        </Notice>
      )}
      <div className="creation-advisor-options">
        {options.map((option) => (
          <article key={option.id}>
            <h3>
              {formatName(option.plan.format, locale)}
              {option.plan.playoffs ? t(" + playoffs", " + مرحله حذفی") : ""}
            </h3>
            <p>{t(...creationFormatHelp[option.plan.format])}</p>
            <dl>
              <div>
                <dt>{t("Matches", "دیدارها")}</dt>
                <dd>{number(option.matches)}</dd>
              </div>
              <div>
                <dt>
                  {t("Minimum matches per entrant", "حداقل دیدار برای هر نفر")}
                </dt>
                <dd>{number(option.minimum)}</dd>
              </div>
              <div>
                <dt>{t("Minimum duration", "حداقل زمان")}</dt>
                <dd>
                  {number(
                    Math.max(
                      Math.ceil(option.matches / Number(resources)),
                      option.rounds,
                    ) * Number(minutes),
                  )}{" "}
                  {t("minutes", "دقیقه")}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              className="button secondary"
              onClick={() => onChoose(option.plan)}
            >
              {t("Use this format", "انتخاب این قالب")}
            </button>
          </article>
        ))}
      </div>
      <p className="creation-guidance">
        {t(
          "Estimates assume equal match lengths and continuously available resources. Rest periods, venue hours, score ties, and scheduling dependencies can extend the event. Double elimination includes a possible final reset.",
          "برآورد با فرض زمان برابر دیدارها و دسترسی پیوسته به منابع است. استراحت، ساعت سالن، تساوی و وابستگی مراحل می‌تواند زمان را افزایش دهد. دو حذفی شامل بازنشانی احتمالی فینال است.",
        )}
      </p>
    </details>
  );
}
