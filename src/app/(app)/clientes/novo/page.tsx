import { ClientForm } from "@/components/client-form";
import { PageHeader } from "@/components/ui";
import { createClient } from "../actions";

export const metadata = { title: "Nova cliente" };

export default function NewClientPage() {
  return (
    <>
      <PageHeader title="Nova cliente" back={{ href: "/clientes", label: "Clientes" }} />
      <div className="max-w-2xl"><ClientForm action={createClient} /></div>
    </>
  );
}
