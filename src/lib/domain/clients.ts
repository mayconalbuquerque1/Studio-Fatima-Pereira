import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { appointmentHistory, appointments, clients, services, professionals } from "@/db/schema";

/**
 * Elimina os dados pessoais da cliente (LGPD, art. 18, IV e VI) mantendo os
 * registros financeiros dos atendimentos de forma anonimizada (art. 16, I e IV),
 * para que o faturamento passado continue correto.
 */
export async function anonymizeClient(db: Db, clientId: string) {
  await db.transaction(async (tx) => {
    await tx
      .update(clients)
      .set({
        name: "Cliente removida",
        phone: null,
        birthday: null,
        notes: null,
        marketingConsent: false,
        marketingConsentAt: null,
        anonymizedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(clients.id, clientId));
    // agendamentos futuros dessa cliente são cancelados
    const rows = await tx.select({ id: appointments.id, status: appointments.status }).from(appointments).where(eq(appointments.clientId, clientId));
    for (const r of rows) {
      if (r.status === "agendado" || r.status === "confirmado") {
        await tx.update(appointments).set({ status: "cancelado", cancelReason: "Dados da cliente eliminados" }).where(eq(appointments.id, r.id));
        await tx.insert(appointmentHistory).values({ appointmentId: r.id, action: "status", fromStatus: r.status, toStatus: "cancelado", details: { motivo: "Dados da cliente eliminados (LGPD)" } });
      }
    }
    await tx.update(appointments).set({ notes: null, cancelReason: null }).where(eq(appointments.clientId, clientId));
  });
}

/** Todos os dados de uma cliente, para atender pedido de acesso/portabilidade (LGPD, art. 18, II e V). */
export async function exportClientData(db: Db, clientId: string) {
  const [client] = await db.select().from(clients).where(eq(clients.id, clientId));
  if (!client) return null;
  const history = await db
    .select({
      data: appointments.startsAt,
      status: appointments.status,
      servico: services.name,
      profissional: professionals.name,
      valorCentavos: appointments.priceCents,
      observacoes: appointments.notes,
    })
    .from(appointments)
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .innerJoin(professionals, eq(professionals.id, appointments.professionalId))
    .where(eq(appointments.clientId, clientId))
    .orderBy(appointments.startsAt);
  return {
    exportadoEm: new Date().toISOString(),
    controlador: "Studio Fatima Pereira",
    finalidade: "Agendamento e histórico de atendimentos de beleza",
    cliente: {
      nome: client.name,
      telefone: client.phone,
      aniversario: client.birthday,
      observacoes: client.notes,
      autorizaContato: client.marketingConsent,
      autorizaContatoEm: client.marketingConsentAt,
      cadastradaEm: client.createdAt,
    },
    atendimentos: history,
  };
}
