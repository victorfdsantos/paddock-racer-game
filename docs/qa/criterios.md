# Critérios de aceite A1 a A12 — matriz de QA

Fonte: `docs/inbox/especificacao-v1.txt`, seção 12 (texto oficial) e `docs/contratos.md` v1.0. Nome público do jogo: **Paddock** (decisão D3 revista pelo PM em 2026-12-17).
Dono deste arquivo: QA. Versão: 0.1 (fundação, M1) — 2026-12-17.

## Como ler

- **Resultado**: `nao testado`, `parcial`, `aprovado` ou `reprovado`. Só recebe `aprovado` depois do teste rodado com o resultado registrado abaixo, na data e no aparelho indicados. `parcial` = uma parte foi rodada e registrada; o restante ainda não.
- **Aparelhos reais**: Xiaomi com HyperOS (Chrome) e iPhone 17 (Safari). Testes no Chromium headless do computador **não** substituem os aparelhos para sensores, tela cheia, instalação, vibração, Wake Lock e taxa de quadros real.
- **Evidência**: comando + resultado (teste automático), ou roteiro respondido pelo usuário com foto/vídeo/print do painel de depuração (aparelho).
- **Roteiros de aparelho**: `docs/qa/roteiros-dispositivos.md`. O QA pede só o resultado; não pede para o usuário abrir o aparelho pelo computador.

## Matriz A1 a A12

| ID | Critério (seção 12) | Como verificar | Aparelho | Resultado | Data | Evidência | Dono provável |
|---|---|---|---|---|---|---|---|
| A1 | Splash aparece em menos de 1 s depois de abrir e só mostra “Toque para começar” depois de carregar tudo (5 luzes, mín. 0,4 s cada, logo 0,4 s) | **Automático:** Playwright (Chromium headless) mede splash < 1 s, 5 luzes em sequência (≥ 0,4 s entre elas) e convite só depois. **Aparelho:** cronômetro com e sem cache; foto da tela do convite; R1 | Xiaomi (Chrome) e iPhone 17 (Safari); automático no PC | parcial — automático OK em 2026-12-17 (splash 44–50 ms; luzes a cada ~400 ms; convite ~2930 ms); aparelhos reais não testados | 2026-12-17 | `cd tests/e2e && npx playwright test` → 3/3 passaram; detalhes em “Registro de execuções”. Acentuação do convite (“comecar”) reportada ao PM | UI/PWA (T1.1, T1.5); QA verifica |
| A2 | No iPhone, o toque inicial libera os sensores; se a permissão for negada, o jogo continua com volante por toque | **Aparelho:** negar a permissão de propósito no iPhone e conferir o aviso no menu e os botões de direção por toque; no Android conferir que não pede permissão e funciona. R2 | iPhone 17 (Safari) + Xiaomi (Chrome) | nao testado | — | — | Controles (T3.1, T3.4) |
| A3 | Girar 60° dá esterçamento 1,0 (margem de 5%); com o celular parado o esterçamento não oscila mais que 0,02 | **Automático:** pipeline puro de esterçamento com dados de sensor gravados (filtro, zona morta, curva, limite). **Aparelho:** painel de depuração — girar 60° e ler esterçamento; deixar parado e ler variação. R3 | Xiaomi (Chrome) e iPhone 17 (Safari) | nao testado | — | — | Controles (T3.1, T3.2, T3.5) |
| A4 | O sentido do giro está certo nos dois aparelhos e nas duas posições de paisagem | **Aparelho:** girar para a direita nas duas paisagens (celular girado 180° entre elas) e ver o carro virar à direita e o ícone do volante acompanhar. R4 | Xiaomi (Chrome) e iPhone 17 (Safari) | nao testado | — | — | Controles (T3.1) |
| A5 | 60 quadros por segundo: pelo menos 55 em 95% do tempo durante uma corrida de 3 voltas | **Aparelho:** contador de quadros do painel de depuração durante 3 voltas completas; registrar fps por aparelho. **Automático:** só sanity/regressão no PC, não vale como aceite. R5 | Xiaomi (Chrome) e iPhone 17 (Safari) | nao testado | — | — | Render (T1.6 protótipo, T2.3, T2.4, T6.3); Controles no painel de depuração |
| A6 | Uma volta limpa leva de 75 a 90 s; melhor e pior equipe diferem em até 4% com o mesmo piloto | **Automático:** simulação com entradas gravadas, 3 voltas por equipe (5 equipes) e mesma semente/piloto; comparação de tempos. **Aparelho:** uma volta limpa cronometrada (opcional confirmar). R6 | Automático (PC); confirmação em Xiaomi e iPhone 17 | nao testado | — | — | Simulação (T4.2, T4.6); Pista e Dados (teams.json) |
| A7 | A volta só conta com todos os checkpoints, em ordem; cortar a pista por fora não conta | **Automático:** simulação com entradas gravadas cruzando checkpoints fora de ordem / atalho pela grama. **Aparelho:** atalho pela grama e conferência do HUD/resultado; Contra o relógio completo. R7 | Automático (PC); Xiaomi e iPhone 17 para o atalho | nao testado | — | — | Simulação (T4.1); Render/UI exibem HUD (T4.3, T4.5) |
| A8 | Do menu ao grid em menos de 60 s, sem servidor, na mesma rede Wi-Fi; pareamento pelo link e pelo QR | **Aparelho:** dois celulares na mesma Wi-Fi; cronometrar do menu ao grid pelo link e pelo QR; testar sala cheia com terceiro; registrar código de sala. R8 | Xiaomi (Chrome) + iPhone 17 (Safari), nas duas combinações de anfitrião | nao testado | — | — | Rede (T5.2, T5.6 UI) |
| A9 | Carro remoto sem trancos com atraso de rede até 80 ms; queda da conexão detectada em até 5 s | **Automático:** protocolo/clock-sync/interpolação com atraso simulado de 80 ms. **Aparelho:** corrida a dois, derrubar a conexão (avião/Wi-Fi) de um lado e do anfitrião; cronometrar avisos “Conexão instável” (2 s), bot (5 s) e resultado parcial. R9 | Xiaomi (Chrome) + iPhone 17 (Safari), nas duas combinações de anfitrião | nao testado | — | — | Rede (T5.1, T5.3, T5.4, T5.5) |
| A10 | Depois do primeiro acesso, o modo Contra o relógio abre sem internet | **Automático:** Playwright acessa uma vez, corta a rede (contexto offline) e abre Contra o relógio. **Aparelho:** modo avião depois do primeiro acesso; abrir pelo ícone instalado; jogar. R10 | Xiaomi (Chrome/PWA instalado) e iPhone 17 (Safari/Tela de Início) | nao testado | — | — | UI/PWA (T6.1; sw.js, manifest, T1.1) |
| A11 | Calibração e configurações permanecem depois de fechar e abrir o jogo | **Automático:** `storage/save` — gravar, recarregar, migrar; exportar/importar `.pdksave`. **Aparelho:** calibrar, mudar configurações, fechar o app de verdade e reabrir; conferir valores. R11 | Xiaomi (Chrome) e iPhone 17 (Safari) | nao testado | — | — | Controles (T3.2) + UI/PWA (T1.1 save, T4.4 configurações) |
| A12 | Nenhum nome, logotipo ou pintura de equipe, marca ou campeonato real aparece no jogo; nome e arte são Paddock (D3/D4) | **Automático:** `qa:identidade` varre textos, nomes de arquivo e metadados PNG (equipes, marcas, campeonatos, circuitos reais, nomes provisórios D4, nome antigo “Volante GP”/`vgp`). **Manual:** revisão visual de todas as imagens/svgs e das telas; R12 | PC (script) + revisão visual; aparelhos para as telas | parcial — 2026-12-17: 3 bloqueios em `src/render` (classes `vgp-hud`, `vgp-webgl-error`, `vgp-splash`, nome antigo); 0 ocorrências de nomes reais; 35 imagens raster ainda sem revisão visual | 2026-12-17 | `cd tests/e2e && npm run qa:identidade` → saída e código 1 (bloqueado); ver “Registro de execuções” | Designer de Arte (T1.5, T6.4; arte e marca), Pista e Dados (T1.4; nomes em `teams.json`), Render (classes `vgp-*`); QA revisa e reporta ao PM |

## Regras de medição e evidência

- **A1 splash**: cronômetro do usuário com e sem cache (segunda abertura com o service worker instalado). No automático, o tempo é medido dentro da página (`performance.now()`): splash visível deve ser < 1000 ms; intervalo entre luzes ≥ 400 ms (tolerância de amostragem 25 ms); convite só depois da 5ª luz e depois de 0,4 s de logo + 5 × 0,4 s de luz. Registrar o texto exibido no convite.
- **A3**: ler no painel de depuração o ângulo bruto, o filtrado e o esterçamento final. Com 60° de giro (para o lado calibrado), `|steer|` deve estar entre 0,95 e 1,00. Parado, a diferença entre máximo e mínimo do esterçamento em 10 s deve ser ≤ 0,02.
- **A4**: anotar aparelho, paisagem (câmera à esquerda ou à direita) e o resultado de girar para a direita em cada uma.
- **A5**: pedir o número do contador de quadros do painel de depuração e a duração da corrida; registrar fps por aparelho (meta: ≥ 55 fps em 95% do tempo). Headless no PC não comprova A5.
- **A6**: registrar os tempos das 5 equipes (3 voltas, mesma semente, mesmo piloto) e a diferença percentual entre a melhor e a pior: `(pior − melhor) / melhor × 100 ≤ 4%`. Uma volta limpa entre 75 s e 90 s.
- **A8**: cronômetro do toque em “Criar sala” até a tela do grid, nas duas formas (link e QR), anotando quem é anfitrião e quem é convidado.
- **A9**: anotar o atraso simulado (80 ms) e o tempo até o aviso; para a queda, cronometrar do desligamento até o aviso/bot/resultado parcial. Sem pacote por 2 s → “Conexão instável”; 5 s → bot ou encerramento com resultado parcial.
- **A10**: o primeiro acesso precisa ser com internet; depois ativar modo avião e abrir o jogo pelo ícone instalado. Registrar aparelho, se estava instalado e o resultado.
- **A11**: fechar o app de verdade (não só minimizar): no Xiaomi, remover das recentes; no iPhone, deslizar para cima. Reabrir e fotografar as configurações e a calibração.
- **A12**: “parece original” não basta. A varredura automática cobre texto e metadados; a revisão visual das imagens (pinturas, logotipos, emblemas, textos desenhados em SVG/PNG) é obrigatória e registrada à parte.

## Testes automáticos obrigatórios (seção 12, computador)

O contrato (seção 12) diz: “Testes de cada pasta rodam com `node --test` (sem dependências externas)”. O QA só registra `aprovado` depois de rodar cada bateria quando o PM liberar a fundação; até lá o estado é o da tabela.

| Área | O que o teste deve provar | Onde roda (dono) | Resultado do QA | Data | Evidência |
|---|---|---|---|---|---|
| Física 1 | Determinismo: mesmas entradas (e mesma semente) geram sempre o mesmo estado final | `tests/sim/` (Simulação) | nao executado pelo QA | — | — |
| Física 2 | Carro parado em reta cheia chega à velocidade máxima da equipe | `tests/sim/` | nao executado pelo QA | — | — |
| Física 3 | Frear de 300 km/h para na distância esperada | `tests/sim/` | nao executado pelo QA | — | — |
| Física 4 | Superfícies: grama/brita/zebra/muro aplicam os efeitos do contrato (arrasto, perda de velocidade, reflexão) | `tests/sim/` | nao executado pelo QA | — | — |
| Simulação | Volta completa na pista de teste com entradas gravadas, sem `Date.now()` dentro de `src/sim/` | `tests/sim/` | nao executado pelo QA | — | — |
| Pista 1 | Comprimento da linha central de Intermares = 4,309 km ±3% | `tests/track/` ou `tests/data/` (Pista e Dados) | nao executado pelo QA (Intermares é M2/T2.1) | — | — |
| Pista 2 | Fechamento do circuito (centerline sem repetir o 1º ponto; spline fecha) | `tests/track/` | nao executado pelo QA | — | — |
| Pista 3 | Nenhum trecho com largura menor que 12 m | `tests/track/` | nao executado pelo QA | — | — |
| Pista 4 | Checkpoints em ordem (e a cada ~150 m em Intermares) | `tests/track/` | nao executado pelo QA | — | — |
| Protocolo 1 | Round-trip de cada mensagem confiável (`hello`, `seat`, `lobby`, `start`, `lap`, `finish`, `bye`, `ping`, `pong`) sem perda | `tests/net/` (Rede) | nao executado pelo QA | — | — |
| Protocolo 2 | Pacote binário `state` (18 bytes) e `bots` (20 bytes/carro) codifica/decodifica sem perda | `tests/net/` | nao executado pelo QA | — | — |
| Protocolo 3 | Pacote corrompido/truncado é ignorado; versão de protocolo diferente gera aviso e encerra | `tests/net/` | nao executado pelo QA | — | — |
| Calibração 1 | Dados de sensor gravados nos dois sistemas (Android e iPhone) geram o mesmo esterçamento | `tests/input/` (Controles) | nao executado pelo QA | — | — |
| Calibração 2 | Pipeline: filtro 60 Hz, zona morta, curva expoente 1,3, limite de 6 unidades/s, `steer` sempre em [-1, 1] | `tests/input/` | nao executado pelo QA | — | — |
| Update/save | `saveVersion` + `migrate(save)`; exportar/importar `.pdksave` | `tests/ui/` (UI/PWA) | nao executado pelo QA | — | — |
| Render | Protótipo de cockpit e HUD: testes de `tests/render/` entregues em T1.6 | `tests/render/` (Render) | nao executado pelo QA | — | — |
| Dados | Validação externa de QA dos JSON do contrato (physics, teams, drivers, tracks, manifest) | `tests/e2e/scripts/validate-data.mjs` (QA) | **OK** — 0 erros em 2026-12-17 | 2026-12-17 | `cd tests/e2e && npm run qa:dados` → exit 0 (manifest, physics, teams, drivers, teste.json; intermares.json informativo: M2) |
| Identidade | Varredura A12 de textos, nomes de arquivo e metadados PNG | `tests/e2e/scripts/scan-identity.mjs` (QA) | **REPROVADO** — 3 bloqueios em 2026-12-17 | 2026-12-17 | `npm run qa:identidade` → exit 1: `src/render/hud.js:28`, `src/render/renderer.js:15`, `src/render/splash.js:7` com classes `vgp-*` |

## Automação Playwright (`tests/e2e/`)

| Cenário | Critério | Estado | Onde |
|---|---|---|---|
| Splash visível em menos de 1 s (Chromium headless 844×390) | A1 | implementado e rodado — passa | `specs/splash.spec.mjs` |
| “Toque para começar” só depois das 5 luzes (≥ 0,4 s cada) | A1 | implementado e rodado — passa | `specs/splash.spec.mjs` |
| Toque no convite sai do splash e chega ao menu (1ª execução passa pela calibração) | A1 | implementado e rodado — passa | `specs/splash.spec.mjs` |
| Validação dos JSON (physics, teams, drivers, tracks, manifest) | contrato §11 | implementado e rodado — OK | `scripts/validate-data.mjs` |
| Varredura de identidade (equipes, marcas, campeonatos, circuitos, nome antigo) | A12 | implementado e rodado — 3 bloqueios | `scripts/scan-identity.mjs` |
| Fluxo completo de telas (menu → pareamento/equipe/calibração → grid → corrida → resultado) | A11/geral | a implementar (M4) | — |
| Contra o relógio com entradas gravadas | A6, A7 | a implementar (M4) | — |
| Offline após o primeiro acesso | A10 | a implementar (M6/T6.1) | — |
| Pista: medições de comprimento/largura/checkpoints pela interface | M2 | a implementar quando Intermares existir | — |

## Registro de execuções

### 2026-12-17 — Chromium headless (Playwright 1.66.1, `chromium_headless_shell-1260`) — `develop` pós-integração T1.1/T1.3/T1.4/T1.6

- Ambiente: Windows, Node v24.14.1, viewport 844×390 paisagem, DPR 1, `pt-BR`, servidor estático local `tools/static-server.mjs` (sem cache).
- Comando: `cd tests/e2e && npx playwright test` → **3 passed (11,4 s)**.
- Medições (relógio da página, amostragem 25 ms):
  - Teste 1: splash visível em **44 ms**; luzes em 430 / 830 / 1230 / 1630 / 2030 ms (intervalos ~400 ms); convite em 2930 ms; texto “Toque para comecar”.
  - Teste 2: splash visível em **50 ms**; luzes em 432 / 832 / 1232 / 1632 / 2032 ms; convite em 2933 ms.
  - Teste 3: toque por coordenada no convite → tela de calibração (primeira execução, sem save; contrato §8) → botão “Continuar para o menu” → menu visível; splash saiu. Passou em 3,4 s.
- Observações reportadas ao PM:
  - Texto do convite está “Toque para comecar”, sem cedilha (contrato e especificação pedem “Toque para começar”). Divergência de acentuação; o teste aceita as duas formas e anota a divergência.
  - Sem `index.html`/`src/main.js` (antes da T1.1), os 3 testes ficam **skipped** com a mensagem `PENDENTE T1.1` (verificado com `QA_ROOT` apontando para cópia sem a UI).
- Validação de dados: `npm run qa:dados` → exit 0; manifest OK (nome Paddock, ícones e dimensões PNG conferem), physics OK, 5 equipes originais com soma 5,00 OK, drivers `[]` OK, `teste.json` OK.
- Identidade: `npm run qa:identidade` → exit 1, 3 bloqueios `nome-antigo` em `src/render/hud.js:28` (`vgp-hud`), `src/render/renderer.js:15` (`vgp-webgl-error`), `src/render/splash.js:7` (`vgp-splash`). Nenhum nome real de equipe, marca, campeonato ou circuito encontrado nos textos. 35 imagens raster (nome + metadados PNG apenas) aguardam revisão visual; arte antiga “Volante GP” não está mais em `assets/` e `design/` do `develop` no momento da varredura.

## Riscos e lacunas conhecidas

- **Dependência de hooks do DOM**: o teste do splash usa seletores semânticos (`.splash-screen`, `.light-dot` com classe `on`, `.splash-prompt`, `.menu-screen`) e o texto do convite. Se a UI mudar as classes, o teste falha com mensagem indicando o hook ausente; os seletores aceitos estão em `tests/e2e/README.md`. Não há contrato formal de `data-*` para testes; sugestão ao PM: padronizar `data-screen` nas telas.
- **Headless não prova aparelho**: A1 tem a parte de tempo/rótulo coberta no PC; sensores, permissão, tela cheia, Wake Lock, orientação, vibração, modo avião e fps real dependem dos roteiros R1–R12.
- **A12 em imagens**: sem OCR; logotipos, pinturas e textos desenhados em curvas só na revisão visual. `vendor/three/` e `docs/` ficam fora da varredura por padrão.
- **Testes de outras pastas**: `tests/render/` já existe no `develop`; por instrução do PM, o QA só roda a bateria completa das pastas depois que a fundação for liberada. `tests/sim/`, `tests/input/`, `tests/net/`, `tests/track/` / `tests/data/` ainda não foram executados pelo QA.
- **Cobertura futura**: fluxo de telas, Contra o relógio gravado e offline (Playwright) entram quando as telas/modos existirem (M4/M6); A5–A10 não têm como ser aprovados antes de volante, corrida solo e multiplayer.
