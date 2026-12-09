import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { appointmentHistory, appointments, clients, professionals, services } from "@/db/schema";
import { changeStatus, createAppointment, DomainError, updateAppointment } from "@/lib/domain/appointments";
import { updateProfessionalFee } from "@/lib/domain/professionals";

let clientId: string;
let profId: string;
let ownerId: string;
let serviceId: string;

const at = (iso: string) => new Date(iso);

beforeEach(async () => {
  await db.delete(appointmentHistory);
  await db.delete(appointments);
  await db.delete(clients);
  await db.delete(professionals);
  await db.delete(services);
  [{ id: clientId }] = await db.insert(clients).values({ name: "Ana" }).returning();
  [{ id: profId }] = await db.insert(professionals).values({ name: "Bia", feeType: "fixo", feeValue: 1500 }).returning();
  [{ id: ownerId }] = await db.insert(professionals).values({ name: "Fatima", isOwner: true }).returning();
  [{ id: serviceId }] = await db.insert(services).values({ name: "Mão", durationMinutes: 60, priceCents: 10000 }).returning();
});

afterAll(async () => {
  // fecha a conexão para o vitest encerrar
  await (db as unknown as { $client: { end: () => Promise<void> } }).$client.end();
});

const base = () => ({ clientId, professionalId: profId, serviceId, durationMinutes: 60, priceCents: 10000, notes: null });

describe("agenda", () => {
  it("impede horários conflitantes do mesmo profissional considerando a duração", async () => {
    await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await expect(createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:30:00Z") })).rejects.toThrow(DomainError);
    await expect(
      createAppointment(db, { ...base(), startsAt: at("2026-01-10T12:30:00Z"), durationMinutes: 45 }),
    ).rejects.toThrow(/Conflito/);
    // encostado (termina exatamente quando o outro começa) é permitido
    await createAppointment(db, { ...base(), startsAt: at("2026-01-10T14:00:00Z") });
    await createAppointment(db, { ...base(), startsAt: at("2026-01-10T12:00:00Z") });
    // outro profissional no mesmo horário é permitido
    await createAppointment(db, { ...base(), professionalId: ownerId, startsAt: at("2026-01-10T13:00:00Z") });
  });

  it("o banco também bloqueia sobreposição mesmo sem passar pela regra do app", async () => {
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await expect(
      db.insert(appointments).values({
        clientId, professionalId: profId, serviceId, durationMinutes: 60, priceCents: 1,
        startsAt: at("2026-01-10T13:15:00Z"), endsAt: at("2026-01-10T14:15:00Z"),
      }),
    ).rejects.toThrow();
    expect(a.id).toBeTruthy();
  });

  it("cancelamento libera o horário e reativar verifica conflito", async () => {
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await changeStatus(db, a.id, "cancelado", { reason: "cliente pediu" });
    const b = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await expect(changeStatus(db, a.id, "agendado")).rejects.toThrow(/Conflito/);
    expect(b.status).toBe("agendado");
  });

  it("reagendamento respeita conflitos e grava histórico", async () => {
    await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    const b = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T15:00:00Z") });
    await expect(updateAppointment(db, b.id, { ...base(), startsAt: at("2026-01-10T13:30:00Z") })).rejects.toThrow(/Conflito/);
    await updateAppointment(db, b.id, { ...base(), startsAt: at("2026-01-11T13:00:00Z") });
    const hist = await db.select().from(appointmentHistory).where(eq(appointmentHistory.appointmentId, b.id));
    expect(hist.map((h) => h.action)).toEqual(expect.arrayContaining(["criado", "reagendado"]));
  });

  it("congela a taxa vigente ao concluir; mudanças futuras não alteram o registro", async () => {
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    const done = await changeStatus(db, a.id, "concluido");
    expect(done).toMatchObject({ feeCents: 1500, professionalShareCents: 8500, ownerRevenueCents: 1500, feeType: "fixo" });

    await updateProfessionalFee(db, profId, "fixo", 2000);
    const [after] = await db.select().from(appointments).where(eq(appointments.id, a.id));
    expect(after.feeCents).toBe(1500);

    const b = await createAppointment(db, { ...base(), startsAt: at("2026-01-11T13:00:00Z") });
    const doneB = await changeStatus(db, b.id, "concluido");
    expect(doneB.feeCents).toBe(2000);
    expect(doneB.professionalShareCents).toBe(8000);
  });

  it("atendimento da proprietária vira receita própria integral", async () => {
    const a = await createAppointment(db, { ...base(), professionalId: ownerId, startsAt: at("2026-01-10T13:00:00Z") });
    const done = await changeStatus(db, a.id, "concluido");
    expect(done).toMatchObject({ ownerRevenueCents: 10000, feeCents: 0, professionalShareCents: 0, performedByOwner: true });
  });

  it("cancelamento e falta não geram valores; transições inválidas são bloqueadas", async () => {
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    const noShow = await changeStatus(db, a.id, "nao_compareceu");
    expect(noShow.feeCents).toBeNull();
    expect(noShow.ownerRevenueCents).toBeNull();
    await expect(changeStatus(db, a.id, "concluido")).rejects.toThrow(DomainError);
  });

  it("não permite concluir atendimento futuro nem editar concluído", async () => {
    const future = await createAppointment(db, { ...base(), startsAt: at("2099-01-10T13:00:00Z") });
    await expect(changeStatus(db, future.id, "concluido")).rejects.toThrow(/futura/);
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await changeStatus(db, a.id, "concluido");
    await expect(updateAppointment(db, a.id, { ...base(), startsAt: at("2026-01-10T13:00:00Z"), priceCents: 1 })).rejects.toThrow(DomainError);
  });

  it("reabrir um concluído desfaz os valores", async () => {
    const a = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z") });
    await changeStatus(db, a.id, "concluido");
    const reopened = await changeStatus(db, a.id, "em_atendimento");
    expect(reopened.feeCents).toBeNull();
    expect(reopened.completedAt).toBeNull();
  });
});

describe("LGPD", () => {
  it("excluir dados da cliente mantém valores financeiros sem identificá-la", async () => {
    const { anonymizeClient, exportClientData } = await import("@/lib/domain/clients");
    await db.update(clients).set({ phone: "11988887777", notes: "alergia a acetona" }).where(eq(clients.id, clientId));
    const done = await createAppointment(db, { ...base(), startsAt: at("2026-01-10T13:00:00Z"), notes: "obs" });
    await changeStatus(db, done.id, "concluido");
    const future = await createAppointment(db, { ...base(), startsAt: at("2099-01-10T13:00:00Z") });
    const exported = await exportClientData(db, clientId);
    expect(exported?.cliente.telefone).toBe("11988887777");
    expect(exported?.atendimentos).toHaveLength(2);

    await anonymizeClient(db, clientId);
    const [c] = await db.select().from(clients).where(eq(clients.id, clientId));
    expect(c).toMatchObject({ name: "Cliente removida", phone: null, notes: null, birthday: null });
    const [d] = await db.select().from(appointments).where(eq(appointments.id, done.id));
    expect(d).toMatchObject({ status: "concluido", priceCents: 10000, feeCents: 1500, notes: null });
    const [f] = await db.select().from(appointments).where(eq(appointments.id, future.id));
    expect(f.status).toBe("cancelado");
  });
});
