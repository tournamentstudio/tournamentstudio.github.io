import {
  ArrowDown,
  ArrowUp,
  Copy,
  Play,
  RotateCcw,
  Shuffle,
  Trash2,
} from "lucide-react";
import type { FormatId, Stage } from "../../domain/types";
import { formats } from "../../engine";
import { Field } from "../../components/ui";
import { formatName, useI18n } from "../../i18n";

interface Props {
  stage: Stage;
  locked: boolean;
  canReset: boolean;
  lockReason: string;
  hasDraft: boolean;
  onEdit: (patch: Partial<Stage>) => void;
  onReorder: (direction: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onReset: () => void;
  onDraw: () => void;
  onAdvance: () => void;
  onRefreshEntrants: () => void;
}

export function StageSettings({
  stage,
  locked,
  canReset,
  lockReason,
  hasDraft,
  onEdit,
  onReorder,
  onDuplicate,
  onRemove,
  onReset,
  onDraw,
  onAdvance,
  onRefreshEntrants,
}: Props) {
  const { t, locale } = useI18n();
  const draw = stage.config.knockoutDraw;
  const finals =
    draw && "finalsSeparation" in draw ? draw.finalsSeparation : [];
  const distance = draw && "distance" in draw ? draw.distance : undefined;
  const venues =
    draw?.version === 6 ? draw.venueRules.flatMap((rule) => rule.targets) : [];
  const hasLosers =
    (!!draw && "losersSeparation" in draw && !!draw.losersSeparation.length) ||
    !!distance?.losersThroughRound ||
    venues.some((target) => target.bracket === "losers");
  const hasFinals =
    finals.some((rule) =>
      rule.targets.some(
        (target) => target === "grand-final" || target === "reset",
      ),
    ) ||
    !!distance?.finals.some(
      (target) => target === "grand-final" || target === "reset",
    ) ||
    venues.some(
      (target) => target.bracket === "final" || target.bracket === "reset",
    );
  const hasReset =
    finals.some((rule) => rule.targets.includes("reset")) ||
    !!distance?.finals.includes("reset") ||
    venues.some((target) => target.bracket === "reset");
  const hasThirdPlace =
    finals.some((rule) => rule.targets.includes("third-place")) ||
    !!distance?.finals.includes("third-place") ||
    venues.some((target) => target.bracket === "placement");
  return (
    <aside className="structure-settings">
      <div className="section-heading">
        <h3>{t("Stage settings", "تنظیمات مرحله")}</h3>
        <div className="button-row">
          <button
            className="icon-button"
            title={t("Move earlier", "یک جایگاه بالاتر")}
            onClick={() => onReorder(-1)}
          >
            <ArrowUp size={16} />
          </button>
          <button
            className="icon-button"
            title={t("Move later", "یک جایگاه پایین‌تر")}
            onClick={() => onReorder(1)}
          >
            <ArrowDown size={16} />
          </button>
          <button
            className="icon-button"
            title={t("Duplicate stage", "تکثیر مرحله")}
            onClick={onDuplicate}
          >
            <Copy size={16} />
          </button>
          <button
            className="icon-button"
            title={t("Remove stage", "حذف مرحله")}
            onClick={onRemove}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      <Field label={t("Stage name", "نام مرحله")}>
        <input
          dir="auto"
          key={stage.id + stage.name}
          defaultValue={stage.name}
          maxLength={180}
          onBlur={(event) => {
            const name = event.target.value.trim();
            if (name && name !== stage.name) onEdit({ name });
          }}
        />
      </Field>
      <Field label={t("Format", "قالب")}>
        <select
          value={stage.format}
          disabled={locked || hasDraft}
          onChange={(event) => {
            const format = event.target.value as FormatId;
            const config = { ...stage.config };
            if (format !== "swiss") delete config.swiss;
            if (!["single-elimination", "double-elimination"].includes(format))
              delete config.fullPlacement;
            if (!["single-elimination", "double-elimination"].includes(format))
              delete config.aggregate;
            onEdit({ format, config });
          }}
        >
          {formats.map((format) => (
            <option
              key={format.id}
              value={format.id}
              disabled={
                (!!stage.config.draw &&
                  format.id !== "groups" &&
                  format.id !== "gsl") ||
                (!!stage.config.knockoutDraw &&
                  format.id !== "single-elimination" &&
                  format.id !== "double-elimination") ||
                ((hasLosers || hasFinals) &&
                  format.id !== "double-elimination") ||
                (hasThirdPlace && format.id !== "single-elimination")
              }
            >
              {formatName(format.id, locale)}
            </option>
          ))}
        </select>
      </Field>
      {stage.format === "round-robin" && (
        <p className="muted">
          {t(
            "Round robin uses one field of entrants. Every pair meets the configured number of times. Choose Groups & pools for separate round-robin groups.",
            "در قالب دوره‌ای، همه شرکت‌کنندگان در یک جدول هستند و هر دو شرکت‌کننده به تعداد تعیین‌شده روبه‌رو می‌شوند. برای برگزاری دوره‌ای در گروه‌های جدا، قالب گروه‌ها را انتخاب کنید.",
          )}
        </p>
      )}
      {stage.format === "gsl" && (
        <p className="muted">
          {t(
            "GSL uses groups of exactly four entrants. The entrant count determines the number of groups.",
            "هر گروه GSL دقیقاً چهار شرکت‌کننده دارد. تعداد گروه‌ها از تعداد شرکت‌کنندگان به دست می‌آید.",
          )}
        </p>
      )}
      {!!stage.config.draw && (
        <p className="muted">
          {t(
            "To change to a non-group format, choose Use standard draw in Draw studio, preview it, and apply the rules first.",
            "برای تغییر به قالب غیرگروهی، ابتدا «استفاده از قرعه معمول» را در استودیوی قرعه انتخاب کنید، پیش‌نمایش را ببینید و قوانین را اعمال کنید.",
          )}
        </p>
      )}
      {!!stage.config.knockoutDraw && (
        <p className="muted">
          {t(
            "To change to another format family, choose Use standard draw in Draw studio, preview it, and apply the rules first.",
            "برای تغییر به خانواده دیگری از قالب‌ها، ابتدا «استفاده از قرعه معمول» را در استودیوی قرعه انتخاب کنید، پیش‌نمایش را ببینید و قوانین را اعمال کنید.",
          )}
        </p>
      )}
      {(hasLosers || hasFinals) && (
        <p className="muted">
          {t(
            "To switch to single elimination, turn off losers, grand-final, and reset protections, preview the draw, and apply the rules first.",
            "برای تغییر به تک‌حذفی، ابتدا محدودیت‌های بازندگان، فینال بزرگ و فینال تکراری را غیرفعال کنید، پیش‌نمایش قرعه را ببینید و قوانین را اعمال کنید.",
          )}
        </p>
      )}
      {hasThirdPlace && (
        <p className="muted">
          {t(
            "To change format or disable the third-place match, turn off its protections, preview the draw, and apply the rules first.",
            "برای تغییر قالب یا غیرفعال کردن دیدار رده‌بندی، ابتدا محدودیت‌های آن را غیرفعال کنید، پیش‌نمایش قرعه را ببینید و قوانین را اعمال کنید.",
          )}
        </p>
      )}
      {!stage.sources.length && (
        <button
          className="text-button"
          disabled={locked || hasDraft}
          onClick={onRefreshEntrants}
        >
          {t("Refresh entrant list", "به‌روز کردن فهرست ورودی")}
        </button>
      )}
      {locked && <p className="structure-lock-note">{lockReason}</p>}
      <div className="two-columns">
        {(
          [
            ["groupCount", t("Groups", "گروه‌ها"), 1, 128],
            ["meetings", t("Meetings", "تعداد رویارویی"), 1, 12],
            ["rounds", t("Rounds", "دورها"), 1, 100],
            ["capacity", t("Match capacity", "ظرفیت دیدار"), 2, 512],
          ] as const
        )
          .filter(([key]) => key !== "groupCount" || stage.format === "groups")
          .map(([key, label, min, max]) => (
            <Field key={key} label={label}>
              <input
                type="number"
                disabled={
                  locked ||
                  hasDraft ||
                  (key === "groupCount" && Array.isArray(stage.config.groups))
                }
                min={min}
                max={max}
                value={
                  key === "groupCount" && Array.isArray(stage.config.groups)
                    ? stage.config.groups.length
                    : stage.config[key]
                }
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isInteger(value) && value >= min && value <= max)
                    onEdit({ config: { ...stage.config, [key]: value } });
                }}
              />
            </Field>
          ))}
      </div>
      {stage.format === "groups" && Array.isArray(stage.config.groups) && (
        <p className="muted">
          {t(
            "Manual group composition fixes the group count. Restore automatic group composition before changing this count.",
            "در چیدمان دستی، تعداد گروه‌ها از گروه‌های تعیین‌شده به دست می‌آید. برای تغییر این تعداد، ابتدا چیدمان خودکار گروه‌ها را بازگردانید.",
          )}
        </p>
      )}
      <Field label={t("Draw seed", "بذر قرعه")}>
        <input
          disabled={locked || hasDraft}
          key={stage.id + stage.config.seed}
          defaultValue={stage.config.seed}
          maxLength={240}
          onBlur={(event) => {
            if (event.target.value !== stage.config.seed)
              onEdit({ config: { ...stage.config, seed: event.target.value } });
          }}
        />
      </Field>
      <Field label={t("Seeding", "سیدبندی")}>
        <select
          value={stage.config.seeding}
          disabled={locked || hasDraft}
          onChange={(event) =>
            onEdit({
              config: {
                ...stage.config,
                seeding: event.target.value as Stage["config"]["seeding"],
              },
            })
          }
        >
          {[
            ["ranked", "Ranked", "رتبه‌بندی"],
            ["random", "Random", "تصادفی"],
            ["snake", "Snake", "مارپیچی"],
            ["manual", "Manual order", "ترتیب دستی"],
          ].map(([id, en, fa]) => (
            <option value={id} key={id}>
              {t(en, fa)}
            </option>
          ))}
        </select>
      </Field>
      <label className="check-row">
        <input
          type="checkbox"
          disabled={
            locked || hasDraft || hasThirdPlace || stage.config.fullPlacement
          }
          checked={stage.config.thirdPlace}
          onChange={(event) =>
            onEdit({
              config: { ...stage.config, thirdPlace: event.target.checked },
            })
          }
        />
        {t("Third-place match", "دیدار رده‌بندی")}
      </label>
      {["single-elimination", "double-elimination"].includes(stage.format) && (
        <label className="check-row">
          <input
            type="checkbox"
            disabled={locked || hasDraft}
            checked={!!stage.config.fullPlacement}
            onChange={(event) => {
              const config = { ...stage.config };
              if (event.target.checked) {
                config.fullPlacement = true;
                if (stage.format === "single-elimination")
                  config.thirdPlace = true;
              } else delete config.fullPlacement;
              onEdit({ config });
            }}
          />
          {t("Play for every final place", "بازی برای همه رتبه‌های نهایی")}
        </label>
      )}
      {stage.config.fullPlacement && (
        <p className="muted">
          {t(
            "Entrants eliminated in the same round play placement matches until every final position is decided. Empty slots remain byes. This adds matches to the schedule; geographic third-place rules still target only the third-place match.",
            "شرکت‌کنندگان حذف‌شده در یک دور، دیدارهای رده‌بندی را تا تعیین همه رتبه‌ها ادامه می‌دهند. جایگاه خالی استراحت می‌ماند. این حالت دیدارهای بیشتری به برنامه می‌افزاید؛ قوانین جغرافیایی رده‌بندی سوم همچنان فقط دیدار سوم را هدف می‌گیرند.",
          )}
        </p>
      )}
      {["single-elimination", "double-elimination"].includes(stage.format) && (
        <fieldset disabled={locked || hasDraft}>
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!stage.config.aggregate}
              onChange={(event) => {
                const config = { ...stage.config };
                if (event.target.checked)
                  config.aggregate = {
                    version: 1,
                    legs: 2,
                    tieBreak: "manual",
                  };
                else delete config.aggregate;
                onEdit({ config });
              }}
            />
            {t("Aggregate legs", "دیدارهای رفت و برگشت")}
          </label>
          {stage.config.aggregate && (
            <>
              <Field label={t("Regulation legs", "تعداد بازی‌های اصلی")}>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={stage.config.aggregate.legs}
                  onChange={(event) => {
                    const legs = Number(event.target.value);
                    if (Number.isInteger(legs) && legs >= 2 && legs <= 8)
                      onEdit({
                        config: {
                          ...stage.config,
                          aggregate: { ...stage.config.aggregate!, legs },
                        },
                      });
                  }}
                />
              </Field>
              <Field label={t("Aggregate tiebreak", "رفع تساوی مجموع")}>
                <select
                  value={stage.config.aggregate.tieBreak}
                  onChange={(event) =>
                    onEdit({
                      config: {
                        ...stage.config,
                        aggregate: {
                          ...stage.config.aggregate!,
                          tieBreak: event.target.value as
                            "manual" | "extra-leg",
                        },
                      },
                    })
                  }
                >
                  <option value="manual">
                    {t("Agreed referee ruling", "رأی توافق‌شده داور")}
                  </option>
                  <option value="extra-leg">
                    {t(
                      "One extra leg, then referee ruling",
                      "یک بازی اضافه، سپس رأی داور",
                    )}
                  </option>
                </select>
              </Field>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!stage.config.aggregate.awayGoals}
                  onChange={(event) => {
                    const aggregate = { ...stage.config.aggregate! };
                    if (event.target.checked) aggregate.awayGoals = true;
                    else delete aggregate.awayGoals;
                    onEdit({ config: { ...stage.config, aggregate } });
                  }}
                />
                {t(
                  "Use regulation away goals to break ties",
                  "رفع تساوی با گل خارج از خانه در بازی‌های اصلی",
                )}
              </label>
              <p className="muted">
                {t(
                  "Use highest-score or lowest-score rules. Each tie keeps 2 to 8 leg results and advances only after its final aggregate. Optional away-goal tiebreaks require highest-score rules and an even leg count, with alternating hosts. They apply before an extra leg and never count extra-leg away goals.",
                  "از قانون بیشترین یا کمترین امتیاز استفاده کنید. هر دیدار نتیجه ۲ تا ۸ بازی را نگه می‌دارد و تنها پس از مجموع نهایی صعود می‌دهد. رفع تساوی اختیاری با گل خارج از خانه به قانون بیشترین امتیاز، تعداد زوج بازی و میزبانی یکی‌درمیان نیاز دارد. این قاعده پیش از بازی اضافه اعمال می‌شود و گل خارج از خانه در بازی اضافه را حساب نمی‌کند.",
                )}
              </p>
            </>
          )}
        </fieldset>
      )}
      <label className="check-row">
        <input
          type="checkbox"
          disabled={locked || hasDraft || hasReset}
          checked={stage.config.grandFinalReset}
          onChange={(event) =>
            onEdit({
              config: {
                ...stage.config,
                grandFinalReset: event.target.checked,
              },
            })
          }
        />
        {t("Double elimination final reset", "بازنشانی فینال دو حذفی")}
      </label>
      {hasReset && (
        <p className="muted">
          {t(
            "To disable the reset final, turn off its protections, preview the draw, and apply the rules first.",
            "برای غیرفعال کردن فینال تکراری، ابتدا محدودیت‌های آن را غیرفعال کنید، پیش‌نمایش قرعه را ببینید و قوانین را اعمال کنید.",
          )}
        </p>
      )}
      <div className="form-stack">
        <button
          className="button primary"
          disabled={locked || hasDraft}
          onClick={onDraw}
        >
          <Shuffle size={16} />
          {t("Generate draw", "ساخت قرعه")}
        </button>
        <button
          className="button secondary"
          disabled={hasDraft}
          onClick={onAdvance}
        >
          <Play size={16} />
          {t("Advance / next round", "صعود / دور بعد")}
        </button>
        {canReset && (
          <button className="text-button" onClick={onReset}>
            <RotateCcw size={15} />
            {t("Reset unplayed draw", "بازنشانی قرعه بدون نتیجه")}
          </button>
        )}
      </div>
      {hasDraft && (
        <p className="muted">
          {t(
            "Apply or discard connection and draw edits before changing settings or generating matches.",
            "پیش از تغییر تنظیمات یا ساخت دیدارها، تغییرات اتصال و قرعه را اعمال یا کنار بگذارید.",
          )}
        </p>
      )}
    </aside>
  );
}
