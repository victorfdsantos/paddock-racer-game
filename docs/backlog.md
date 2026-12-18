# Backlog do Paddock (V1)

Ordem de construção da seção 13 da especificação. Um marco só abre depois do anterior passar no QA.
Legenda de estado: `aberto`, `em andamento`, `em QA`, `concluido`.
Versão de cada marco: 0.1 fundação, 0.2 Intermares, 0.3 volante, 0.4 corrida solo, 0.5 multiplayer, 1.0 acabamento.

## M1 — Fundação (v0.1.0) — em andamento

Objetivo: estrutura de arquivos, laço de simulação de passo fixo, splash real, carro andando com teclado numa pista de teste, base de build/versão.

| ID | Tarefa | Dono (pasta) | Arquivos | Critérios | Estado |
|---|---|---|---|---|---|
| T1.1 | Estrutura do app: `index.html`, router, `main.js` ligando módulos, splash com 5 luzes (A1), manifest + sw básico | UI/PWA | `index.html`, `src/main.js`, `src/ui/**`, `src/storage/save.js`, `manifest.webmanifest`, `sw.js` | A1, A11 (parcial) | aberto |
| T1.2 | Núcleo da simulação: `loop.js`, `clock.js`, `events.js`, `config.js`; carro mínimo + `physics.json`; pista de teste oval | Simulação | `src/core/**`, `src/sim/**`, `data/physics.json`, `tests/sim/**` | determinismo; volta na pista de teste | aberto |
| T1.3 | Entrada por teclado + pipeline de esterçamento puro (filtro, zona morta, curva, limite) e testes | Controles | `src/input/**`, `tests/input/**` | A2, A3 (lógica), A4 (teclado) | aberto |
| T1.4 | `teams.json` com 5 equipes **renomeadas originais**, `drivers.json` vazio, validador de esquema; pista de teste | Pista e dados | `data/teams.json`, `data/drivers.json`, `data/tracks/teste.json`, `tests/data/**` | A12 (nomes), soma 5,00 | aberto |
| T1.5 | Integrar pacote de splash/ícones em `assets/` e `design/`; folha de contato; manifest com ícones do kit | Designer | `assets/**`, `design/**` | A1 visual, A12 | aberto |
| T1.6 | Protótipo de cockpit em pista de teste: câmera, carro, pista, HUD mínimo, contador de quadros | Render | `src/render/**`, `vendor/three/**`, `tests/render/**` | A5 (protótipo) | aberto |
| T1.7 | Base de QA: `docs/qa/criterios.md`, scripts de validação de JSON, Playwright instalado e teste de splash | QA | `docs/qa/**`, `tests/e2e/**` | A1 | concluido |
| T1.8 | Áudio do carro (pedido do usuário em 2026-12-17): motor natural que reage a aceleração, rotação e marcha; freiada; batida no muro; zebra/grama/brita; ronco no toque inicial; volume/mudo nas configurações | UI/PWA | `src/audio/**`, `tests/audio/**`, `src/main.js`, `src/ui/screens/settings.js`, `sw.js`, `assets/audio/**` (só com licença registrada) | motor sobe e cai com acelerador e rotação, sem estalo; freio, batida e superfícies distintos; mudo persiste; original | aberto |
| T1.9 | Aplicar no menu principal a arte original do usuário (`design/referencias/splash-menu-artes-originais/`, 2026-12-17): marca no topo, 5 carros coloridos vistos de frente, faixa vermelha diagonal, botões em caixa alta com o ativo branco e barra vermelha, chips de status e rodapé. Só informação real: "Contra o relógio" ativo; "Corrida a dois" desabilitado com "em breve" (M5); "Calibrar volante" e "Configurações" funcionando; chips/rodapé só com estado real (sem anunciar Intermares nem "volante calibrado" sem calibração). Fontes Orbitron/Barlow Condensed empacotadas locais (OFL) ou fallback | UI/PWA | `src/ui/screens/menu.js`, `src/ui/app.css`, `src/ui/components/**`, `assets/fonts/**`, `sw.js`, `index.html` | D11, A12, visual fiel à referência em 844×390 e 1920×1080, hooks de teste preservados (`.menu-screen`, `[data-action=...]`), toque → menu OK | aberto |

## M2 — Intermares (v0.2.0) — bloqueado por M1

| ID | Tarefa | Dono | Critérios |
|---|---|---|---|
| T2.1 | `intermares.json` completo (linha central, largura, zebras, escape, muros, setores, grid, checkpoints, elevação) | Pista | comprimento ±3% de 4,309 km; ≥12 m; checkpoints em ordem |
| T2.2 | Spline + loader + minimapa | Pista | formato reconhecível; minimapa da mesma linha |
| T2.3 | Malha 3D da pista gerada dos dados (asfalto, zebras, grama, brita, muros, largada) + pré-render | Render | 60 fps |
| T2.4 | Câmera cockpit sobre a pista real + interpolação | Render | A5 |
| T2.5 | `approximate` e ajuste do traçado com imagem de referência (usuário fornece) | Pista | — |

## M3 — Volante (v0.3.0) — bloqueado por M2

| ID | Tarefa | Dono | Critérios |
|---|---|---|---|
| T3.1 | Sensor: `accelerationIncludingGravity`, `screen.orientation.angle`, `atan2`, aviso "segure em pé", último valor válido | Controles | A3 |
| T3.2 | Calibração em 2 passos + recentralizar + persistência | Controles | A3, A11 |
| T3.3 | Pedais multitoque, modo canhoto, aceleração automática, margem de 24 px, `touch-action:none` | Controles | — |
| T3.4 | Plano B por toque (esquerda/direita) e detecção de permissão negada | Controles | A2 |
| T3.5 | Vibração em zebra e muro; painel de depuração | Controles/Render | A3 |
| T3.6 | Publicar preview HTTPS (GitHub Pages) e testar nos 2 aparelhos | QA/PM | A2, A3, A4 |

## M4 — Corrida solo (v0.4.0) — bloqueado por M3

| ID | Tarefa | Dono | Critérios |
|---|---|---|---|
| T4.1 | Checkpoints, voltas, setores, melhor volta, posição por progresso | Simulação | A7 |
| T4.2 | Atributos das 5 equipes aplicados na física | Simulação | A6 |
| T4.3 | HUD completo (posição, volta, tempo, diferença, vel., marcha, minimapa, ícone do volante) | Render | — |
| T4.4 | Telas escolha de equipe, largada com semáforo, resultado com revanche, configurações | UI/PWA | A11 |
| T4.5 | Contra o relógio completo | UI/Sim | A7 |
| T4.6 | Ajuste fino de física e balanceamento (75–90 s; ≤4% entre equipes) | Simulação/Pista | A6 |

## M5 — Multiplayer (v0.5.0) — bloqueado por M4

| ID | Tarefa | Dono | Critérios |
|---|---|---|---|
| T5.1 | `protocol.js` com todas as mensagens e pacotes binários + testes de round-trip | Rede | — |
| T5.2 | Sala por código (signaling.js), criação/entrada, "Sala cheia", QR/link manuais | Rede | A8 |
| T5.3 | `clock-sync.js` e largada sincronizada | Rede | — |
| T5.4 | Interpolação do carro remoto e bots do anfitrião | Rede | A9 |
| T5.5 | Quedas: instável (2 s), bot (5 s), anfitrião caiu (5 s), saída com resultado parcial | Rede/UI | A9 |
| T5.6 | Telas de pareamento e lobby (assentos, voltas, dificuldade, pronto) | UI/PWA | A8 |

## M6 — Acabamento (v1.0.0) — bloqueado por M5

| ID | Tarefa | Dono | Critérios |
|---|---|---|---|
| T6.1 | PWA offline completo (pré-cache total, versão no cache, instalar) | UI/PWA | A10 |
| T6.2 | Ajuste final de física, equipes e sensação | Simulação | A6 |
| T6.3 | Painel de depuração final, vibração, áudio | Controles/Render | A5 |
| T6.4 | Revisão de identidade completa | QA/Designer | A12 |
| T6.5 | Rodada final A1–A12 nos dois aparelhos + release v1.0.0 | QA | todos |

## Perguntas abertas (seção 13)

1. Imagem de referência do mapa para o traçado exato de Intermares.
2. ~~Nome definitivo do jogo~~ — definido pelo usuário em 2026-12-17: **Paddock**.
3. Ângulo de volante preferido e preferência por aceleração automática (definir após o primeiro teste).
4. Hospedagem: proposta GitHub Pages (gratuito, HTTPS).
5. Voltas padrão: 3.
