import { useLayoutEffect, useRef, useState } from "react";
import type { Tournament } from "../domain/types";
import { repository } from "../persistence";
import {
  readRecipientCopy,
  verifyRecipientCopy,
} from "../sharing/recipient-copy";
import { useI18n } from "../i18n";
import { ErrorText, Field, Notice } from "../components/ui";

export type RecipientReference = Awaited<
  ReturnType<typeof verifyRecipientCopy>
>;

export function RecipientCopyPicker({
  tournament,
  privateData,
  unlockedSecret,
  disabled,
  selected,
  onSelect,
  onReset,
  revisionChoice,
}: {
  tournament: Tournament;
  privateData: boolean;
  unlockedSecret?: string;
  disabled: boolean;
  selected?: RecipientReference;
  onSelect: (reference: RecipientReference) => void;
  onReset: () => void;
  revisionChoice: number;
}) {
  const { t, date, number } = useI18n();
  const [file, setFile] = useState<File>();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<unknown>();
  const [pending, setPending] = useState(false);
  const request = useRef(0);
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    request.current++;
    setPending(false);
    setError(undefined);
    return () => {
      active.current = false;
      request.current++;
    };
  }, [tournament, privateData, revisionChoice]);
  async function inspect() {
    if (!file || pending) return;
    const id = ++request.current;
    onReset();
    const valid = () => active.current && request.current === id;
    setPending(true);
    setError(undefined);
    try {
      const copy = await readRecipientCopy(file, password || undefined);
      if (!valid()) return;
      if (copy.id !== tournament.id || copy.revision >= tournament.revision)
        throw new Error("Choose an earlier copy of this tournament.");
      const base = await repository.loadRevision(
        tournament.id,
        copy.revision,
        unlockedSecret,
      );
      if (!valid()) return;
      const reference = await verifyRecipientCopy(
        tournament,
        copy,
        base,
        privateData,
      );
      if (!valid()) return;
      onSelect(reference);
      setPassword("");
    } catch (failure) {
      if (valid()) setError(failure);
    } finally {
      if (valid()) setPending(false);
    }
  }
  return (
    <div className="recipient-copy-picker">
      <Field
        label={t("Recipient's previous copy", "نسخه قبلی گیرنده")}
        hint={t(
          "Choose the file they already have. Its identity and contents must match your saved history and the selected privacy.",
          "فایلی را انتخاب کنید که گیرنده از قبل دارد. شناسه و محتوای آن باید با نسخه ذخیره‌شده در تاریخچه و انتخاب اطلاعات عمومی یا خصوصی مطابقت داشته باشد.",
        )}
      >
        <input
          type="file"
          accept=".tourney,.json,.txt"
          disabled={disabled || pending}
          onChange={(event) => {
            request.current++;
            onReset();
            setPending(false);
            setError(undefined);
            setPassword("");
            setFile(event.target.files?.[0]);
          }}
        />
      </Field>
      <details>
        <summary>{t("Encrypted file", "فایل رمزگذاری‌شده")}</summary>
        <Field label={t("File password", "رمز فایل")}>
          <input
            type="password"
            autoComplete="off"
            value={password}
            maxLength={1024}
            disabled={disabled || pending}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
      </details>
      <ErrorText error={error} />
      <button
        type="button"
        className="button secondary"
        disabled={!file || disabled || pending}
        onClick={() => void inspect()}
      >
        {pending
          ? t("Checking...", "در حال بررسی...")
          : t("Check previous copy", "بررسی نسخه قبلی")}
      </button>
      {selected && (
        <Notice>
          {t(
            `Verified revision ${number(selected.revision)} from ${date(selected.updatedAt)}.`,
            `نسخه ${number(selected.revision)} به تاریخ ${date(selected.updatedAt)} تأیید شد.`,
          )}
        </Notice>
      )}
    </div>
  );
}
