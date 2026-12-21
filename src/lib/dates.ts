import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMinutes,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { ptBR } from "date-fns/locale";

/** Fuso horário do estúdio. O servidor (Vercel) roda em UTC. */
export const TZ = "America/Sao_Paulo";

export function nowTz(): TZDate {
  return TZDate.tz(TZ);
}

export function toTz(d: Date | string | number): TZDate {
  return new TZDate(new Date(d).getTime(), TZ);
}

/** "2026-12-09" + "14:30" no horário de Brasília => instante correto. */
export function parseLocalDateTime(dateStr: string, timeStr: string): Date | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr ?? "");
  const tm = /^(\d{2}):(\d{2})$/.exec(timeStr ?? "");
  if (!dm || !tm) return null;
  const [y, mo, d] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
  const [h, mi] = [Number(tm[1]), Number(tm[2])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const t = new TZDate(y, mo - 1, d, h, mi, 0, TZ);
  if (t.getDate() !== d || t.getMonth() !== mo - 1) return null;
  return new Date(t.getTime());
}

/** Data "YYYY-MM-DD" para o início do dia em Brasília. */
export function parseLocalDate(dateStr: string | undefined | null): TZDate | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr ?? "");
  if (!dm) return null;
  const t = new TZDate(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), 0, 0, 0, TZ);
  return Number.isNaN(t.getTime()) ? null : t;
}

export function fmt(d: Date | string | null | undefined, pattern: string): string {
  if (d == null) return "—";
  return format(toTz(d), pattern, { locale: ptBR });
}

export const fmtDate = (d: Date | string | null | undefined) => fmt(d, "dd/MM/yyyy");
export const fmtTime = (d: Date | string | null | undefined) => fmt(d, "HH:mm");
export const fmtDateTime = (d: Date | string | null | undefined) => fmt(d, "dd/MM/yyyy HH:mm");
export const isoDate = (d: Date) => format(toTz(d), "yyyy-MM-dd");

/** Data do tipo "date" do Postgres ("1990-05-20") para exibição. */
export function fmtPlainDate(s: string | null | undefined): string {
  if (!s) return "—";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
}

export type Period = "dia" | "semana" | "mes" | "ano";

/** Intervalo [início, fim) de um período no fuso de Brasília. */
export function periodRange(period: Period, ref: Date = nowTz()): { start: Date; end: Date } {
  const r = toTz(ref);
  switch (period) {
    case "dia": {
      const s = startOfDay(r);
      return { start: s, end: addDays(s, 1) };
    }
    case "semana": {
      const s = startOfWeek(r, { weekStartsOn: 0 });
      return { start: s, end: addDays(s, 7) };
    }
    case "mes": {
      const s = startOfMonth(r);
      return { start: s, end: addMonths(s, 1) };
    }
    case "ano": {
      const s = startOfYear(r);
      return { start: s, end: addMonths(s, 12) };
    }
  }
}

export type CalendarView = "dia" | "semana" | "mes";

/** Intervalo exibido pela agenda (o mês inclui as semanas completas). */
export function calendarRange(view: CalendarView, ref: TZDate): { start: TZDate; end: TZDate; days: TZDate[] } {
  let start: TZDate;
  let end: TZDate;
  if (view === "dia") {
    start = startOfDay(ref);
    end = addDays(start, 1);
  } else if (view === "semana") {
    start = startOfWeek(ref, { weekStartsOn: 0 });
    end = addDays(start, 7);
  } else {
    start = startOfWeek(startOfMonth(ref), { weekStartsOn: 0 });
    end = addDays(endOfWeek(endOfMonth(ref), { weekStartsOn: 0 }), 1);
    end = startOfDay(end);
  }
  const days: TZDate[] = [];
  for (let d = start; d < end; d = addDays(d, 1)) days.push(d);
  return { start, end, days };
}

export function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export { addDays, addMinutes, addMonths };

/** Título da agenda: "Terça, 22 de dezembro", "20 a 26 de dezembro" ou "Dezembro de 2026". */
export function rangeTitle(view: CalendarView, ref: TZDate, days: TZDate[]): string {
  if (view === "mes") return capFirst(fmt(ref, "MMMM 'de' yyyy"));
  const [a, b] = view === "dia" ? [ref, ref] : [days[0], days[days.length - 1]];
  const year = b.getFullYear() === nowTz().getFullYear() ? "" : ` de ${b.getFullYear()}`;
  const end = fmt(b, "d 'de' MMMM") + year;
  if (view === "dia") return `${capFirst(fmt(ref, "EEEE").replace("-feira", ""))}, ${end}`;
  return `${fmt(a, a.getMonth() === b.getMonth() ? "d" : "d 'de' MMMM")} a ${end}`;
}
