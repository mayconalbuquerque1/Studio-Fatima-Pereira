# Studio Fatima Pereira

Sistema web de gestão do Studio Fatima Pereira (manicure e serviços de beleza):
agenda, clientes, profissionais parceiros, serviços e, nas próximas etapas,
financeiro, despesas, dashboard com gráficos e relatórios.

Uso exclusivo da proprietária, no computador e no celular, pelo navegador.

## O que já funciona (etapa 1)

- **Login da proprietária** com senha forte, bloqueio após 5 tentativas erradas e sessão de 30 dias.
- **Agenda** com visão de dia, semana e mês, filtro por profissional e status
  (agendado, confirmado, em atendimento, concluído, cancelado, não compareceu).
- **Sem horários conflitantes**: o mesmo profissional não pode ter dois atendimentos
  sobrepostos, considerando a duração. A regra é garantida também pelo banco de dados.
- **Reagendamento, cancelamento e histórico** completo de cada agendamento.
- **Taxa congelada**: ao concluir um atendimento, a taxa vigente do profissional é
  calculada e gravada no próprio atendimento. Mudar a taxa depois não altera registros antigos.
  Exemplo: serviço R$ 100,00, taxa fixa R$ 15,00 → proprietária R$ 15,00, profissional R$ 85,00.
- Atendimentos da própria proprietária entram como **receita própria integral**.
- Somente atendimentos **concluídos** entram no faturamento; cancelamentos e faltas não geram valores.
- **Clientes**: busca por nome/telefone, histórico, primeiro/último atendimento, total gasto,
  novas × recorrentes, sem retorno há 30/60/90 dias e aniversariantes do mês.
- **Profissionais**: taxa fixa (R$) ou percentual por profissional, histórico de taxas,
  indicadores individuais e dados do contrato de parceria.
- **Serviços** com duração e valor padrão.
- **Dashboard** inicial com atendimentos e faturamento por período.
- **LGPD**: exportação e exclusão dos dados da cliente, autorização de contato, mínimo de dados.
  Veja [docs/LGPD.md](docs/LGPD.md).

## Tecnologia

- [Next.js](https://nextjs.org) 16 (App Router, Server Actions) + React 19 + Tailwind CSS 4
- PostgreSQL (hospedado no [Supabase](https://supabase.com)) com [Drizzle ORM](https://orm.drizzle.team)
- Hospedagem na [Vercel](https://vercel.com)
- Dinheiro sempre em **centavos inteiros**; datas no fuso **America/Sao_Paulo**.

## Colocando no ar

### 1. Banco de dados (Supabase, plano gratuito)

1. Crie uma conta em supabase.com e um novo projeto (região **São Paulo**). Guarde a senha do banco.
2. Em **Connect** (botão no topo do projeto), copie:
   - a URI do **Transaction pooler** (porta 6543) → será o `DATABASE_URL`;
   - a URI do **Session pooler** (porta 5432) → será o `MIGRATION_DATABASE_URL`.

O sistema não usa a API do Supabase; o banco fica com RLS ligado em todas as tabelas, o que
bloqueia o acesso pela API pública.

### 2. Hospedagem (Vercel, plano gratuito)

1. Crie uma conta em vercel.com entrando com o GitHub e importe este repositório.
2. Em **Environment Variables**, cadastre:
   - `DATABASE_URL` – URI do Transaction pooler
   - `MIGRATION_DATABASE_URL` – URI do Session pooler
   - `AUTH_SECRET` – texto aleatório longo (ex.: gerado com `openssl rand -base64 32`)
   - `SETUP_CODE` – um código secreto para criar a conta da proprietária
3. Faça o deploy. O banco é criado/atualizado automaticamente a cada deploy (`vercel-build`).
4. Abra `https://SEU-SITE.vercel.app/setup`, informe o `SETUP_CODE` e crie a conta da proprietária.
   Depois disso a página de setup fica desativada.

### 3. Primeiros cadastros

1. **Profissionais** → cadastre a proprietária marcando “É a proprietária”, depois a equipe com a taxa de cada um.
2. **Serviços** → cadastre os serviços com duração e valor.
3. **Agenda** → comece a agendar (dá para cadastrar a cliente na hora).

No celular, abra o site no navegador e use “Adicionar à tela inicial” para ter um atalho como aplicativo.

## Desenvolvimento local

Requer Node.js 24 LTS (veja `.nvmrc`) e PostgreSQL 14+.

```bash
cp .env.example .env        # ajuste DATABASE_URL, AUTH_SECRET e SETUP_CODE
npm install
npm run db:migrate          # cria as tabelas
npm run dev                 # http://localhost:3000
```

Testes (usam um banco separado, recriado a cada execução):

```bash
createdb studio_test
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/studio_test npm test
```

Alterou `src/db/schema.ts`? Gere a migração com `npm run db:generate`.

## Estrutura

```
src/db/schema.ts            # esquema completo do banco (inclui tabelas das próximas etapas)
drizzle/                    # migrações SQL (regras de conflito, checagens, RLS)
src/lib/domain/             # regras de negócio (agenda, taxas, LGPD), testadas em tests/
src/lib/fees.ts             # cálculo da taxa da proprietária
src/app/(app)/              # telas do sistema
src/app/(auth)/             # login e primeiro acesso
```

## Versionamento

Versionamento semântico com tags na `main` e histórico no [CHANGELOG.md](CHANGELOG.md). Fluxo de branches e commits em [CONTRIBUTING.md](CONTRIBUTING.md).

## Próximas etapas

- **Etapa 2 – Financeiro e Despesas:** registrar pagamentos de taxas pelos profissionais
  (taxas pagas × pendentes), forma de pagamento das clientes, despesas por categoria e lucro líquido.
- **Etapa 3 – Dashboard e Relatórios:** gráficos (faturamento diário/mensal, evolução anual,
  serviços mais realizados, produção por profissional, taxas × despesas) e exportação.
