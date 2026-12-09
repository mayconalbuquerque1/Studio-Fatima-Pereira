"use server";

import bcrypt from "bcryptjs";
import { count, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { type ActionState, formString } from "@/lib/action";
import { endSession, startSession } from "@/lib/auth";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
let dummyHash: string | undefined;

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = formString(fd, "email").toLowerCase();
  const password = formString(fd, "password");
  if (!email || !password) return { error: "Informe e-mail e senha." };

  const [user] = await db.select().from(users).where(sql`lower(${users.email}) = ${email}`).limit(1);
  if (!user) {
    // compara mesmo assim para não revelar se o e-mail existe
    dummyHash ??= await bcrypt.hash("senha-ficticia", 12);
    await bcrypt.compare(password, dummyHash);
    return { error: "E-mail ou senha incorretos." };
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { error: `Muitas tentativas. Tente novamente em alguns minutos.` };
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const attempts = user.failedAttempts + 1;
    await db
      .update(users)
      .set({
        failedAttempts: attempts >= MAX_ATTEMPTS ? 0 : attempts,
        lockedUntil: attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      })
      .where(eq(users.id, user.id));
    return { error: "E-mail ou senha incorretos." };
  }
  await db.update(users).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await startSession(user.id, user.sessionVersion);
  redirect("/");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function hasAnyUser(): Promise<boolean> {
  const [{ n }] = await db.select({ n: count() }).from(users);
  return n > 0;
}

export async function setupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const expected = process.env.SETUP_CODE;
  if (!expected) return { error: "Configuração inicial desativada (SETUP_CODE não definido)." };
  if (await hasAnyUser()) return { error: "A conta da proprietária já foi criada. Faça login." };

  const code = formString(fd, "code");
  const name = formString(fd, "name");
  const email = formString(fd, "email").toLowerCase();
  const password = formString(fd, "password");
  const confirm = formString(fd, "confirm");

  if (!safeEqual(code, expected)) return { error: "Código de configuração incorreto." };
  if (!name) return { error: "Informe seu nome." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "E-mail inválido." };
  if (password.length < 10) return { error: "A senha precisa ter pelo menos 10 caracteres." };
  if (password !== confirm) return { error: "As senhas não conferem." };

  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(users).values({ name, email, passwordHash }).returning();
  await startSession(user.id, user.sessionVersion);
  redirect("/");
}
