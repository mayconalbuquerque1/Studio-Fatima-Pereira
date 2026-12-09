import { describe, expect, it } from "vitest";
import { fmtDateTime, parseLocalDateTime } from "@/lib/dates";

describe("fuso horário de Brasília", () => {
  it("interpreta horário local como UTC-3", () => {
    const d = parseLocalDateTime("2026-12-09", "14:30")!;
    expect(d.toISOString()).toBe("2026-12-09T17:30:00.000Z");
    expect(fmtDateTime(d)).toBe("09/12/2026 14:30");
  });
  it("rejeita datas inválidas", () => {
    expect(parseLocalDateTime("2026-02-30", "10:00")).toBeNull();
    expect(parseLocalDateTime("2026-12-09", "25:00")).toBeNull();
  });
});
