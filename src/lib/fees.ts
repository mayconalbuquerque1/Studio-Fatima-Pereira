import type { FeeType } from "@/db/schema";

export interface FeeSnapshot {
  feeType: FeeType | null;
  feeValue: number | null;
  feeCents: number;
  professionalShareCents: number;
  ownerRevenueCents: number;
  performedByOwner: boolean;
}

/**
 * Calcula a divisão financeira de um atendimento concluído.
 *
 * - Atendimento da proprietária: o valor inteiro é receita própria.
 * - Taxa fixa: a proprietária recebe a taxa; o profissional fica com o resto.
 *   Ex.: serviço R$ 100,00, taxa R$ 15,00 => profissional R$ 85,00.
 * - Taxa percentual: arredondada ao centavo (meio para cima).
 *
 * A taxa nunca passa do valor do serviço (o profissional não fica negativo).
 */
export function computeFeeSnapshot(input: {
  priceCents: number;
  performedByOwner: boolean;
  feeType: FeeType;
  feeValue: number;
}): FeeSnapshot {
  const price = input.priceCents;
  if (!Number.isInteger(price) || price < 0) throw new Error("Valor do atendimento inválido");

  if (input.performedByOwner) {
    return {
      feeType: null,
      feeValue: null,
      feeCents: 0,
      professionalShareCents: 0,
      ownerRevenueCents: price,
      performedByOwner: true,
    };
  }

  let fee: number;
  if (input.feeType === "fixo") {
    fee = input.feeValue;
  } else {
    fee = Math.floor((price * input.feeValue + 5000) / 10000);
  }
  fee = Math.min(Math.max(fee, 0), price);

  return {
    feeType: input.feeType,
    feeValue: input.feeValue,
    feeCents: fee,
    professionalShareCents: price - fee,
    ownerRevenueCents: fee,
    performedByOwner: false,
  };
}

export function describeFee(feeType: FeeType | null, feeValue: number | null): string {
  if (feeType == null || feeValue == null) return "—";
  if (feeType === "fixo") {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(feeValue / 100) + " por atendimento";
  }
  return `${(feeValue / 100).toLocaleString("pt-BR")}% por atendimento`;
}
