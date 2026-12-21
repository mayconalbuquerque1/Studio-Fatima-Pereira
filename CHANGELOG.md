# Changelog

Todas as mudanças relevantes do projeto ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

## [0.2.0] - 2026-12-21

### Adicionado
- Cartela de esmaltes no cadastro de profissionais: dez cores com nome, no lugar do seletor de cor livre.
  Cores já salvas continuam valendo até outra ser escolhida.
- Agenda filtrada por profissional ao tocar na cor dela, e linha com a hora atual.

### Alterado
- Novo visual em todas as telas: fundo branco, cores de esmalte (vinho, coral e vermelho), sem degradê,
  dourado ou cartões, com a fonte Bricolage Grotesque.
- Agenda com blocos de cor cheia para o que vai acontecer, tom claro para concluídos e contorno para
  faltas e cancelamentos. Na visão do dia e no celular, a situação também aparece escrita.
- No celular, a agenda abre na lista do dia e mostra dia e semana em lista, sem a grade de horários.

## [0.1.4] - 2026-12-10

### Corrigido
- Dashboard falhava com "statement timeout": as contagens de atendimentos de hoje, semana, mês e ano
  agora saem de uma só consulta, e a página faz no máximo 3 consultas ao mesmo tempo, abaixo do
  limite de conexões do pool.

## [0.1.2] - 2026-12-09

### Corrigido
- Páginas ficavam carregando sem fim quando o banco não respondia: conexão agora desiste em 10 segundos
  e o sistema mostra uma tela de erro explicando o que verificar.
- Atualização do banco no deploy tenta de novo quando o pooler do Supabase falha temporariamente.

## [0.1.1] - 2026-12-09

### Corrigido
- Site respondia 404 na Vercel: `vercel.json` fixa o framework Next.js e a região `gru1` (São Paulo).

### Adicionado
- Política de versionamento (SemVer, Conventional Commits, CHANGELOG e tags automáticas na `main`).

## [0.1.0] - 2026-12-09

### Adicionado
- Etapa 1: login da proprietária, menu lateral, cadastros de clientes, profissionais e serviços.
- Agenda por dia, semana e mês com status, reagendamento, cancelamento e histórico.
- Bloqueio de horários conflitantes por profissional (no app e no banco).
- Taxa da proprietária congelada ao concluir cada atendimento (fixa em R$ ou percentual).
- Dashboard inicial, recursos de LGPD (exportar e excluir dados da cliente).
- Node.js 24 LTS.

[Não lançado]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.2...develop
[0.1.2]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/releases/tag/v0.1.0
