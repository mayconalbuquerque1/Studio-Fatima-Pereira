"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clients, type AppointmentStatus } from "@/db/schema";
import { type ActionState, formOptional, formString, normalizePhone } from "@/lib/action";
import { STATUS_LABEL } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { parseLocalDateTime } from "@/lib/dates";
import { changeStatus, createAppointment, DomainError, updateAppointment, type AppointmentInput } from "@/lib/domain/appointments";
import { isUuid } from "@/lib/ids";
import { parseBRLToCents } from "@/lib/money";

async function parse(fd: FormData, allowNewClient: boolean): Promise<{ error: string } | { input: AppointmentInput; newClient?: { name: string; phone: string | null } }> {
  let clientId = formString(fd, "clientId");
  let newClient: { name: string; phone: string | null } | undefined;
  if (!isUuid(clientId)) {
    const name = formString(fd, "newClientName");
    if (!allowNewClient || !name) return { error: "Escolha a cliente ou cadastre uma nova." };
    const phone = normalizePhone(formOptional(fd, "newClientPhone"));
    if (phone && (phone.length < 10 || phone.length > 13)) return { error: "Telefone da nova cliente inválido. Inclua o DDD." };
    newClient = { name, phone };
    clientId = "";
  }
  const professionalId = formString(fd, "professionalId");
  const serviceId = formString(fd, "serviceId");
  if (!isUuid(professionalId)) return { error: "Escolha o profissional." };
  if (!isUuid(serviceId)) return { error: "Escolha o serviço." };
  const startsAt = parseLocalDateTime(formString(fd, "date"), formString(fd, "time"));
  if (!startsAt) return { error: "Data ou horário inválido." };
  const durationMinutes = Number(formString(fd, "durationMinutes"));
  const priceCents = parseBRLToCents(formString(fd, "price"));
  if (priceCents == null) return { error: "Valor inválido. Use o formato 50,00." };
  return {
    input: { clientId, professionalId, serviceId, startsAt, durationMinutes, priceCents, notes: formOptional(fd, "notes") },
    newClient,
  };
}

export async function createAppointmentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = await parse(fd, true);
  if ("error" in r) return { error: r.error };
  let id: string;
  let createdClientId: string | null = null;
  try {
    if (r.newClient) {
      const [c] = await db.insert(clients).values(r.newClient).returning({ id: clients.id });
      createdClientId = c.id;
      r.input.clientId = c.id;
    }
    const appt = await createAppointment(db, r.input);
    id = appt.id;
  } catch (err) {
    // não deixa cliente órfã se o agendamento falhar
    if (createdClientId) await db.delete(clients).where(eq(clients.id, createdClientId));
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  revalidatePath("/agenda");
  redirect(`/agenda/${id}`);
}

export async function updateAppointmentAction(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = await parse(fd, false);
  if ("error" in r) return { error: r.error };
  try {
    await updateAppointment(db, id, r.input);
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  revalidatePath("/agenda");
  revalidatePath(`/agenda/${id}`);
  return { ok: true, message: "Agendamento atualizado." };
}

export async function changeStatusAction(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const to = formString(fd, "to") as AppointmentStatus;
  if (!(to in STATUS_LABEL)) return { error: "Status inválido." };
  try {
    await changeStatus(db, id, to, { reason: formOptional(fd, "reason") });
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    throw err;
  }
  revalidatePath("/agenda");
  revalidatePath(`/agenda/${id}`);
  return { ok: true, message: `Status alterado para "${STATUS_LABEL[to]}".` };
}
