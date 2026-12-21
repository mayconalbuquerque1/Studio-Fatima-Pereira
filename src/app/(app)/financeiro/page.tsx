import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Financeiro" };

export default function Page() {
  return (
    <>
      <PageHeader title="Financeiro" />
      <Empty>
        <p className="text-xl font-bold text-ink">Em construção (etapa 2)</p>
        <p className="mt-2">Pagamentos de taxas pelos profissionais, taxas pagas e pendentes, formas de pagamento das clientes.</p>
        <p className="mt-2">Os atendimentos concluídos desde já guardam todos os valores, então nada se perde até lá.</p>
      </Empty>
    </>
  );
}
