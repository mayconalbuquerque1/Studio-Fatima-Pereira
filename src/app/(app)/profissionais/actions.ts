"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { professionalFeeHistory, professionals, type FeeType } from "@/db/schema";
import { type ActionState, formOptional, formString, normalizePhone, validDateOrNull } from "@/lib/action";
import { requireUser } from "@/lib/auth";
import { ESMALTES } from "@/lib/esmaltes";
import { updateProfessionalFee } from "@/lib/domain/professionals";
import { parseBRLToCents, parsePercentToBps } from "@/lib/money";

function parse(fd: FormData) {
  const name = formString(fd, "name");
  if (!name) return { error: "Informe o nome." } as const;
  const isOwner = fd.get("isOwner") === "on";
  const feeType = (formString(fd, "feeType") === "percentual" ? "percentual" : "fixo") as FeeType;
  const rawFee = formString(fd, "feeValue") || "0";
  const feeValue = feeType === "fixo" ? parseBRLToCents(rawFee) : parsePercentToBps(rawFee);
  if (feeValue == null) {
    return { error: feeType === "fixo" ? "Taxa inválida. Use o formato 15,00." : "Percentual inválido (0 a 100)." } as const;
  }
  const color = /^#[0-9a-f]{6}$/i.test(formString(fd, "color")) ? formString(fd, "color") : ESMALTES[0].hex;
  return {
    data: {
      name,
      phone: normalizePhone(formOptional(fd, "phone")),
      specialty: formOptional(fd, "specialty"),
      startDate: validDateOrNull(formOptional(fd, "startDate")),
      contractSignedAt: validDateOrNull(formOptional(fd, "contractSignedAt")),
      contractNotes: formOptional(fd, "contractNotes"),
      notes: formOptional(fd, "notes"),
      active: fd.get("active") === "on",
      isOwner,
      color,
    },
    feeType,
    feeValue,
  } as const;
}

function ownerConflict(err: unknown) {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createProfessional(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  try {
    await db.transaction(async (tx) => {
      const [p] = await tx.insert(professionals).values({ ...r.data, feeType: r.feeType, feeValue: r.feeValue }).returning();
      await tx.insert(professionalFeeHistory).values({ professionalId: p.id, feeType: r.feeType, feeValue: r.feeValue });
    });
  } catch (err) {
    if (ownerConflict(err)) return { error: "Já existe um cadastro marcado como proprietária." };
    throw err;
  }
  revalidatePath("/profissionais");
  redirect("/profissionais");
}

export async function updateProfessional(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const r = parse(fd);
  if ("error" in r) return { error: r.error };
  try {
    await db.update(professionals).set({ ...r.data, updatedAt: new Date() }).where(eq(professionals.id, id));
  } catch (err) {
    if (ownerConflict(err)) return { error: "Já existe um cadastro marcado como proprietária." };
    throw err;
  }
  // Só afeta atendimentos concluídos daqui em diante.
  await updateProfessionalFee(db, id, r.feeType, r.feeValue);
  revalidatePath("/profissionais");
  revalidatePath(`/profissionais/${id}`);
  return { ok: true, message: "Dados salvos." };
}
