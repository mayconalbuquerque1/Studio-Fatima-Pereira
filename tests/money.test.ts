import { describe, expect, it } from "vitest";
import { centsToInput, formatBRL, parseBRLToCents, parsePercentToBps } from "@/lib/money";

describe("dinheiro", () => {
  it("converte textos em centavos", () => {
    expect(parseBRLToCents("100")).toBe(10000);
    expect(parseBRLToCents("100,5")).toBe(10050);
    expect(parseBRLToCents("R$ 1.234,56")).toBe(123456);
    expect(parseBRLToCents("15.5")).toBe(1550);
    expect(parseBRLToCents("1.234")).toBe(123400);
    expect(parseBRLToCents("0,01")).toBe(1);
    expect(parseBRLToCents("")).toBeNull();
    expect(parseBRLToCents("abc")).toBeNull();
    expect(parseBRLToCents("-5")).toBeNull();
    expect(parseBRLToCents("1,234")).toBeNull();
  });
  it("formata em reais", () => {
    expect(formatBRL(8500).replace(/\s/g, " ")).toBe("R$ 85,00");
    expect(centsToInput(1505)).toBe("15,05");
  });
  it("porcentagem em pontos-base", () => {
    expect(parsePercentToBps("15")).toBe(1500);
    expect(parsePercentToBps("12,5")).toBe(1250);
    expect(parsePercentToBps("101")).toBeNull();
  });
});
