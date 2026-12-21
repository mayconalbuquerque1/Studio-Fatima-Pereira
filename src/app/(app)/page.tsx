import clsx from "clsx";
import { and, gte, inArray } from "drizzle-orm";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader, Stat } from "@/components/ui";
import { appointments } from "@/db/schema";
import { countDoneByRanges, periodIndicators } from "@/lib/dashboard";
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

  // No máximo 3 consultas ao mesmo tempo (o pool tem 5 conexões e o layout também consulta).
  const [ind, [today, week, month, year], upcoming] = await Promise.all([
    periodIndicators(start, end),
    countDoneByRanges([r("dia"), r("semana"), r("mes"), r("ano")]),
    listAppointmentsDetailed(and(gte(appointments.startsAt, new Date()), inArray(appointments.status, ["agendado", "confirmado"])), "asc", 8),
  ]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={capFirst(fmt(nowTz(), "EEEE, dd 'de' MMMM"))}
        actions={
          <div className="flex gap-5">
            {PERIODS.map((p) => (
              <Link key={p.key} href={`/?p=${p.key}`} aria-current={period === p.key ? "page" : undefined} className={clsx("tab", period === p.key && "tab-on")}>
                {p.label}
              </Link>
            ))}
          </div>
        }
      />

      <h2 className="mb-3 text-lg font-bold">Atendimentos concluídos</h2>
      <div className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
        <Stat label="Hoje" value={today} />
        <Stat label="Esta semana" value={week} />
        <Stat label="Este mês" value={month} />
        <Stat label="Este ano" value={year} />
      </div>

      <h2 className="mb-3 text-lg font-bold">No período selecionado</h2>
      <div className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
        <Stat label="Clientes atendidas" value={ind.clientsServed} hint={`${ind.newClients} novas · ${ind.returningClients} recorrentes`} />
        <Stat label="Agendamentos futuros" value={ind.upcoming} />
        <Stat label="Cancelamentos" value={ind.cancelled} />
        <Stat label="Faltas" value={ind.noShow} />
        <Stat label="Faturamento bruto" value={formatBRL(ind.gross)} />
        <Stat label="Receita própria" value={formatBRL(ind.ownerRevenue)} hint={`${formatBRL(ind.ownServices)} dos seus atendimentos + taxas`} accent="vinho" />
        <Stat label="Taxas geradas" value={formatBRL(ind.fees)} accent="vinho" />
        <Stat label="Destinado aos profissionais" value={formatBRL(ind.toProfessionals)} />
      </div>
      <p className="mb-6 text-xs text-cinza-500">
        Taxas recebidas e pendentes, despesas, lucro líquido e gráficos chegam nas próximas etapas (Financeiro, Despesas e Relatórios).
      </p>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Próximos agendamentos</h2>
          <Link href="/agenda" className="text-sm font-medium text-vinho-600 hover:underline">Ver agenda</Link>
        </div>
        <ul className="divide-y divide-cinza-100">
          {upcoming.map((a) => (
            <li key={a.id}>
              <Link href={`/agenda/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-vinho-50">
                <span className="flex items-center gap-3">
                  <span className="nail h-9 w-6" style={{ background: a.professionalColor }} />
                  <span>
                    <b>{fmt(a.startsAt, "dd/MM")} {fmtTime(a.startsAt)}</b> · {a.clientName}
                    <span className="block text-xs text-cinza-700">{a.serviceName} com {a.professionalName}</span>
                  </span>
                </span>
                <StatusBadge status={a.status} />
              </Link>
            </li>
          ))}
          {upcoming.length === 0 && <li className="py-3 text-sm text-cinza-700">Nenhum agendamento futuro.</li>}
        </ul>
      </div>
    </>
  );
}
