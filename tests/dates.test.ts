import { describe, expect, it } from "vitest";
import { calendarRange, fmtDateTime, nowTz, parseLocalDate, parseLocalDateTime, rangeTitle } from "@/lib/dates";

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

describe("título da agenda", () => {
  const year = nowTz().getFullYear();
  const title = (view: "dia" | "semana" | "mes", iso: string) => {
    const ref = parseLocalDate(iso)!;
    return rangeTitle(view, ref, calendarRange(view, ref).days);
  };
  it("mostra dia, semana e mês por extenso", () => {
    expect(title("dia", "2020-12-22")).toBe("Terça, 22 de dezembro de 2020");
    expect(title("semana", "2020-12-22")).toBe("20 a 26 de dezembro de 2020");
    expect(title("semana", "2020-12-30")).toBe("27 de dezembro a 2 de janeiro de 2021");
    expect(title("mes", "2020-12-22")).toBe("Dezembro de 2020");
  });
  it("omite o ano corrente", () => {
    expect(title("dia", `${year}-06-15`)).toMatch(/, 15 de junho$/);
  });
});
