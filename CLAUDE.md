# Paddock

Raiz do projeto: `C:\Users\Naca\OpenBot\Shared\Paddock`

Jogo de corrida em primeira pessoa (cockpit), PWA instalavel e offline, multiplayer entre dois celulares por WebRTC, alvo Xiaomi (HyperOS) e iPhone.

## Onde esta o que
- `docs/agentes/` — especificacao de cada agente do time: papel, pastas de que e dono, entregas e regras. Leia a sua antes de agir.
- `docs/contratos.md` — contratos tecnicos do jogo. Quem mantem e o PM. Ainda nao escrito.
- `docs/backlog.md`, `docs/decisoes.md` — PM.
- `docs/qa/` — QA.
- `src/`, `data/`, `assets/`, `design/`, `vendor/`, `tests/` — codigo, dados e arte, cada pasta com o dono definido em `docs/agentes/`.

## Regras do projeto
- Nenhum agente edita pasta de outro sem o PM pedir.
- Arte e conteudo 100% originais: nada de nomes, logotipos ou pinturas reais.
- Todo valor numerico de fisica mora em `data/physics.json`.

## Pendente
A especificacao funcional completa (secoes 4 a 13, citadas pelos agentes e pelos criterios A1 a A12) ainda nao esta neste projeto. Ate ela chegar, nenhum agente inventa requisito: o PM pergunta ao usuario.
