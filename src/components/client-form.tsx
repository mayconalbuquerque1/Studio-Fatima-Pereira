import type { Client } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { ActionForm, SubmitButton } from "./action-form";
import { Field } from "./ui";

export function ClientForm({ action, client }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; client?: Client }) {
  return (
    <ActionForm action={action} className="card grid gap-4 sm:grid-cols-2">
      <Field label="Nome" className="sm:col-span-2">
        <input className="input" name="name" defaultValue={client?.name} required />
      </Field>
      <Field label="Telefone (com DDD)">
        <input className="input" name="phone" inputMode="tel" defaultValue={client?.phone ?? ""} placeholder="(11) 91234-5678" />
      </Field>
      <Field label="Aniversário">
        <input className="input" type="date" name="birthday" defaultValue={client?.birthday ?? ""} />
      </Field>
      <Field
        label="Observações"
        className="sm:col-span-2"
        hint="Registre só o necessário para o atendimento (ex.: preferências, alergia a algum produto). Evite outras informações de saúde."
      >
        <textarea className="input min-h-24" name="notes" defaultValue={client?.notes ?? ""} />
      </Field>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="marketingConsent" defaultChecked={client?.marketingConsent ?? false} className="mt-0.5 h-4 w-4 accent-vinho-600" />
        <span>
          A cliente autorizou receber mensagens de lembrete e promoções (WhatsApp/SMS).
          <span className="block text-xs text-cinza-500">Pergunte à cliente antes de marcar. Ela pode retirar a autorização a qualquer momento.</span>
        </span>
      </label>
      <div className="sm:col-span-2">
        <SubmitButton>Salvar</SubmitButton>
      </div>
    </ActionForm>
  );
}
