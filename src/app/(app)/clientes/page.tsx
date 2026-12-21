import clsx from "clsx";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { formatPhone } from "@/lib/action";
import { fmtDate, fmtPlainDate } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { type ClientFilter, searchClients } from "@/lib/queries";

export const metadata = { title: "Clientes" };

const FILTERS: { key: ClientFilter; label: string }[] = [
  { key: "todas", label: "Todas" },
  { key: "novas", label: "Novas" },
  { key: "recorrentes", label: "Recorrentes" },
  { key: "sem30", label: "Sem retorno 30+ dias" },
  { key: "sem60", label: "60+ dias" },
  { key: "sem90", label: "90+ dias" },
  { key: "aniversariantes", label: "Aniversariantes do mês" },
];

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const filter = (FILTERS.find((f) => f.key === sp.f)?.key ?? "todas") as ClientFilter;
  const list = await searchClients(q, filter);

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle="Cadastro, histórico e frequência das clientes."
        actions={<Link href="/clientes/novo" className="btn-primary"><Plus className="h-4 w-4" /> Nova cliente</Link>}
      />

      <form className="mb-3 flex gap-2" action="/clientes">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-cinza-500" />
          <input className="input pl-9" name="q" defaultValue={q} placeholder="Buscar por nome ou telefone" />
        </div>
        <input type="hidden" name="f" value={filter} />
        <button className="btn-outline">Buscar</button>
      </form>
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={{ pathname: "/clientes", query: { ...(q ? { q } : {}), f: f.key } }}
            className={clsx("badge min-h-11 border px-3 text-sm sm:min-h-9", filter === f.key ? "border-ink bg-ink text-white" : "border-cinza-400 bg-white text-ink hover:bg-cinza-100")}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty>Nenhuma cliente encontrada.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nome</th><th>Telefone</th><th>Aniversário</th><th>Primeiro</th><th>Último</th>
                <th className="text-right">Atend.</th><th className="text-right">Total gasto</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link className="font-medium text-vinho-600 hover:underline" href={`/clientes/${c.id}`}>{c.name}</Link>
                    {c.visits >= 2 ? (
                      <span className="badge ml-2 bg-coral-100 text-coral-700">Recorrente</span>
                    ) : (
                      <span className="badge ml-2 bg-vinho-50 text-vinho-600">Nova</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap">{formatPhone(c.phone)}</td>
                  <td>{fmtPlainDate(c.birthday)}</td>
                  <td>{fmtDate(c.firstVisit)}</td>
                  <td>{fmtDate(c.lastVisit)}</td>
                  <td className="text-right">{c.visits}</td>
                  <td className="text-right">{formatBRL(c.totalSpent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-cinza-500">“Sem retorno” considera o último atendimento concluído e ignora clientes que já têm horário marcado.</p>
    </>
  );
}
