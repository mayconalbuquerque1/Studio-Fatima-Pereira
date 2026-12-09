import { and, asc, desc, eq, gte, ilike, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  clients,
  feePaymentAllocations,
  feePayments,
  professionalFeeHistory,
  professionals,
  services,
  settings,
} from "@/db/schema";

export async function getSettings() {
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (row) return row;
  const [created] = await db.insert(settings).values({ id: 1 }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(settings).where(eq(settings.id, 1)))[0];
}

export async function listProfessionals(opts: { activeOnly?: boolean } = {}) {
  return db
    .select()
    .from(professionals)
    .where(opts.activeOnly ? eq(professionals.active, true) : undefined)
    .orderBy(desc(professionals.isOwner), desc(professionals.active), asc(professionals.name));
}

export async function listServices(opts: { activeOnly?: boolean } = {}) {
  return db
    .select()
    .from(services)
    .where(opts.activeOnly ? eq(services.active, true) : undefined)
    .orderBy(desc(services.active), asc(services.category), asc(services.name));
}

export async function listClientOptions() {
  return db
    .select({ id: clients.id, name: clients.name, phone: clients.phone })
    .from(clients)
    .where(isNull(clients.anonymizedAt))
    .orderBy(asc(clients.name));
}

/** Estatísticas por cliente calculadas a partir dos atendimentos concluídos. */
const clientStats = db
  .select({
    clientId: appointments.clientId,
    firstVisit: sql<Date | null>`min(${appointments.startsAt})`.as("first_visit"),
    lastVisit: sql<Date | null>`max(${appointments.startsAt})`.as("last_visit"),
    visits: sql<number>`count(*)::int`.as("visits"),
    totalSpent: sql<number>`coalesce(sum(${appointments.priceCents}), 0)::int`.as("total_spent"),
  })
  .from(appointments)
  .where(eq(appointments.status, "concluido"))
  .groupBy(appointments.clientId)
  .as("cs");

export type ClientFilter = "todas" | "novas" | "recorrentes" | "sem30" | "sem60" | "sem90" | "aniversariantes";

export async function searchClients(q: string, filter: ClientFilter) {
  const conds = [isNull(clients.anonymizedAt)];
  const term = q.trim();
  if (term) {
    const digits = term.replace(/\D/g, "");
    conds.push(or(ilike(clients.name, `%${term}%`), digits.length >= 3 ? ilike(clients.phone, `%${digits}%`) : undefined)!);
  }
  const futureAppt = sql`exists (select 1 from ${appointments} fa where fa.client_id = ${clients.id} and fa.starts_at > now() and fa.status in ('agendado','confirmado'))`;
  const noReturn = (days: number) =>
    and(sql`${clientStats.lastVisit} < now() - make_interval(days => ${days})`, sql`not ${futureAppt}`);
  switch (filter) {
    case "novas":
      conds.push(sql`coalesce(${clientStats.visits}, 0) <= 1`);
      break;
    case "recorrentes":
      conds.push(sql`${clientStats.visits} >= 2`);
      break;
    case "sem30":
      conds.push(noReturn(30)!);
      break;
    case "sem60":
      conds.push(noReturn(60)!);
      break;
    case "sem90":
      conds.push(noReturn(90)!);
      break;
    case "aniversariantes":
      conds.push(sql`extract(month from ${clients.birthday}) = extract(month from (now() at time zone 'America/Sao_Paulo'))`);
      break;
  }
  return db
    .select({
      id: clients.id,
      name: clients.name,
      phone: clients.phone,
      birthday: clients.birthday,
      createdAt: clients.createdAt,
      firstVisit: clientStats.firstVisit,
      lastVisit: clientStats.lastVisit,
      visits: sql<number>`coalesce(${clientStats.visits}, 0)`,
      totalSpent: sql<number>`coalesce(${clientStats.totalSpent}, 0)`,
    })
    .from(clients)
    .leftJoin(clientStats, eq(clientStats.clientId, clients.id))
    .where(and(...conds))
    .orderBy(asc(clients.name))
    .limit(300);
}

export async function getClient(id: string) {
  const [row] = await db
    .select({
      client: clients,
      firstVisit: clientStats.firstVisit,
      lastVisit: clientStats.lastVisit,
      visits: sql<number>`coalesce(${clientStats.visits}, 0)`,
      totalSpent: sql<number>`coalesce(${clientStats.totalSpent}, 0)`,
    })
    .from(clients)
    .leftJoin(clientStats, eq(clientStats.clientId, clients.id))
    .where(eq(clients.id, id))
    .limit(1);
  return row ?? null;
}

export async function listAppointmentsDetailed(where: SQL | undefined, order: "asc" | "desc" = "asc", limit = 500) {
  return db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      priceCents: appointments.priceCents,
      feeCents: appointments.feeCents,
      feeType: appointments.feeType,
      feeValue: appointments.feeValue,
      professionalShareCents: appointments.professionalShareCents,
      ownerRevenueCents: appointments.ownerRevenueCents,
      notes: appointments.notes,
      clientId: appointments.clientId,
      clientName: clients.name,
      professionalId: appointments.professionalId,
      professionalName: professionals.name,
      professionalColor: professionals.color,
      serviceName: services.name,
    })
    .from(appointments)
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .innerJoin(professionals, eq(professionals.id, appointments.professionalId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(where)
    .orderBy(order === "asc" ? asc(appointments.startsAt) : desc(appointments.startsAt))
    .limit(limit);
}

export type AppointmentRow = Awaited<ReturnType<typeof listAppointmentsDetailed>>[number];

export async function appointmentsInRange(start: Date, end: Date, professionalId?: string) {
  const conds = [gte(appointments.startsAt, start), lt(appointments.startsAt, end)];
  if (professionalId) conds.push(eq(appointments.professionalId, professionalId));
  return listAppointmentsDetailed(and(...conds), "asc", 2000);
}

/** Indicadores individuais do profissional (todo o período). */
export async function professionalIndicators(professionalId: string) {
  const [prod] = await db
    .select({
      done: sql<number>`count(*) filter (where ${appointments.status} = 'concluido')::int`,
      cancelled: sql<number>`count(*) filter (where ${appointments.status} = 'cancelado')::int`,
      noShow: sql<number>`count(*) filter (where ${appointments.status} = 'nao_compareceu')::int`,
      gross: sql<number>`coalesce(sum(${appointments.priceCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
      feesDue: sql<number>`coalesce(sum(${appointments.feeCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
      share: sql<number>`coalesce(sum(${appointments.professionalShareCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
    })
    .from(appointments)
    .where(eq(appointments.professionalId, professionalId));
  const [paid] = await db
    .select({ paid: sql<number>`coalesce(sum(${feePaymentAllocations.amountCents}), 0)::int` })
    .from(feePaymentAllocations)
    .innerJoin(appointments, eq(appointments.id, feePaymentAllocations.appointmentId))
    .where(and(eq(appointments.professionalId, professionalId), eq(appointments.status, "concluido")));
  const [received] = await db
    .select({ total: sql<number>`coalesce(sum(${feePayments.amountCents}), 0)::int` })
    .from(feePayments)
    .where(eq(feePayments.professionalId, professionalId));
  return {
    ...prod,
    feesPaid: paid.paid,
    feesPending: Math.max(prod.feesDue - paid.paid, 0),
    paymentsReceived: received.total,
  };
}

export async function feeHistory(professionalId: string) {
  return db
    .select()
    .from(professionalFeeHistory)
    .where(eq(professionalFeeHistory.professionalId, professionalId))
    .orderBy(desc(professionalFeeHistory.validFrom));
}
