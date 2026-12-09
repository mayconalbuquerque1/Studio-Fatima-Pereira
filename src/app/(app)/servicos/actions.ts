"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { services } from "@/db/schema";
import { type ActionState, formOptional, formString } from "@/lib/action";
import { requireUser } from "@/lib/auth";
import { parseBRLToCents } from "@/lib/money";

function parse(fd: FormData) {
  const name = formString(fd, "name");
  const durationMinutes = Number(formString(fd, "durationMinutes"));
  const priceCents = parseBRLToCents(formString(fd, "price"));
  if (!name) return { error: "Informe o nome do serviço." } as const;
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 720) {
    return { error: "Duração deve ser entre 5 e 720 minutos." } as const;
  }
  if (priceCents == null) return { error: "Valor inválido. Use o formato 50,00." } as const;
  return {
    data: {
      name,
      category: formOptional(fd, "category"),
      description: formOptional(fd, "description"),
      durationMinutes,
      priceCents,
      active: fd.get("active") === "on",
    },
  } as const;
}

export async function createService(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  await db.insert(services).values(r.data);
  revalidatePath("/servicos");
  redirect("/servicos");
}

export async function updateService(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  // Alterar o preço não muda agendamentos já criados: cada um guarda o próprio valor.
  await db.update(services).set({ ...r.data, updatedAt: new Date() }).where(eq(services.id, id));
  revalidatePath("/servicos");
  redirect("/servicos");
}
