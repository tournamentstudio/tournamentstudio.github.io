import { z } from "zod";
import { sourceMessage, translate as translateMessage } from "./translate";
import { customFieldTranslations } from "./custom-field-messages";
import type { GroupDrawIssue, Locale } from "../domain/types";
import { groupDrawIssueText } from "../domain/draw";
import { knockoutDrawIssueText } from "../domain/knockout-draw";
import { diagnosticTranslations } from "./diagnostic-messages";
import { generatedMatchLabel } from "./match-labels";
import { tabularTranslations } from "./tabular-messages";
import { portableTranslations } from "./portable-messages";
import { backgroundTranslations } from "./background-messages";
import { themeTranslations } from "./theme-messages";
import { interactionTranslations } from "./interaction-messages";
import { collectionTranslations } from "./collection-messages";
import { scheduleTranslations } from "./schedule-messages";
import { competitionTranslations } from "./competition-messages";
import { golTranslations } from "./gol-messages";
import { swissTranslations } from "./swiss-messages";
import { playerTranslations } from "./player-messages";
import { predictionTranslations } from "./prediction-messages";
import { signatureTranslations } from "./signature-messages";
import { routeTranslations } from "./route-messages";
import { aggregateLadderTranslations } from "./aggregate-ladder-messages";
import {
  advancementTranslations,
  diagnosticTemplates,
} from "./diagnostic-templates";

const messages: Record<string, string> = {
  "Choose a .tourney, JSON, or text file.":
    "یک فایل .tourney، JSON یا متنی انتخاب کنید.",
  "Choose an earlier copy of this tournament.":
    "نسخه‌ای قدیمی‌تر از همین مسابقات انتخاب کنید.",
  "Choose an earlier saved revision of this tournament.":
    "نسخه‌ای قدیمی‌تر از نسخه‌های ذخیره‌شده همین مسابقات انتخاب کنید.",
  "This copy differs from the saved revision or selected privacy. Check the privacy choice or send a full snapshot.":
    "این کپی با نسخه ذخیره‌شده یا نوع اطلاعات انتخاب‌شده متفاوت است. نوع اطلاعات ارسالی را بررسی کنید یا نسخه کامل بفرستید.",
  "The selected recipient copy no longer matches this update. Review it again.":
    "نسخه انتخاب‌شده گیرنده دیگر با این به‌روزرسانی همسان نیست. دوباره آن را بررسی کنید.",
  "Enter a valid score for each participant in every set.":
    "برای هر شرکت‌کننده در هر ست، امتیاز معتبر وارد کنید.",
  "The setup draft is too large to save.":
    "حجم پیش‌نویس تنظیمات برای ذخیره‌سازی بیش از حد مجاز است.",
  "FIDE Dutch does not support forbidden-pair rules.":
    "روش داچ فیده از قوانین رویارویی ممنوع پشتیبانی نمی‌کند.",
  "Load the Dutch pairing engine before generating pairings.":
    "پیش از ساخت جفت‌ها، موتور جفت‌سازی داچ را بارگذاری کنید.",
  "Use a valid PNG, JPEG or WebP image with supported dimensions.":
    "از تصویر معتبر PNG، JPEG یا WebP با ابعاد پشتیبانی‌شده استفاده کنید.",
  ...customFieldTranslations,
  ...diagnosticTranslations,
  ...advancementTranslations,
  ...tabularTranslations,
  ...portableTranslations,
  ...backgroundTranslations,
  ...themeTranslations,
  ...interactionTranslations,
  ...collectionTranslations,
  ...scheduleTranslations,
  ...competitionTranslations,
  ...golTranslations,
  ...swissTranslations,
  ...playerTranslations,
  ...predictionTranslations,
  ...signatureTranslations,
  ...routeTranslations,
  ...aggregateLadderTranslations,
};
const terms: Record<string, string> = {
  meetings: "تعداد دیدارها",
  rounds: "تعداد دورها",
  groupCount: "تعداد گروه‌ها",
  capacity: "ظرفیت",
  advanceCount: "تعداد صعودکنندگان",
  participant: "شرکت‌کننده",
  stage: "مرحله",
  match: "بازی",
  resource: "منبع",
  scene: "صحنه",
};
const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
interface MessagePattern {
  expression: RegExp;
  render: (values: string[]) => string;
}
function pattern(
  template: string,
  render: MessagePattern["render"],
): MessagePattern {
  const pieces = template.split(/\{\d+\}/);
  return {
    expression: new RegExp(
      `^${pieces.map(escapeRegExp).join("([\\s\\S]+?)")}$`,
    ),
    render,
  };
}
const patterns: MessagePattern[] = Object.entries(diagnosticTemplates).map(
  ([en, fa]) =>
    pattern(en, (values) =>
      fa.replace(/\{(\d+)\}/g, (_, index: string) => {
        const value = values[Number(index)] ?? "";
        return (
          terms[value] ??
          (/^-?\d+$/.test(value)
            ? Number(value).toLocaleString("fa")
            : generatedMatchLabel({ label: value }, "fa"))
        );
      }),
    ),
);

const groupCodes =
  "stage format schema manual duplicatePot duplicateEntrant unknownEntrant duplicateRestriction source count groupCount gsl invalidEntrants emptyPot potSize incompletePots missingRegion missingOrganization regionCapacity organizationCapacity infeasible exhausted manualInvalid".split(
    " ",
  );
const knockoutCodes =
  "stage format schema duplicatePot duplicateEntrant unknownEntrant duplicateRestriction source count invalidEntrants emptyPot incompletePots missingRegion missingOrganization protectedCount protectedConflict byeConflict fixedConflict fixedAssignment capacity infeasible exhausted separationField duplicateSeparation separationRound separationCapacity separationFixed separationInfeasible losersFormat duplicateLosersSeparation losersRound losersFixed losersCapacity losersInfeasible duplicateFinalsSeparation finalsFormat resetUnavailable thirdPlaceUnavailable finalsCapacity thirdPlaceFixed finalsInfeasible missingLocation distanceFinals distanceFixed distanceInfeasible venueMissing venueTarget venueLocation venueFixed venueNoPosition venueInfeasible venueDistance".split(
    " ",
  );

function registerDrawMessages(
  codes: string[],
  translate: (issue: GroupDrawIssue, locale?: Locale) => string,
) {
  for (const code of codes) {
    const template = translate({ code, values: ["{0}", "{1}", "{2}", "{3}"] });
    if (template.includes("{0}")) {
      patterns.push(
        pattern(template, (values) => translate({ code, values }, "fa")),
      );
    } else messages[template] = translate({ code, values: [] }, "fa");
  }
}
registerDrawMessages(groupCodes, groupDrawIssueText);
registerDrawMessages(knockoutCodes, knockoutDrawIssueText);
const prefixes = Object.keys(messages).sort((a, b) => b.length - a.length);

function schemaMessage(message: string): string | undefined {
  let match = /^Invalid input: expected (.+), received (.+)$/.exec(message);
  if (match)
    return `نوع داده باید ${schemaType(match[1])} باشد؛ مقدار دریافت‌شده: ${schemaType(match[2])}.`;
  match =
    /^Too (small|big): expected (.+?) to (?:(?:have|be) )?([<>]=?)(\d+)(?: (items|characters))?$/.exec(
      message,
    );
  if (match)
    return `مقدار ${schemaType(match[2])} باید ${{ ">=": "حداقل", "<=": "حداکثر", ">": "بیشتر از", "<": "کمتر از" }[match[3]]} ${Number(match[4]).toLocaleString("fa")} ${match[5] === "items" ? "عضو" : match[5] === "characters" ? "نویسه" : "باشد"}.`;
  match = /^Invalid (?:option|value): expected (?:one of )?(.+)$/.exec(message);
  if (match) return `مقدار باید یکی از گزینه‌های مجاز باشد: ${match[1]}`;
  match = /^Unrecognized keys?: (.+)$/.exec(message);
  if (match) return `کلیدهای ناشناخته: ${match[1]}`;
  if (message === "Invalid input") return "داده ورودی نامعتبر است.";
  return undefined;
}
function schemaType(type: string): string {
  return (
    (
      {
        string: "متن",
        number: "عدد",
        boolean: "مقدار منطقی",
        array: "فهرست",
        object: "شیء",
        undefined: "تعریف‌نشده",
        null: "تهی",
        int: "عدد صحیح",
      } as Record<string, string>
    )[type] ?? type
  );
}

/** Translate display text only. Stored errors, labels, and hashes stay unchanged. */
export function localizedDiagnostic(
  error: unknown,
  locale: Locale = "en",
): string {
  if (locale === "en")
    return sourceMessage(
      error instanceof Error ? error.message : String(error),
    );
  if (locale !== "fa") {
    if (error instanceof z.ZodError) {
      const language =
        locale === "zh" ? "zhCN" : locale === "pt" ? "ptBR" : locale;
      const render = z.locales[language]().localeError;
      return error.issues
        .map((issue) => {
          const message = render(issue as Parameters<typeof render>[0]);
          return `${issue.path.length ? `${issue.path.join(".")}: ` : ""}${message || issue.message}`;
        })
        .join("\n");
    }
    const text = sourceMessage(
      error instanceof Error ? error.message : String(error),
    );
    return translateOtherDiagnostic(text, locale);
  }
  if (error instanceof z.ZodError) {
    const translate = z.locales.fa().localeError;
    return error.issues
      .map((issue) => {
        const message = translate(issue as Parameters<typeof translate>[0]);
        return `${issue.path.length ? `${issue.path.join(".")}: ` : ""}${message || issue.message}`;
      })
      .join("\n");
  }
  const text = sourceMessage(
    error instanceof Error ? error.message : String(error),
  );
  const legacy = translateText(text);
  if (legacy !== text && !legacy.startsWith("جزئیات خطا به زبان اصلی:"))
    return legacy;
  const translated = translateMessage(locale, text);
  return translated !== text ? translated : legacy;
}

function translateOtherDiagnostic(text: string, locale: Locale): string {
  if (text.length > 32768) return text;
  const schema = /^Invalid tournament at (.+?): ([\s\S]+)$/.exec(text);
  if (schema)
    return translateMessage(
      locale,
      `Invalid tournament at ${schema[1]}: ${translateOtherDiagnostic(schema[2], locale)}`,
    );
  const schemaDetail = localizedSchemaText(text, locale);
  if (schemaDetail) return schemaDetail;
  const translated = translateMessage(locale, text);
  if (translated !== text) return translated;
  if (text.length <= 32768) {
    for (const prefix of prefixes) {
      if (text.startsWith(`${prefix} `))
        return `${translateMessage(locale, prefix)} ${translateOtherDiagnostic(text.slice(prefix.length + 1), locale)}`;
    }
  }
  return text;
}
function localizedSchemaText(text: string, locale: Locale): string | undefined {
  const language = locale === "zh" ? "zhCN" : locale === "pt" ? "ptBR" : locale;
  const format = z.locales[language]().localeError;
  const render = (issue: Parameters<typeof format>[0]) => {
    const result = format(issue);
    return typeof result === "string" ? result : result?.message;
  };
  const type = /^Invalid input: expected (\w+), received (\w+)$/.exec(text);
  if (type) {
    const examples: Record<string, unknown> = {
      string: "",
      number: 0,
      boolean: false,
      array: [],
      object: {},
      null: null,
      undefined: undefined,
      NaN: NaN,
    };
    if (Object.hasOwn(examples, type[2]))
      return (
        render({
          code: "invalid_type",
          expected: type[1],
          input: examples[type[2]],
        } as Parameters<typeof render>[0]) || undefined
      );
  }
  const size =
    /^Too (small|big): expected (.+?) to (?:(?:have|be) )?([<>]=?)(\d+)(?: (items|characters))?$/.exec(
      text,
    );
  if (size)
    return (
      render({
        code: size[1] === "small" ? "too_small" : "too_big",
        origin: size[2],
        minimum: Number(size[4]),
        maximum: Number(size[4]),
        inclusive: size[3].includes("="),
        input: undefined,
      } as Parameters<typeof render>[0]) || undefined
    );
  const option = /^Invalid (?:option|value): expected (?:one of )?(.+)$/.exec(
    text,
  );
  if (option)
    return (
      render({
        code: "invalid_value",
        values: option[1]
          .split("|")
          .map((value) => value.replace(/^"|"$/g, "")),
      } as Parameters<typeof render>[0]) || undefined
    );
  return undefined;
}
function translateText(text: string): string {
  if (text.length > 32768) return `جزئیات خطا به زبان اصلی: ${text}`;
  if (messages[text]) return messages[text];
  const schema = /^Invalid tournament at (.+?): ([\s\S]+)$/.exec(text);
  if (schema)
    return `داده مسابقات در ${schema[1]} نامعتبر است: ${schemaMessage(schema[2]) ?? schema[2]}`;
  for (const item of patterns) {
    const match = item.expression.exec(text);
    if (match) return item.render(match.slice(1));
  }
  for (const prefix of prefixes) {
    if (text.startsWith(`${prefix} `))
      return `${messages[prefix]} ${translateText(text.slice(prefix.length + 1))}`;
  }
  const translatedSchema = schemaMessage(text);
  if (translatedSchema) return translatedSchema;
  if (!/[A-Za-z]/.test(text) || /[\u0600-\u06ff]/.test(text)) return text;
  return `جزئیات خطا به زبان اصلی: ${text}`;
}
