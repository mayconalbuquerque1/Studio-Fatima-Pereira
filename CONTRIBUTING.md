# Fluxo de trabalho e versionamento

## Branches
- `develop`: branch de desenvolvimento. Toda feature ou correção entra aqui por PR.
- `main`: produção (a Vercel publica a partir dela). Só recebe a `develop` quando uma versão é lançada.

## Commits (Conventional Commits)
Formato `tipo(escopo opcional): descrição`, por exemplo:
- `feat(agenda): permite arrastar agendamento`
- `fix(clientes): corrige busca por telefone`
- `docs: atualiza README`, `chore: atualiza dependências`, `refactor`, `test`, `ci`, `perf`
- Mudança incompatível: `feat!: ...` ou rodapé `BREAKING CHANGE: ...`

## Versão (SemVer: MAJOR.MINOR.PATCH)
- **PATCH** (0.1.0 → 0.1.1): só correções (`fix`).
- **MINOR** (0.1.x → 0.2.0): nova funcionalidade (`feat`).
- **MAJOR** (0.x → 1.0.0): mudança incompatível. A 1.0.0 marca o sistema completo em produção.

## Como lançar uma versão
1. No PR para a `develop`, atualize `version` no `package.json` e adicione a seção da versão no `CHANGELOG.md`.
2. Abra o PR `develop` → `main` e faça o merge.
3. O workflow `.github/workflows/release.yml` cria automaticamente a tag `vX.Y.Z` e a release no GitHub
   com as notas do `CHANGELOG.md`. Se a tag já existir, nada acontece.
