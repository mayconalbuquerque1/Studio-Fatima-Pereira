import type { Service } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { centsToInput } from "@/lib/money";
import { ActionForm, SubmitButton } from "./action-form";
import { Field } from "./ui";

export function ServiceForm({ action, service }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; service?: Service }) {
  return (
    <ActionForm action={action} className="card grid max-w-2xl gap-4 sm:grid-cols-2">
      <Field label="Nome" className="sm:col-span-2">
        <input className="input" name="name" defaultValue={service?.name} required placeholder="Ex.: Manicure tradicional" />
      </Field>
      <Field label="Categoria">
        <input className="input" name="category" defaultValue={service?.category ?? ""} placeholder="Ex.: Mãos, Pés, Unhas em gel" />
      </Field>
      <Field label="Duração (minutos)">
        <input className="input" name="durationMinutes" type="number" min={5} max={720} step={5} defaultValue={service?.durationMinutes ?? 60} required />
      </Field>
      <Field label="Valor (R$)" hint="O valor pode ser ajustado em cada agendamento.">
        <input className="input" name="price" inputMode="decimal" defaultValue={centsToInput(service?.priceCents) || ""} placeholder="50,00" required />
      </Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={service?.active ?? true} className="h-4 w-4 accent-vinho-600" /> Ativo
      </label>
      <Field label="Descrição" className="sm:col-span-2">
        <textarea className="input min-h-20" name="description" defaultValue={service?.description ?? ""} />
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton>Salvar</SubmitButton>
      </div>
    </ActionForm>
  );
}
