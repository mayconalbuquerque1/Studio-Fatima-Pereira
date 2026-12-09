export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
}

export const initialActionState: ActionState = {};

export function formString(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function formOptional(fd: FormData, key: string): string | null {
  const v = formString(fd, key);
  return v === "" ? null : v;
}

/** Mantém só dígitos do telefone e devolve null se ficar vazio. */
export function normalizePhone(v: string | null): string | null {
  if (!v) return null;
  const d = v.replace(/\D/g, "");
  return d === "" ? null : d;
}

export function formatPhone(d: string | null | undefined): string {
  if (!d) return "—";
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

/** Valida data "YYYY-MM-DD" vinda de <input type="date">. */
export function validDateOrNull(v: string | null): string | null {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(v + "T00:00:00Z");
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v;
}
