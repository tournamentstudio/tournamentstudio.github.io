import { useMemo, useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import type { Tournament } from "../domain/types";
import {
  planTransfer,
  type TransferPurpose,
  type TransferRequest,
} from "../sharing/transfer-plan";
import { ErrorText, Field, Notice } from "../components/ui";
import { useI18n } from "../i18n";
import { formatBytes } from "../i18n/quantities";
import {
  RecipientCopyPicker,
  type RecipientReference,
} from "./RecipientCopyPicker";

export type { TransferRequest } from "../sharing/transfer-plan";

export function TransferAssistant({
  tournament,
  busy,
  onSettingsChange,
  onTransfer,
  unlockedSecret,
}: {
  tournament: Tournament;
  busy: boolean;
  onSettingsChange: () => void;
  onTransfer: (request: TransferRequest) => Promise<void>;
  unlockedSecret?: string;
}) {
  const { t, locale } = useI18n();
  const [purpose, setPurpose] = useState<TransferPurpose>("snapshot");
  const [privateData, setPrivateData] = useState(false);
  const [secret, setSecret] = useState("");
  const [baseRevision, setBaseRevision] = useState<number>();
  const [revisionChoice, setRevisionChoice] = useState(0);
  const [reference, setReference] = useState<{
    document: Tournament;
    value: RecipientReference;
  }>();
  const selectedReference =
    reference?.document.id === tournament.id ? reference.value : undefined;
  const estimate = useMemo(() => {
    try {
      return {
        plan: planTransfer(tournament, purpose, privateData),
        error: undefined,
      };
    } catch (error) {
      return { plan: undefined, error };
    }
  }, [tournament, purpose, privateData]);
  const plan = estimate.plan;
  const reasons = {
    private: t(
      "Use an encrypted private file and send its secret separately.",
      "از فایل خصوصی رمزگذاری‌شده استفاده کنید و رمز را جداگانه بفرستید.",
    ),
    history: t(
      "A private archive includes saved revisions for recovery. Keep its secret separately.",
      "بایگانی خصوصی شامل نسخه‌های ذخیره‌شده برای بازیابی است. رمز را جداگانه نگه دارید.",
    ),
    recipe: t(
      "The template includes stages and advancement rules, with numbered entrants instead of names or results.",
      "الگو شامل مراحل و قوانین صعود است. نام‌ها و نتایج با شرکت‌کنندگان شماره‌دار جایگزین می‌شوند.",
    ),
    update: t(
      "Choose the revision your recipient already has. They review the changes before applying them; conflicting changes need a saved earlier revision.",
      "نسخه‌ای را انتخاب کنید که گیرنده از قبل دارد. گیرنده تغییرات را پیش از ثبت بررسی می‌کند. برای بررسی تغییرات ناسازگار، نسخه قبلی باید در تاریخچه موجود باشد.",
    ),
    small: t(
      "Send the link to open a copy of the current results. Later changes are not sent automatically.",
      "با ارسال پیوند، گیرنده نسخه‌ای از نتایج فعلی را باز می‌کند. تغییرات بعدی خودکار ارسال نمی‌شوند.",
    ),
    medium: t(
      "Send this code in a message. The recipient pastes it into Import & restore to open the current results.",
      "کد را در پیام بفرستید. گیرنده آن را در «وارد کردن و بازیابی» می‌چسباند تا نتایج فعلی را باز کند.",
    ),
    large: t(
      "Use a public file to avoid link and message size limits. Organizer details remain excluded.",
      "برای دور زدن محدودیت اندازه پیوند و پیام، فایل عمومی بفرستید. اطلاعات خصوصی برگزارکننده در این فایل قرار نمی‌گیرد.",
    ),
  };
  const purposeDescriptions = {
    snapshot: t("Current tournament and results", "مسابقات و نتایج فعلی"),
    recipe: t(
      "Tournament setup without names or results",
      "تنظیمات مسابقات بدون نام و نتیجه",
    ),
    update: t("Changes since an earlier revision", "تغییرها از نسخه قبلی"),
    backup: t("A backup for myself", "پشتیبان برای خودم"),
  };
  return (
    <section className="panel transfer-guide">
      <div className="section-heading">
        <h3>
          <ArrowRightLeft size={20} />{" "}
          {t("What would you like to send?", "چه چیزی می‌خواهید بفرستید؟")}
        </h3>
      </div>
      <div className="two-columns">
        <Field
          label={t(
            "What do you want to transfer?",
            "چه چیزی را منتقل می‌کنید؟",
          )}
          hint={purposeDescriptions[purpose]}
        >
          <select
            value={purpose}
            onChange={(event) => {
              onSettingsChange();
              setPurpose(event.target.value as TransferPurpose);
              setReference(undefined);
              setBaseRevision(undefined);
            }}
          >
            <option value="snapshot">
              {t("Tournament copy", "نسخه مسابقات")}
            </option>
            <option value="recipe">
              {t("Tournament template", "الگوی مسابقات")}
            </option>
            <option value="update" disabled={tournament.revision < 2}>
              {t("Update packet", "بسته به‌روزرسانی")}
            </option>
            <option value="backup">
              {t("Private backup", "پشتیبان خصوصی")}
            </option>
          </select>
        </Field>
        {(purpose === "snapshot" || purpose === "update") && (
          <Field
            label={t("Transfer privacy", "اطلاعات ارسالی")}
            hint={
              privateData
                ? t(
                    "For an organizer: all private details",
                    "برای برگزارکننده: همه جزئیات خصوصی",
                  )
                : t(
                    "For spectators: results and schedule",
                    "برای تماشاگر: نتایج و برنامه",
                  )
            }
          >
            <select
              value={privateData ? "private" : "public"}
              onChange={(event) => {
                onSettingsChange();
                setPrivateData(event.target.value === "private");
                setReference(undefined);
                setBaseRevision(undefined);
              }}
            >
              <option value="public">{t("Public", "عمومی")}</option>
              <option value="private">{t("Private", "خصوصی")}</option>
            </select>
          </Field>
        )}
        {purpose === "update" && (
          <div>
            <RecipientCopyPicker
              tournament={tournament}
              revisionChoice={revisionChoice}
              privateData={privateData}
              unlockedSecret={unlockedSecret}
              disabled={busy}
              selected={selectedReference}
              onReset={() => {
                onSettingsChange();
                setReference(undefined);
                setBaseRevision(undefined);
              }}
              onSelect={(value) => {
                onSettingsChange();
                setBaseRevision(value.revision);
                setReference({ document: tournament, value });
              }}
            />
            <details>
              <summary>
                {t("Enter a revision number instead", "وارد کردن شماره نسخه")}
              </summary>
              <Field
                label={t("Recipient's current revision", "نسخه فعلی گیرنده")}
              >
                <input
                  type="number"
                  min={1}
                  max={tournament.revision - 1}
                  value={baseRevision ?? ""}
                  onChange={(event) => {
                    onSettingsChange();
                    setRevisionChoice((value) => value + 1);
                    setBaseRevision(
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                    );
                    setReference(undefined);
                  }}
                />
              </Field>
            </details>
          </div>
        )}
      </div>
      <ErrorText error={estimate.error} />
      {((privateData && purpose !== "recipe") || purpose === "backup") && (
        <p className="transfer-private-note">
          {t(
            "Includes private notes, rosters, coordinates and referee secrets. Share only with a trusted organizer.",
            "شامل یادداشت‌های خصوصی، فهرست بازیکنان تیم‌ها، مختصات و اطلاعات محرمانه داور است. آن را فقط برای برگزارکننده مورد اعتماد بفرستید.",
          )}
        </p>
      )}
      {plan && (
        <>
          <Notice>
            <strong>
              {plan.method === "file"
                ? t("Recommended: file", "پیشنهاد: فایل")
                : plan.method === "code"
                  ? t("Recommended: text code", "پیشنهاد: کد متنی")
                  : t("Recommended: link", "پیشنهاد: پیوند")}
            </strong>
            <p>{reasons[plan.reason]}</p>
            <p className="muted">
              {t(
                `Current tournament: about ${formatBytes(plan.estimatedBytes, locale)} before encryption or history. Other export types can differ.`,
                `حجم تقریبی مسابقات فعلی: ${formatBytes(plan.estimatedBytes, locale)}، بدون رمزگذاری یا تاریخچه. حجم دیگر خروجی‌ها ممکن است متفاوت باشد.`,
              )}
            </p>
          </Notice>
          {plan.requiresSecret && (
            <Field
              label={t(
                "Transfer secret (8+ characters)",
                "رمز انتقال (حداقل ۸ نویسه)",
              )}
            >
              <input
                type="password"
                autoComplete="new-password"
                value={secret}
                onChange={(event) => {
                  onSettingsChange();
                  setSecret(event.target.value);
                }}
              />
            </Field>
          )}
          <button
            className="button primary"
            disabled={
              busy ||
              (plan.requiresSecret && secret.length < 8) ||
              (purpose === "update" &&
                (baseRevision === undefined ||
                  !Number.isInteger(baseRevision) ||
                  baseRevision < 1 ||
                  baseRevision >= tournament.revision))
            }
            onClick={() =>
              onTransfer({
                purpose,
                privateData:
                  purpose === "backup" || (purpose !== "recipe" && privateData),
                method: plan.method,
                secret: plan.requiresSecret ? secret : undefined,
                baseRevision: baseRevision ?? 0,
                baseHash: selectedReference?.hash,
              })
            }
          >
            {busy
              ? t("Preparing...", "در حال آماده‌سازی...")
              : purpose === "backup"
                ? t("Download encrypted backup", "دریافت پشتیبان رمزگذاری‌شده")
                : purpose === "recipe"
                  ? t("Create template code", "ساخت کد الگو")
                  : purpose === "update"
                    ? t("Create update code", "ساخت کد به‌روزرسانی")
                    : plan.method === "file"
                      ? t("Download tournament file", "دریافت فایل مسابقات")
                      : plan.method === "link"
                        ? t("Create share link", "ساخت پیوند اشتراک")
                        : t("Create share code", "ساخت کد اشتراک")}
          </button>
        </>
      )}
    </section>
  );
}
