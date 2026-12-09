import clsx from "clsx";
import Link from "next/link";
import type { TZDate } from "@date-fns/tz";
import { isSameMonth } from "date-fns";
import { capFirst, fmt, fmtTime, isoDate, toTz } from "@/lib/dates";
import type { AppointmentRow } from "@/lib/queries";

const HOUR_PX = 64;

const STATUS_STYLE: Record<string, string> = {
  cancelado: "opacity-40 line-through",
  nao_compareceu: "opacity-50 italic",
  concluido: "ring-1 ring-emerald-400/60",
  em_atendimento: "ring-2 ring-amber-400",
};

function minutesOfDay(d: Date) {
  const t = toTz(d);
  return t.getHours() * 60 + t.getMinutes();
}

/** Distribui atendimentos sobrepostos lado a lado na mesma coluna. */
function layoutLanes(items: AppointmentRow[]) {
  const sorted = [...items].sort((a, b) => +a.startsAt - +b.startsAt || +b.endsAt - +a.endsAt);
  const result: { item: AppointmentRow; lane: number; lanes: number }[] = [];
  let cluster: { item: AppointmentRow; lane: number }[] = [];
  let clusterEnd = 0;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    for (const c of cluster) result.push({ ...c, lanes });
    cluster = [];
  };
  for (const item of sorted) {
    if (cluster.length && +item.startsAt >= clusterEnd) flush();
    const used = new Set(cluster.filter((c) => +c.item.endsAt > +item.startsAt).map((c) => c.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    cluster.push({ item, lane });
    clusterEnd = Math.max(clusterEnd, +item.endsAt);
  }
  if (cluster.length) flush();
  return result;
}

export interface Column {
  key: string;
  title: string;
  subtitle?: string;
  date: TZDate;
  professionalId?: string;
  items: AppointmentRow[];
  highlight?: boolean;
}

export function TimeGrid({ columns, startHour, endHour }: { columns: Column[]; startHour: number; endHour: number }) {
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;
  return (
    <div className="card overflow-x-auto p-0">
      <div className="min-w-[720px]" style={{ display: "grid", gridTemplateColumns: `56px repeat(${columns.length}, minmax(120px, 1fr))` }}>
        <div className="sticky left-0 z-10 border-b border-nude-200 bg-white" />
        {columns.map((c) => (
          <div key={c.key} className={clsx("border-b border-l border-nude-200 px-2 py-2 text-center", c.highlight && "bg-rose-50")}>
            <p className="text-sm font-semibold">{c.title}</p>
            {c.subtitle && <p className="text-xs text-nude-500">{c.subtitle}</p>}
          </div>
        ))}

        <div className="sticky left-0 z-10 bg-white" style={{ height }}>
          {hours.map((h) => (
            <div key={h} className="relative border-t border-nude-100 pr-2 text-right text-[11px] text-nude-500" style={{ height: HOUR_PX }}>
              <span className="relative -top-2 bg-white px-1">{String(h).padStart(2, "0")}:00</span>
            </div>
          ))}
        </div>

        {columns.map((c) => (
          <div key={c.key} className={clsx("relative border-l border-nude-200", c.highlight && "bg-rose-50/40")} style={{ height }}>
            {hours.map((h) => (
              <Link
                key={h}
                href={{
                  pathname: "/agenda/novo",
                  query: { data: isoDate(c.date), hora: `${String(h).padStart(2, "0")}:00`, ...(c.professionalId ? { prof: c.professionalId } : {}) },
                }}
                className="block border-t border-nude-100 hover:bg-rose-50"
                style={{ height: HOUR_PX }}
                aria-label={`Agendar às ${h}h`}
              />
            ))}
            {layoutLanes(c.items).map(({ item, lane, lanes }) => {
              const top = ((minutesOfDay(item.startsAt) - startHour * 60) / 60) * HOUR_PX;
              const h = Math.max(((+item.endsAt - +item.startsAt) / 3_600_000) * HOUR_PX, 22);
              return (
                <Link
                  key={item.id}
                  href={`/agenda/${item.id}`}
                  className={clsx("absolute overflow-hidden rounded-lg border-l-4 bg-white px-1.5 py-1 text-[11px] leading-tight shadow-sm hover:z-10 hover:shadow-md", STATUS_STYLE[item.status])}
                  style={{
                    top,
                    height: h - 2,
                    left: `calc(${(lane / lanes) * 100}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                    borderLeftColor: item.professionalColor,
                    background: `${item.professionalColor}22`,
                  }}
                  title={`${fmtTime(item.startsAt)}–${fmtTime(item.endsAt)} ${item.clientName} · ${item.serviceName} · ${item.professionalName}`}
                >
                  <p className="font-semibold">{fmtTime(item.startsAt)} {item.clientName}</p>
                  <p className="truncate text-nude-700">{item.serviceName}</p>
                  <p className="truncate text-nude-500">{item.professionalName}</p>
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthGrid({ days, items, reference, today }: { days: TZDate[]; items: AppointmentRow[]; reference: TZDate; today: string }) {
  const byDay = new Map<string, AppointmentRow[]>();
  for (const it of items) {
    const k = isoDate(it.startsAt);
    byDay.set(k, [...(byDay.get(k) ?? []), it]);
  }
  const weekdays = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  return (
    <div className="card overflow-x-auto p-0">
      <div className="grid min-w-[640px] grid-cols-7">
        {weekdays.map((w) => (
          <div key={w} className="border-b border-nude-200 px-2 py-2 text-center text-xs font-semibold uppercase text-nude-700">{w}</div>
        ))}
        {days.map((d) => {
          const k = isoDate(d);
          const list = (byDay.get(k) ?? []).filter((a) => a.status !== "cancelado");
          return (
            <div key={k} className={clsx("min-h-28 border-b border-l border-nude-100 p-1.5", !isSameMonth(d, reference) && "bg-nude-50/60 text-nude-500", k === today && "bg-rose-50")}>
              <Link href={{ pathname: "/agenda", query: { view: "dia", data: k } }} className={clsx("mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold hover:bg-rose-100", k === today && "bg-rose-500 text-white")}>
                {d.getDate()}
              </Link>
              <div className="space-y-0.5">
                {list.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/agenda/${a.id}`} className="block truncate rounded px-1 text-[11px] hover:bg-white" style={{ borderLeft: `3px solid ${a.professionalColor}` }}>
                    {fmtTime(a.startsAt)} {a.clientName}
                  </Link>
                ))}
                {list.length > 3 && (
                  <Link href={{ pathname: "/agenda", query: { view: "dia", data: k } }} className="block px-1 text-[11px] font-medium text-rose-600">
                    +{list.length - 3} mais
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function weekdayTitle(d: TZDate) {
  return capFirst(fmt(d, "EEE dd/MM"));
}
