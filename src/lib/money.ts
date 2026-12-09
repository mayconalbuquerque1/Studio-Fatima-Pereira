/** Utilitários de dinheiro. Todos os valores internos são centavos inteiros. */

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number | null | undefined): string {
  return brl.format((cents ?? 0) / 100);
}

/**
 * Converte o texto digitado ("100", "100,50", "1.234,56", "R$ 15", "15.5")
 * em centavos. Retorna null se o texto não for um valor válido.
 */
export function parseBRLToCents(input: string | null | undefined): number | null {
  if (input == null) return null;
  let s = String(input).trim().replace(/R\$\s?/i, "").replace(/\s/g, "");
  if (s === "") return null;
  if (s.startsWith("-")) return null;
  const hasComma = s.includes(",");
  if (hasComma) {
    // formato brasileiro: ponto é milhar, vírgula é decimal
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.234" sem vírgula = mil duzentos e trinta e quatro
    s = s.replace(/\./g, "");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [int, dec = ""] = s.split(".");
  const cents = Number(int) * 100 + Number(dec.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Centavos para o texto usado em campos de formulário ("100,50"). */
export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  const abs = Math.abs(cents);
  return `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

/** Pontos-base (1500) para texto de porcentagem ("15"). */
export function bpsToPercentInput(bps: number): string {
  const v = bps / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ",");
}

/** Texto de porcentagem ("15", "12,5") para pontos-base. */
export function parsePercentToBps(input: string | null | undefined): number | null {
  if (input == null) return null;
  const s = String(input).trim().replace("%", "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const bps = Math.round(Number(s) * 100);
  return bps <= 10000 ? bps : null;
}
