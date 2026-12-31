import type { ReactNode } from "react";

type Tone = "good" | "warn" | "bad" | "plain";

/** One line in a ledger or history list. Place inside a `.list`. */
export function ListRow({
  icon,
  title,
  meta,
  value,
  tone = "plain",
  children,
}: {
  icon?: string;
  title: ReactNode;
  meta?: ReactNode;
  value?: ReactNode;
  tone?: Tone;
  children?: ReactNode;
}) {
  return (
    <div className="list-row">
      {icon && (
        <span className="list-icon material-symbols-outlined" aria-hidden>
          {icon}
        </span>
      )}
      <div className="list-main">
        <h4>{title}</h4>
        {meta && <div className="list-meta">{meta}</div>}
      </div>
      {value !== undefined && (
        <div className={"list-value tone-" + tone}>{value}</div>
      )}
      {children}
    </div>
  );
}

/** Small status label. The text carries the meaning; colour only supports it. */
export function Tag({
  tone = "plain",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return <span className={"tag tag-" + tone}>{children}</span>;
}

export function EmptyState({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="material-symbols-outlined" aria-hidden>
        {icon}
      </span>
      <p>{children}</p>
    </div>
  );
}
