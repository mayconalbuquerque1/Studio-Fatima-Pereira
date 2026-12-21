import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { hasAnyUser, loginAction } from "../actions";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  const configured = await hasAnyUser();
  return (
    <>
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Entrar</h1>
      {!configured && (
        <p className="mb-4 rounded bg-vinho-50 p-3 text-sm text-vinho-600">
          Primeiro acesso? <Link className="font-semibold underline" href="/setup">Crie a conta da proprietária</Link>.
        </p>
      )}
      <ActionForm action={loginAction} className="space-y-4">
        <Field label="E-mail">
          <input className="input" type="email" name="email" autoComplete="username" required />
        </Field>
        <Field label="Senha">
          <input className="input" type="password" name="password" autoComplete="current-password" required />
        </Field>
        <SubmitButton className="btn-primary w-full" pendingText="Entrando…">Entrar</SubmitButton>
      </ActionForm>
    </>
  );
}
