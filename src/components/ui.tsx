import Link from "next/link";
import clsx from "clsx";

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link href={back.href} className="mb-1 inline-block text-xs font-medium text-rose-600 hover:underline">
            ← {back.label}
          </Link>
        )}
        <h1 className="display text-3xl font-semibold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-nude-700">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: string; accent?: "rose" | "gold" | "nude" }) {
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-wide text-nude-700">{label}</p>
      <p
        className={clsx(
          "mt-2 text-2xl font-semibold",
          accent === "gold" ? "text-gold-600" : accent === "nude" ? "text-nude-700" : "text-rose-600",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-nude-500">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-nude-300 bg-white/60 p-8 text-center text-sm text-nude-700">{children}</div>;
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint block">{hint}</span>}
    </label>
  );
}
