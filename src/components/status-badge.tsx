import clsx from "clsx";
import type { AppointmentStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/appointments";

const STYLE: Record<AppointmentStatus, string> = {
  agendado: "bg-nude-100 text-nude-700",
  confirmado: "bg-sky-50 text-sky-700",
  em_atendimento: "bg-amber-50 text-amber-700",
  concluido: "bg-emerald-50 text-emerald-700",
  cancelado: "bg-zinc-100 text-zinc-500 line-through",
  nao_compareceu: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <span className={clsx("badge", STYLE[status])}>{STATUS_LABEL[status]}</span>;
}
