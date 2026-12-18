# Critérios de aceite A1 a A12 — matriz de QA

Fonte: `docs/inbox/especificacao-v1.txt`, seção 12 (texto oficial) e `docs/contratos.md` v1.0. Nome público do jogo: **Paddock** (decisão D3 revista pelo PM em 2026-12-17).
Dono deste arquivo: QA. Versão: **0.2** — bateria da fundação (M1), commit `b8e9338`, 2026-12-17. (0.1 = entrega T1.7.)

## Como ler

- **Resultado**: `nao testado`, `parcial`, `aprovado` ou `reprovado`. Só recebe `aprovado` depois do teste rodado com o resultado registrado abaixo, na data e no aparelho indicados. `parcial` = uma parte foi rodada e registrada; o restante ainda não.
- **Aparelhos reais**: Xiaomi com HyperOS (Chrome) e iPhone 17 (Safari). Testes no Chromium headless do computador **não** substituem os aparelhos para sensores, tela cheia, instalação, vibração, Wake Lock e taxa de quadros real.
- **Evidência**: comando + resultado (teste automático), ou roteiro respondido pelo usuário com foto/vídeo/print do painel de depuração (aparelho).
- **Roteiros de aparelho**: `docs/qa/roteiros-dispositivos.md`. O QA pede só o resultado; não pede para o usuário abrir o aparelho pelo computador.

## Matriz A1 a A12

| ID | Critério (seção 12) | Como verificar | Aparelho — só onde vale | Resultado (2026-12-17, `b8e9338`) | Evidência | Dono provável |
|---|---|---|---|---|---|---|
| A1 | Splash aparece em menos de 1 s depois de abrir e só mostra “Toque para começar” depois de carregar tudo (5 luzes, mín. 0,4 s cada, logo 0,4 s) | **Automático:** Playwright mede splash < 1 s, 5 luzes (≥ 0,4 s entre elas) e convite só depois. **Aparelho:** cronômetro com e sem cache; foto do convite; R1 | Xiaomi e iPhone 17 (**aparelho não testado**); automático no PC | **parcial** — automático OK (splash 35–46 ms; luzes a ~400 ms; convite ~2922–2931 ms; texto “Toque para começar” com cedilha) | `cd tests/e2e && npx playwright test` → 3/3 do splash passam; §Registro | UI/PWA (T1.1, T1.5) |
| A2 | No iPhone, o toque inicial libera os sensores; se a permissão for negada, o jogo continua com volante por toque | **Aparelho:** negar a permissão de propósito no iPhone e conferir o aviso no menu e os botões de direção por toque; no Android conferir que não pede permissão e funciona. R2 | iPhone 17 (Safari) + Xiaomi (Chrome) — **só aparelho** | nao testado | — | Controles (T3.1, T3.4) |
| A3 | Girar 60° dá esterçamento 1,0 (margem de 5%); com o celular parado o esterçamento não oscila mais que 0,02 | **Automático:** pipeline de esterçamento (sintético). **Aparelho:** painel de depuração — girar 60° e ler; parado e ler variação. R3 | Xiaomi e iPhone 17 — **aparelho não testado**; automático OK | **parcial** — pipeline sintético OK (60° → 1,0 ±5%; parado ≤ 0,02: `tests/input` 13/13) | `node --test tests/input/*.test.mjs` → 13 pass | Controles (T3.1, T3.2, T3.5) |
| A4 | O sentido do giro está certo nos dois aparelhos e nas duas posições de paisagem | **Aparelho:** girar para a direita nas duas paisagens (celular girado 180°) e ver o carro e o ícone do volante. R4 | Xiaomi e iPhone 17 — **só aparelho** | nao testado | — | Controles (T3.1) |
| A5 | 60 quadros por segundo: pelo menos 55 em 95% do tempo durante uma corrida de 3 voltas | **Aparelho:** contador de quadros do painel de depuração durante 3 voltas; registrar fps. Headless no PC não comprova. R5 | Xiaomi e iPhone 17 — **só aparelho** | nao testado | — | Render (T1.6, T2.3, T2.4, T6.3); Controles no painel |
| A6 | Uma volta limpa leva de 75 a 90 s; melhor e pior equipe diferem em até 4% com o mesmo piloto | **Automático:** simulação com entradas gravadas, 3 voltas por equipe; comparação de tempos. **Aparelho:** cronômetro (opcional). R6 | Automático (PC) + aparelho — **não testado** | nao testado — não há lógica de volta/contagem (`src/sim/laps.js` só tem estado inicial; T4.1 é M4) | — | Simulação (T4.2, T4.6); Pista e Dados (`teams.json`) |
| A7 | A volta só conta com todos os checkpoints, em ordem; cortar a pista por fora não conta | **Automático:** simulação cruzando checkpoints fora de ordem / atalho pela grama. **Aparelho:** atalho pela grama e HUD. R7 | Automático (PC) + Xiaomi/iPhone 17 — **não testado** | nao testado — depende de T4.1 (M4) | — | Simulação (T4.1); Render/UI (T4.3, T4.5) |
| A8 | Do menu ao grid em menos de 60 s, sem servidor, na mesma rede Wi-Fi; pareamento pelo link e pelo QR | **Aparelho:** dois celulares na mesma Wi-Fi; cronometrar menu → grid pelo link e pelo QR. R8 | Xiaomi + iPhone 17 — **só aparelho** | nao testado — `src/net/` vazio (M5) | — | Rede (T5.2, T5.6) |
| A9 | Carro remoto sem trancos com atraso de rede até 80 ms; queda da conexão detectada em até 5 s | **Automático:** protocolo/clock-sync/interpolação com 80 ms simulados. **Aparelho:** derrubar a conexão de cada lado e cronometrar avisos. R9 | Xiaomi + iPhone 17 — **só aparelho** | nao testado — `src/net/` vazio (M5) | — | Rede (T5.1, T5.3, T5.4, T5.5) |
| A10 | Depois do primeiro acesso, o modo Contra o relógio abre sem internet | **Automático:** Playwright acessa uma vez, corta a rede e abre Contra o relógio. **Aparelho:** modo avião depois do primeiro acesso; abrir pelo ícone instalado. R10 | Xiaomi e iPhone 17 — **só aparelho** (automático a implementar em M6) | nao testado | — | UI/PWA (T6.1; `sw.js`, manifest) |
| A11 | Calibração e configurações permanecem depois de fechar e abrir o jogo | **Automático:** `storage/save` — gravar, recarregar, migrar; exportar/importar `.pdksave`. **Aparelho:** calibrar, mudar configurações, fechar o app de verdade e reabrir. R11 | Xiaomi e iPhone 17 — **aparelho não testado**; automático OK | **parcial** — testes unitários de save OK (`tests/ui`: schema v1 + migração; exportar/importar `.pdksave`) | `node --test tests/ui/*.test.mjs` → 2/2 de save passam | Controles (T3.2) + UI/PWA (T1.1 save, T4.4) |
| A12 | Nenhum nome, logotipo ou pintura de equipe, marca ou campeonato real aparece no jogo; nome e arte são Paddock (D3/D4) | **Automático:** `qa:identidade` varre textos, nomes de arquivo e metadados PNG. **Manual:** revisão visual das imagens/svgs e das telas; R12 | PC + revisão visual; aparelhos para as telas | **parcial** — textual OK: 0 bloqueios, 0 avisos (91 arquivos: 55 de texto/SVG, 35 PNG); **revisão visual das 35 imagens e das telas ainda não feita** | `cd tests/e2e && npm run qa:identidade` → exit 0; §Registro | Designer de Arte (T1.5, T6.4), Pista e Dados (T1.4), UI/PWA/Render (textos); QA revisa e reporta |

**Só pode ser validado em aparelho real (não fecha com teste no PC):** A2, A4, A5 (fps real), A8, A9, A10, a parte de cronômetro/instalação de A1, a persistência após fechar o app em A11 e a revisão visual de A12. **Só com M4/M5:** A6, A7, A8, A9. A matriz não tem nenhum A aprovado por inteiro ainda; A1, A3, A11 e A12 têm a parte automatizável aprovada.

## Regras de medição e evidência

- **A1 splash**: cronômetro do usuário com e sem cache (segunda abertura com o service worker instalado). No automático, o tempo é medido dentro da página (`performance.now()`): splash visível < 1000 ms; intervalo entre luzes ≥ 400 ms (tolerância de amostragem 25 ms); convite só depois da 5ª luz e de 0,4 s de logo + 5 × 0,4 s de luz. O teste aceita “começar” e “comecar” e anota divergência de acentuação.
- **A3**: ler no painel de depuração o ângulo bruto, o filtrado e o esterçamento final. Com 60° de giro (para o lado calibrado), `|steer|` entre 0,95 e 1,00. Parado, a diferença entre máximo e mínimo do esterçamento em 10 s ≤ 0,02.
- **A4**: anotar aparelho, paisagem (câmera à esquerda ou à direita) e o resultado de girar para a direita em cada uma.
- **A5**: pedir o número do contador de quadros do painel de depuração e a duração da corrida; registrar fps por aparelho (meta: ≥ 55 fps em 95% do tempo).
- **A6**: registrar os tempos das 5 equipes (3 voltas, mesma semente, mesmo piloto) e a diferença percentual: `(pior − melhor) / melhor × 100 ≤ 4%`. Uma volta limpa entre 75 s e 90 s.
- **A8**: cronômetro do toque em “Criar sala” até a tela do grid, nas duas formas (link e QR), anotando quem é anfitrião e quem é convidado.
- **A9**: anotar o atraso simulado (80 ms) e o tempo até o aviso; para a queda, cronometrar do desligamento até o aviso/bot/resultado parcial. Sem pacote por 2 s → “Conexão instável”; 5 s → bot ou encerramento com resultado parcial.
- **A10**: o primeiro acesso precisa ser com internet; depois ativar modo avião e abrir o jogo pelo ícone instalado.
- **A11**: fechar o app de verdade (não só minimizar): no Xiaomi, remover das recentes; no iPhone, deslizar para cima. Reabrir e fotografar as configurações e a calibração.
- **A12**: a varredura automática só cobre texto, nomes de arquivo e metadados PNG; logotipos, pinturas e textos desenhados em raster/SVG exigem revisão visual.

## Testes automáticos obrigatórios (seção 12, computador)

O contrato (seção 12) diz: “Testes de cada pasta rodam com `node --test` (sem dependências externas)”. Rodada da fundação em 2026-12-17, commit `b8e9338`, Node v24.14.1, Windows: **38 testes `node --test`, 38 passam, 0 falham** (`tests/sim` 9, `tests/data` 2, `tests/track` 2, `tests/input` 13, `tests/render` 6, `tests/ui` 6).

| Área | O que o teste deve provar | Onde | Resultado do QA (2026-12-17) | Evidência (testes que passam) |
|---|---|---|---|---|
| Física 1 | Determinismo: mesmas entradas (e mesma semente) geram sempre o mesmo estado final | `tests/sim/` | **aprovado** (unitário) | “mesmas entradas determinísticas produzem o mesmo estado”; “loop usa passo fixo, limita dt…” |
| Física 2 | Carro parado em reta cheia chega à velocidade máxima da equipe | `tests/sim/` | **aprovado** (unitário) | “carro acelera até a velocidade máxima configurada”; “multiplicadores da equipe afetam aceleração e velocidade máxima” |
| Física 3 | Frear de 300 km/h para na distância esperada | `tests/sim/` | **aprovado** (unitário) | “freio para a 300 km/h em distância consistente com ~4 g” |
| Física 4 | Superfícies: grama/brita/zebra/muro aplicam os efeitos do contrato | `tests/sim/` | **aprovado** (unitário) | “as superfícies alteram aderência e arrasto; pista ausente assume asfalto”; “muro reduz 60% da velocidade, reflete direção e emite car:wall” |
| Simulação | Volta completa na pista de teste com entradas gravadas, sem `Date.now()` dentro de `src/sim/` | `tests/sim/` | **não existe ainda** — não há lógica de volta (T4.1/M4). `src/sim/` não usa `Date.now()`/`performance.now()`/`Math.random()` (verificado); “60 e 120 quadros por segundo avançam o mesmo número de ticks” passa | — |
| Pista 1 | Comprimento da linha central de Intermares = 4,309 km ±3% | `tests/track/` ou `tests/data/` | **não aplicável ainda** (Intermares é M2/T2.1). O oval de desenvolvimento `teste.json` (985,6 m, amostrado a 2 m) passa em esquema/comprimento/largura/setores/checkpoints | “oval de desenvolvimento valida esquema, comprimento, largura, setores e checkpoints” |
| Pista 2 | Fechamento do circuito (centerline sem repetir o 1º ponto; spline fecha) | `tests/track/` | **aprovado** (para `teste.json`) | “spline fechada, reamostrada regularmente e minimapa normalizado” |
| Pista 3 | Nenhum trecho com largura menor que 12 m | `tests/track/` | **aprovado** (para `teste.json`, largura 14 m; Intermares pendente) | testes de `tests/data` + validação de esquema do `tests/track` |
| Pista 4 | Checkpoints em ordem (e a cada ~150 m em Intermares) | `tests/track/` | **aprovado com ressalva** — ordem crescente OK; porém o `index` declarado não corresponde às coordenadas (achado F5) | “oval de desenvolvimento valida… checkpoints” |
| Protocolo 1 | Round-trip de cada mensagem confiável (`hello`, `seat`, `lobby`, `start`, `lap`, `finish`, `bye`, `ping`, `pong`) sem perda | `tests/net/` (Rede) | **não executado** — `src/net/` e `tests/net/` estão vazios (M5/T5.1) | — |
| Protocolo 2 | Pacote binário `state` (18 bytes) e `bots` (20 bytes/carro) codifica/decodifica sem perda | `tests/net/` | **não executado** (M5) | — |
| Protocolo 3 | Pacote corrompido/truncado é ignorado; versão diferente gera aviso e encerra | `tests/net/` | **não executado** (M5) | — |
| Calibração 1 | Dados de sensor gravados nos dois sistemas (Android e iPhone) geram o mesmo esterçamento | `tests/input/` | **parcial** — pipeline puro e calibração cobertos com dados sintéticos (13 testes); não há fixture de sensores reais dos dois sistemas (fica para R3/R4 em aparelho) | “60° assenta em esterçamento 1,0 com margem de 5%”; “ângulo parado não oscila mais que 0,02”; “calibração: neutro, curso, recentralizar, sem persistir” |
| Calibração 2 | Pipeline: filtro 60 Hz, zona morta, curva expoente 1,3, limite de 6 unidades/s, `steer` em [-1, 1] | `tests/input/` | **aprovado** (unitário) | 13/13: zona morta, curva 1,3, limite 6 u/s, média exponencial 0,25 a 60 Hz, saída em [-1, 1], teclado, pedais/toque, modo automático |
| Update/save | `saveVersion` + `migrate(save)`; exportar/importar `.pdksave` | `tests/ui/` | **aprovado** (unitário) | “save cria schema v1 e migra saves antigos”; “save exporta e importa .pdksave com fallback em memória” |
| Render | Protótipo de cockpit e HUD: testes de `tests/render/` entregues em T1.6 | `tests/render/` | **unitários aprovados; integração REPROVADA** — funções puras OK (6/6), mas o cockpit real quebra no 1º quadro (F1–F3) | `tests/render` 6 pass; smoke Playwright falha (§Registro) |
| Splash/UI | Controlador do splash (luzes, retrato, reduced-motion, erro) | `tests/ui/` | **aprovado** (unitário) | 4 testes do splash passam |
| Dados | Validação externa de QA dos JSON do contrato (physics, teams, drivers, tracks, manifest) | `tests/e2e/scripts/validate-data.mjs` (QA) | **OK** — 0 erros | `cd tests/e2e && npm run qa:dados` → exit 0 (manifest, physics, teams com soma 5,00, drivers `[]`, `teste.json`; `intermares.json` informativo: M2) |
| Identidade | Varredura A12 de textos, nomes de arquivo e metadados PNG | `tests/e2e/scripts/scan-identity.mjs` (QA) | **OK no textual** — 0 bloqueios, 0 a revisar; imagens aguardam revisão visual | `npm run qa:identidade` → exit 0: 91 arquivos (55 texto/SVG, 35 raster) |

## Automação Playwright (`tests/e2e/`)

| Cenário | Critério | Estado (2026-12-17, `b8e9338`) | Onde |
|---|---|---|---|
| Splash visível em menos de 1 s (Chromium headless 844×390) | A1 | passa — splash em 35–50 ms | `specs/splash.spec.mjs` |
| “Toque para começar” só depois das 5 luzes (≥ 0,4 s cada) e acentuação | A1 | passa — texto “Toque para começar” com cedilha; luzes a ~400 ms; convite em ~2922–2931 ms | `specs/splash.spec.mjs` |
| Toque no convite sai do splash e chega ao menu (1ª execução passa pela calibração) | A1 | passa — calibração → “Continuar para o menu” → menu | `specs/splash.spec.mjs` |
| **Smoke de integração:** splash → menu → “Contra o relógio” → cockpit com renderer + sim + input + pista `teste.json` | fundação M1 (A1 + cockpit) | **FALHA** — F1 (`hud.js:85` TypeError); ver §Rodada e achados | `specs/smoke.spec.mjs` |
| Validação dos JSON (physics, teams, drivers, tracks, manifest) | contrato §11 | OK — exit 0 | `scripts/validate-data.mjs` |
| Varredura de identidade (equipes, marcas, campeonatos, circuitos, nome antigo, D4) | A12 | OK textual — 0 bloqueios, 0 avisos | `scripts/scan-identity.mjs` |
| Fluxo completo de telas (pareamento/equipe → grid → corrida → resultado) | A11/geral | a implementar (M4/M5) | — |
| Contra o relógio com entradas gravadas | A6, A7 | a implementar (M4) | — |
| Offline após o primeiro acesso | A10 | a implementar (M6/T6.1) | — |
| Pista: medições de comprimento/largura/checkpoints pela interface | M2 | a implementar quando Intermares existir | — |

## Registro de execuções

### 2026-12-17 — Bateria da fundação (M1) — `develop` @ `b8e9338`

Ambiente: Windows, Node v24.14.1, Playwright 1.66.1 (`chromium_headless_shell-1260`, renderer **SwiftShader/ANGLE Vulkan** em software, depth 24 bits), viewport 844×390 paisagem, DPR 1, `pt-BR`, servidor `tools/static-server.mjs` (sem cache). Nenhum estado de git alterado pelo QA.

**Bateria `node --test` — 38/38 passam (0 falhas, 0 pulados):**

| Comando | Resultado |
|---|---|
| `node --test tests/sim/*.test.mjs` | 9 pass (determinismo, passo fixo, 60/120 fps, velocidade máxima, frenagem ~4 g, superfícies, multiplicadores, barramento, muro) |
| `node --test tests/data/*.test.js` | 2 pass (5 equipes: esquema, nomes únicos, soma 5,00; `teste.json`: esquema, comprimento, largura, setores, checkpoints) |
| `node --test tests/track/*.test.js` | 2 pass (spline fechada/reamostragem/minimapa; `locate`: asfalto, zebra, grama, brita, muro) |
| `node --test tests/input/*.test.mjs` | 13 pass (teclado, modo automático, 60°→1,0, jitter ≤0,02, zona morta, curva 1,3, limite 6 u/s, filtro 0,25 a 60 Hz, [-1,1], pedais, dois ponteiros, calibração) |
| `node --test tests/render/*.test.mjs` | 6 pass (interpolação, FOV, câmera cockpit/north, marchas, formato de tempo, erro WebGL emite `ui:error`) |
| `node --test tests/ui/*.test.mjs` | 6 pass (save v1/migração, exportar/importar `.pdksave`, splash: luzes, Retrato, reduced-motion, erro) |
| `npm run qa:dados` (`tests/e2e`) | exit 0 — manifest, `physics.json`, `teams.json` (5 equipes, soma 5,00), `drivers.json` (`[]`), `teste.json` OK; `intermares.json` informativo (M2) |
| `npm run qa:identidade` (`tests/e2e`) | exit 0 — 0 bloqueios, 0 a revisar; 91 arquivos (55 texto/SVG, 35 PNG); arte e textos já com a marca **PADDOCK** (rebrand `b8e9338`); nenhum nome real nos textos; 35 PNG (29 em `assets/`, 6 em `design/`) só com nome + metadados — revisão visual pendente |
| `tests/net/` e `src/net/` | pastas vazias — protocolo/multiplayer ainda não existem (M5) |

**Playwright (`cd tests/e2e && npx playwright test`) — 3 passam, 1 falha (19,3 s):**

- A1 (3 testes de `specs/splash.spec.mjs`): **passam**. Medições: splash em 35 e 46 ms; luzes em ~422/823/1223/1622/2023 ms e ~433/832/1231/1632/2033 ms (intervalos ~400 ms); convite em 2922 e 2931 ms; texto **“Toque para começar”** (cedilha corrigida em `50ba02a`). Toque por coordenada → calibração (1ª execução, sem save, contrato §8) → “Continuar para o menu” → menu (3,3 s).
- Smoke de integração (`specs/smoke.spec.mjs`, novo): **falha**. Rota splash → calibração → menu → “Contra o relógio” funciona; a tela `.race-screen` monta, o canvas 844×390 e o HUD `.pdk-hud` são criados (POSIÇÃO 1/1, VOLTA 1/3, 0 KM/H, marcha 1, ícone do volante), **mas o 1º quadro lança `TypeError: .for is not iterable` em `drawMinimap` (`src/render/hud.js:85:21`)**. O laço de quadros morre: tempo congelado em `00:00.000` nas duas amostras, velocidade 0, canvas todo preto (captura: 152 cores presentes só no HUD, cor média RGB [13,14,19]; pixels claros = textos do HUD).
  - Stack: `drawMinimap (http://127.0.0.1:4173/src/render/hud.js:85:21)` ← `Object.update (src/render/hud.js:143:7)` ← `Object.frame (src/render/renderer.js:133:15)` ← `frame (src/main.js:134:16)`. Nenhum `console.error`, nenhum HTTP ≥ 400; só o aviso de performance do SwiftShader (“GPU stall due to ReadPixels”).
  - Evidência da falha: `docs/qa/evidencias/cockpit-prototipo-falha.png` (HUD sobre canvas preto). A captura de sucesso (`cockpit-prototipo.png`) **não** foi gerada.
  - Diagnóstico em cópia temporária (fora do repositório, sem alterar o produto — ver “Achados F1–F5”): com os tipos corrigidos, o cockpit sobe (tempo avança 00:01.150 → 00:03.166) e aparece o HUD + carro + céu + grama + muros + minimapa; mas a pista continua invisível sob a grama (F3) e o grid está fora da pista (F4).

### Achados desta rodada (para o PM) — nenhum corrigido pelo QA (código/dados do produto não são do QA)

| # | Severidade | Onde | O que acontece | Como reproduzir | Critério | Dono provável |
|---|---|---|---|---|---|---|
| **F1** | **Bloqueante (crítico)** | `src/render/hud.js:85` (e `:98`, mesmo padrão) | `drawMinimap` faz `for (const [x, y] of pts)` com `pts = track.samples`, mas `src/track/track-loader.js` (`buildTrack`) devolve `samples` como objetos `{x, y, tangent, normal, heading, curvature, progress, width, elevation}` — não pares `[x, y]`. `TypeError: .for is not iterable` no 1º quadro; o `requestAnimationFrame` não é reagendado, a simulação para e `webglRenderer.render()` nunca é chamado → HUD congelado em 00:00.000, 0 km/h, canvas preto. | `cd tests/e2e && npx playwright test specs/smoke.spec.mjs` | cockpit M1 / A1 (parte “jogo abre e roda”) | **Render (T1.6)** em `hud.js` (usar `p.x/p.y`, como `src/track/minimap.js` já faz); interface de `samples` precisa ser combinada com Pista e Dados |
| **F2** | **Bloqueante** (mesma família de F1) | `src/render/track-mesh.js:139` e uso em `:186–205` (`curr[0]`, `curr[1]`, `next[0]`, `next[1]`, `sCurr[0]`…) | `createTrackMesh` trata `track.samples` como `[x, y]`; com os objetos do `track-loader`, todos os vértices das faixas (brita, asfalto, zebra) e dos muros/linha de largada viram `NaN` — a pista não é construída e nada dela aparece mesmo depois de F1 corrigido. | idem F1; confirmado em cópia temporária: sem converter os pontos, nada da pista renderiza (com a conversão, muros e minimapa aparecem) | cockpit M1 / textura de pista | **Render (T1.6)** em `track-mesh.js` (mapear `{x,y}` → `[x,y]` ou usar `s.x/s.y`); alinhar a interface com **Pista e Dados (T1.4)** |
| **F3** | **Alta** (a confirmar em GPU real) | `src/render/track-mesh.js:146–178` (chão em `y=0`; faixas em `y=0.005/0.012/0.02`; materiais sem `polygonOffset`) | Com F1 e F2 resolvidos em cópia temporária, a grama (plano de 2400×2400 m em `y=0`) cobre as faixas da pista: no cockpit em Chromium headless/SwiftShader só se vê grama; o teste com câmera alta mostra a oval, e escondendo o chão (ou subindo as faixas 0,5 m) a pista aparece (asfalto, brita, zebra). Indica z-fighting/perda de profundidade nas faixas a 0,5–3 cm do chão. Pode ser específico de rasterizador em software ou ocorrer também em GPU real. | Na cópia de diagnóstico: renderizar `createTrackMesh(track)` com câmera em (156,5; 0,72; 6,15) olhando para −z; comparar com `ground.visible = false` | cockpit M1 | **Render (T1.6)** (ex.: `polygonOffset` nas faixas, afastar do chão ou recortar o chão sob a pista) |
| **F4** | **Alta (bloqueante para o M1)** | `data/tracks/teste.json` → `startLine.grid` (10 posições) | O grid não está sobre a pista: `buildTrack(json).locate(grid[i])` devolve **grama** para as posições 1–2 (laterais 9,8 m e 9,3 m; asfalto vai até 7 m + zebra ~1 m) e **muro** para as posições 3–10 (laterais 24,8 a 69,6 m). O grid foi desenhado ao longo de −x (150, 135, 120, 105, 90 em y=−6/−12) como se a linha de largada tivesse outra orientação, mas a oval tem centro na origem e raio ~160 m (o `index: 0` da `startLine` fica em `[160, 0]`); o carro começa fora do asfalto e a câmera do cockpit não vê pista à frente. | `node --input-type=module -e "…buildTrack(teste.json)…locate(g.x,g.y)"` ou abrir a corrida e olhar a posição inicial | Pista `teste.json` / cockpit M1 / A6 | **Pista e Dados (T1.4)** (ex.: duas colunas em x≈156,5/163,5 para a oval de 14 m, fileiras a partir de y=−6) + conferir se o `track-mesh`/câmera mostram a pista a partir do grid |
| **F5** | **Média (latente; M4/T4.1)** | `data/tracks/teste.json` → `checkpoints` | Cada checkpoint declara `index` 80/160/240, mas suas coordenadas `(0,160)`, `(-160,0)`, `(0,-160)` ficam nos índices **123, 247, 370** da spline (493 amostras): o `index` está ~40–70 m adiantado em relação ao ponto. Hoje a lógica de volta não existe (`src/sim/laps.js` só tem estado inicial), então não quebra teste; quando T4.1 contar checkpoints por índice, a contagem pode validar voltas cedo/fora do ponto. `heading` das três coordenadas está correto. `sectors [140, 280]` não foi avaliado contra o contrato além da ordem. | mesma avaliação acima: `locate(cp.x, cp.y)` devolve índice diferente de `cp.index` | Pista 4 / checkpoints (seção 11 e 12) | **Pista e Dados (T1.4)** |

Observações que **não** são falhas: `tests/net/` e `src/net/` vazios (multiplayer é M5, sem teste de protocolo ainda); ausência de teste de volta completa e de A6/A7 (dependem de T4.1/M4); `intermares.json` ausente (M2/T2.1); `laps.js` mínimo. O aviso de console do SwiftShader (“GPU stall due to ReadPixels”) é do renderizador em software, não do jogo.

### 2026-12-17 — T1.7 (rodada anterior à bateria) — Chromium headless, `develop` pós-integração T1.1/T1.3/T1.4/T1.6

- `npx playwright test` → 3 passed (11,4 s): splash 44–50 ms; luzes a cada ~400 ms; convite ~2930 ms; texto ainda “Toque para comecar” (sem cedilha, reportado ao PM e corrigido em `50ba02a`); toque → calibração → menu.
- `npm run qa:dados` → exit 0. `npm run qa:identidade` → exit 1, 3 bloqueios `vgp-*` em `src/render/hud.js:28`, `src/render/renderer.js:15`, `src/render/splash.js:7` (corrigidos em `d29b248`).

## Veredito para o release v0.1.0-rc.1

**Não passa como está.** A fundação tem boa base (38/38 dos testes unitários, dados e identidade textual OK, A1 automático OK), mas o **único fluxo jogável do M1 — “Contra o relógio” no cockpit — está reprovado no Chromium headless** por F1 (e F2 logo em seguida), e F4 faz o carro começar fora da pista. Para liberar o `v0.1.0-rc.1` recomendo exigir, no mínimo:

1. **F1 e F2** (Render, T1.6) corrigidos: cockpit sobe sem erros de página/console, HUD atualizando (tempo avança) e `npm test` em `tests/e2e` com 4/4 (3 do splash + smoke).
2. **F3** (Render) resolvido ou comprovado como artefato do SwiftShader (testar em GPU real e registrar).
3. **F4** (Pista e Dados, T1.4) corrigido: as 10 posições do grid sobre o asfalto (`locate` → `asphalt`), com a pista visível à frente na câmera do cockpit.
4. **F5** (Pista e Dados) corrigido ou, no mínimo, formalmente aceito como dívida para T4.1 (não bloqueia o rc.1 por si só, mas é barato resolver agora).

Também ficam fora do rc.1 sem aparelho real: A2–A10 e a revisão visual de A12 (35 PNG). A1 só é aprovado por inteiro depois do R1 no Xiaomi e no iPhone 17.

## Riscos e lacunas conhecidas

- **Dependência de hooks do DOM**: o teste do splash e o smoke usam seletores semânticos (`.splash-screen`, `.light-dot` com classe `on`, `.splash-prompt`, `.menu-screen`, `[data-action="time-trial"]`, `.race-screen`, `canvas.race-canvas`, `.pdk-hud`, `[data-hud="time"]`). Se a UI mudar as classes, o teste falha com mensagem indicando o hook; os seletores aceitos estão em `tests/e2e/README.md`. Não há contrato formal de `data-*` para testes; sugestão ao PM: padronizar `data-screen`/`data-action` nas telas.
- **Headless ≠ aparelho**: A1 tem a parte de tempo/rótulo coberta no PC; sensores, permissão, tela cheia, Wake Lock, orientação, vibração, modo avião e fps real dependem dos roteiros R1–R13. O Chromium do QA roda em SwiftShader (GPU em software) — fps e z-fighting (F3) podem diferir em aparelho real.
- **A12 em imagens**: sem OCR; logotipos, pinturas e textos desenhados em curvas só na revisão visual das 35 imagens (29 PNG em `assets/`, 6 PNG em `design/`) e das telas. `vendor/three/` e `docs/` ficam fora da varredura por padrão.
- **Testes ausentes de propósito**: `tests/net/` (protocolo, M5), teste de volta completa e A6/A7 (T4.1/M4), verificação de Intermares (M2/T2.1), Playwright de fluxo completo (M4/M5) e offline (M6/T6.1); calibração com dados reais de sensores dos dois sistemas (R3/R4).
- **Cobertura do smoke**: o smoke não simula toque no volante nem completa volta; ele só prova que o cockpit monta e o laço de quadros roda. A câmera/posição inicial e a pista serão checadas de novo quando F1–F4 forem corrigidos.
