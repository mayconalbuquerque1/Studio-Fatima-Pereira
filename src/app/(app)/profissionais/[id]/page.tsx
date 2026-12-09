import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfessionalForm } from "@/components/professional-form";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader, Stat } from "@/components/ui";
import { db } from "@/db";
import { appointments, professionals } from "@/db/schema";
import { fmtDateTime } from "@/lib/dates";
import { describeFee } from "@/lib/fees";
import { isUuid } from "@/lib/ids";
import { formatBRL } from "@/lib/money";
import { feeHistory, listAppointmentsDetailed, professionalIndicators } from "@/lib/queries";
import { updateProfessional } from "../actions";

export const metadata = { title: "Profissional" };

export default async function ProfessionalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [p] = await db.select().from(professionals).where(eq(professionals.id, id));
  if (!p) notFound();
  const [ind, history, done] = await Promise.all([
    professionalIndicators(id),
    feeHistory(id),
    listAppointmentsDetailed(and(eq(appointments.professionalId, id), eq(appointments.status, "concluido")), "desc", 50),
  ]);

  return (
    <>
      <PageHeader title={p.name} subtitle={p.isOwner ? "Proprietária" : `Taxa atual: ${describeFee(p.feeType, p.feeValue)}`} back={{ href: "/profissionais", label: "Profissionais" }} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Atendimentos" value={ind.done} hint={`${ind.cancelled} cancel. · ${ind.noShow} faltas`} />
        <Stat label="Faturamento bruto" value={formatBRL(ind.gross)} />
        {!p.isOwner && (
          <>
            <Stat label="Taxas devidas" value={formatBRL(ind.feesDue)} accent="gold" />
            <Stat label="Taxas pagas" value={formatBRL(ind.feesPaid)} accent="gold" hint="Registro de pagamentos na etapa Financeiro" />
            <Stat label="Taxas pendentes" value={formatBRL(ind.feesPending)} accent="nude" />
            <Stat label="Destinado ao profissional" value={formatBRL(ind.share)} accent="nude" />
          </>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <ProfessionalForm action={updateProfessional.bind(null, id)} professional={p} />

        <div className="space-y-6">
          {!p.isOwner && (
            <div className="card">
              <h2 className="mb-3 font-semibold">Histórico de taxas</h2>
              <ul className="space-y-2 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between gap-3 border-b border-nude-100 pb-2 last:border-0">
                    <span>{describeFee(h.feeType, h.feeValue)}</span>
                    <span className="text-nude-700">desde {fmtDateTime(h.validFrom)}</span>
                  </li>
                ))}
                {history.length === 0 && <li className="text-nude-700">Sem registros.</li>}
              </ul>
            </div>
          )}
          <div className="card overflow-x-auto p-0">
            <h2 className="px-5 pt-5 font-semibold">Histórico financeiro (últimos concluídos)</h2>
            <table className="data-table mt-3">
              <thead>
                <tr><th>Data</th><th>Cliente</th><th className="text-right">Valor</th><th className="text-right">Taxa</th><th className="text-right">Profissional</th></tr>
              </thead>
              <tbody>
                {done.map((a) => (
                  <tr key={a.id}>
                    <td><Link className="text-rose-600 hover:underline" href={`/agenda/${a.id}`}>{fmtDateTime(a.startsAt)}</Link></td>
                    <td>{a.clientName}</td>
                    <td className="text-right">{formatBRL(a.priceCents)}</td>
                    <td className="text-right">{formatBRL(a.feeCents)}</td>
                    <td className="text-right">{formatBRL(a.professionalShareCents)}</td>
                  </tr>
                ))}
                {done.length === 0 && (
                  <tr><td colSpan={5} className="text-center text-nude-700">Nenhum atendimento concluído ainda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <StatusLegend />
        </div>
      </div>
    </>
  );
}

function StatusLegend() {
  return (
    <p className="text-xs text-nude-500">
      Somente atendimentos <StatusBadge status="concluido" /> entram no faturamento. A taxa de cada um fica registrada com o valor vigente no dia da conclusão.
    </p>
  );
}
