# Testes de QA — `tests/e2e/`

Dono: QA. Automação Playwright (Chromium headless), validação externa dos JSON e varredura de identidade (A12) do Paddock. JavaScript puro com módulos ES; só o Playwright é dependência de desenvolvimento, instalada dentro desta pasta.

## Como rodar

Requisitos: Node 20+ (testado com Node v24.14.1). Na primeira vez:

```powershell
cd C:/Users/Naca/OpenBot/Shared/Paddock/tests/e2e
npm install                # instala @playwright/test 1.66.1 em tests/e2e/node_modules (ignorado pelo git)
npx playwright install chromium   # baixa o Chromium headless do Playwright (uma vez por máquina)
```

Comandos:

| Comando | O que faz | Código de saída |
|---|---|---|
| `npm test` | Playwright: `specs/*.spec.mjs` (hoje: splash A1). Sobe o servidor estático local sozinho (`tools/static-server.mjs`). | 0 = passou; 1 = falhou; com testes `skipped` não há falha |
| `npm run report` | Abre o relatório HTML do último `npm test` | — |
| `npm run qa:dados` | Valida `manifest.webmanifest`, `data/physics.json`, `data/teams.json`, `data/drivers.json`, `data/tracks/*.json` contra `docs/contratos.md` §10–11 | 0 = válido; 1 = erro; 2 = sem erro, mas falta arquivo da fundação (pendente) |
| `npm run qa:identidade` | Varredura A12: equipes, marcas, patrocinadores, campeonatos, circuitos reais, nomes provisórios vetados (D4) e nome antigo “Volante GP”/`vgp` em textos, nomes de arquivo e metadados PNG | 0 = sem bloqueios (avisos podem existir); 1 = achou bloqueio; 2 = erro de uso |

Opções dos scripts: `node scripts/scan-identity.mjs --json` ou `--roots src,index.html`; `node scripts/validate-data.mjs --json`. Ambos aceitam `QA_ROOT=<pasta>` para validar outra cópia do projeto; o Playwright também (`QA_ROOT=... QA_PORT=4199 npx playwright test`).

O relatório JSON do Playwright fica em `test-results/resultado.json`; `test-results/` e `playwright-report/` são ignorados pelo `.gitignore` local.

## O que os testes cobrem hoje

- **A1 — splash** (`specs/splash.spec.mjs`), 3 testes independentes:
  1. o splash fica visível em menos de 1 s depois de abrir;
  2. “Toque para começar” só aparece depois das 5 luzes, com pelo menos 0,4 s entre uma luz e outra (tolerância de amostragem de 25 ms) e depois de 0,4 s de logo + 5 × 0,4 s de luz;
  3. o toque no convite sai do splash e chega ao menu. Na primeira execução (sem save) o contrato §8 manda passar pela calibração; o teste aceita calibração e clica em “Continuar para o menu” (ou equivalente) para confirmar o menu.
- **Validação de dados** (`scripts/validate-data.mjs`): esquema e invariantes básicas dos JSON; não substitui os testes de dono de `tests/data`, `tests/sim` etc.
- **A12** (`scripts/scan-identity.mjs`): não faz OCR nem revisão visual de logotipos/pinturas. Cobre texto, nomes de arquivo, texto de SVG e metadados `tEXt`/`iTXt` de PNG. `docs/`, `tests/` e `vendor/` ficam fora da varredura padrão. Resultados `revisar` (sobrenomes de pilotos, nomes de curvas reais que também são palavras comuns) são avisos para o PM decidir; `bloqueado` reprova a varredura.

## Quando o teste fica PENDENTE (T1.1)

Antes de `index.html` e `src/main.js` existirem, os testes do splash chamam `test.skip` com a mensagem `PENDENTE T1.1: faltam ...` e aparecem como **skipped** (contagem separada no relatório; não são aprovação). Para simular essa situação: `QA_ROOT=<cópia sem index.html/src/main.js> npx playwright test`.

Se o app existir mas não mostrar o convite em 15 s, o teste **falha** com as últimas amostras do DOM, erros de página/console e respostas HTTP ≥ 400 — não fica pendente.

## Hooks de DOM usados (sem alterar código do jogo)

O teste lê o DOM por seletores semânticos; não conhece variáveis internas do jogo. Se a UI renomear as classes, ajuste aqui **ou** avise o QA; os seletores aceitos são:

| Elemento | Seletores aceitos |
|---|---|
| Tela do splash visível | `.splash-screen`, `[data-screen="splash"]`, `[data-tela="splash"]`, `#splash` |
| Cada uma das 5 luzes | `.light-dot`, `[data-light]`, `[data-luz]`, `.luz`, `[id^="lamp-"]` (contagem deve ser exatamente 5) |
| Luz acesa | classe `on`, `lit`, `acesa`, `aceso`, `active`, `is-lit`; ou `data-lit="true"|"1"|"on"`; ou `data-state="on"|"lit"|"acesa"`; ou `aria-pressed="true"` |
| Convite | elemento visível cujo texto (normalizado) casa `^toque para come[cç]ar[.!]?$` (preferência: `[data-action="start"]`, `.splash-prompt`) |
| Menu | `.menu-screen`, `[data-screen="menu"]`, `[data-tela="menu"]`, `#menu` |
| Calibração | `[data-screen="calibration"]`, `[data-tela="calibration"]`, `.calibration-screen`, `#calibration`, ou título `h1`/`h2`/`.screen-title` com texto “Calibração” |

“Visível” = sem `hidden` (nem em ancestral), `display` ≠ none, `visibility` ≠ hidden/collapse, `opacity` > 0,05 e caixa com largura e altura > 0. O clique no convite é por coordenada (`page.mouse.click`) porque o botão pulsa com animação CSS infinita e o Playwright esperaria o elemento ficar “estável” para sempre.

Amostragem (`helpers/splash-recorder.mjs`): `MutationObserver` em todo o documento + intervalo de 25 ms; cada mudança de estado (splash/luzes/convite/texto) vira uma amostra com `performance.now()` da própria página. A análise pura fica em `helpers/timeline.mjs`.

## Estrutura

```
tests/e2e/
  package.json            scripts npm e @playwright/test 1.66.1
  package-lock.json       lockfile do npm install
  playwright.config.mjs   Chromium headless, 844x390 paisagem, servidor local
  .gitignore              node_modules, test-results, playwright-report...
  tools/project.mjs       raiz do projeto (QA_ROOT) e arquivos minimos da fundacao
  tools/static-server.mjs servidor estatico local, somente leitura, sem cache
  helpers/splash-recorder.mjs  gravador injetado antes dos scripts da pagina
  helpers/timeline.mjs    interpreta as amostras (instantes de splash, luzes, convite)
  specs/splash.spec.mjs   testes A1
  scripts/validate-data.mjs    validacao dos JSON do contrato
  scripts/scan-identity.mjs    varredura A12
```

## Resultado da última execução (2026-12-17, `develop` pós-integração)

- `npm test` → 3 passed (11,4 s): splash visível em 38–50 ms; luzes em ~424–433 / ~824–830 / ~1224–1231 / ~1624–1631 / ~2024–2031 ms (~400 ms entre elas); convite em ~2925–2930 ms; toque → calibração (1ª execução) → menu. Texto exibido: “Toque para comecar” (sem cedilha; divergência anotada e reportada ao PM).
- `npm run qa:dados` → exit 0 (manifest, physics, teams, drivers e `teste.json` OK; `intermares.json` é M2).
- `npm run qa:identidade` → exit 1: 3 bloqueios `vgp-*` em `src/render/` (`hud.js:28`, `renderer.js:15`, `splash.js:7`); nenhum nome real de equipe, marca, campeonato ou circuito nos textos; 35 imagens raster aguardam revisão visual.
- Os números completos, a matriz A1–A12 e os roteiros de aparelho ficam em `docs/qa/criterios.md` e `docs/qa/roteiros-dispositivos.md`.
