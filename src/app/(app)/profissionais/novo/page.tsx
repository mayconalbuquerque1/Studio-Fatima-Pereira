import { ProfessionalForm } from "@/components/professional-form";
import { PageHeader } from "@/components/ui";
import { ESMALTES } from "@/lib/esmaltes";
import { listProfessionals } from "@/lib/queries";
import { createProfessional } from "../actions";

export const metadata = { title: "Novo profissional" };

export default async function NewProfessionalPage() {
  const used = new Set((await listProfessionals()).map((p) => p.color));
  const free = ESMALTES.find((e) => !used.has(e.hex)) ?? ESMALTES[0];
  return (
    <>
      <PageHeader title="Novo profissional" back={{ href: "/profissionais", label: "Profissionais" }} />
      <div className="max-w-3xl"><ProfessionalForm action={createProfessional} defaultColor={free.hex} /></div>
    </>
  );
}
