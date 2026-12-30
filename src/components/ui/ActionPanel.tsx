import { useId, useState, type ReactNode } from "react";

export function ActionPanel({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="action-panel">
      <button
        type="button"
        className="action"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span className="material-symbols-outlined" aria-hidden>
          {icon}
        </span>
        {label}
        <span className="material-symbols-outlined" aria-hidden>
          {open ? "expand_less" : "expand_more"}
        </span>
      </button>
      <div id={id} className="panel" hidden={!open}>
        {children}
      </div>
    </div>
  );
}
