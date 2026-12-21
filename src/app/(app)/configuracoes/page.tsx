import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field, PageHeader } from "@/components/ui";
import { getSettings } from "@/lib/queries";
import { changePassword, saveSettings } from "./actions";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Configurações" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ActionForm action={saveSettings} className="card grid gap-4 sm:grid-cols-2">
          <h2 className="text-lg font-bold sm:col-span-2">Dados do estúdio</h2>
          <Field label="Nome" className="sm:col-span-2"><input className="input" name="businessName" defaultValue={s.businessName} required /></Field>
          <Field label="Telefone"><input className="input" name="phone" defaultValue={s.phone ?? ""} /></Field>
          <Field label="Endereço"><input className="input" name="address" defaultValue={s.address ?? ""} /></Field>
          <Field label="Abre às (hora)"><input className="input" type="number" min={0} max={23} name="openingHour" defaultValue={s.openingHour} /></Field>
          <Field label="Fecha às (hora)"><input className="input" type="number" min={1} max={24} name="closingHour" defaultValue={s.closingHour} /></Field>
          <div className="sm:col-span-2"><SubmitButton>Salvar</SubmitButton></div>
        </ActionForm>

        <ActionForm action={changePassword} className="card space-y-4" resetOnSuccess>
          <h2 className="text-lg font-bold">Trocar senha</h2>
          <Field label="Senha atual"><input className="input" type="password" name="current" autoComplete="current-password" required /></Field>
          <Field label="Nova senha" hint="Mínimo de 10 caracteres."><input className="input" type="password" name="next" autoComplete="new-password" minLength={10} required /></Field>
          <Field label="Confirmar nova senha"><input className="input" type="password" name="confirm" autoComplete="new-password" minLength={10} required /></Field>
          <SubmitButton>Trocar senha</SubmitButton>
        </ActionForm>

        <div className="card space-y-3 text-sm xl:col-span-2">
          <h2 className="text-lg font-bold">Privacidade e proteção de dados (LGPD)</h2>
          <p>O sistema foi feito seguindo a Lei Geral de Proteção de Dados (Lei 13.709/2018):</p>
          <ul className="list-disc space-y-1 pl-5 text-cinza-700">
            <li><b>Só o necessário:</b> das clientes guardamos nome, telefone, aniversário e observações do atendimento. Não pedimos CPF, endereço ou documentos.</li>
            <li><b>Finalidade:</b> os dados servem para agendar, lembrar horários e manter o histórico de atendimentos.</li>
            <li><b>Autorização para mensagens:</b> lembretes e promoções só para quem autorizou (campo no cadastro da cliente).</li>
            <li><b>Direitos da cliente:</b> na ficha da cliente há “Exportar dados” (acesso e portabilidade) e “Excluir dados pessoais” (eliminação). Os valores financeiros continuam registrados sem identificá-la.</li>
            <li><b>Segurança:</b> acesso só com senha, conexão criptografada (HTTPS), bloqueio após tentativas erradas e banco de dados protegido.</li>
            <li><b>Dados de saúde:</b> evite anotar informações de saúde além do necessário para a segurança do atendimento (ex.: alergia a um produto).</li>
          </ul>
          <p className="text-xs text-cinza-500">Estas orientações não substituem a consulta a um advogado ou contador.</p>
        </div>
      </div>
    </>
  );
}
