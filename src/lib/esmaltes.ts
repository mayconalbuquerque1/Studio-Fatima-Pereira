import type { AppointmentStatus } from "@/db/schema";

/** Cartela oferecida no cadastro de profissionais. A primeira é o padrão. */
export const ESMALTES = [
  { name: "Vinho", hex: "#6d0f2f" },
  { name: "Coral", hex: "#ff6a4d" },
  { name: "Vermelho", hex: "#d3122a" },
  { name: "Rosa", hex: "#d9488b" },
  { name: "Petróleo", hex: "#17606b" },
  { name: "Ameixa", hex: "#54306e" },
  { name: "Marinho", hex: "#1f2f5c" },
  { name: "Terracota", hex: "#a8502a" },
  { name: "Oliva", hex: "#5a6b2f" },
  { name: "Nude", hex: "#c99a83" },
] as const;

type Rgb = [number, number, number];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

function toRgb(hex: string): Rgb {
  const n = parseInt(/^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : ESMALTES[0].hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** Mistura `a` em `b`; amount = 1 devolve `a`. */
const mix = (a: Rgb, b: Rgb, amount: number) => a.map((v, i) => v * amount + b[i] * (1 - amount)) as Rgb;

function luminance(c: Rgb) {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre duas cores (1 a 21). */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(toRgb(a)), luminance(toRgb(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Texto branco ou preto, o que for mais legível sobre a cor. */
export function textOn(hex: string) {
  return contrast(hex, "#ffffff") >= contrast(hex, "#000000") ? "#ffffff" : "#000000";
}

/** Tom claro do esmalte e o próprio esmalte escurecido até ficar bem legível sobre ele. */
export function tint(hex: string) {
  const c = toRgb(hex);
  const background = toHex(mix(c, WHITE, 0.16));
  let color = toHex(c);
  for (let k = 0.9; k >= 0 && contrast(color, background) < 6; k -= 0.1) color = toHex(mix(c, BLACK, k));
  return { background, color };
}

/** Cor cheia = vai acontecer ou está acontecendo; tom claro = concluído; contorno = não aconteceu. */
export function appointmentStyle(hex: string, status: AppointmentStatus): React.CSSProperties {
  if (status === "concluido") return tint(hex);
  if (status === "cancelado" || status === "nao_compareceu") {
    return { background: "#ffffff", color: "var(--color-cinza-700)", boxShadow: "inset 0 0 0 2px var(--color-cinza-300)" };
  }
  const background = toHex(toRgb(hex));
  return { background, color: textOn(background) };
}

/** Situação escrita, para a cor nunca ser a única pista. */
export const STATUS_NOTE: Record<AppointmentStatus, string> = {
  agendado: "a confirmar",
  confirmado: "confirmado",
  em_atendimento: "agora",
  concluido: "concluído",
  cancelado: "cancelado",
  nao_compareceu: "faltou",
};
