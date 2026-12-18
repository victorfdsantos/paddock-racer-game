# Contratos técnicos do Paddock (V1)

Versão do contrato: **1.0** — 2026-12-17 — PM.
Fonte funcional: `docs/especificacao-v1.docx` (seções 3 a 11) e critérios da seção 12.
Mudança de contrato: só o PM altera; toda mudança entra em `docs/decisoes.md` com data e motivo, e é avisada aos donos afetados.

Regra de ouro: **a simulação não conhece tela, rede nem armazenamento.** Tudo conversa por estes contratos.

---

## 1. Unidades, eixos e convenções

- Unidades: metro, segundo, radiano. 1 unidade = 1 m.
- Plano do mundo: `x` para a direita, `y` para cima (na tela, o renderizador inverte).
- `heading` (direção): radianos, 0 = +x, positivo = anti-horário.
- `steer`: -1 = tudo à esquerda, +1 = tudo à direita, 0 = reto.
- `throttle`, `brake`: 0 a 1.
- Tempo de simulação: `t` em segundos desde a largada; `tick` inteiro de 1/120 s.
- Passo fixo: `STEP = 1/120` s. Nada de `Date.now()` dentro de `src/sim/`.

## 2. Mapa de módulos e regras de importação

```
core/     loop, clock, events, config          (dono: simulação)
input/    steering, touch, keyboard, calibration (dono: controles)
sim/      car, physics, surfaces, race, laps   (dono: simulação)
track/    spline, track-loader, minimap        (dono: pista e dados)
render/   renderer, camera, track-mesh, car-model, hud, splash (dono: render)
net/      rtc, pairing, protocol, clock-sync    (dono: rede)
ui/       router, screens/*                     (dono: UI/PWA)
storage/  save                                  (dono: UI/PWA)
main.js                                         (dono: UI/PWA)
```

Permitido: `main.js` importa todos; `ui/` importa `core`, `storage`; `render/` importa `sim` (só leitura de estado) e `track`; `net/` importa `core` e `sim` (só tipos/serialização); `input/` importa `core`.
Proibido: `sim/` importar `render/`, `ui/`, `net/`, `storage/` ou tocar no DOM; `render/` alterar estado da simulação; `net/` mexer na física.

## 3. Contrato de entrada (input)

Toda fonte de controle entrega o mesmo objeto, sem revelar a origem:

```js
/** @typedef {{ steer:number, throttle:number, brake:number }} Input */
```

- `steer` ∈ [-1, 1], já filtrado, com zona morta, curva e limite de variação aplicados.
- `throttle`, `brake` ∈ [0, 1]; se `autoThrottle` estiver ligado, `throttle` vem 1 e o freio do jogador continua valendo.
- API exposta por `src/input/steering.js`:

```js
createInput({ bus, mode: 'tilt'|'touch'|'keyboard'|'auto' })
input.attach(container)        // monta pedais DOM (no-op para teclado)
input.sample(): Input          // leitura atual, chamada pela simulação a cada passo
input.destroy()
```

- `mode: 'tilt'` cai para `'touch'` automaticamente quando o sensor é negado ou ausente (A2).
- Calibração (`input/calibration.js`): `calibrate.neutral()`, `calibrate.range()`, `calibrate.recenter()`, `calibrate.state()`; persiste em `storage/save.js` (chave `calibration`).
- O renderizador só pode **ler** `input.visualSteer()` para girar o ícone do volante; não altera nada.
- Nenhum módulo além de `input/` lê `DeviceMotionEvent`.

## 4. Estado da simulação

```js
/** @typedef {Object} CarState
 *  id: string            // 'p1' jogador local, 'p2' remoto, 'b1'.. bots
 *  teamId: string        // id de teams.json
 *  seat: 1|2             // assento dentro da equipe (grid de 10)
 *  isLocal: boolean
 *  isRemote: boolean
 *  x, y: number          // metros
 *  heading: number       // rad
 *  vx, vy: number        // m/s no mundo
 *  speed: number         // m/s (módulo)
 *  steer: number         // -1..1 efetivo (já limitado pela física)
 *  throttle, brake: number
 *  gear: 1..8
 *  surface: 'asphalt'|'kerb'|'grass'|'gravel'|'wall'
 *  lap: number           // 0 antes de completar a 1ª volta
 *  checkpoint: number    // índice do último checkpoint passado
 *  progress: number      // metros percorridos na linha central (volta + fração)
 *  finished: boolean
 *  totalMs: number|null
 *  bestLapMs: number|null
 *  lastLapMs: number|null
 *  sectors: [number|null, number|null, number|null] // ms da volta corrente
 *  onTrack: boolean
 */

/** @typedef {Object} RaceState
 *  phase: 'lobby'|'countdown'|'racing'|'finished'
 *  laps: number          // 1..5, padrão 3
 *  startAtMs: number     // relógio do anfitrião (só multiplayer)
 *  lapTimes: number[]    // voltas concluídas do jogador local
 *  bestLapMs: number|null
 *  fastestLap: { carId:string, ms:number }|null
 *  positions: string[]   // carId em ordem de classificação
 *  seed: number
 */

/** @typedef {Object} SimState
 *  tick: number
 *  t: number                       // s
 *  cars: CarState[]                // 10 carros no grid
 *  localCarId: string
 *  race: RaceState
 */
```

## 5. API da simulação

```js
createSimulation({ track, teams, physics, participants, seed, laps })
sim.step()                  // avança exatamente STEP
sim.state(): SimState       // referência viva, não copiar por quadro
sim.reset({ seed?, laps? })
sim.setRemoteInput(carId, input)   // usado pela rede; não chama física remota
sim.setRemoteState(carId, snapshot) // estado recebido; interpolação é do render
sim.on(event, fn) / off
```

- `participants`: lista de `{ id, teamId, seat, getInput(): Input, isLocal, isRemote }`.
- Determinismo: mesma semente + mesmas entradas = mesmo estado final. Sorteios só via PRNG com semente (`core/config.js`).
- O anfitrião simula bots; o convidado simula só o próprio carro e recebe estados remotos.
- Simulação 2D; `elevation` é dado visual + multiplicador de velocidade (máx. ±2%).

## 6. Eventos (barramento único, `core/events.js`)

`bus.on(nome, fn)` / `bus.emit(nome, payload)`. Payloads:

| Evento | Payload | Quem emite |
|---|---|---|
| `sim:tick` | `{ tick, t }` | simulação (a cada passo; uso interno) |
| `race:countdown` | `{ secondsLeft }` | simulação |
| `race:start` | `{ startAtMs }` | simulação/main |
| `race:lap` | `{ carId, lap, lapMs, sectors:[ms,ms,ms] }` | simulação |
| `race:sector` | `{ carId, sector, ms }` | simulação |
| `race:finish` | `{ carId, totalMs, bestLapMs }` | simulação |
| `race:position` | `{ order: string[] }` | simulação (mudança de posição) |
| `car:surface` | `{ carId, surface }` | simulação (mudança de superfície) |
| `car:wall` | `{ carId, speedBefore }` | simulação |
| `input:changed` | `{ source, available }` | controles |
| `net:connected` | `{ role:'host'|'guest', peerName }` | rede |
| `net:message` | `{ msg }` | rede (já decodificado) |
| `net:disconnected` | `{ reason }` | rede |
| `net:unstable` | `{ msSinceLastPacket }` | rede |
| `ui:screen` | `{ name, params }` | UI |
| `save:changed` | `{ key }` | storage |

Regra: evento é notificação; nunca substitui leitura de estado no laço de simulação.

## 7. Contrato do renderizador

A visão é **cockpit em 3D** (three.js em `vendor/`), decisão registrada em `docs/decisoes.md`.

```js
createRenderer({ canvas, bus, teams, track })
renderer.resize(w, h, dpr)          // dpr limitado a 2
renderer.setCameraMode('cockpit'|'north')  // padrão cockpit
renderer.frame(prev: SimState, cur: SimState, alpha: number)  // desenha interpolado
renderer.setLocalCarId(id)
renderer.attachHud(container)       // HUD (posição, volta, tempo, vel., marcha, minimapa)
renderer.showSplash(state)          // 'loading'|'ready'|'error'
renderer.dispose()
```

- Só lê estado; nunca escreve em `sim`.
- Interpolação: `alpha = accumulator / STEP`.
- HUD é responsabilidade de `render/`; botões de pedal são DOM em `input/touch.js`.
- Falha de WebGL: chamar `bus.emit('ui:error', { code:'webgl' })` em vez de tela preta.

## 8. Contrato de UI, router e `main.js`

- `src/ui/router.js`: `createRouter({ bus, container })`, `router.go(name, params)`, telas registradas em `ui/screens/`.
- Telas obrigatórias: `splash`, `menu`, `pairing`, `team`, `calibration`, `grid`, `race`, `result`, `settings`.
- `main.js` é o único que cria simulação, renderizador, input e rede, e liga tudo pelo `bus`. Nenhuma regra de corrida aqui.
- Splash: só mostra "Toque para começar" depois que `assets + data + track + car + audio` estiverem prontos (5 luzes, mín. 0,4 s cada); o toque dispara `requestPermission` de movimento, áudio, fullscreen, orientação e Wake Lock (A1, A2).
- Controles de tela (pedais, volante) só aparecem na tela `race`.

## 9. Protocolo de rede (WebRTC)

### 9.1 Canais e papéis

- `state`: `RTCDataChannel` não confiável, sem ordem (`ordered:false, maxRetransmits:0`).
- `reliable`: canal confiável e ordenado para eventos.
- Sala: código de 5 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sem 0/O/1/I), prefixo `pdk-`.
- Nome do jogo em todo texto visível, manifest e título da página: **Paddock** (`short_name` "Paddock").
- STUN: `stun:stun.l.google.com:19302`, `stun:stun.cloudflare.com:3478`. Sem TURN na V1.
- Anfitrião simula bots e envia `bots`; convidado não simula bots.

### 9.2 Mensagens confiáveis (JSON com `type`)

| type | Campos | Quando |
|---|---|---|
| `hello` | `v` (protocolo, 1), `name` | 1x ao conectar |
| `seat` | `teamId`, `seat`, `ready` | a cada mudança |
| `lobby` | `seats:[{carId,teamId,seat,human:boolean,name}]`, `laps`, `botDifficulty`, `seed` | anfitrião, a cada mudança |
| `start` | `startAtMs` (relógio do anfitrião) | 1x |
| `lap` | `carId`, `lap`, `lapMs`, `sectors` | por volta |
| `finish` | `carId`, `totalMs` | 1x por jogador |
| `bye` | `reason` | ao sair |
| `ping`/`pong` | `t0`,`t1`,`t2` (ms, relógio do remetente) | a cada 2 s, canal não confiável |

Diferença de relógio (convidado): `offset = ((t1 - t0) + (t2 - t3)) / 2`, com `t3` = recebimento do pong no anfitrião; usar mediana das últimas 5 amostras.

### 9.3 Pacote `state` (binário, 18 bytes, 30 Hz)

| Campo | Tipo | Escala |
|---|---|---|
| type | u8 = 1 | — |
| v | u8 = 1 | — |
| t | u16 | ms mod 65536 |
| x | i32 | centímetros |
| y | i32 | centímetros |
| heading | i16 | milirradianos |
| speed | i16 | cm/s |
| lap | u8 | — |
| checkpoint | u8 | — |

### 9.4 Pacote `bots` (binário, 20 Hz, do anfitrião)

`u8 type=2, u8 v=1, u8 count`, depois por carro: `u8 index, i32 x_cm, i32 y_cm, i16 heading_mrad, i16 speed_cms` = 12 bytes/carro.

### 9.5 Regras

- Rede nunca altera `sim` diretamente: entrega por `bus` (`net:message`) e `main.js` decide.
- Carro remoto: desenho com atraso de 100 ms, interpolação entre os 2 últimos pacotes, extrapolação de até 250 ms.
- Sem pacote por 2 s → `net:unstable`; 5 s do convidado → anfitrião assume bot; 5 s do anfitrião → corrida encerra com resultado parcial.
- Protocolo versionado: mensagem com `v` diferente → aviso "versões diferentes" e encerra.

## 10. Save (storage)

```js
{ saveVersion: 1,
  calibration: { neutralDeg, spanDeg, invert, savedAt },
  settings: { sensitivity, maxAngleDeg, deadZoneDeg, camera, audio, leftHanded, autoThrottle, debug },
  bestLaps: { [trackId]: ms },
  lastTeamId, lastMode,
  createdAt, updatedAt }
```

`schemaVersion` + `migrate(save)` obrigatória. Exportar/importar como arquivo JSON `.pdksave`.

## 11. Dados

### 11.1 `data/physics.json`

Todos os números de física moram aqui. Chaves obrigatórias (valores iniciais; ajustáveis nos testes):

```json
{
  "version": 1,
  "step": 0.008333333333333333,
  "car": {
    "wheelbase": 3.0,
    "steerMaxLowDeg": 30, "steerMaxHighDeg": 6, "steerMaxAtSpeed": 90,
    "topSpeed": 92, "accel": 14, "drag": 0.00042,
    "brakeDecel": 39.2, "brakeSteerPenalty": 0.25,
    "lateralGrip": 1.7, "downforceEffect": 0.00035,
    "steerRateLimit": 6
  },
  "surfaces": {
    "asphalt": { "grip": 1.00, "drag": 0.00, "effect": "none" },
    "kerb":    { "grip": 0.90, "drag": 0.05, "effect": "vibrate" },
    "grass":   { "grip": 0.45, "drag": 0.60, "effect": "slow" },
    "gravel":  { "grip": 0.30, "drag": 1.40, "effect": "stop" },
    "wall":    { "grip": null, "drag": null, "effect": "bounce", "speedLoss": 0.60 }
  },
  "race": { "lapsDefault": 3, "lapsMin": 1, "lapsMax": 5, "gridSize": 10 },
  "teams": { "statSum": 5.0 }
}
```

### 11.2 `data/teams.json`

Lista de 5 equipes, soma dos 5 multiplicadores = 5.00:

```json
{ "id": "string", "name": "string", "shortName": "3 letras",
  "colors": { "primary": "#RRGGBB", "secondary": "#RRGGBB", "accent": "#RRGGBB" },
  "stats": { "topSpeed": 1.00, "accel": 1.00, "brake": 1.00, "grip": 1.00, "downforce": 1.00 },
  "drivers": [], "career": { "budget": null, "reputation": null, "upgrades": null } }
```

### 11.3 `data/drivers.json`

```json
{ "id": "driver_01", "name": "A definir",
  "ratings": { "pace": null, "consistency": null, "racecraft": null }, "contract": null }
```

### 11.4 `data/tracks/intermares.json`

| Campo | Tipo | Observação |
|---|---|---|
| `id` | string | `"intermares"` |
| `approximate` | boolean | `true` enquanto o traçado não vier de imagem de referência |
| `centerline` | `[[x,y], ...]` | metros, fechado (último ponto ≠ primeiro) |
| `width` | `[[s0,s1,w], ...]` | largura por intervalo de amostras, 12–15 m |
| `kerbs` | `[{ side:"inner"|"outer", from, to }]` | índices de amostra |
| `runoff` | `[{ from, to, surface:"grass"|"gravel", width }]` | |
| `walls` | `[{ from, to, distance }]` | metros da borda |
| `sectors` | `[s1, s2]` | índices que fecham setores 1 e 2 |
| `startLine` | `{ index, grid:[{x,y,heading}] }` | grid preparado para 20 |
| `checkpoints` | `[{ index, x, y, heading }]` | a cada ~150 m |
| `elevation` | `[m0, m1, ...]` | por amostra |
| `pitLane` | `{ points:[[x,y],...], width }` | só desenho |

Pista de desenvolvimento: `data/tracks/teste.json` com o mesmo esquema, oval simples, para a fundação.

## 12. Qualidade e testes (contrato de aceite)

- Testes de cada pasta rodam com `node --test` (sem dependências externas).
- Simulação: determinismo, superfícies, volta com entradas gravadas.
- Pista: comprimento 4,309 km ±3%, fechamento, largura mínima 12 m, checkpoints em ordem.
- Protocolo: round-trip de cada mensagem; pacote truncado é ignorado.
- Playwright (QA) para splash < 1 s, fluxo de telas, offline e Contra o relógio.
- Critérios oficiais: A1–A12 da seção 12 da especificação; ver `docs/qa/criterios.md`.

## 13. Versionamento do jogo

`MAJOR.MINOR.PATCH` (SemVer): MINOR por marco entregue (0.1 fundação, 0.2 Intermares, 0.3 volante, 0.4 corrida solo, 0.5 multiplayer, 1.0 acabamento); PATCH para correção. Versão visível em `src/core/config.js` (`APP_VERSION`) e no rodapé do menu; o service worker usa a versão no nome do cache.
