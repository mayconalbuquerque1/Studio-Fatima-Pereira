import { ProfessionalForm } from "@/components/professional-form";
import { PageHeader } from "@/components/ui";
import { createProfessional } from "../actions";

export const metadata = { title: "Novo profissional" };

export default function NewProfessionalPage() {
  return (
    <>
      <PageHeader title="Novo profissional" back={{ href: "/profissionais", label: "Profissionais" }} />
      <div className="max-w-3xl"><ProfessionalForm action={createProfessional} /></div>
    </>
  );
}
