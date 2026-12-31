import { useRef, useState } from "react";
import { useLanguage } from "../hooks/useLanguage";
import {
  saveLogo,
  useLogo,
  useBusinessName,
  saveBusinessName,
} from "../lib/branding";
export function BusinessLogo({ className = "" }: { className?: string }) {
  return (
    <img src={useLogo()} className={"business-logo " + className} alt="" />
  );
}
export function LogoEditor() {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const logo = useLogo();
  async function change(file: File | null) {
    setSaving(true);
    setMessage("");
    try {
      await saveLogo(file);
      setMessage(t(file ? "logoUpdated" : "logoRestored"));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to update the logo.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="logo-editor">
      <h3>{t("businessLogo")}</h3>
      <BusinessLogo />
      <input
        hidden
        ref={input}
        type="file"
        aria-label={t("businessLogo")}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void change(file);
        }}
      />
      <button
        className="action"
        disabled={saving}
        onClick={() => input.current?.click()}
      >
        <span className="material-symbols-outlined" aria-hidden>
          upload
        </span>
        {saving ? t("saving") : t("uploadLogo")}
      </button>
      {logo !== "/bakery.svg" && (
        <button
          className="secondary"
          disabled={saving}
          onClick={() => void change(null)}
        >
          {t("resetLogo")}
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export function NameEditor() {
  const { t } = useLanguage();
  const name = useBusinessName();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="name-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        const next = new FormData(e.currentTarget).get("business");
        setBusy(true);
        try {
          await saveBusinessName(String(next));
          setMessage(t("nameUpdated"));
        } catch (error) {
          setMessage(
            error instanceof Error ? error.message : "Unable to save.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {t("businessName")}
        <input
          key={name}
          name="business"
          required
          maxLength={80}
          defaultValue={name}
        />
      </label>
      <button className="action" disabled={busy}>
        {t("saveName")}
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}
