import { describe, expect, it } from "vitest";
import { appointmentStyle, contrast, ESMALTES, textOn, tint } from "@/lib/esmaltes";

// Cartela + cores que já podem estar salvas (padrão antigo) + um cinza médio, o pior caso.
const colors = [...ESMALTES.map((e) => e.hex), "#d8a7b1", "#8fbcab", "#767676", "#ffffff", "#000000"];

describe("cores dos profissionais na agenda", () => {
  it.each(colors)("mantém o texto legível sobre %s, cheio e claro", (hex) => {
    expect(contrast(hex, textOn(hex))).toBeGreaterThanOrEqual(4.5);
    const t = tint(hex);
    expect(contrast(t.background, t.color)).toBeGreaterThanOrEqual(4.5);
  });

  it("diferencia concluído, futuro e cancelado", () => {
    const bg = (s: Parameters<typeof appointmentStyle>[1]) => appointmentStyle("#6d0f2f", s).background;
    expect(bg("confirmado")).toBe("#6d0f2f");
    expect(bg("concluido")).not.toBe(bg("confirmado"));
    expect(bg("cancelado")).toBe("#ffffff");
  });

  it("usa a cor padrão quando o valor salvo é inválido", () => {
    expect(appointmentStyle("javascript:x", "agendado").background).toBe(ESMALTES[0].hex);
  });
});
