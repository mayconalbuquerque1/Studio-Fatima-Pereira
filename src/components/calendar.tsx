import clsx from "clsx";
import Link from "next/link";
import type { TZDate } from "@date-fns/tz";
import { isSameMonth } from "date-fns";
import { capFirst, fmt, fmtTime, isoDate, toTz } from "@/lib/dates";
import { appointmentStyle, STATUS_NOTE } from "@/lib/esmaltes";
import type { AppointmentRow } from "@/lib/queries";
import { NowLine } from "./now-line";

const HOUR_PX = 64;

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
  /** Cor da profissional, quando a coluna é de uma só. */
  color?: string;
  date: TZDate;
  professionalId?: string;
  items: AppointmentRow[];
  isToday?: boolean;
}

export const countLabel = (items: AppointmentRow[]) => {
  const n = items.filter((i) => i.status !== "cancelado").length;
  return n === 0 ? "livre" : n === 1 ? "1 horário" : `${n} horários`;
};

export function TimeGrid({ columns, startHour, endHour }: { columns: Column[]; startHour: number; endHour: number }) {
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;
  const now = { startHour, endHour, hourPx: HOUR_PX };
  return (
    <div className="hidden overflow-x-auto pb-4 lg:block">
      <div className="grid min-w-[720px] gap-x-2" style={{ gridTemplateColumns: `52px repeat(${columns.length}, minmax(112px, 1fr))` }}>
        <div className="sticky left-0 z-20 bg-white" />
        {columns.map((c) => (
          <div key={c.key} className="flex items-center gap-3 pb-3">
            {c.color && <span className="nail h-14 w-9" style={{ background: c.color }} />}
            <div className="min-w-0">
              <p className={clsx("truncate font-bold", c.color ? "text-lg" : "text-base", c.isToday && !c.color && "text-vinho-600")}>
                {c.title}
              </p>
              <p className="truncate text-sm text-cinza-700">{c.isToday && !c.color && "hoje, "}{countLabel(c.items)}</p>
            </div>
          </div>
        ))}

        <div className="sticky left-0 z-20 bg-white" style={{ height }}>
          {hours.map((h) => (
            <div key={h} className="text-sm font-bold leading-none text-cinza-700" style={{ height: HOUR_PX }}>
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
          {columns.some((c) => c.isToday) && <NowLine {...now} label />}
        </div>

        {columns.map((c) => (
          <div key={c.key} className="relative" style={{ height }}>
            {hours.map((h) => (
              <Link
                key={h}
                href={{
                  pathname: "/agenda/novo",
                  query: { data: isoDate(c.date), hora: `${String(h).padStart(2, "0")}:00`, ...(c.professionalId ? { prof: c.professionalId } : {}) },
                }}
                className="block border-t border-cinza-200 hover:bg-cinza-100"
                style={{ height: HOUR_PX }}
                aria-label={`Agendar às ${h}h`}
              />
            ))}
            {c.isToday && <NowLine {...now} />}
            {layoutLanes(c.items).map(({ item, lane, lanes }) => {
              const top = ((minutesOfDay(item.startsAt) - startHour * 60) / 60) * HOUR_PX;
              const h = Math.max(((+item.endsAt - +item.startsAt) / 3_600_000) * HOUR_PX, 24) - 2;
              const note = STATUS_NOTE[item.status];
              // Horários ao mesmo tempo na visão da semana: sobra pouco espaço, então o nome tem prioridade.
              const narrow = lanes > 1;
              return (
                <Link
                  key={item.id}
                  href={`/agenda/${item.id}`}
                  className={clsx("absolute overflow-hidden leading-tight hover:z-10 hover:brightness-95", h < 40 ? "rounded-xs py-0.5" : "bloco py-1.5", narrow ? "px-1.5" : "px-2.5")}
                  style={{ ...appointmentStyle(item.professionalColor, item.status), top: top + 1, height: h, left: `${(lane / lanes) * 100}%`, width: `calc(${100 / lanes}% - ${lane < lanes - 1 ? 3 : 0}px)` }}
                  title={`${fmtTime(item.startsAt)} a ${fmtTime(item.endsAt)}, ${item.clientName}, ${item.serviceName}, ${item.professionalName}, ${note}`}
                >
                  <p className={clsx("font-bold", narrow && h >= 40 ? "line-clamp-2 text-[13px] wrap-break-word" : "truncate text-[15px]", item.status === "cancelado" && "line-through")}>
                    {h < 40 && !narrow && <span className="font-medium">{fmtTime(item.startsAt)} </span>}{item.clientName}
                    {h < 40 && c.color && <span className="font-medium">, {note}</span>}
                  </p>
                  {h >= 40 && <p className="truncate text-[13px]">{fmtTime(item.startsAt)}{!narrow && ` ${item.serviceName}`}{h < 56 && c.color && `, ${note}`}</p>}
                  {h >= 56 && !narrow && <p className="truncate text-[13px]">{c.color ? capFirst(note) : `${item.professionalName}, ${note}`}</p>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Lista usada no celular: um bloco de cor por horário. */
export function DayList({ items }: { items: AppointmentRow[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((a) => (
        <li key={a.id}>
          <Link href={`/agenda/${a.id}`} className="bloco flex min-h-16 items-center gap-3 px-3 py-2 leading-tight" style={appointmentStyle(a.professionalColor, a.status)}>
            <span className="w-16 shrink-0 text-[22px] font-extrabold tracking-tight">{fmtTime(a.startsAt)}</span>
            <span className="min-w-0">
              <b className={clsx("block truncate text-lg", a.status === "cancelado" && "line-through")}>{a.clientName}</b>
              <span className="block text-sm">{a.serviceName}, {a.professionalName.split(" ")[0]}, {STATUS_NOTE[a.status]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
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
    <div className="overflow-x-auto pb-4">
      <div className="grid min-w-[640px] grid-cols-7 gap-x-2">
        {weekdays.map((w) => (
          <div key={w} className="pb-2 text-base font-bold">{w}</div>
        ))}
        {days.map((d) => {
          const k = isoDate(d);
          const list = (byDay.get(k) ?? []).filter((a) => a.status !== "cancelado");
          return (
            <div key={k} className={clsx("min-h-28 border-t pb-2 pt-1", k === today ? "border-t-3 border-ink" : "border-cinza-300")}>
              <Link
                href={{ pathname: "/agenda", query: { view: "dia", data: k } }}
                aria-label={fmt(d, "d 'de' MMMM")}
                className={clsx("mb-1 block text-lg hover:underline", k === today ? "font-extrabold" : isSameMonth(d, reference) ? "font-semibold" : "text-cinza-500")}
              >
                {d.getDate()}{k === today && ", hoje"}
              </Link>
              <div className="space-y-0.5">
                {list.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/agenda/${a.id}`} className="block truncate rounded-xs px-1.5 py-0.5 text-xs font-medium" style={appointmentStyle(a.professionalColor, a.status)}>
                    {fmtTime(a.startsAt)} {a.clientName}
                  </Link>
                ))}
                {list.length > 3 && (
                  <Link href={{ pathname: "/agenda", query: { view: "dia", data: k } }} className="block px-1.5 text-xs font-bold hover:underline">
                    mais {list.length - 3}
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
