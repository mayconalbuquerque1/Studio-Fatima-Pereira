"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/agenda", label: "Agenda" },
  { href: "/clientes", label: "Clientes" },
  { href: "/profissionais", label: "Profissionais" },
  { href: "/servicos", label: "Serviços" },
  { href: "/financeiro", label: "Financeiro" },
  { href: "/despesas", label: "Despesas" },
  { href: "/relatorios", label: "Relatórios" },
  { href: "/configuracoes", label: "Configurações" },
];

export function Sidebar({ businessName, userName, logout }: { businessName: string; userName: string; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-white px-4 py-2 lg:hidden">
        <span className="text-lg font-extrabold leading-none tracking-tight text-vinho-600">{businessName}</span>
        <button className="btn-ghost -mr-3 px-3" onClick={() => setOpen(true)} aria-expanded={open}>Menu</button>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white px-6 pb-5 pt-6 transition-transform lg:visible lg:w-52 lg:translate-x-0 lg:pr-2",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="mb-5 flex items-start justify-between">
          <p className="max-w-36 text-[26px] font-extrabold leading-none tracking-tight text-vinho-600">{businessName}</p>
          <button className="btn-ghost -mr-3 -mt-2 px-3 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={clsx("flex min-h-11 items-center gap-2.5 text-base lg:min-h-10", isActive(href) ? "font-extrabold text-ink" : "font-medium text-cinza-700 hover:text-ink hover:underline")}
            >
              {isActive(href) && <span className="nail h-6 w-3.5 bg-vermelho-600" />}
              {label}
            </Link>
          ))}
        </nav>
        <div className="pt-4">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <form action={logout}>
            <button className="min-h-11 cursor-pointer text-sm font-medium text-cinza-700 underline hover:text-ink">Sair</button>
          </form>
        </div>
      </aside>
    </>
  );
}
