import type { AppointmentStatus } from "@/db/schema";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  em_atendimento: "Em atendimento",
  concluido: "Concluído",
  cancelado: "Cancelado",
  nao_compareceu: "Não compareceu",
};

/** Status que ocupam o horário do profissional. */
export const BLOCKING_STATUSES: AppointmentStatus[] = ["agendado", "confirmado", "em_atendimento", "concluido"];

/** Status em que ainda dá para mudar data, horário, profissional e valor. */
export const EDITABLE_STATUSES: AppointmentStatus[] = ["agendado", "confirmado", "em_atendimento"];

const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  agendado: ["confirmado", "em_atendimento", "concluido", "cancelado", "nao_compareceu"],
  confirmado: ["agendado", "em_atendimento", "concluido", "cancelado", "nao_compareceu"],
  em_atendimento: ["confirmado", "concluido", "cancelado"],
  // Reabrir um atendimento concluído desfaz o lançamento (enquanto a taxa não foi paga).
  concluido: ["em_atendimento"],
  // Reativar libera o reagendamento.
  cancelado: ["agendado"],
  nao_compareceu: ["agendado"],
};

export function allowedTransitions(from: AppointmentStatus): AppointmentStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Dois intervalos [aStart, aEnd) e [bStart, bEnd) se sobrepõem? */
export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}
