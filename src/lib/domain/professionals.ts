import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { professionalFeeHistory, professionals, type FeeType } from "@/db/schema";

/**
 * Atualiza a taxa vigente do profissional e registra no histórico.
 * Atendimentos já concluídos guardam a própria taxa e não são afetados.
 */
export async function updateProfessionalFee(db: Db, professionalId: string, feeType: FeeType, feeValue: number) {
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(professionals).where(eq(professionals.id, professionalId)).for("update");
    if (!current) throw new Error("Profissional não encontrado");
    if (current.feeType === feeType && current.feeValue === feeValue) return;
    await tx.update(professionals).set({ feeType, feeValue, updatedAt: new Date() }).where(eq(professionals.id, professionalId));
    await tx.insert(professionalFeeHistory).values({ professionalId, feeType, feeValue });
  });
}
