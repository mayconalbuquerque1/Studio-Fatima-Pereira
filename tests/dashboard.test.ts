import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { appointmentHistory, appointments, clients, professionals, services } from "@/db/schema";
import { countDoneByRanges } from "@/lib/dashboard";

let clientId: string;
let profId: string;
let serviceId: string;

beforeEach(async () => {
  await db.delete(appointmentHistory);
  await db.delete(appointments);
  await db.delete(clients);
  await db.delete(professionals);
  await db.delete(services);
  [{ id: clientId }] = await db.insert(clients).values({ name: "Ana" }).returning();
  [{ id: profId }] = await db.insert(professionals).values({ name: "Bia", feeType: "fixo", feeValue: 1500 }).returning();
  [{ id: serviceId }] = await db.insert(services).values({ name: "Mão", durationMinutes: 60, priceCents: 10000 }).returning();
});

afterAll(async () => {
  await (db as unknown as { $client: { end: () => Promise<void> } }).$client.end();
});

const add = (iso: string, status: "concluido" | "cancelado" = "concluido") => {
  const startsAt = new Date(iso);
  return db.insert(appointments).values({
    clientId, professionalId: profId, serviceId, durationMinutes: 60, priceCents: 10000, status,
    startsAt, endsAt: new Date(startsAt.getTime() + 3600_000),
    ...(status === "concluido"
      ? { completedAt: startsAt, feeCents: 1500, ownerRevenueCents: 1500, professionalShareCents: 8500 }
      : {}),
  });
};

describe("dashboard", () => {
  it("conta concluídos de vários períodos numa só consulta, com fim exclusivo", async () => {
    await add("2026-12-10T13:00:00Z");
    await add("2026-12-08T13:00:00Z");
    await add("2026-12-02T13:00:00Z");
    await add("2026-03-01T13:00:00Z");
    await add("2026-12-10T15:00:00Z", "cancelado");
    await add("2027-01-01T03:00:00Z"); // exatamente no fim do ano: fora

    const d = (iso: string) => new Date(iso);
    const res = await countDoneByRanges([
      { start: d("2026-12-10T03:00:00Z"), end: d("2026-12-11T03:00:00Z") },
      { start: d("2026-12-07T03:00:00Z"), end: d("2026-12-14T03:00:00Z") },
      { start: d("2026-12-01T03:00:00Z"), end: d("2027-01-01T03:00:00Z") },
      { start: d("2026-01-01T03:00:00Z"), end: d("2027-01-01T03:00:00Z") },
    ]);
    expect(res).toEqual([1, 2, 3, 4]);
    expect(await countDoneByRanges([])).toEqual([]);
  });
});
