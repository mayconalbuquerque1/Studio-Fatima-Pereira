"use client";

import { useMemo, useState } from "react";
import type { ActionState } from "@/lib/action";
import { FormFeedback, PendingProvider, SubmitButton, useActionForm } from "./action-form";

interface Opt { id: string; name: string }
interface ClientOpt extends Opt { phone: string | null }
interface ServiceOpt extends Opt { durationMinutes: number; priceCents: number; category: string | null }

function centsToInput(c: number) {
  return `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;
}

export function AppointmentForm({
  action,
  clients,
  professionals,
  services,
  initial,
  allowNewClient = true,
  submitLabel = "Agendar",
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  clients: ClientOpt[];
  professionals: Opt[];
  services: ServiceOpt[];
  initial: {
    clientId?: string;
    professionalId?: string;
    serviceId?: string;
    date: string;
    time: string;
    durationMinutes?: number;
    priceCents?: number;
    notes?: string | null;
  };
  allowNewClient?: boolean;
  submitLabel?: string;
}) {
  const { state, pending, onSubmit } = useActionForm(action);
  const [clientId, setClientId] = useState(initial.clientId ?? "");
  const [query, setQuery] = useState(() => clients.find((c) => c.id === initial.clientId)?.name ?? "");
  const [showList, setShowList] = useState(false);
  const [newClient, setNewClient] = useState(false);
  const [duration, setDuration] = useState(String(initial.durationMinutes ?? ""));
  const [price, setPrice] = useState(initial.priceCents != null ? centsToInput(initial.priceCents) : "");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    if (!q) return clients.slice(0, 8);
    return clients
      .filter((c) => c.name.toLowerCase().includes(q) || (digits.length >= 3 && (c.phone ?? "").includes(digits)))
      .slice(0, 8);
  }, [clients, query]);

  function onService(id: string) {
    const s = services.find((x) => x.id === id);
    if (s) {
      setDuration(String(s.durationMinutes));
      setPrice(centsToInput(s.priceCents));
    }
  }

  return (
    <PendingProvider pending={pending}>
    <form onSubmit={onSubmit} className="card grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <span className="label">Cliente</span>
        {!newClient ? (
          <div className="relative">
            <input type="hidden" name="clientId" value={clientId} />
            <input
              className="input"
              value={query}
              placeholder="Digite o nome ou telefone"
              onChange={(e) => {
                setQuery(e.target.value);
                setClientId("");
                setShowList(true);
              }}
              onFocus={() => setShowList(true)}
              onBlur={() => setTimeout(() => setShowList(false), 150)}
              autoComplete="off"
            />
            {showList && matches.length > 0 && (
              <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded border border-cinza-200 bg-white shadow-lg">
                {matches.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-vinho-50"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setClientId(c.id);
                        setQuery(c.name);
                        setShowList(false);
                      }}
                    >
                      <span>{c.name}</span>
                      <span className="text-cinza-500">{c.phone ?? ""}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {clientId === "" && query !== "" && <p className="hint">Selecione uma cliente da lista.</p>}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" name="newClientName" placeholder="Nome da nova cliente" required />
            <input className="input" name="newClientPhone" inputMode="tel" placeholder="Telefone com DDD" />
          </div>
        )}
        {allowNewClient && (
          <button type="button" className="mt-2 text-xs font-medium text-vinho-600 hover:underline" onClick={() => setNewClient(!newClient)}>
            {newClient ? "Escolher cliente já cadastrada" : "+ Cadastrar nova cliente"}
          </button>
        )}
      </div>

      <label>
        <span className="label">Profissional</span>
        <select className="input" name="professionalId" defaultValue={initial.professionalId ?? ""} required>
          <option value="" disabled>Selecione</option>
          {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label>
        <span className="label">Serviço</span>
        <select className="input" name="serviceId" defaultValue={initial.serviceId ?? ""} onChange={(e) => onService(e.target.value)} required>
          <option value="" disabled>Selecione</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.category ? `${s.category} · ` : ""}{s.name}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">Data</span>
        <input className="input" type="date" name="date" defaultValue={initial.date} required />
      </label>
      <label>
        <span className="label">Horário</span>
        <input className="input" type="time" name="time" step={300} defaultValue={initial.time} required />
      </label>
      <label>
        <span className="label">Duração (minutos)</span>
        <input className="input" type="number" name="durationMinutes" min={5} max={720} step={5} value={duration} onChange={(e) => setDuration(e.target.value)} required />
      </label>
      <label>
        <span className="label">Valor (R$)</span>
        <input className="input" name="price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="50,00" required />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Observações</span>
        <textarea className="input min-h-20" name="notes" defaultValue={initial.notes ?? ""} />
      </label>
      <div className="sm:col-span-2">
        <SubmitButton>{submitLabel}</SubmitButton>
        <FormFeedback state={state} />
      </div>
    </form>
    </PendingProvider>
  );
}
