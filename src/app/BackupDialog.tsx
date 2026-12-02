import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { repository, type LibraryEntry } from "../persistence";
import { downloadFile, exportArchive } from "../sharing";
import { ErrorText, Field, Modal, Notice } from "../components/ui";
import { useI18n } from "../i18n";

export function BackupDialog({
  entry,
  unlockedSecret,
  onClose,
  onSaved,
}: {
  entry: LibraryEntry;
  unlockedSecret?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [encrypted, setEncrypted] = useState(entry.protected);
  const [includeHistory, setIncludeHistory] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef(true);
  const pending = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const secret = entry.protected
    ? unlockedSecret || password
    : encrypted
      ? password
      : undefined;
  async function backup() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const document = await repository.load(
        entry.id,
        entry.protected ? secret : undefined,
      );
      if (!active.current) return;
      const history = includeHistory
        ? await repository.exportHistory(
            document.id,
            document.revision,
            entry.protected ? secret : undefined,
          )
        : undefined;
      if (!active.current) return;
      const bytes = await exportArchive(document, secret, history);
      if (!active.current) return;
      downloadFile(bytes, `${document.slug || "tournament"}-backup.tourney`);
      setDownloaded(true);
      setPassword("");
      await repository.markBackup(document.id, document.revision);
      if (active.current) await onSaved();
    } catch (failure) {
      if (active.current) setError(failure);
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }
  return (
    <Modal title={t("Download backup", "دریافت پشتیبان")} onClose={onClose}>
      <p>
        <bdi dir="auto">{entry.title}</bdi>
      </p>
      <ErrorText error={error} />
      {downloaded ? (
        <Notice>
          {t(
            "Backup downloaded. Keep this file somewhere safe.",
            "پشتیبان دریافت شد. فایل را در جای امن نگه دارید.",
          )}
        </Notice>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void backup();
          }}
        >
          <p>
            {t(
              "This backup includes private tournament details. Protected tournaments always export an encrypted backup.",
              "این پشتیبان شامل اطلاعات خصوصی مسابقات است. پشتیبان مسابقات رمزدار همیشه رمزگذاری می‌شود.",
            )}
          </p>
          <p>
            {t(
              "Backups contain saved changes only.",
              "پشتیبان فقط شامل تغییراتی است که ذخیره کرده‌اید.",
            )}
          </p>
          {!entry.protected && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={encrypted}
                disabled={busy}
                onChange={(event) => setEncrypted(event.target.checked)}
              />
              {t("Encrypt backup", "رمزگذاری پشتیبان")}
            </label>
          )}
          {(entry.protected || encrypted) &&
            !(entry.protected && unlockedSecret) && (
              <Field
                label={
                  entry.protected
                    ? t("Tournament password", "رمز مسابقات")
                    : t("Backup password", "رمز پشتیبان")
                }
              >
                <input
                  type="password"
                  value={password}
                  minLength={8}
                  maxLength={1024}
                  required
                  autoComplete={
                    entry.protected ? "current-password" : "new-password"
                  }
                  disabled={busy}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>
            )}
          <label className="check-row">
            <input
              type="checkbox"
              checked={includeHistory}
              disabled={busy}
              onChange={(event) => setIncludeHistory(event.target.checked)}
            />
            {t("Include revision history", "افزودن تاریخچه نسخه‌ها")}
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              {t("Cancel", "انصراف")}
            </button>
            <button
              className="button primary"
              disabled={
                busy ||
                ((entry.protected || encrypted) &&
                  (!secret || secret.length < 8))
              }
            >
              <Download size={16} />
              {busy
                ? t("Preparing...", "در حال آماده‌سازی...")
                : t("Download backup", "دریافت پشتیبان")}
            </button>
          </div>
        </form>
      )}
      {downloaded && (
        <div className="modal-actions">
          <button className="button primary" onClick={onClose}>
            {t("Done", "انجام شد")}
          </button>
        </div>
      )}
    </Modal>
  );
}
