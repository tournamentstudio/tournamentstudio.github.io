import { Notice } from "../components/ui";
import { useI18n } from "../i18n";
import type { useCreationDraft } from "./use-creation-draft";

export function CreationDraftControls({
  draft,
  protectedMode,
  onRestore,
}: {
  draft: ReturnType<typeof useCreationDraft>;
  protectedMode: boolean;
  onRestore: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="creation-draft-controls">
      {draft.pending ? (
        <Notice>
          <p>
            {draft.recovery.kind === "available"
              ? t(
                  "A setup draft is available in this tab.",
                  "پیش‌نویس تنظیمات در این زبانه موجود است.",
                )
              : t(
                  "This saved setup cannot be restored. Discard it to start a new setup.",
                  "این پیش‌نویس قابل بازیابی نیست. برای شروع تنظیمات تازه، آن را کنار بگذارید.",
                )}
          </p>
          {draft.recovery.kind === "available" && (
            <p dir="auto">{draft.recovery.draft.setup.title}</p>
          )}
          <div className="button-row">
            {draft.recovery.kind === "available" && (
              <button className="button secondary" onClick={onRestore}>
                {t("Resume setup", "ادامه تنظیمات")}
              </button>
            )}
            <button
              className="text-button"
              onClick={(event) => {
                const heading = event.currentTarget
                  .closest(".create-form")
                  ?.querySelector<HTMLElement>("h2");
                if (draft.removeStored())
                  requestAnimationFrame(() => heading?.focus());
              }}
            >
              {t("Discard draft", "کنار گذاشتن پیش‌نویس")}
            </button>
          </div>
        </Notice>
      ) : (
        <>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.enabled}
              disabled={protectedMode}
              onChange={(event) => draft.enable(event.target.checked)}
            />
            {t(
              "Keep a setup draft in this tab",
              "نگهداری پیش‌نویس تنظیمات در این زبانه",
            )}
          </label>
          <p className="creation-guidance">
            {protectedMode
              ? t(
                  "Protected setup stays in memory only. Keep this page open until the tournament is saved.",
                  "در حالت رمزگذاری، پیش‌نویس فقط در حافظه موقت می‌ماند. تا ذخیره مسابقات، این صفحه را باز نگه دارید.",
                )
              : t(
                  "This tab can restore names and settings after a reload. Do not enable this for private setup.",
                  "با این گزینه می‌توانید نام‌ها و تنظیمات را پس از بارگذاری دوباره صفحه بازیابی کنید. برای اطلاعات خصوصی آن را فعال نکنید.",
                )}
          </p>
          {draft.enabled && draft.status === "saved" && (
            <p className="creation-guidance" role="status">
              {t("Setup draft saved", "پیش‌نویس تنظیمات ذخیره شد")}
            </p>
          )}
        </>
      )}
      {draft.status === "error" && (
        <Notice danger>
          {t(
            "The setup draft could not be saved or removed. Keep this page open and try again.",
            "ذخیره یا حذف پیش‌نویس ممکن نشد. این صفحه را باز نگه دارید و دوباره تلاش کنید.",
          )}
        </Notice>
      )}
    </div>
  );
}
