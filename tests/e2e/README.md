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
| `npm test` | Playwright: `specs/*.spec.mjs` — A1 do splash (3 testes) e smoke de integração da fundação (`smoke.spec.mjs`, 2 testes: splash → menu → “Contra o relógio” → cockpit; e teclado acelera o carro). Sobe o servidor estático local sozinho (`tools/static-server.mjs`). | 0 = passou; 1 = falhou; com testes `skipped` não há falha |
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
- **Smoke da fundação** (`specs/smoke.spec.mjs`), 2 testes independentes:
  1. **Cockpit sobe:** abre o app, passa a splash (clique por coordenada), avança a calibração da 1ª execução (“Continuar para o menu”), toca em “Contra o relógio” e verifica se a tela `.race-screen` sobe com canvas 844×390, HUD `.pdk-hud` e o tempo do HUD (`[data-hud="time"]`) avançando entre duas amostras. Coleta `pageerror`, `window.error`, `unhandledrejection`, `console.error`, HTTP ≥ 400 e requisições falhas. Se o cockpit subir, salva `docs/qa/evidencias/cockpit-prototipo.png`; se não, salva `docs/qa/evidencias/cockpit-prototipo-falha.png` e falha com o stack exato.
  2. **Teclado acelera o carro:** repete o fluxo até a corrida, lê o HUD parado (`[data-hud="speed"]` = 0) e segura `KeyW` por 2,4 s, amostrando o HUD a cada 600 ms; exige velocidade > 0 em pelo menos uma amostra (prova `input.sample()` → simulação → HUD) e nenhum erro de página/console. Em falha salva `docs/qa/evidencias/cockpit-acelerador-falha.png` (evidência histórica da Rodada 3, quando F7 estava aberto).
  Nenhum dos dois completa volta nem simula volante/pedais de toque.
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
| Calibração | `[data-screen="calibration"]`, `[data-tela="calibration"]`, `.calibration-screen`, `#calibration`, ou título `h1`/`h2`/`.screen-title` com texto “Calibração”; botão de avançar `[data-action="continue"]` etc. |
| Menu → corrida | `[data-action="time-trial"]` (botão “Contra o relógio”) |
| Tela da corrida | `.race-screen`, `[data-screen="race"]`, `#race` |
| Canvas do renderer | `canvas.race-canvas` |
| HUD do renderer | `.pdk-hud`; campos `[data-hud="pos"]`, `[data-hud="lap"]`, `[data-hud="time"]`, `[data-hud="speed"]`, `[data-hud="gear"]`, `[data-hud="wheel"]` (ícone do volante), `[data-hud="fps"]` (só com `debug`), `[data-hud="minimap"]` |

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
  specs/smoke.spec.mjs    smoke de integracao da fundacao (splash -> Contra o relogio -> cockpit) e teclado acelera o carro
  scripts/validate-data.mjs    validacao dos JSON do contrato
  scripts/scan-identity.mjs    varredura A12
```

## Resultado da última execução (2026-12-17, `develop` @ `e0ede0a`)

- `npm test` → **5 passed, 0 failed (26,2 s)**:
  - A1 (3/3): splash em 54 e 57 ms; luzes em [438, 837, 1237, 1638, 2038] e [439, 847, 1235, 1637, 2036] ms; convite em 2937 e 2942 ms; texto **“Toque para começar”** (acentuado). Toque → calibração (1ª execução) → “Continuar para o menu” → menu.
  - Smoke do cockpit (passa, 7,3 s): `.race-screen` com canvas 844×390, HUD `.pdk-hud`; tempo `00:01.116` → `00:03.133`; 0 km/h, marcha 1; `simAvancou=true`; 461 cores distintas, 101.766 pixels claros; sem `pageerror`, `console.error`, `window.error`, HTTP ≥ 400 ou requisições falhas. Captura `docs/qa/evidencias/cockpit-prototipo.png` (mostra asfalto, zebras, brita, grama, muros, carro, HUD e minimapa).
  - Smoke do teclado (passa, 7,3 s): parado em `00:01.291`, 0 km/h; com `KeyW` segurado: 600 ms → 30 km/h (marcha 1), 1200 ms → 61 km/h (marcha 2), 1800 ms → 92 km/h (marcha 3), 2400 ms → 119 km/h (marcha 3); `andou=true`; sem erros de console/página.
  - O teste 2 foi corrigido nesta rodada: o relatório usava `m.type()` sobre itens `{ type, text }`; agora usa `m.type === 'error'`. A primeira execução no estado `e0ede0a` fechou F7 (o carro passou a acelerar).
- `npm run qa:dados` → exit 0 (manifest, physics, teams, drivers, `teste.json` OK; `intermares.json` é M2).
- `npm run qa:identidade` → exit 0: 0 bloqueios, 0 a revisar (94 arquivos: 58 texto/SVG, 35 PNG; os 35 PNG aguardam revisão visual).
- Bateria `node --test` das pastas (sim 9, data 2, track 3, input 13, render 7, ui 6, audio 6) → **46/46 passam**; `tests/net/` e `src/net/` vazios (M5).
- Histórico: Rodada 3 (`21db8d2`) → 4 passed + 1 failed (F7 descoberto; `cockpit-acelerador-falha.png`); Rodada 1 (`b8e9338`) → 3 passed + 1 failed (F1–F5).
- Números completos, matriz A1–A12 (incluindo T1.8 áudio), achados F1–F7 e veredito do rc.1 em `docs/qa/criterios.md`; roteiros de aparelho em `docs/qa/roteiros-dispositivos.md`.
