import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { type Column, DayList, MonthGrid, TimeGrid, weekdayTitle } from "@/components/calendar";
import { addDays, addMonths, calendarRange, type CalendarView, fmt, isoDate, rangeTitle, nowTz, parseLocalDate, toTz } from "@/lib/dates";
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
  // Sem visão escolhida, o celular abre na lista do dia e o computador na semana.
  const isPhone = /Mobi/i.test((await headers()).get("user-agent") ?? "");
  const view: CalendarView = VIEWS.find((v) => v.key === sp.view)?.key ?? (isPhone ? "dia" : "semana");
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
      color: p.color,
      isToday: isoDate(days[0]) === today,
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
      isToday: isoDate(d) === today,
      items: items.filter((i) => isoDate(i.startsAt) === isoDate(d)),
    }));
  }

  const shown = allProfs.filter((p) => p.active || p.id === profFilter || items.some((i) => i.professionalId === p.id));
  const dateForm = (
    <form action="/agenda" className="flex items-center gap-2">
      <input type="hidden" name="view" value={view} />
      {profFilter && <input type="hidden" name="prof" value={profFilter} />}
      <input type="date" name="data" aria-label="Ir para a data" defaultValue={isoDate(ref)} key={isoDate(ref)} className="input w-auto" />
      <button className="btn-ghost">Ir</button>
    </form>
  );

  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-4 lg:items-center">
        <h1 className="text-3xl font-extrabold leading-none tracking-tight lg:text-4xl">{rangeTitle(view, ref, days)}</h1>
        <Link href={{ pathname: "/agenda/novo", query: { data: isoDate(ref), ...(profFilter ? { prof: profFilter } : {}) } }} className="btn-primary shrink-0">
          Novo horário
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 lg:justify-start">
        <div className="flex gap-5">
          {VIEWS.map((v) => (
            <Link key={v.key} href={{ pathname: "/agenda", query: { ...q({}), view: v.key } }} aria-current={view === v.key ? "page" : undefined} className={clsx("tab", view === v.key && "tab-on")}>
              {v.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center">
          <Link href={{ pathname: "/agenda", query: q({ data: step(-1) }) }} className="btn-ghost px-3" aria-label="Anterior"><ChevronLeft className="h-5 w-5" /></Link>
          <Link href={{ pathname: "/agenda", query: q({ data: today }) }} className="btn-ghost px-2">Hoje</Link>
          <Link href={{ pathname: "/agenda", query: q({ data: step(1) }) }} className="btn-ghost px-3" aria-label="Próximo"><ChevronRight className="h-5 w-5" /></Link>
        </div>
        <div className="hidden lg:block">{dateForm}</div>
      </div>

      {allProfs.length === 0 && (
        <p className="mb-4 bg-coral-100 p-3 text-sm text-coral-700">
          Cadastre <Link className="font-bold underline" href="/profissionais/novo">profissionais</Link> e <Link className="font-bold underline" href="/servicos/novo">serviços</Link> antes de agendar.
        </p>
      )}

      {/* A cartela é o filtro: tocar numa cor mostra só aquela profissional. No dia, no computador, ela já é o topo das colunas. */}
      {shown.length > 1 && (
        <div className={clsx("mb-4 flex flex-wrap gap-x-5 gap-y-1", view === "dia" && !profFilter && "lg:hidden")}>
          {shown.map((p) => {
            const on = p.id === profFilter;
            const { prof: _, ...rest } = q({}) as Record<string, string>;
            return (
              <Link
                key={p.id}
                href={{ pathname: "/agenda", query: on ? rest : { ...rest, prof: p.id } }}
                aria-current={on ? "true" : undefined}
                className={clsx("flex min-h-11 items-center gap-2 text-base font-bold hover:underline", profFilter && !on && "opacity-45")}
              >
                <span className="nail h-9 w-6" style={{ background: p.color }} />
                {p.name.split(" ")[0]}
              </Link>
            );
          })}
          {profFilter && <Link href={{ pathname: "/agenda", query: { view, data: isoDate(ref) } }} className="flex min-h-11 items-center text-base font-medium underline">Ver todas</Link>}
        </div>
      )}

      {view === "mes" ? (
        <MonthGrid days={days} items={items} reference={ref} today={today} />
      ) : (
        <>
          <TimeGrid columns={columns} startHour={startHour} endHour={endHour} />
          <div className="space-y-6 lg:hidden">
            {view === "dia" ? (
              <DayList items={items} />
            ) : (
              columns.filter((c) => c.items.length > 0).map((c) => (
                <section key={c.key}>
                  <h2 className="mb-2 text-xl font-bold">{c.title}{c.isToday && ", hoje"}</h2>
                  <DayList items={c.items} />
                </section>
              ))
            )}
            {items.length === 0 && <p className="border-t-2 border-ink pt-4 text-lg">Nenhum horário marcado {view === "dia" ? "neste dia" : "nesta semana"}.</p>}
          </div>
        </>
      )}

      <details className="mt-6 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center text-base font-bold underline">Ir para outra data</summary>
        <div className="mt-2">{dateForm}</div>
      </details>
    </>
  );
}
