# Changelog

Todas as mudanças relevantes do projeto ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

## [0.1.3] - 2026-12-09

### Corrigido
- Página ainda podia carregar sem fim quando o pooler do Supabase aceitava a conexão mas não respondia:
  cada requisição agora tem limite de 20s e mostra erro.
- Conexões com o banco são renovadas a cada 5 minutos, evitando reaproveitar conexões derrubadas por um restart do Supabase.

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

[Não lançado]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.3...develop
[0.1.3]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/mayconalbuquerque1/Studio-Fatima-Pereira/releases/tag/v0.1.0
