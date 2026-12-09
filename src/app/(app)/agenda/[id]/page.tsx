import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AppointmentForm } from "@/components/appointment-form";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { appointmentHistory, appointments, clients, professionals, services } from "@/db/schema";
import { formatPhone } from "@/lib/action";
import { allowedTransitions, EDITABLE_STATUSES, STATUS_LABEL } from "@/lib/appointments";
import { capFirst, fmt, fmtDateTime, fmtTime, isoDate } from "@/lib/dates";
import { describeFee } from "@/lib/fees";
import { isUuid } from "@/lib/ids";
import { formatBRL } from "@/lib/money";
import { listClientOptions, listProfessionals, listServices } from "@/lib/queries";
import { changeStatusAction, updateAppointmentAction } from "../actions";

export const metadata = { title: "Agendamento" };

const ACTION_LABEL: Record<string, string> = {
  confirmado: "Confirmar",
  em_atendimento: "Iniciar atendimento",
  concluido: "Concluir atendimento",
  cancelado: "Cancelar",
  nao_compareceu: "Não compareceu",
  agendado: "Voltar para agendado",
};

const HISTORY_LABEL: Record<string, string> = {
  criado: "Agendamento criado",
  reagendado: "Reagendado",
  editado: "Dados alterados",
  status: "Status alterado",
};

export default async function AppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [row] = await db
    .select({ a: appointments, client: clients, prof: professionals, service: services })
    .from(appointments)
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .innerJoin(professionals, eq(professionals.id, appointments.professionalId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(eq(appointments.id, id));
  if (!row) notFound();
  const { a, client, prof, service } = row;
  const history = await db.select().from(appointmentHistory).where(eq(appointmentHistory.appointmentId, id)).orderBy(asc(appointmentHistory.createdAt));
  const editable = EDITABLE_STATUSES.includes(a.status);
  const transitions = allowedTransitions(a.status);
  const [clientOpts, profs, svcs] = editable
    ? await Promise.all([listClientOptions(), listProfessionals(), listServices()])
    : [[], [], []];

  const reopenLabel = a.status === "concluido" ? "Reabrir (desfaz o lançamento)" : undefined;

  return (
    <>
      <PageHeader
        title={`${client.name}`}
        subtitle={`${capFirst(fmt(a.startsAt, "EEEE, dd/MM/yyyy"))} · ${fmtTime(a.startsAt)}–${fmtTime(a.endsAt)}`}
        back={{ href: `/agenda?view=dia&data=${isoDate(a.startsAt)}`, label: "Agenda" }}
        actions={<StatusBadge status={a.status} />}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <div className="card space-y-2 text-sm">
            <p><span className="text-nude-700">Cliente:</span> {client.anonymizedAt ? client.name : <Link className="font-medium text-rose-600 hover:underline" href={`/clientes/${client.id}`}>{client.name}</Link>} {client.phone && <span className="text-nude-500">· {formatPhone(client.phone)}</span>}</p>
            <p><span className="text-nude-700">Profissional:</span> {prof.name}</p>
            <p><span className="text-nude-700">Serviço:</span> {service.name} ({a.durationMinutes} min)</p>
            <p><span className="text-nude-700">Valor:</span> <b>{formatBRL(a.priceCents)}</b></p>
            {a.notes && <p><span className="text-nude-700">Observações:</span> {a.notes}</p>}
            {a.cancelReason && <p><span className="text-nude-700">Motivo:</span> {a.cancelReason}</p>}
          </div>

          {a.status === "concluido" && (
            <div className="card border-gold-300 bg-gradient-to-br from-white to-gold-300/10">
              <h2 className="mb-3 font-semibold">Lançamento do atendimento</h2>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-nude-700">Faturamento bruto</dt><dd className="text-right font-medium">{formatBRL(a.priceCents)}</dd>
                {a.performedByOwner ? (
                  <>
                    <dt className="text-nude-700">Receita própria</dt><dd className="text-right font-medium text-gold-600">{formatBRL(a.ownerRevenueCents)}</dd>
                  </>
                ) : (
                  <>
                    <dt className="text-nude-700">Taxa aplicada</dt><dd className="text-right">{describeFee(a.feeType, a.feeValue)}</dd>
                    <dt className="text-nude-700">Taxa da proprietária</dt><dd className="text-right font-medium text-gold-600">{formatBRL(a.feeCents)}</dd>
                    <dt className="text-nude-700">Destinado ao profissional</dt><dd className="text-right font-medium">{formatBRL(a.professionalShareCents)}</dd>
                  </>
                )}
                <dt className="text-nude-700">Concluído em</dt><dd className="text-right">{fmtDateTime(a.completedAt)}</dd>
              </dl>
              <p className="mt-3 text-xs text-nude-500">Estes valores ficam congelados: mudanças futuras na taxa do profissional não alteram este registro.</p>
            </div>
          )}

          {transitions.length > 0 && (
            <div className="card">
              <h2 className="mb-3 font-semibold">Ações</h2>
              <ActionForm action={changeStatusAction.bind(null, id)} className="space-y-3">
                {(transitions.includes("cancelado") || transitions.includes("nao_compareceu")) && (
                  <label className="block">
                    <span className="label">Motivo (para cancelamento ou falta)</span>
                    <input className="input" name="reason" placeholder="Opcional" />
                  </label>
                )}
                <div className="flex flex-wrap gap-2">
                  {transitions.map((t) => (
                    <SubmitButton
                      key={t}
                      name="to"
                      value={t}
                      pendingText="Aguarde…"
                      className={t === "concluido" ? "btn-gold" : t === "cancelado" || t === "nao_compareceu" ? "btn-danger" : "btn-outline"}
                    >
                      {t === "em_atendimento" && reopenLabel ? reopenLabel : ACTION_LABEL[t]}
                    </SubmitButton>
                  ))}
                </div>
              </ActionForm>
            </div>
          )}

          <div className="card">
            <h2 className="mb-3 font-semibold">Histórico</h2>
            <ol className="space-y-3 border-l-2 border-rose-100 pl-4 text-sm">
              {history.map((h) => (
                <li key={h.id}>
                  <p className="font-medium">
                    {HISTORY_LABEL[h.action] ?? h.action}
                    {h.toStatus && <> → {STATUS_LABEL[h.toStatus]}</>}
                  </p>
                  <p className="text-xs text-nude-500">{fmtDateTime(h.createdAt)}</p>
                  <HistoryDetails details={h.details as Record<string, unknown> | null} />
                </li>
              ))}
            </ol>
          </div>
        </div>

        {editable && (
          <div>
            <h2 className="mb-3 font-semibold">Editar ou reagendar</h2>
            <AppointmentForm
              action={updateAppointmentAction.bind(null, id)}
              allowNewClient={false}
              submitLabel="Salvar alterações"
              clients={client.anonymizedAt ? [] : clientOpts}
              professionals={profs.filter((p) => p.active || p.id === a.professionalId).map((p) => ({ id: p.id, name: p.name }))}
              services={svcs.filter((s) => s.active || s.id === a.serviceId).map((s) => ({ id: s.id, name: s.name, category: s.category, durationMinutes: s.durationMinutes, priceCents: s.priceCents }))}
              initial={{
                clientId: a.clientId,
                professionalId: a.professionalId,
                serviceId: a.serviceId,
                date: isoDate(a.startsAt),
                time: fmtTime(a.startsAt),
                durationMinutes: a.durationMinutes,
                priceCents: a.priceCents,
                notes: a.notes,
              }}
            />
          </div>
        )}
      </div>
    </>
  );
}

function HistoryDetails({ details }: { details: Record<string, unknown> | null }) {
  if (!details) return null;
  const lines: string[] = [];
  const ch = (k: string) => details[k] as { de: unknown; para: unknown } | undefined;
  if (ch("inicio")) lines.push(`Horário: ${fmtDateTime(String(ch("inicio")!.de))} → ${fmtDateTime(String(ch("inicio")!.para))}`);
  if (ch("valor")) lines.push(`Valor: ${formatBRL(Number(ch("valor")!.de))} → ${formatBRL(Number(ch("valor")!.para))}`);
  if (ch("duracao")) lines.push(`Duração: ${ch("duracao")!.de} → ${ch("duracao")!.para} min`);
  if (ch("profissional")) lines.push(`Profissional alterado para ${details.profissionalNome}`);
  if (ch("servico")) lines.push(`Serviço alterado para ${details.servicoNome}`);
  if (ch("cliente")) lines.push("Cliente alterada");
  if (ch("observacoes")) lines.push("Observações alteradas");
  if (typeof details.motivo === "string") lines.push(`Motivo: ${details.motivo}`);
  if (typeof details.feeCents === "number" && details.performedByOwner === false) {
    lines.push(`Taxa ${formatBRL(details.feeCents)} · profissional ${formatBRL(Number(details.professionalShareCents))}`);
  }
  if (details.performedByOwner === true) lines.push(`Receita própria ${formatBRL(Number(details.ownerRevenueCents))}`);
  if (details.desfeito) lines.push("Lançamento financeiro desfeito");
  if (lines.length === 0) return null;
  return (
    <ul className="mt-1 text-xs text-nude-700">
      {lines.map((l) => <li key={l}>{l}</li>)}
    </ul>
  );
}
