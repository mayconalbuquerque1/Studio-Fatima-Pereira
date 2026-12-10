import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { appointments } from "@/db/schema";

/** Indicadores de um período [start, end). Só concluídos entram no faturamento. */
export async function periodIndicators(start: Date, end: Date) {
  const inPeriod = and(gte(appointments.startsAt, start), lt(appointments.startsAt, end));
  const [r] = await db
    .select({
      done: sql<number>`count(*) filter (where ${appointments.status} = 'concluido')::int`,
      clientsServed: sql<number>`count(distinct ${appointments.clientId}) filter (where ${appointments.status} = 'concluido')::int`,
      cancelled: sql<number>`count(*) filter (where ${appointments.status} = 'cancelado')::int`,
      noShow: sql<number>`count(*) filter (where ${appointments.status} = 'nao_compareceu')::int`,
      gross: sql<number>`coalesce(sum(${appointments.priceCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
      ownerRevenue: sql<number>`coalesce(sum(${appointments.ownerRevenueCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
      ownServices: sql<number>`coalesce(sum(${appointments.ownerRevenueCents}) filter (where ${appointments.status} = 'concluido' and ${appointments.performedByOwner}), 0)::int`,
      fees: sql<number>`coalesce(sum(${appointments.feeCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
      toProfessionals: sql<number>`coalesce(sum(${appointments.professionalShareCents}) filter (where ${appointments.status} = 'concluido'), 0)::int`,
    })
    .from(appointments)
    .where(inPeriod);

  // Cliente nova = primeiro atendimento concluído dentro do período.
  const [nr] = await db.execute<{ novas: number; recorrentes: number }>(sql`
    with firsts as (
      select client_id, min(starts_at) as first_at
      from ${appointments} where status = 'concluido' group by client_id
    ), served as (
      select distinct client_id from ${appointments}
      where status = 'concluido' and starts_at >= ${start.toISOString()} and starts_at < ${end.toISOString()}
    )
    select
      count(*) filter (where f.first_at >= ${start.toISOString()})::int as novas,
      count(*) filter (where f.first_at < ${start.toISOString()})::int as recorrentes
    from served s join firsts f using (client_id)
  `);

  const [{ upcoming }] = await db
    .select({ upcoming: sql<number>`count(*)::int` })
    .from(appointments)
    .where(and(gte(appointments.startsAt, new Date()), sql`${appointments.status} in ('agendado','confirmado')`));

  return { ...r, newClients: Number(nr?.novas ?? 0), returningClients: Number(nr?.recorrentes ?? 0), upcoming };
}

/**
 * Conta atendimentos concluídos em vários períodos [start, end) com UMA só consulta.
 * Evita disparar várias consultas em paralelo, que estouram o pool de conexões e
 * travam no pooler de transações do Supabase (statement timeout).
 */
export async function countDoneByRanges(ranges: { start: Date; end: Date }[]): Promise<number[]> {
  if (ranges.length === 0) return [];
  const min = new Date(Math.min(...ranges.map((r) => r.start.getTime())));
  const max = new Date(Math.max(...ranges.map((r) => r.end.getTime())));
  const cols = Object.fromEntries(
    ranges.map((r, i) => [
      `c${i}`,
      sql<number>`count(*) filter (where ${appointments.startsAt} >= ${r.start.toISOString()} and ${appointments.startsAt} < ${r.end.toISOString()})::int`,
    ]),
  );
  const [row] = await db
    .select(cols)
    .from(appointments)
    .where(and(eq(appointments.status, "concluido"), gte(appointments.startsAt, min), lt(appointments.startsAt, max)));
  return ranges.map((_, i) => Number(row?.[`c${i}`] ?? 0));
}
