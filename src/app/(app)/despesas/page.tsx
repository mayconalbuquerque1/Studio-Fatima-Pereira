import { Empty, PageHeader } from "@/components/ui";

export const metadata = { title: "Despesas" };

export default function Page() {
  return (
    <>
      <PageHeader title="Despesas" />
      <Empty>
        <p className="text-xl font-bold text-ink">Em construção (etapa 2)</p>
        <p className="mt-2">Cadastro de despesas por categoria, contas pagas e a pagar, e lucro líquido.</p>
        <p className="mt-2">Os atendimentos concluídos desde já guardam todos os valores, então nada se perde até lá.</p>
      </Empty>
    </>
  );
}
