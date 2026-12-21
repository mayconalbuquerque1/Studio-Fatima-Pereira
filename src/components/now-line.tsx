"use client";

import { useEffect, useState } from "react";

const clock = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Linha da hora atual na grade; anda sozinha a cada meio minuto. */
export function NowLine({ startHour, endHour, hourPx, label }: { startHour: number; endHour: number; hourPx: number; label?: boolean }) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  if (h < startHour || h >= endHour) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 border-t-3 border-ink" style={{ top: (h - startHour + m / 60) * hourPx }}>
      {label && <span className="absolute -top-5 left-0 bg-ink px-1 text-xs font-bold text-white">{time}</span>}
    </div>
  );
}
