"use client";

import clsx from "clsx";
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Scissors,
  Settings,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/profissionais", label: "Profissionais", icon: Sparkles },
  { href: "/servicos", label: "Serviços", icon: Scissors },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/despesas", label: "Despesas", icon: Receipt },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function Sidebar({ businessName, userName, logout }: { businessName: string; userName: string; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-nude-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button className="btn-ghost -ml-2 px-2" onClick={() => setOpen(true)} aria-label="Abrir menu">
          <Menu className="h-5 w-5" />
        </button>
        <span className="display text-lg font-semibold text-ink">{businessName}</span>
        <span className="w-9" />
      </header>

      {open && <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-nude-200 bg-gradient-to-b from-rose-50 to-white transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-start justify-between px-5 pb-4 pt-6">
          <div>
            <p className="display text-2xl font-semibold leading-tight text-ink">{businessName}</p>
            <div className="mt-2 h-px w-16 bg-gradient-to-r from-gold-500 to-transparent" />
            <p className="mt-2 text-xs text-nude-500">Gestão do estúdio</p>
          </div>
          <button className="btn-ghost -mr-2 px-2 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive(href) ? "bg-white text-rose-600 shadow-sm ring-1 ring-gold-300" : "text-nude-700 hover:bg-white/70 hover:text-ink",
              )}
            >
              <Icon className={clsx("h-4 w-4", isActive(href) ? "text-gold-500" : "text-nude-500")} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-nude-200 p-4">
          <p className="truncate text-sm font-medium text-ink">{userName}</p>
          <form action={logout}>
            <button className="mt-2 flex items-center gap-2 text-xs font-medium text-nude-700 hover:text-rose-600">
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
