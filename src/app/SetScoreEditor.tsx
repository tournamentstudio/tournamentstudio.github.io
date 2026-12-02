import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../components/ui";
import { useI18n } from "../i18n";
import { setRowsText, setScoreRows, validSetRow } from "./set-score-rows";
import "./match-entry.css";

export function SetScoreEditor({
  value,
  names,
  onChange,
}: {
  value: string;
  names: string[];
  onChange: (value: string) => void;
}) {
  const { t, number } = useI18n();
  const id = useId();
  const parsed = setScoreRows(value);
  const rows = parsed.length ? parsed : [names.map(() => "")];
  const update = (row: number, column: number, next: string) =>
    onChange(
      setRowsText(
        rows.map((values, index) =>
          index === row
            ? names.map((_, side) =>
                side === column ? next : (values[side] ?? ""),
              )
            : values,
        ),
      ),
    );
  return (
    <section className="set-score-editor" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>{t("Set scores", "امتیاز ست‌ها")}</h3>
      <p className="muted">
        {t(
          "Enter both scores for each set. Sets won are calculated for you.",
          "امتیاز هر دو طرف را برای هر ست وارد کنید. تعداد ست‌های برده خودکار محاسبه می‌شود.",
        )}
      </p>
      {rows.map((row, index) => {
        const invalid = parsed.length > 0 && !validSetRow(row, names.length);
        return (
          <fieldset className="set-score-row" key={index}>
            <legend>
              {t("Set", "ست")} {number(index + 1)}
            </legend>
            <div className="set-score-inputs">
              {names.map((name, side) => (
                <Field key={side} label={name}>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={1000000000}
                    step="any"
                    aria-label={`${t("Set", "ست")} ${number(index + 1)}: ${name}`}
                    aria-invalid={invalid || undefined}
                    aria-describedby={
                      invalid ? `${id}-error-${index}` : undefined
                    }
                    value={row[side] ?? ""}
                    onChange={(event) =>
                      update(index, side, event.target.value)
                    }
                  />
                </Field>
              ))}
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                onChange(
                  setRowsText(rows.filter((_, position) => position !== index)),
                )
              }
              aria-label={`${t("Remove set", "حذف ست")} ${number(index + 1)}`}
            >
              <Trash2 size={15} />
              {t("Remove set", "حذف ست")}
            </button>
            {invalid && (
              <p className="field-error" id={`${id}-error-${index}`}>
                {t(
                  "Enter a valid score for each participant in every set.",
                  "در هر ست، برای هر شرکت‌کننده یک امتیاز معتبر وارد کنید.",
                )}
              </p>
            )}
          </fieldset>
        );
      })}
      <button
        type="button"
        className="button secondary"
        disabled={rows.length >= 1000}
        onClick={() => onChange(setRowsText([...rows, names.map(() => "")]))}
      >
        <Plus size={16} />
        {t("Add set", "افزودن ست")}
      </button>
      <details className="details-box">
        <summary>{t("Paste set scores", "چسباندن امتیاز ست‌ها")}</summary>
        <Field
          label={t(
            "Set scores (one set per line)",
            "امتیاز ست‌ها (هر ست در یک خط)",
          )}
        >
          <textarea
            value={value}
            dir="ltr"
            rows={3}
            maxLength={50000}
            placeholder="21:18"
            onChange={(event) => onChange(event.target.value)}
          />
        </Field>
        <p className="muted">
          {t(
            "Use the participant order shown above. For example, 21:18 on one line and 21:16 on the next. Sets won are calculated for you.",
            "امتیازها را به ترتیب شرکت‌کنندگان بالا بنویسید؛ برای نمونه 21:18 در یک خط و 21:16 در خط بعد. تعداد ست‌های برده خودکار محاسبه می‌شود.",
          )}
        </p>
      </details>
    </section>
  );
}
