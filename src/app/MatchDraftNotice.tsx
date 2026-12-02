import { useEffect, useRef } from "react";
import { Notice } from "../components/ui";
import { useI18n } from "../i18n";
import { MatchMetricsEditor } from "../scoring/MatchMetricsEditor";
import type { Outcome } from "../domain/types";
import type { MatchDraft } from "./match-drafts";
import "./match-entry.css";

const outcomeLabels: Record<Outcome, [string, string]> = {
  played: ["Played normally", "بازی عادی"],
  draw: ["Draw", "تساوی"],
  forfeit: ["Forfeit", "انصراف"],
  walkover: ["Walkover", "برد بدون بازی"],
  "no-show": ["No-show", "عدم حضور"],
  disqualified: ["Disqualified", "محرومیت"],
  abandoned: ["Abandoned, awaiting ruling", "ناتمام، در انتظار رأی"],
};

export function MatchDraftNotice({
  restored,
  conflict,
  onDiscard,
}: {
  restored: boolean;
  conflict?: MatchDraft;
  onDiscard: () => void;
}) {
  const { t, locale, number } = useI18n();
  if (conflict) {
    const value = conflict.values;
    const rows = value.kind === "aggregate" ? value.legs : [value.scores];
    return (
      <Notice danger>
        <p>
          {t(
            "The match changed after this draft was entered. Review the previous draft, then discard it before entering a new result.",
            "این دیدار پس از نوشتن پیش‌نویس تغییر کرده است. پیش‌نویس قبلی را بررسی و حذف کنید، سپس نتیجه جدید را وارد کنید.",
          )}
        </p>
        <details className="details-box">
          <summary>{t("Previous draft", "پیش‌نویس قبلی")}</summary>
          <p>
            {t("Result type", "نوع نتیجه")}:{" "}
            {t(...outcomeLabels[value.outcome])}
          </p>
          {rows.map((row, index) => (
            <dl className="match-draft-values" key={index}>
              {conflict.names.map((name, side) => (
                <div key={side}>
                  <dt>
                    <bdi>{name}</bdi>
                  </dt>
                  <dd>
                    {Number.isFinite(row[side])
                      ? number(row[side])
                      : t("Missing", "ناقص")}
                  </dd>
                </div>
              ))}
            </dl>
          ))}
          {value.winner && (
            <p>
              {t("Winner", "برنده")}:{" "}
              <bdi>
                {conflict.names[conflict.entrantIds.indexOf(value.winner)] ??
                  value.winner}
              </bdi>
            </p>
          )}
          {value.kind === "standard" && value.sets && (
            <p className="match-draft-text" dir="ltr">
              {value.sets}
            </p>
          )}
          {value.kind === "standard" && value.recordFairPlay && (
            <div className="match-draft-fair-play">
              <h4>{t("Fair-play penalties", "جریمه‌های انضباطی")}</h4>
              <dl className="match-draft-values">
                {conflict.names.map((name, side) => (
                  <div key={side}>
                    <dt>
                      <bdi>{name}</bdi>
                    </dt>
                    <dd>
                      {Number.isFinite(value.fairPlay[side])
                        ? number(value.fairPlay[side])
                        : t("Missing", "ناقص")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {value.kind === "standard" &&
            Object.keys(value.metrics).length > 0 && (
              <fieldset disabled>
                <MatchMetricsEditor
                  definitions={conflict.metricDefinitions}
                  values={value.metrics}
                  names={conflict.names}
                  locale={locale}
                  onChange={() => {}}
                />
              </fieldset>
            )}
          {value.referee && (
            <p>
              {t("Referee", "داور")}: <bdi>{value.referee}</bdi>
            </p>
          )}
          {value.notes && (
            <p className="match-draft-text" dir="auto">
              {value.notes}
            </p>
          )}
        </details>
        <button type="button" className="button secondary" onClick={onDiscard}>
          {t("Discard draft", "حذف پیش‌نویس")}
        </button>
      </Notice>
    );
  }
  return restored ? (
    <Notice>
      {t(
        "Draft restored. These scores are not official until you save the result.",
        "پیش‌نویس بازیابی شد. برای ثبت رسمی امتیازها، نتیجه را ذخیره کنید.",
      )}
    </Notice>
  ) : null;
}

export function MatchDraftExit({
  onContinue,
  onKeep,
  onDiscard,
}: {
  onContinue: () => void;
  onKeep?: () => void;
  onDiscard: () => void;
}) {
  const { t } = useI18n();
  const focus = useRef<HTMLDivElement>(null);
  useEffect(() => focus.current?.focus(), []);
  return (
    <div className="match-draft-exit" ref={focus} tabIndex={-1} role="alert">
      <Notice>
        <p>
          {t(
            "This result has unsaved edits.",
            "تغییرات این نتیجه هنوز ذخیره نشده‌اند.",
          )}
        </p>
        {onKeep && (
          <p>
            {t(
              "A kept draft stays only in this open tournament. Leaving or locking the tournament clears it.",
              "پیش‌نویس فقط تا وقتی این مسابقات باز است نگه داشته می‌شود. با خروج از مسابقات یا قفل کردن آن، پیش‌نویس پاک می‌شود.",
            )}
          </p>
        )}
        <div className="button-row">
          <button type="button" className="button primary" onClick={onContinue}>
            {t("Continue editing", "ادامه ویرایش")}
          </button>
          {onKeep && (
            <button type="button" className="button secondary" onClick={onKeep}>
              {t("Keep draft and close", "نگهداری پیش‌نویس و بستن")}
            </button>
          )}
          <button type="button" className="button danger" onClick={onDiscard}>
            {t("Discard edits", "لغو ویرایش‌ها")}
          </button>
        </div>
      </Notice>
    </div>
  );
}
