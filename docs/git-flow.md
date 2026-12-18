# Git flow do Paddock

## Branches

| Branch | Papel | Quem escreve |
|---|---|---|
| `main` | Produção. Só recebe de `staging` (release) ou `hotfix/*`. Cada merge leva tag `vX.Y.Z`. | PM |
| `staging` | Homologação: o que vai ser testado nos celulares. Só recebe de `develop` (release candidate) ou `hotfix/*`. Tag `vX.Y.Z-rc.N`. | PM |
| `develop` | Integração do dia a dia. Recebe todas as `feature/*`. | agentes + PM |
| `feature/<sigla>-<tema>` | Uma tarefa do backlog. Sai de `develop`, volta para `develop` por PR. | dono da pasta |
| `release/<versao>` | Opcional; congela `develop` quando o marco entra em QA. | PM |
| `hotfix/<tema>` | Correção urgente em produção; sai de `main`, merge em `main` e `develop`. | dono + PM |

Siglas de branch por dono: `sim`, `inp`, `ren`, `pista`, `ui`, `rede`, `qa`, `arte`, `pm`.

## Fluxo de um marco

1. Tarefas saem de `develop` em branches `feature/...` e voltam por PR para `develop`.
2. Marco completo e testes verdes: PM cria `release/x.y` de `develop`, QA roda A1–A12 no que couber.
3. Merge `release/x.y` → `staging`, tag `vX.Y.0-rc.1`. Teste nos dois celulares.
4. Aprovado: merge `staging` → `main`, tag `vX.Y.0`, e `main` volta para `develop`.
5. Falhou: correções entram em `develop`, novo `rc.N`.

## Commits

- Mensagem curta no imperativo em português: `feat(sim): laço de passo fixo`.
- Prefixos: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`.
- Um commit por unidade coerente; nunca commitar `node_modules`, `*.log`, saves locais ou arquivos de sistema.

## Regras de convivência (incidente de 2026-12-17)

Todos os agentes trabalham no mesmo diretório. Vários `git checkout`/`stash` em paralelo misturaram branches e commits. Desde então:

- **Agente não roda comandos git que alteram estado** (`checkout`, `switch`, `stash`, `reset`, `merge`, `rebase`, `cherry-pick`, `commit`, `branch`, `tag`). Só `git status`, `git diff` e `git log` para leitura.
- Agente escreve e testa seus arquivos na sua pasta; o PM confere, commita por pasta em `develop` e cuida de branches, merges e tags.
- Quando um agente precisar de isolamento, combina com o PM um `git worktree` próprio antes de começar; nunca reaproveita worktree de outro.
- Release: `develop` → `staging` (tag `vX.Y.Z-rc.N`) → `main` (tag `vX.Y.Z`), sempre pelo PM.

## Regras

- Ninguém commita direto em `main`, `staging` ou `develop` sem o PM pedir.
- Branch de feature não mistura pastas de donos diferentes.
- PR precisa dizer: tarefa do backlog, critérios cobertos, como testar.
- Tag anotada com resumo do marco.
