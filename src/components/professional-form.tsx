import type { Professional } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { bpsToPercentInput, centsToInput } from "@/lib/money";
import { ActionForm, SubmitButton } from "./action-form";
import { Field } from "./ui";

export function ProfessionalForm({
  action,
  professional: p,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  professional?: Professional;
}) {
  const feeInput = p ? (p.feeType === "fixo" ? centsToInput(p.feeValue) : bpsToPercentInput(p.feeValue)) : "";
  return (
    <ActionForm action={action} className="card grid gap-4 sm:grid-cols-2">
      <Field label="Nome" className="sm:col-span-2">
        <input className="input" name="name" defaultValue={p?.name} required />
      </Field>
      <Field label="Telefone">
        <input className="input" name="phone" inputMode="tel" defaultValue={p?.phone ?? ""} placeholder="(11) 91234-5678" />
      </Field>
      <Field label="Especialidade">
        <input className="input" name="specialty" defaultValue={p?.specialty ?? ""} placeholder="Ex.: Manicure, Alongamento" />
      </Field>
      <Field label="Data de início">
        <input className="input" type="date" name="startDate" defaultValue={p?.startDate ?? ""} />
      </Field>
      <Field label="Cor na agenda">
        <input className="input h-10 p-1" type="color" name="color" defaultValue={p?.color ?? "#d8a7b1"} />
      </Field>

      <div className="rounded-xl bg-rose-50 p-4 sm:col-span-2">
        <p className="text-sm font-semibold text-ink">Taxa cobrada pela proprietária</p>
        <p className="mb-3 text-xs text-nude-700">
          Calculada automaticamente ao concluir cada atendimento. Mudar a taxa só vale para atendimentos concluídos depois da mudança.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tipo">
            <select className="input" name="feeType" defaultValue={p?.feeType ?? "fixo"}>
              <option value="fixo">Valor fixo (R$) por atendimento</option>
              <option value="percentual">Percentual (%) do valor do serviço</option>
            </select>
          </Field>
          <Field label="Valor da taxa" hint="Ex.: 15,00 para R$ 15,00 ou 15 para 15%.">
            <input className="input" name="feeValue" inputMode="decimal" defaultValue={feeInput} placeholder="15,00" />
          </Field>
        </div>
      </div>

      <Field label="Contrato de parceria assinado em" hint="Lei 12.592/2012: a parceria deve ser formalizada por escrito.">
        <input className="input" type="date" name="contractSignedAt" defaultValue={p?.contractSignedAt ?? ""} />
      </Field>
      <Field label="Observações do contrato">
        <input className="input" name="contractNotes" defaultValue={p?.contractNotes ?? ""} placeholder="Ex.: homologado no sindicato" />
      </Field>
      <Field label="Observações" className="sm:col-span-2">
        <textarea className="input min-h-20" name="notes" defaultValue={p?.notes ?? ""} />
      </Field>
      <div className="flex flex-wrap gap-6 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="h-4 w-4 accent-rose-500" /> Ativo
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isOwner" defaultChecked={p?.isOwner ?? false} className="h-4 w-4 accent-rose-500" />
          É a proprietária (atendimentos dela são 100% receita própria)
        </label>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton>Salvar</SubmitButton>
      </div>
    </ActionForm>
  );
}
