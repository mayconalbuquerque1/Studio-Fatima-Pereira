/**
 * Regras de negócio da agenda. Sem dependência do Next.js, para poder ser
 * testado direto contra o banco.
 */
import { and, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import type { Db, Tx } from "@/db";
import {
  appointmentHistory,
  appointments,
  clients,
  feePaymentAllocations,
  professionals,
  services,
  type AppointmentStatus,
} from "@/db/schema";
import { BLOCKING_STATUSES, canTransition, EDITABLE_STATUSES, STATUS_LABEL } from "@/lib/appointments";
import { fmtDateTime, fmtTime, nowTz } from "@/lib/dates";
import { computeFeeSnapshot } from "@/lib/fees";
import { endOfDay } from "date-fns";

export class DomainError extends Error {}

export interface AppointmentInput {
  clientId: string;
  professionalId: string;
  serviceId: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
  notes: string | null;
}

function validate(input: AppointmentInput) {
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 5 || input.durationMinutes > 720) {
    throw new DomainError("Duração inválida (entre 5 minutos e 12 horas).");
  }
  if (!Number.isInteger(input.priceCents) || input.priceCents < 0) throw new DomainError("Valor inválido.");
  if (Number.isNaN(input.startsAt.getTime())) throw new DomainError("Data e horário inválidos.");
}

function isExclusionViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23P01" || e?.cause?.code === "23P01";
}

/** Procura atendimentos que ocupam o mesmo horário do profissional. */
export async function findConflict(
  tx: Db | Tx,
  professionalId: string,
  startsAt: Date,
  endsAt: Date,
  ignoreId?: string,
) {
  const conds = [
    eq(appointments.professionalId, professionalId),
    inArray(appointments.status, BLOCKING_STATUSES),
    lt(appointments.startsAt, endsAt),
    gt(appointments.endsAt, startsAt),
  ];
  if (ignoreId) conds.push(ne(appointments.id, ignoreId));
  const [row] = await tx
    .select({ id: appointments.id, startsAt: appointments.startsAt, endsAt: appointments.endsAt, clientName: clients.name })
    .from(appointments)
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .where(and(...conds))
    .limit(1);
  return row ?? null;
}

async function assertNoConflict(tx: Db | Tx, professionalId: string, startsAt: Date, endsAt: Date, ignoreId?: string) {
  const c = await findConflict(tx, professionalId, startsAt, endsAt, ignoreId);
  if (c) {
    throw new DomainError(
      `Conflito de horário: este profissional já tem atendimento com ${c.clientName} das ${fmtTime(c.startsAt)} às ${fmtTime(c.endsAt)} em ${fmtDateTime(c.startsAt).slice(0, 10)}.`,
    );
  }
}

async function loadRefs(tx: Db | Tx, input: Pick<AppointmentInput, "clientId" | "professionalId" | "serviceId">) {
  const [client] = await tx.select().from(clients).where(eq(clients.id, input.clientId)).limit(1);
  if (!client || client.anonymizedAt) throw new DomainError("Cliente não encontrada.");
  const [prof] = await tx.select().from(professionals).where(eq(professionals.id, input.professionalId)).limit(1);
  if (!prof) throw new DomainError("Profissional não encontrado.");
  const [service] = await tx.select().from(services).where(eq(services.id, input.serviceId)).limit(1);
  if (!service) throw new DomainError("Serviço não encontrado.");
  return { client, prof, service };
}

async function withConflictGuard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isExclusionViolation(err)) {
      throw new DomainError("Conflito de horário: este profissional já tem um atendimento nesse período.");
    }
    throw err;
  }
}

export async function createAppointment(db: Db, input: AppointmentInput) {
  validate(input);
  const endsAt = new Date(input.startsAt.getTime() + input.durationMinutes * 60_000);
  return withConflictGuard(() =>
    db.transaction(async (tx) => {
      const { prof, service } = await loadRefs(tx, input);
      if (!prof.active) throw new DomainError("Este profissional está inativo.");
      if (!service.active) throw new DomainError("Este serviço está inativo.");
      // trava a linha do profissional para evitar duas reservas simultâneas
      await tx.execute(sql`select 1 from ${professionals} where ${professionals.id} = ${prof.id} for update`);
      await assertNoConflict(tx, prof.id, input.startsAt, endsAt);
      const [appt] = await tx
        .insert(appointments)
        .values({
          clientId: input.clientId,
          professionalId: input.professionalId,
          serviceId: input.serviceId,
          startsAt: input.startsAt,
          endsAt,
          durationMinutes: input.durationMinutes,
          priceCents: input.priceCents,
          notes: input.notes,
          status: "agendado",
        })
        .returning();
      await tx.insert(appointmentHistory).values({
        appointmentId: appt.id,
        action: "criado",
        toStatus: "agendado",
        details: { startsAt: appt.startsAt, professional: prof.name, service: service.name, priceCents: appt.priceCents },
      });
      return appt;
    }),
  );
}

/** Edita ou reagenda um atendimento que ainda não foi concluído. */
export async function updateAppointment(db: Db, id: string, input: AppointmentInput) {
  validate(input);
  const endsAt = new Date(input.startsAt.getTime() + input.durationMinutes * 60_000);
  return withConflictGuard(() =>
    db.transaction(async (tx) => {
      const [current] = await tx.select().from(appointments).where(eq(appointments.id, id)).for("update").limit(1);
      if (!current) throw new DomainError("Agendamento não encontrado.");
      if (!EDITABLE_STATUSES.includes(current.status)) {
        throw new DomainError(`Não é possível editar um agendamento com status "${STATUS_LABEL[current.status]}".`);
      }
      const { prof, service } = await loadRefs(tx, input);
      if (!prof.active && prof.id !== current.professionalId) throw new DomainError("Este profissional está inativo.");
      await tx.execute(sql`select 1 from ${professionals} where ${professionals.id} = ${prof.id} for update`);
      await assertNoConflict(tx, prof.id, input.startsAt, endsAt, id);

      const rescheduled =
        current.startsAt.getTime() !== input.startsAt.getTime() || current.professionalId !== input.professionalId;
      const changes: Record<string, { de: unknown; para: unknown }> = {};
      const track = (k: string, a: unknown, b: unknown) => {
        if (String(a) !== String(b)) changes[k] = { de: a, para: b };
      };
      track("inicio", current.startsAt.toISOString(), input.startsAt.toISOString());
      track("profissional", current.professionalId, input.professionalId);
      track("servico", current.serviceId, input.serviceId);
      track("duracao", current.durationMinutes, input.durationMinutes);
      track("valor", current.priceCents, input.priceCents);
      track("cliente", current.clientId, input.clientId);
      track("observacoes", current.notes ?? "", input.notes ?? "");

      const [appt] = await tx
        .update(appointments)
        .set({
          clientId: input.clientId,
          professionalId: input.professionalId,
          serviceId: input.serviceId,
          startsAt: input.startsAt,
          endsAt,
          durationMinutes: input.durationMinutes,
          priceCents: input.priceCents,
          notes: input.notes,
          updatedAt: new Date(),
        })
        .where(eq(appointments.id, id))
        .returning();
      if (Object.keys(changes).length > 0) {
        await tx.insert(appointmentHistory).values({
          appointmentId: id,
          action: rescheduled ? "reagendado" : "editado",
          details: { ...changes, servicoNome: service.name, profissionalNome: prof.name },
        });
      }
      return appt;
    }),
  );
}

/**
 * Muda o status. Ao concluir, congela a taxa vigente do profissional
 * naquele momento; mudanças futuras na taxa não alteram este registro.
 */
export async function changeStatus(
  db: Db,
  id: string,
  to: AppointmentStatus,
  opts: { reason?: string | null; now?: Date } = {},
) {
  const now = opts.now ?? new Date();
  return withConflictGuard(() =>
    db.transaction(async (tx) => {
      const [current] = await tx.select().from(appointments).where(eq(appointments.id, id)).for("update").limit(1);
      if (!current) throw new DomainError("Agendamento não encontrado.");
      if (current.status === to) return current;
      if (!canTransition(current.status, to)) {
        throw new DomainError(`Não é possível mudar de "${STATUS_LABEL[current.status]}" para "${STATUS_LABEL[to]}".`);
      }

      const patch: Partial<typeof appointments.$inferInsert> = { status: to, updatedAt: now };
      const details: Record<string, unknown> = {};

      if (to === "concluido") {
        if (current.startsAt > endOfDay(nowTz())) {
          throw new DomainError("Não é possível concluir um atendimento marcado para uma data futura.");
        }
        const [prof] = await tx.select().from(professionals).where(eq(professionals.id, current.professionalId)).limit(1);
        const snap = computeFeeSnapshot({
          priceCents: current.priceCents,
          performedByOwner: prof.isOwner,
          feeType: prof.feeType,
          feeValue: prof.feeValue,
        });
        Object.assign(patch, snap, { completedAt: now });
        Object.assign(details, snap);
      }

      if (current.status === "concluido") {
        // reabrindo: só se nenhuma taxa deste atendimento já foi paga
        const [{ paid }] = await tx
          .select({ paid: sql<number>`coalesce(sum(${feePaymentAllocations.amountCents}), 0)::int` })
          .from(feePaymentAllocations)
          .where(eq(feePaymentAllocations.appointmentId, id));
        if (paid > 0) {
          throw new DomainError("Este atendimento já tem taxa paga registrada e não pode ser reaberto.");
        }
        details.desfeito = {
          feeCents: current.feeCents,
          ownerRevenueCents: current.ownerRevenueCents,
          professionalShareCents: current.professionalShareCents,
        };
        Object.assign(patch, {
          completedAt: null,
          feeType: null,
          feeValue: null,
          feeCents: null,
          professionalShareCents: null,
          ownerRevenueCents: null,
          performedByOwner: null,
        });
      }

      if (to === "cancelado" || to === "nao_compareceu") {
        patch.cancelReason = opts.reason?.trim() || null;
        if (patch.cancelReason) details.motivo = patch.cancelReason;
      }
      if (to === "agendado" && (current.status === "cancelado" || current.status === "nao_compareceu")) {
        await tx.execute(sql`select 1 from ${professionals} where ${professionals.id} = ${current.professionalId} for update`);
        await assertNoConflict(tx, current.professionalId, current.startsAt, current.endsAt, id);
        patch.cancelReason = null;
      }

      const [appt] = await tx.update(appointments).set(patch).where(eq(appointments.id, id)).returning();
      await tx.insert(appointmentHistory).values({
        appointmentId: id,
        action: "status",
        fromStatus: current.status,
        toStatus: to,
        details: Object.keys(details).length ? details : null,
      });
      return appt;
    }),
  );
}
