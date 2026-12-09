import clsx from "clsx";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { type Column, MonthGrid, TimeGrid, weekdayTitle } from "@/components/calendar";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/ui";
import { addDays, addMonths, calendarRange, capFirst, type CalendarView, fmt, fmtTime, isoDate, nowTz, parseLocalDate, toTz } from "@/lib/dates";
import { isUuid } from "@/lib/ids";
import { appointmentsInRange, getSettings, listProfessionals } from "@/lib/queries";

export const metadata = { title: "Agenda" };

const VIEWS: { key: CalendarView; label: string }[] = [
  { key: "dia", label: "Dia" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mês" },
];

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ view?: string; data?: string; prof?: string }> }) {
  const sp = await searchParams;
  const view: CalendarView = sp.view === "dia" || sp.view === "mes" ? sp.view : "semana";
  const ref = parseLocalDate(sp.data) ?? nowTz();
  const profFilter = isUuid(sp.prof) ? sp.prof : undefined;
  const today = isoDate(nowTz());

  const [settings, allProfs] = await Promise.all([getSettings(), listProfessionals()]);
  const { start, end, days } = calendarRange(view, ref);
  const items = await appointmentsInRange(start, end, profFilter);

  const step = (dir: 1 | -1) =>
    isoDate(view === "dia" ? addDays(ref, dir) : view === "semana" ? addDays(ref, 7 * dir) : addMonths(ref, dir));
  const q = (extra: Record<string, string>) => ({ view, data: isoDate(ref), ...(profFilter ? { prof: profFilter } : {}), ...extra });

  let startHour = settings.openingHour;
  let endHour = settings.closingHour;
  for (const it of items) {
    const s = toTz(it.startsAt);
    const e = toTz(it.endsAt);
    startHour = Math.min(startHour, s.getHours());
    endHour = Math.max(endHour, e.getHours() + (e.getMinutes() > 0 ? 1 : 0));
  }
  endHour = Math.min(Math.max(endHour, startHour + 1), 24);

  let columns: Column[] = [];
  if (view === "dia") {
    const profs = allProfs.filter((p) => (profFilter ? p.id === profFilter : p.active || items.some((i) => i.professionalId === p.id)));
    columns = profs.map((p) => ({
      key: p.id,
      title: p.name,
      date: days[0],
      professionalId: p.id,
      items: items.filter((i) => i.professionalId === p.id),
    }));
  } else if (view === "semana") {
    columns = days.map((d) => ({
      key: isoDate(d),
      title: weekdayTitle(d),
      date: d,
      professionalId: profFilter,
      highlight: isoDate(d) === today,
      items: items.filter((i) => isoDate(i.startsAt) === isoDate(d)),
    }));
  }

  const title =
    view === "dia" ? fmt(ref, "EEEE, dd 'de' MMMM 'de' yyyy") : view === "semana" ? `${fmt(days[0], "dd/MM")} a ${fmt(days[6], "dd/MM/yyyy")}` : fmt(ref, "MMMM 'de' yyyy");

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle={capFirst(title)}
        actions={
          <Link href={{ pathname: "/agenda/novo", query: { data: isoDate(ref), ...(profFilter ? { prof: profFilter } : {}) } }} className="btn-primary">
            <Plus className="h-4 w-4" /> Novo agendamento
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-nude-300 bg-white p-0.5">
          {VIEWS.map((v) => (
            <Link key={v.key} href={{ pathname: "/agenda", query: { ...q({}), view: v.key } }} className={clsx("rounded-lg px-3 py-1.5 text-sm font-medium", view === v.key ? "bg-rose-500 text-white" : "text-nude-700 hover:bg-nude-100")}>
              {v.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Link href={{ pathname: "/agenda", query: q({ data: step(-1) }) }} className="btn-outline px-2" aria-label="Anterior"><ChevronLeft className="h-4 w-4" /></Link>
          <Link href={{ pathname: "/agenda", query: q({ data: today }) }} className="btn-outline">Hoje</Link>
          <Link href={{ pathname: "/agenda", query: q({ data: step(1) }) }} className="btn-outline px-2" aria-label="Próximo"><ChevronRight className="h-4 w-4" /></Link>
        </div>
        <form action="/agenda" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="view" value={view} />
          <input type="date" name="data" defaultValue={isoDate(ref)} className="input w-auto py-1.5" />
          <select name="prof" defaultValue={profFilter ?? ""} className="input w-auto py-1.5">
            <option value="">Todos os profissionais</option>
            {allProfs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn-outline">Ir</button>
        </form>
      </div>

      {allProfs.length === 0 && (
        <p className="mb-4 rounded-xl bg-gold-300/30 p-3 text-sm text-gold-600">
          Cadastre <Link className="underline" href="/profissionais/novo">profissionais</Link> e <Link className="underline" href="/servicos/novo">serviços</Link> antes de agendar.
        </p>
      )}

      {view === "dia" && (
        <div className="card mb-4 lg:hidden">
          <h2 className="mb-2 font-semibold">Lista do dia</h2>
          <ul className="divide-y divide-nude-100">
            {items.map((a) => (
              <li key={a.id}>
                <Link href={`/agenda/${a.id}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <b>{fmtTime(a.startsAt)}</b> {a.clientName}
                    <span className="block text-xs text-nude-700">{a.serviceName} · {a.professionalName}</span>
                  </span>
                  <StatusBadge status={a.status} />
                </Link>
              </li>
            ))}
            {items.length === 0 && <li className="py-2 text-sm text-nude-700">Nenhum agendamento.</li>}
          </ul>
        </div>
      )}

      {view === "mes" ? (
        <MonthGrid days={days} items={items} reference={ref} today={today} />
      ) : (
        <TimeGrid columns={columns} startHour={startHour} endHour={endHour} />
      )}

    </>
  );
}
