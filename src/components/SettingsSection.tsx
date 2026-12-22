"use client";

/** A part of a settings page: its title, one short line under it, actions on the right, then its content. */
export function SettingsSection({ title, sub, action, danger = false, children }: { title: React.ReactNode; sub?: string; action?: React.ReactNode; danger?: boolean; children?: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h2 className={`text-lead wrap-break-word ${danger ? "text-danger" : ""}`}>{title}</h2>
          {sub ? <p className="wrap-break-word text-muted">{sub}</p> : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}
