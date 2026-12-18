# Volante GP (projeto Paddock)

Jogo de corrida em primeira pessoa (cockpit) para dois celulares: PWA offline, multiplayer direto por WebRTC, sem servidor. Alvo: Xiaomi (HyperOS/Chrome) e iPhone (Safari).

## Documentos

- `docs/especificacao-v1.docx` — especificação funcional da V1 (fonte dos requisitos).
- `docs/contratos.md` — contratos técnicos (entrada, simulação, eventos, render, rede, dados, save).
- `docs/backlog.md` — marcos e tarefas.
- `docs/decisoes.md` — decisões do PM.
- `docs/git-flow.md` — branches, releases e versões.
- `docs/agentes/` — papel e pastas de cada dono.

## Rodar

Ainda não há build. Servidor estático local na raiz:

```
npx serve .
```

Abre em `http://localhost:3000`. Em celular, sensores exigem HTTPS.

## Estrutura

```
index.html, manifest.webmanifest, sw.js
src/{core,input,sim,track,render,net,ui,storage}
data/{teams.json,drivers.json,physics.json,tracks/}
assets/, design/, vendor/, tests/, docs/
```

## Versão

0.1.0 em desenvolvimento (marco fundação). Tags de release ficam na `main`.
