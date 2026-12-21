import type { Professional } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { ESMALTES } from "@/lib/esmaltes";
import { bpsToPercentInput, centsToInput } from "@/lib/money";
import { ActionForm, SubmitButton } from "./action-form";
import { Field } from "./ui";

export function ProfessionalForm({
  action,
  professional: p,
  defaultColor = ESMALTES[0].hex,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  professional?: Professional;
  defaultColor?: string;
}) {
  const feeInput = p ? (p.feeType === "fixo" ? centsToInput(p.feeValue) : bpsToPercentInput(p.feeValue)) : "";
  const color = p?.color ?? defaultColor;
  // Cor antiga, fora da cartela: continua valendo até ela escolher outra.
  const swatches = ESMALTES.some((e) => e.hex === color) ? ESMALTES : [{ name: "Atual", hex: color }, ...ESMALTES];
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
      <fieldset className="sm:col-span-2">
        <legend className="label">Esmalte na agenda</legend>
        <div className="flex flex-wrap gap-1">
          {swatches.map((e) => (
            <label key={e.hex} className="flex w-20 cursor-pointer flex-col items-center gap-1.5 rounded-xs py-2 text-sm has-checked:bg-cinza-100 has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-coral-500">
              <input type="radio" name="color" value={e.hex} defaultChecked={e.hex === color} className="sr-only" />
              <span className="nail h-12 w-8" style={{ background: e.hex }} />
              {e.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="rounded bg-vinho-50 p-4 sm:col-span-2">
        <p className="text-sm font-semibold text-ink">Taxa cobrada pela proprietária</p>
        <p className="mb-3 text-xs text-cinza-700">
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
          <input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="h-4 w-4 accent-vinho-600" /> Ativo
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isOwner" defaultChecked={p?.isOwner ?? false} className="h-4 w-4 accent-vinho-600" />
          É a proprietária (atendimentos dela são 100% receita própria)
        </label>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton>Salvar</SubmitButton>
      </div>
    </ActionForm>
  );
}
