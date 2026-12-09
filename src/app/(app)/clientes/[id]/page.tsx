import { eq } from "drizzle-orm";
import { Download, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ClientForm } from "@/components/client-form";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader, Stat } from "@/components/ui";
import { appointments } from "@/db/schema";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { isUuid } from "@/lib/ids";
import { formatBRL } from "@/lib/money";
import { getClient, listAppointmentsDetailed } from "@/lib/queries";
import { anonymizeClientAction, updateClient } from "../actions";

export const metadata = { title: "Cliente" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const data = await getClient(id);
  if (!data || data.client.anonymizedAt) notFound();
  const { client } = data;
  const history = await listAppointmentsDetailed(eq(appointments.clientId, id), "desc", 200);

  return (
    <>
      <PageHeader
        title={client.name}
        subtitle={data.visits >= 2 ? "Cliente recorrente" : "Cliente nova"}
        back={{ href: "/clientes", label: "Clientes" }}
        actions={
          <>
            <Link href={`/agenda/novo?cliente=${id}`} className="btn-primary"><Plus className="h-4 w-4" /> Agendar</Link>
            <a href={`/api/clientes/${id}/exportar`} className="btn-outline"><Download className="h-4 w-4" /> Exportar dados</a>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Primeiro atendimento" value={fmtDate(data.firstVisit)} accent="nude" />
        <Stat label="Último atendimento" value={fmtDate(data.lastVisit)} accent="nude" />
        <Stat label="Serviços realizados" value={data.visits} />
        <Stat label="Total gasto" value={formatBRL(data.totalSpent)} accent="gold" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <ClientForm action={updateClient.bind(null, id)} client={client} />
          <details className="card">
            <summary className="cursor-pointer text-sm font-semibold text-red-700">Excluir dados pessoais (LGPD)</summary>
            <p className="mt-3 text-sm text-nude-700">
              Use quando a cliente pedir a exclusão dos dados. Nome, telefone, aniversário e observações serão apagados e
              os horários futuros cancelados. Os valores dos atendimentos já feitos continuam no financeiro, sem identificar a cliente.
              Esta ação não pode ser desfeita.
            </p>
            <ActionForm action={anonymizeClientAction.bind(null, id)} className="mt-3 flex flex-wrap items-end gap-2">
              <label className="flex-1">
                <span className="label">Digite EXCLUIR para confirmar</span>
                <input className="input" name="confirm" autoComplete="off" />
              </label>
              <SubmitButton className="btn-danger" pendingText="Excluindo…">Excluir dados</SubmitButton>
            </ActionForm>
          </details>
        </div>

        <div className="card overflow-x-auto p-0">
          <h2 className="px-5 pt-5 font-semibold">Histórico</h2>
          <table className="data-table mt-3">
            <thead>
              <tr><th>Data</th><th>Serviço</th><th>Profissional</th><th>Status</th><th className="text-right">Valor</th></tr>
            </thead>
            <tbody>
              {history.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap"><Link className="text-rose-600 hover:underline" href={`/agenda/${a.id}`}>{fmtDateTime(a.startsAt)}</Link></td>
                  <td>{a.serviceName}</td>
                  <td>{a.professionalName}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="text-right">{formatBRL(a.priceCents)}</td>
                </tr>
              ))}
              {history.length === 0 && <tr><td colSpan={5} className="text-center text-nude-700">Nenhum atendimento ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
