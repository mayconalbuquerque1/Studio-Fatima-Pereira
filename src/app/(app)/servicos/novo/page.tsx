import { ServiceForm } from "@/components/service-form";
import { PageHeader } from "@/components/ui";
import { createService } from "../actions";

export const metadata = { title: "Novo serviço" };

export default function NewServicePage() {
  return (
    <>
      <PageHeader title="Novo serviço" back={{ href: "/servicos", label: "Serviços" }} />
      <ServiceForm action={createService} />
    </>
  );
}
