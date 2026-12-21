import clsx from "clsx";
import type { AppointmentStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/appointments";

const STYLE: Record<AppointmentStatus, string> = {
  agendado: "border border-cinza-400 text-cinza-700",
  confirmado: "border border-ink text-ink",
  em_atendimento: "bg-ink text-white",
  concluido: "bg-vinho-100 text-vinho-600",
  cancelado: "border border-cinza-300 text-cinza-500 line-through",
  nao_compareceu: "border border-vermelho-600 text-vermelho-700",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <span className={clsx("badge", STYLE[status])}>{STATUS_LABEL[status]}</span>;
}
