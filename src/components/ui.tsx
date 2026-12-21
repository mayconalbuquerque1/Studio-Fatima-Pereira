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
          <Link href={back.href} className="mb-1 inline-block text-sm font-semibold text-vinho-600 hover:underline">
            Voltar para {back.label}
          </Link>
        )}
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-cinza-700">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: string; accent?: "vinho" }) {
  return (
    <div className="border-t border-cinza-300 pt-2">
      <p className="text-sm text-cinza-700">{label}</p>
      <p className={clsx("mt-0.5 text-2xl font-extrabold tracking-tight", accent && "text-vinho-600")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-cinza-500">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="border-t-2 border-ink py-6 text-base text-cinza-700">{children}</div>;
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
