import Link from "next/link";
import { Plus } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import { formatPhone } from "@/lib/action";
import { describeFee } from "@/lib/fees";
import { listProfessionals } from "@/lib/queries";

export const metadata = { title: "Profissionais" };

export default async function ProfessionalsPage() {
  const list = await listProfessionals();
  return (
    <>
      <PageHeader
        title="Profissionais"
        subtitle="Equipe do estúdio e a taxa cobrada de cada um."
        actions={<Link href="/profissionais/novo" className="btn-primary"><Plus className="h-4 w-4" /> Novo profissional</Link>}
      />
      {list.length === 0 ? (
        <Empty>
          Nenhum profissional cadastrado. Comece cadastrando a própria proprietária (marque “É a proprietária”) e depois a equipe.
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <Link key={p.id} href={`/profissionais/${p.id}`} className={`card block transition hover:bg-vinho-50 ${p.active ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-3">
                <span className="nail h-14 w-9" style={{ background: p.color }} />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">{p.name}</p>
                  <p className="truncate text-sm text-cinza-700">{p.specialty ?? "—"} · {formatPhone(p.phone)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                {p.isOwner ? (
                  <span className="badge bg-coral-100 text-coral-700">Proprietária</span>
                ) : (
                  <span className="badge bg-vinho-100 text-vinho-600">Taxa: {describeFee(p.feeType, p.feeValue)}</span>
                )}
                {!p.active && <span className="badge border border-cinza-300 text-cinza-700">Inativo</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
