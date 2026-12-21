import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import { hasAnyUser, setupAction } from "../actions";

export const metadata = { title: "Primeiro acesso" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (await hasAnyUser()) redirect("/login");
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Primeiro acesso</h1>
      <p className="mb-4 mt-1 text-sm text-cinza-700">Crie a conta da proprietária. Só é possível criar uma conta.</p>
      <ActionForm action={setupAction} className="space-y-4">
        <Field label="Código de configuração" hint="Definido na variável SETUP_CODE da hospedagem.">
          <input className="input" name="code" type="password" required />
        </Field>
        <Field label="Seu nome">
          <input className="input" name="name" required />
        </Field>
        <Field label="E-mail">
          <input className="input" type="email" name="email" autoComplete="username" required />
        </Field>
        <Field label="Senha" hint="Mínimo de 10 caracteres.">
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={10} required />
        </Field>
        <Field label="Confirmar senha">
          <input className="input" type="password" name="confirm" autoComplete="new-password" minLength={10} required />
        </Field>
        <SubmitButton className="btn-primary w-full" pendingText="Criando…">Criar conta</SubmitButton>
      </ActionForm>
    </>
  );
}
