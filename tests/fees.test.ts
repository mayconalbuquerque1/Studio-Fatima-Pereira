import { describe, expect, it } from "vitest";
import { computeFeeSnapshot } from "@/lib/fees";

describe("taxa da proprietária", () => {
  it("exemplo do enunciado: R$ 100 com taxa fixa de R$ 15", () => {
    const s = computeFeeSnapshot({ priceCents: 10000, performedByOwner: false, feeType: "fixo", feeValue: 1500 });
    expect(s.feeCents).toBe(1500);
    expect(s.professionalShareCents).toBe(8500);
    expect(s.ownerRevenueCents).toBe(1500);
  });
  it("atendimento da própria proprietária é 100% receita própria", () => {
    const s = computeFeeSnapshot({ priceCents: 6000, performedByOwner: true, feeType: "fixo", feeValue: 1500 });
    expect(s).toMatchObject({ feeCents: 0, professionalShareCents: 0, ownerRevenueCents: 6000, performedByOwner: true });
  });
  it("percentual arredonda ao centavo", () => {
    const s = computeFeeSnapshot({ priceCents: 3333, performedByOwner: false, feeType: "percentual", feeValue: 1500 });
    expect(s.feeCents).toBe(500); // 499,95 -> 500
    expect(s.feeCents + s.professionalShareCents).toBe(3333);
  });
  it("taxa nunca passa do valor do serviço", () => {
    const s = computeFeeSnapshot({ priceCents: 1000, performedByOwner: false, feeType: "fixo", feeValue: 1500 });
    expect(s.feeCents).toBe(1000);
    expect(s.professionalShareCents).toBe(0);
  });
});
