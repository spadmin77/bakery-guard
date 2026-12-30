import { useRef, useState } from "react";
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
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const logo = useLogo();
  async function change(file: File | null) {
    setSaving(true);
    setMessage("");
    try {
      await saveLogo(file);
      setMessage(file ? "Logo updated." : "Default logo restored.");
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
      <p>Business logo · Visible on the sign-in page and receipts</p>
      <input
        hidden
        ref={input}
        type="file"
        aria-label="Business logo"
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
        {saving ? "Saving…" : "Upload logo"}
      </button>
      {logo !== "/bakery.svg" && (
        <button
          className="secondary"
          disabled={saving}
          onClick={() => void change(null)}
        >
          Reset logo
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export function NameEditor() {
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
          setMessage("Name updated.");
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
        Business name
        <input
          key={name}
          name="business"
          required
          maxLength={80}
          defaultValue={name}
        />
      </label>
      <button className="action" disabled={busy}>
        Save name
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}
