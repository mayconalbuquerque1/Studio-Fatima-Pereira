"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { type ActionState, formOptional, formString, normalizePhone, validDateOrNull } from "@/lib/action";
import { requireUser } from "@/lib/auth";
import { anonymizeClient } from "@/lib/domain/clients";

function parse(fd: FormData) {
  const name = formString(fd, "name");
  if (!name) return { error: "Informe o nome da cliente." } as const;
  const phone = normalizePhone(formOptional(fd, "phone"));
  if (phone && (phone.length < 10 || phone.length > 13)) return { error: "Telefone inválido. Inclua o DDD." } as const;
  const birthdayRaw = formOptional(fd, "birthday");
  const birthday = validDateOrNull(birthdayRaw);
  if (birthdayRaw && !birthday) return { error: "Data de aniversário inválida." } as const;
  return {
    data: { name, phone, birthday, notes: formOptional(fd, "notes"), marketingConsent: fd.get("marketingConsent") === "on" },
  } as const;
}

export async function createClient(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  const [c] = await db
    .insert(clients)
    .values({ ...r.data, marketingConsentAt: r.data.marketingConsent ? new Date() : null })
    .returning({ id: clients.id });
  revalidatePath("/clientes");
  redirect(`/clientes/${c.id}`);
}

export async function updateClient(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  const [current] = await db.select().from(clients).where(eq(clients.id, id));
  if (!current || current.anonymizedAt) return { error: "Cliente não encontrada." };
  const consentAt =
    r.data.marketingConsent === current.marketingConsent
      ? current.marketingConsentAt
      : r.data.marketingConsent
        ? new Date()
        : null;
  await db.update(clients).set({ ...r.data, marketingConsentAt: consentAt, updatedAt: new Date() }).where(eq(clients.id, id));
  revalidatePath(`/clientes/${id}`);
  return { ok: true, message: "Dados salvos." };
}

export async function anonymizeClientAction(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  if (formString(fd, "confirm").toUpperCase() !== "EXCLUIR") {
    return { error: "Digite EXCLUIR para confirmar." };
  }
  await anonymizeClient(db, id);
  revalidatePath("/clientes");
  redirect("/clientes");
}
