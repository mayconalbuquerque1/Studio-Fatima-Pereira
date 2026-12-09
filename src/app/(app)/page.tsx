import clsx from "clsx";
import { and, gte, inArray } from "drizzle-orm";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader, Stat } from "@/components/ui";
import { appointments } from "@/db/schema";
import { countDone, periodIndicators } from "@/lib/dashboard";
import { capFirst, fmt, fmtTime, nowTz, type Period, periodRange } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { listAppointmentsDetailed } from "@/lib/queries";

export const metadata = { title: "Dashboard" };

const PERIODS: { key: Period; label: string }[] = [
  { key: "dia", label: "Hoje" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mês" },
  { key: "ano", label: "Ano" },
];

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const period = (PERIODS.find((x) => x.key === sp.p)?.key ?? "mes") as Period;
  const { start, end } = periodRange(period);
  const r = (p: Period) => periodRange(p);

  const [ind, today, week, month, year, upcoming] = await Promise.all([
    periodIndicators(start, end),
    countDone(r("dia").start, r("dia").end),
    countDone(r("semana").start, r("semana").end),
    countDone(r("mes").start, r("mes").end),
    countDone(r("ano").start, r("ano").end),
    listAppointmentsDetailed(and(gte(appointments.startsAt, new Date()), inArray(appointments.status, ["agendado", "confirmado"])), "asc", 8),
  ]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={capFirst(fmt(nowTz(), "EEEE, dd 'de' MMMM"))}
        actions={
          <div className="flex rounded-xl border border-nude-300 bg-white p-0.5">
            {PERIODS.map((p) => (
              <Link key={p.key} href={`/?p=${p.key}`} className={clsx("rounded-lg px-3 py-1.5 text-sm font-medium", period === p.key ? "bg-rose-500 text-white" : "text-nude-700 hover:bg-nude-100")}>
                {p.label}
              </Link>
            ))}
          </div>
        }
      />

      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-nude-700">Atendimentos concluídos</h2>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Hoje" value={today} />
        <Stat label="Esta semana" value={week} />
        <Stat label="Este mês" value={month} />
        <Stat label="Este ano" value={year} />
      </div>

      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-nude-700">No período selecionado</h2>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Clientes atendidas" value={ind.clientsServed} hint={`${ind.newClients} novas · ${ind.returningClients} recorrentes`} accent="nude" />
        <Stat label="Agendamentos futuros" value={ind.upcoming} accent="nude" />
        <Stat label="Cancelamentos" value={ind.cancelled} accent="nude" />
        <Stat label="Faltas" value={ind.noShow} accent="nude" />
        <Stat label="Faturamento bruto" value={formatBRL(ind.gross)} />
        <Stat label="Receita própria" value={formatBRL(ind.ownerRevenue)} hint={`${formatBRL(ind.ownServices)} dos seus atendimentos + taxas`} accent="gold" />
        <Stat label="Taxas geradas" value={formatBRL(ind.fees)} accent="gold" />
        <Stat label="Destinado aos profissionais" value={formatBRL(ind.toProfessionals)} accent="nude" />
      </div>
      <p className="mb-6 text-xs text-nude-500">
        Taxas recebidas e pendentes, despesas, lucro líquido e gráficos chegam nas próximas etapas (Financeiro, Despesas e Relatórios).
      </p>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Próximos agendamentos</h2>
          <Link href="/agenda" className="text-sm font-medium text-rose-600 hover:underline">Ver agenda</Link>
        </div>
        <ul className="divide-y divide-nude-100">
          {upcoming.map((a) => (
            <li key={a.id}>
              <Link href={`/agenda/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-rose-50/50">
                <span className="flex items-center gap-3">
                  <span className="h-8 w-1 rounded-full" style={{ background: a.professionalColor }} />
                  <span>
                    <b>{fmt(a.startsAt, "dd/MM")} {fmtTime(a.startsAt)}</b> · {a.clientName}
                    <span className="block text-xs text-nude-700">{a.serviceName} com {a.professionalName}</span>
                  </span>
                </span>
                <StatusBadge status={a.status} />
              </Link>
            </li>
          ))}
          {upcoming.length === 0 && <li className="py-3 text-sm text-nude-700">Nenhum agendamento futuro.</li>}
        </ul>
      </div>
    </>
  );
}
