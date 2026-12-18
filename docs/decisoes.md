# Decisões do projeto

Formato: data — decisão — motivo — reversível?

## 2026-12-17

**D1. Repositório e git flow.** O projeto passa a viver em `https://github.com/victorfdsantos/paddock-racer-game` com `main` (produção), `staging` (homologação) e `develop` (integração). Trabalho em `feature/<pasta>-<tema>` a partir de `develop`; entrega `develop → staging → main` com tag na `main`. Detalhes em `docs/git-flow.md`.
Motivo: pedido do usuário; permite testar no celular antes de publicar.
Reversível: sim (troca de política de branch).

**D2. Visão do jogo: cockpit 3D.** A câmera é de dentro do carro (halo, bico e rodas dianteiras à vista), em three.js. A especificação (seção 3) ainda descreve Canvas 2D visto de cima, mas o pacote de arte entregue pelo usuário (`volante-gp-splash`, LEIA-ME: "visão única de câmera: cockpit") e as especificações de time já fixam cockpit 3D.
Motivo: o material mais recente do próprio usuário define cockpit; refazer a arte depois custaria mais.
Reversível: não (muda a pilha de render). O usuário pode vetar agora; a interface `renderer` em `docs/contratos.md` isola a troca.

**D3. Nome do jogo: Paddock.** Definido pelo usuário em 2026-12-17 ("o nome do jogo sera Paddock"). Substitui o nome de trabalho "Volante GP" em todo texto visível, título, manifest, logo e ícones. Identificadores técnicos acompanham: prefixo de sala `pdk-`, arquivo de save `.pdksave`. O pacote de arte `volante-gp-splash` continua como fonte da cena de cockpit, paleta e estrutura; o logotipo e as imagens de abertura são refeitos pelo Designer com a marca PADDOCK.
Reversível: não (nome escolhido pelo usuário).

**D4. Equipes renomeadas.** As 5 equipes mantêm cores e atributos, mas recebem nomes 100% originais propostos pelo dono de pista e dados; os nomes da especificação (Ariferra, McRenla, Desmerce, Bluebull, Wallaces) soam como trocadilhos de equipes reais e reprovariam A12.
Reversível: sim (edição de `teams.json`).

**D5. Sem backend, hospedagem estática.** GitHub Pages servindo `main`. Enquanto não houver Pages configurado, o preview é local. Sem TURN na V1 (conforme especificação).
Reversível: sim.

**D6. Versão por marco.** 0.1 fundação, 0.2 Intermares, 0.3 volante, 0.4 corrida solo, 0.5 multiplayer, 1.0 acabamento; tag `vX.Y.Z` na `main` e `vX.Y.Z-rc.N` na `staging` (ver `docs/git-flow.md`).
Reversível: sim.

**D7. Conteúdo do pacote de splash.** O kit `volante-gp-splash` é a fonte da arte de abertura e dos ícones; o Designer o integra em `assets/` e `design/` e reconcilia com a paleta `#0B0D12` / `#D6232A` / `#FF3B3B`.
Reversível: sim.

**D10. Som dos carros procedural (WebAudio).** Pedido do usuário em 2026-12-17. Não há engenheiro de áudio no time; a tarefa fica com o UI/PWA (já dono do desbloqueio de áudio no toque da splash), em `src/audio/`. O motor é sintetizado em tempo real (osciladores harmônicos + ruído filtrado) com rotação simulada que depende do acelerador, da velocidade e da marcha 1–8 (só visual, seção 6), para soar natural: sobe rápido ao acelerar, cai ao aliviar/frear, sem estalos nas trocas. Efeitos também sintetizados: freiada (chiado/atrito conforme o freio), batida no muro (impacto grave abafado + perda de motor), zebra (vibração rápida), grama e brita (ruído e arrasto), ronco curto no toque inicial e contagem/semáforo se barato. Sem gravações de terceiros por padrão: 100% original, offline, sem licenças; se o resultado sintetizado não soar natural o suficiente, o agente propõe ao PM usar amostras CC0 com licença registrada em `assets/audio/`. Mudo/volume nas configurações, respeitando o desbloqueio de áudio no toque. Liberado em paralelo ao QA do rc.1; entra no próximo rc.
Reversível: sim (pode ser trocado por amostras gravadas depois).

**D9. Git centralizado no PM (correção de processo).** Em 2026-12-17 vários agentes rodaram `git checkout`/`stash` no mesmo diretório e os commits viraram uma fila só; recuperado movendo `develop` para `1081879`, que contém arte, render, UI, controles e os documentos já revisados. A partir daqui agentes não alteram estado do git; o PM commita por pasta e cuida de branches, merges e tags. Regra escrita em `docs/git-flow.md`.
Reversível: sim.

**D8. Pista de desenvolvimento.** `data/tracks/teste.json` (oval simples) existe só para a fundação; não entra no menu do jogo.
Reversível: sim.

**D11. Artes originais do usuário para splash e menu (referência visual).** Em 2026-12-17 o usuário enviou `Paddock splash e menu principal-project.zip` (export com 5 pranchetas 1920×1080: fundo, carro frontal paramétrico, splash carregando, splash "toque para começar" e menu principal) e apontou que o menu está bonito. As artes ficam arquivadas em `design/referencias/splash-menu-artes-originais/` como referência oficial de layout, paleta e ilustração (5 carros coloridos vistos de frente, faixa vermelha diagonal, botões em caixa alta com o ativo branco e barra vermelha, chips no topo, rodapé). O UI/PWA aplica o menu em T1.9; só entram informações reais: "Contra o relógio" é o botão ativo (é o que funciona no rc), "Corrida a dois" fica desabilitado com "em breve" (M5), "Calibrar volante" e "Configurações" funcionam; chips de sensor/sala e rodapé só aparecem se refletirem estado real (não anunciar Intermares/M2 nem "volante calibrado" sem calibração). Fontes Orbitron e Barlow Condensed (OFL) empacotadas localmente para funcionar offline, ou fallback seguro. Hooks de teste preservados (`.menu-screen`, `[data-action="time-trial"]`, `[data-action="settings"]`). A splash segue a arte do usuário numa passagem posterior, mantendo os tempos de A1. O rc.1 sai com o menu atual; o menu novo entra no rc.2.
Reversível: sim (o layout pode ser ajustado ou revertido).