import { useId, type ComponentProps, type ReactNode } from "react";

/** Labelled input with hint/error wiring for screen readers. */
export function Field({ label, hint, error, className = "", children, ...input }: ComponentProps<"input"> & { label: string; hint?: ReactNode; error?: string | null; children?: ReactNode }) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] text-ink-soft">{label}</label>
      <div className="relative">
        <input id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
        {children}
      </div>
      {hint && !error ? <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p> : null}
      {error ? <p id={`${id}-err`} className="mt-1.5 text-xs text-oxblood">{error}</p> : null}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="rounded-[2px] border border-oxblood/25 bg-oxblood/5 px-4 py-3 text-sm text-oxblood">{message}</p>;
}

export function FormNotice({ children }: { children: ReactNode }) {
  return <p role="status" className="rounded-[2px] border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink-soft">{children}</p>;
}
