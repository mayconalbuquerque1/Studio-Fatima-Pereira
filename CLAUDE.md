# Instruções para o Claude

- Idioma: português do Brasil (código, commits, docs e mensagens ao usuário).
- Fluxo: trabalhar a partir da `develop`; PRs para a `develop`; `develop` → `main` só para lançar versão.
- Toda feature ou correção: commits no padrão Conventional Commits, bump de versão SemVer no
  `package.json` e entrada no `CHANGELOG.md` (veja `CONTRIBUTING.md`). A tag `vX.Y.Z` é criada pelo
  workflow `release.yml` quando a `main` recebe a versão.
- Dinheiro em centavos inteiros; datas no fuso America/Sao_Paulo; considerar a LGPD (`docs/LGPD.md`).
- Antes de abrir PR: `npm run typecheck`, `npm test` e `npx next build`.
