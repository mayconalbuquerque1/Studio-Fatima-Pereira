import Link from "next/link";
import { Plus } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { listServices } from "@/lib/queries";

export const metadata = { title: "Serviços" };

export default async function ServicesPage() {
  const list = await listServices();
  return (
    <>
      <PageHeader
        title="Serviços"
        subtitle="Catálogo de serviços com duração e valor padrão."
        actions={<Link href="/servicos/novo" className="btn-primary"><Plus className="h-4 w-4" /> Novo serviço</Link>}
      />
      {list.length === 0 ? (
        <Empty>Nenhum serviço cadastrado ainda.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="data-table">
            <thead>
              <tr><th>Serviço</th><th>Categoria</th><th>Duração</th><th className="text-right">Valor</th><th>Status</th></tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className={s.active ? "" : "opacity-50"}>
                  <td><Link className="font-medium text-vinho-600 hover:underline" href={`/servicos/${s.id}`}>{s.name}</Link></td>
                  <td>{s.category ?? "—"}</td>
                  <td>{s.durationMinutes} min</td>
                  <td className="text-right">{formatBRL(s.priceCents)}</td>
                  <td>{s.active ? "Ativo" : "Inativo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
