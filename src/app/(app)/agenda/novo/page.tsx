import { AppointmentForm } from "@/components/appointment-form";
import { PageHeader } from "@/components/ui";
import { isoDate, nowTz } from "@/lib/dates";
import { isUuid } from "@/lib/ids";
import { listClientOptions, listProfessionals, listServices } from "@/lib/queries";
import { createAppointmentAction } from "../actions";

export const metadata = { title: "Novo agendamento" };

export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<{ data?: string; hora?: string; prof?: string; cliente?: string }> }) {
  const sp = await searchParams;
  const [clients, profs, services] = await Promise.all([listClientOptions(), listProfessionals({ activeOnly: true }), listServices({ activeOnly: true })]);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.data ?? "") ? sp.data! : isoDate(nowTz());
  const time = /^\d{2}:\d{2}$/.test(sp.hora ?? "") ? sp.hora! : "09:00";
  return (
    <>
      <PageHeader title="Novo agendamento" back={{ href: `/agenda?data=${date}`, label: "Agenda" }} />
      <div className="max-w-3xl">
        <AppointmentForm
          action={createAppointmentAction}
          clients={clients}
          professionals={profs.map((p) => ({ id: p.id, name: p.name }))}
          services={services.map((s) => ({ id: s.id, name: s.name, category: s.category, durationMinutes: s.durationMinutes, priceCents: s.priceCents }))}
          initial={{ date, time, professionalId: isUuid(sp.prof) ? sp.prof : undefined, clientId: isUuid(sp.cliente) ? sp.cliente : undefined }}
        />
      </div>
    </>
  );
}
