import { useEffect, useState } from "react";
import { HardDrive, ShieldCheck, Download } from "lucide-react";
import { repository, type LibraryEntry } from "../persistence";
import { Field, Notice, ErrorText } from "../components/ui";
import { useI18n } from "../i18n";
import { sourceMessage, translate } from "../i18n/translate";
import { formatBytes } from "../i18n/quantities";
import { StatusControl } from "./Rules";
import type { EditorProps } from "./Participants";
import { BackupReminderSettings } from "./BackupReminders";
import { VaultInactivitySettings } from "./VaultInactivity";

export function StorageHealth({
  entries,
  onBackup,
  onOpen,
}: {
  entries: LibraryEntry[];
  onBackup: (entry: LibraryEntry) => void;
  onOpen: (id: string) => void;
}) {
  const { t, date, locale } = useI18n();
  const [health, setHealth] =
    useState<Awaited<ReturnType<typeof repository.storageHealth>>>();
  const [error, setError] = useState<unknown>();
  const [answer, setAnswer] = useState("");
  useEffect(() => {
    void repository.storageHealth().then(setHealth).catch(setError);
  }, []);
  async function persist() {
    try {
      const granted = await repository.requestPersistence();
      setAnswer(
        granted
          ? t(
              "Persistent storage granted. Continue keeping file backups.",
              "مرورگر اجازه ذخیره‌سازی پایدار را داد. همچنان فایل پشتیبان نگه دارید.",
            )
          : t(
              "The browser did not grant persistence. Export backups regularly.",
              "مرورگر اجازه ذخیره‌سازی پایدار را نداد. مرتب فایل پشتیبان بگیرید.",
            ),
      );
      setHealth(await repository.storageHealth());
    } catch (e) {
      setError(e);
    }
  }
  const bytes = (v: number) => formatBytes(v, locale, "megabyte");
  return (
    <div className="content-page">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            {t("YOUR DATA, YOUR DEVICE", "داده شما، دستگاه شما")}
          </div>
          <h1>{t("Storage health", "وضعیت ذخیره‌سازی")}</h1>
          <p>
            {t(
              "See what is saved and keep a way back.",
              "داده‌های ذخیره‌شده و وضعیت پشتیبان‌ها را بررسی کنید.",
            )}
          </p>
        </div>
        <HardDrive size={34} />
      </header>
      <ErrorText error={error} />
      <div className="stat-grid">
        <article className="stat-card">
          <HardDrive size={21} />
          <strong>{health ? bytes(health.usage) : "..."}</strong>
          <span>{t("Origin storage in use", "فضای اشغال‌شده این سایت")}</span>
        </article>
        <article className="stat-card">
          <Download size={21} />
          <strong>{health ? bytes(health.quota) : "..."}</strong>
          <span>{t("Browser quota estimate", "برآورد سقف فضای مرورگر")}</span>
        </article>
        <article className="stat-card">
          <ShieldCheck size={21} />
          <strong>
            {health?.persistent
              ? t("Granted", "مجاز")
              : t("Not granted", "مجاز نشده")}
          </strong>
          <span>{t("Persistent storage", "ذخیره پایدار")}</span>
        </article>
      </div>
      <section className="panel">
        <h2>
          {t(
            "Local does not mean indestructible.",
            "ذخیره محلی هم ممکن است از دست برود.",
          )}
        </h2>
        <p>
          {t(
            "Clearing browser data, changing your browser profile, private browsing, or losing this device can remove access to tournaments. Export .tourney backups from each tournament’s Share Center.",
            "پاک کردن داده‌های مرورگر، تغییر نمایه مرورگر، مرور خصوصی یا از دست دادن دستگاه می‌تواند باعث از دست رفتن دسترسی به مسابقات شود. از مرکز اشتراک هر دوره مسابقات، یک فایل پشتیبان .tourney بگیرید.",
          )}
        </p>
        <button className="button primary" onClick={persist}>
          {t("Request persistent storage", "درخواست ذخیره پایدار")}
        </button>
        {answer && <Notice>{translate(locale, sourceMessage(answer))}</Notice>}
      </section>
      <BackupReminderSettings />
      <VaultInactivitySettings />
      <section className="panel">
        <h3>{t("Backup record", "سوابق پشتیبان")}</h3>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("Tournament", "مسابقات")}</th>
                <th>{t("Last saved", "آخرین ذخیره")}</th>
                <th>{t("Last manual backup", "آخرین پشتیبان دستی")}</th>
                <th>{t("Actions", "عملیات")}</th>
              </tr>
            </thead>
            <tbody>
              {entries
                .filter((e) => !e.trashedAt)
                .map((e) => (
                  <tr key={e.id}>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => onOpen(e.id)}
                      >
                        <bdi dir="auto">{e.title}</bdi>
                      </button>
                    </td>
                    <td>{date(e.updatedAt)}</td>
                    <td>
                      {e.lastBackupAt
                        ? date(e.lastBackupAt)
                        : t("No backup recorded", "پشتیبان ثبت نشده")}
                    </td>
                    <td>
                      <button
                        className="button secondary"
                        onClick={() => onBackup(e)}
                      >
                        <Download size={16} />
                        {t("Download backup", "دریافت پشتیبان")}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
export function Settings({
  tournament: doc,
  onChange,
  onProtect,
  isProtected,
  onLock,
}: {
  onProtect: (secret: string) => Promise<void>;
  isProtected: boolean;
  onLock: () => void;
} & EditorProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState({
    title: doc.title,
    subtitle: doc.subtitle,
    description: doc.description,
    timezone: doc.timezone,
    eventName: String(doc.metadata.eventName ?? ""),
  });
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<unknown>();
  async function protect() {
    try {
      await onProtect(secret);
      setSecret("");
    } catch (e) {
      setError(e);
    }
  }
  return (
    <div className="panel-content narrow-content">
      <div className="section-heading">
        <h2>{t("Tournament settings", "تنظیمات مسابقات")}</h2>
        <button
          className="button primary"
          onClick={() => {
            const { eventName, ...values } = draft;
            onChange(
              { ...doc, ...values, metadata: { ...doc.metadata, eventName } },
              t("Update settings", "به‌روزرسانی تنظیمات"),
            );
          }}
        >
          {t("Save settings", "ذخیره تنظیمات")}
        </button>
      </div>
      <ErrorText error={error} />
      <div className="form-stack">
        {[
          ["title", t("Title", "عنوان")],
          ["subtitle", t("Subtitle", "زیرعنوان")],
          ["timezone", t("Timezone (IANA name)", "منطقه زمانی (نام IANA)")],
          [
            "eventName",
            t("Event or season collection", "مجموعه رویداد یا فصل"),
          ],
        ].map(([key, label]) => (
          <Field label={label} key={key}>
            <input
              dir={key === "timezone" ? "ltr" : "auto"}
              value={draft[key as keyof typeof draft]}
              maxLength={180}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            />
          </Field>
        ))}
        <Field label={t("Private description", "شرح خصوصی")}>
          <textarea
            dir="auto"
            rows={4}
            maxLength={5000}
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
          />
        </Field>
        <StatusControl tournament={doc} onChange={onChange} />
        <div className="panel inset-panel">
          <h3>{t("Privacy & vault", "حریم خصوصی و گاوصندوق")}</h3>
          {isProtected ? (
            <>
              <Notice>
                {t(
                  "This tournament and its local revisions are encrypted. The secret is held only in this tab while unlocked. Locking clears the open document.",
                  "مسابقات و نسخه‌های محلی رمزگذاری شده‌اند. رمز فقط هنگام باز بودن در حافظه این زبانه است. قفل کردن داده باز را پاک می‌کند.",
                )}
              </Notice>
              <button className="button primary" onClick={onLock}>
                {t("Lock tournament now", "قفل کردن مسابقات")}
              </button>
            </>
          ) : (
            <>
              <p>
                {t(
                  "Standard local mode is visible to anyone using this browser profile. Protect the document and its saved revisions with a separate secret.",
                  "حالت محلی عادی برای هرکس در این پروفایل مرورگر قابل مشاهده است. داده و نسخه‌ها را با رمز جداگانه محافظت کنید.",
                )}
              </p>
              <Field label={t("New vault secret", "رمز جدید گاوصندوق")}>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                />
              </Field>
              <button
                className="button primary"
                disabled={secret.length < 8}
                onClick={protect}
              >
                {t(
                  "Encrypt tournament & history",
                  "رمزگذاری مسابقات و تاریخچه",
                )}
              </button>
            </>
          )}
          <p className="muted">
            {t(
              "There is no password recovery. Anyone using an already-unlocked session can access its content.",
              "امکان بازنشانی رمز وجود ندارد. هرکس به مرورگرِ باز و قفل‌نشده دسترسی داشته باشد، می‌تواند اطلاعات را ببیند.",
            )}
          </p>
          <VaultInactivitySettings />
        </div>
      </div>
    </div>
  );
}
