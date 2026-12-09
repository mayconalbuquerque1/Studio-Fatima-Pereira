"use server";

import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { settings, users } from "@/db/schema";
import { type ActionState, formOptional, formString } from "@/lib/action";
import { requireUser, startSession } from "@/lib/auth";

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const businessName = formString(fd, "businessName");
  const openingHour = Number(formString(fd, "openingHour"));
  const closingHour = Number(formString(fd, "closingHour"));
  if (!businessName) return { error: "Informe o nome do estúdio." };
  if (!(openingHour >= 0 && openingHour < closingHour && closingHour <= 24)) return { error: "Horário de funcionamento inválido." };
  await db
    .update(settings)
    .set({ businessName, phone: formOptional(fd, "phone"), address: formOptional(fd, "address"), openingHour, closingHour, updatedAt: new Date() })
    .where(eq(settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: true, message: "Configurações salvas." };
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const current = formString(fd, "current");
  const next = formString(fd, "next");
  if (next.length < 10) return { error: "A nova senha precisa ter pelo menos 10 caracteres." };
  if (next !== formString(fd, "confirm")) return { error: "As senhas não conferem." };
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  if (!(await bcrypt.compare(current, u.passwordHash))) return { error: "Senha atual incorreta." };
  const [updated] = await db
    .update(users)
    .set({ passwordHash: await bcrypt.hash(next, 12), sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date() })
    .where(eq(users.id, me.id))
    .returning();
  // encerra sessões em outros aparelhos e mantém esta
  await startSession(updated.id, updated.sessionVersion);
  return { ok: true, message: "Senha alterada. Outros aparelhos precisarão entrar de novo." };
}
