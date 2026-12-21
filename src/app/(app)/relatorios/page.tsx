import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Relatórios" };

export default function Page() {
  return (
    <>
      <PageHeader title="Relatórios" />
      <Empty>
        <p className="text-xl font-bold text-ink">Em construção (etapa 3)</p>
        <p className="mt-2">Gráficos de faturamento, evolução anual, serviços mais realizados, produção por profissional e exportação.</p>
        <p className="mt-2">Os atendimentos concluídos desde já guardam todos os valores, então nada se perde até lá.</p>
      </Empty>
    </>
  );
}
