import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ServiceForm } from "@/components/service-form";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { services } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { updateService } from "../actions";

export const metadata = { title: "Editar serviço" };

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [service] = await db.select().from(services).where(eq(services.id, id));
  if (!service) notFound();
  return (
    <>
      <PageHeader title={service.name} subtitle="Editar serviço" back={{ href: "/servicos", label: "Serviços" }} />
      <ServiceForm action={updateService.bind(null, id)} service={service} />
    </>
  );
}
