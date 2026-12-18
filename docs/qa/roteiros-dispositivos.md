# Roteiros para os aparelhos reais — Paddock (Xiaomi HyperOS e iPhone 17)

Dono: QA. Versão 0.1 — 2026-12-17. Complementa `docs/qa/criterios.md`.
Objetivo: roteiros curtos para o usuário executar no próprio celular. O QA pede **só o resultado**; foto, vídeo ou print do painel de depuração apenas quando indicado.

## Antes de começar

- Aparelhos: **Xiaomi com HyperOS** (Chrome) e **iPhone 17** (Safari). Se o iPhone estiver com bloqueio de rotação ligado, desligue em Ajustes → Tela de Início e Bloqueio de Rotação, ou gire o aparelho fisicamente conforme o roteiro.
- Abra sempre o **link HTTPS** que o PM enviar no chat (não invente endereço; em `localhost` os sensores e o service worker não funcionam no celular).
- Para os roteiros a dois: os dois celulares na **mesma rede Wi-Fi**.
- Instalar na Tela de Início (quando o roteiro pedir): no iPhone, Compartilhar → Adicionar à Tela de Início; no Xiaomi, menu do Chrome → Instalar app.
- Painel de depuração: Configurações → ligar “Painel de depuração”. No painel devem aparecer tempo de carregamento, ângulo bruto, ângulo filtrado, esterçamento e contador de quadros por segundo (fps).
- Como responder (copiar, preencher e enviar no chat): `Aparelho: ... / Roteiro: Rn / Resultado: ... / Números: ...` e anexar a mídia pedida. Se algo falhar, diga o que apareceu na tela, mesmo que pareça óbvio.

Legenda de quando cada roteiro vale: **[M1]** já dá para rodar na fundação; **[M3]** volante/calibração; **[M4]** corrida solo; **[M5]** multiplayer; **[M6]** acabamento/offline.

---

## R1 — Splash: tempo e primeiro toque [M1] — Xiaomi e iPhone

Critérios: A1 (e A12 quanto ao nome).
1. Feche a aba do jogo e abra o link de novo. Com o cronômetro do celular, meça do toque até aparecer a imagem do splash (logo/fundo).
2. Espere aparecer o texto de início. Conte quanto tempo levou desde a abertura e diga se as 5 luzes acenderam uma a uma.
3. Tire **foto** da tela quando o texto aparecer e copie exatamente o texto do botão.
4. Toque no texto e responda: pediu permissão de movimento? Foi para calibração ou direto ao menu?
5. Feche e abra mais uma vez (agora com cache) e repita o tempo.

Enviar: tempo da 1ª e da 2ª abertura, foto do convite, texto exato do botão, o que aconteceu no toque.

## R2 — Permissão negada de propósito [M3] — iPhone; conferência no Xiaomi

Critério: A2.
1. No iPhone, feche a aba e abra o jogo. Toque no convite.
2. Quando o Safari pedir acesso ao movimento, toque em **Não Permitir**.
3. Vá ao menu: diga se apareceu um aviso e qual; entre na corrida e tente dirigir usando os **botões de direção por toque** (esquerda/direita).
4. No Xiaomi: abra o jogo e diga se o pedido de permissão aparece (não deve aparecer) e se os botões de direção funcionam.

Enviar: print do aviso (iPhone) e resposta “botões de direção funcionam: sim/não” nos dois.

## R3 — Calibração e números do volante [M3] — Xiaomi e iPhone

Critérios: A3.
1. Menu → Calibração. Segure o celular reto (paisagem) e toque em “Segure reto e toque”.
2. Gire para a direita até onde achar confortável e toque no segundo passo.
3. Ligue o painel de depuração e entre na corrida.
4. Deixe o celular **parado** por 10 s e leia o menor e o maior valor de esterçamento (oscilação).
5. Gire **60°** para a direita e leia o esterçamento final (deve ficar entre 0,95 e 1,00).

Enviar: **print ou foto do painel** parado e girado a 60°, com os valores de ângulo bruto, filtrado e esterçamento; diga qual aparelho.

## R4 — Sentido do giro nas duas paisagens [M3] — Xiaomi e iPhone

Critério: A4.
1. Calibre como no R3. Segure o celular na paisagem com a câmera/furo à **esquerda**.
2. Gire para a **direita** e veja o carro e o ícone do volante: devem virar para a direita.
3. Gire o corpo 180° (agora na paisagem com a câmera/furo à **direita**) e repita o giro para a direita.

Enviar: resultado (certo/errado) em cada uma das duas paisagens; **vídeo curto** (5–10 s) de cada paisagem.

## R5 — Corrida de 3 voltas e fps [M4 / M5] — Xiaomi e iPhone

Critério: A5 (número real por aparelho).
1. Ligue o painel de depuração. Entre em Contra o relógio com **3 voltas** e cronometre a corrida.
2. Jogue as 3 voltas completas (divida a atenção: precisamos do número do contador e da duração).
3. Ao terminar, tire **print do painel/resultado** com o contador de quadros e anote quantos fps o jogo mostrou e quantos segundos durou.

Enviar: fps mostrado, duração, aparelho, print do resultado. (No multiplayer o mesmo vale para o R8.)

## R6 — Volta limpa por equipe [M4] — um aparelho basta

Critério: A6.
1. No Contra o relógio, jogue 3 voltas com uma equipe, sem sair da pista. Anote os melhores tempos de volta e o tempo total.
2. Repita para as outras 4 equipes (mesma semente/piloto, se o jogo permitir). São 5 corridas curtas.

Enviar: print do resultado de cada equipe (ou lista dos tempos totais e melhores voltas).

## R7 — Atalho pela grama não conta volta [M4] — um aparelho

Critério: A7.
1. No Contra o relógio, dê uma volta normal e confirme que a volta contou.
2. Na volta seguinte, corte a pista pela grama para pular checkpoints e cruze a linha de chegada.
3. Diga o que o HUD mostrou (a volta contou ou não) e depois complete uma volta válida.

Enviar: resultado da volta cortada (contou/não contou) e print do HUD/resultado.

## R8 — Pareamento a dois e corrida de 3 voltas [M5] — Xiaomi + iPhone, duas rodadas

Critérios: A8, A9 (parte normal), A5 no multiplayer.
1. Na mesma Wi-Fi, menu → Pareamento. O **Xiaomi** cria a sala; cronometre do toque em “Criar sala” até a tela do grid, entrando pelo **link** (convidado toca no link). Anote o código e o tempo.
2. Repita entrando pelo **QR** (iPhone lê o QR) e anote o tempo.
3. Escolham equipes diferentes, calibrem, fiquem “Pronto” e o anfitrião inicia. Joguem as **3 voltas**.
4. Troquem os papéis: agora o **iPhone** é anfitrião (as duas formas de entrar de novo).
5. Em cada rodada, olhem o contador de fps dos dois e se o carro do outro aparece suave (sem pular).

Enviar: tempos do menu ao grid (link e QR, nas duas rodadas), print do resultado, fps de cada aparelho e resposta “sem trancos: sim/não”.

## R9 — Derrubar a conexão no meio da corrida [M5] — Xiaomi + iPhone

Critério: A9.
1. Comecem uma corrida a dois como no R8 (3 voltas).
2. Por volta de 20 s de corrida, no **convidado**, ative o modo avião (ou desligue o Wi-Fi). Cronometre: quanto tempo até aparecer “Conexão instável”? E depois até o aviso/resultado parcial? O que o anfitrião vê?
3. Faça outra corrida e desta vez derrube a conexão no **anfitrião**. O que o convidado vê? Quanto tempo até o aviso e o resultado parcial?

Enviar: quem derrubou, tempos até cada aviso (alvo: aviso ≤ 2 s, bot/resultado ≤ 5 s), **prints ou vídeo** das duas telas.

## R10 — Funciona sem internet depois do primeiro acesso [M6] — Xiaomi e iPhone

Critério: A10.
1. Com internet, abra o jogo e instale na Tela de Início (veja “Antes de começar”). Abra uma vez pelo ícone instalado.
2. Ative o **modo avião**.
3. Abra o jogo pelo ícone instalado, vá ao menu e entre em Contra o relógio. Complete ao menos uma volta.

Enviar: abre offline: sim/não; dá para jogar offline: sim/não; print da tela inicial e do HUD; aparelho.

## R11 — Fechar e reabrir: calibração e configurações [M3 / M4] — Xiaomi e iPhone

Critério: A11.
1. Calibre, mude a sensibilidade, a câmera e o modo canhoto (ou outra configuração visível). Anote os valores.
2. **Feche o app de verdade**: no Xiaomi, remova das recentes; no iPhone, deslize para cima.
3. Reabra e confira se a calibração e os valores continuam iguais.

Enviar: foto/seleção antes e depois (ou “manteve: sim/não” para cada item).

## R12 — Identidade: nomes, logos e pinturas [M1 e M6] — Xiaomi e iPhone

Critério: A12 (revisão visual).
1. Passe por splash, menu, configurações, pareamento, escolha de equipe, calibração, corrida/HUD e resultado.
2. Olhe com atenção nomes, logos, ícones, cores e pinturas dos carros. Diga se algo lembra uma equipe, marca, patrocinador ou campeonato **real** (mesmo que pareça só parecido).
3. Se não reconhecer nada, responda “nada reconhecido”.

Enviar: “nada reconhecido” ou o nome do que lembrou + tela + print; nome exibido no jogo (deve ser **Paddock**, não “Volante GP”).

## R13 — Resistência, notificação e giro contínuo [M5 / M6] — Xiaomi e iPhone

Testes manuais da seção 12.
1. Comecem uma corrida a dois de longa duração e girem o celular como volante por 10 minutos seguidos, variando os lados.
2. No meio, recebam uma notificação (mensagem ou chamada) em um dos aparelhos.
3. Observem: a tela apagou? A conexão caiu? O jogo voltou ao normal depois da notificação? O giro continuou funcionando?
4. Repitam com um dos celulares em **modo economia de bateria**.

Enviar: duração real, respostas (tela apagou/conexão caiu/voltou/giro ok) por aparelho e prints dos avisos, se houver.

---

## O que cada roteiro cobre

| Roteiro | Critério | Quando |
|---|---|---|
| R1 | A1 (e A12 nome) | M1 |
| R2 | A2 | M3 |
| R3, R4 | A3, A4 | M3 |
| R5, R6, R7 | A5, A6, A7 | M4 (R5 também em M5) |
| R8, R9 | A8, A9 | M5 |
| R10 | A10 | M6 |
| R11 | A11 | M3/M4 |
| R12 | A12 | M1 e revisão final M6 |
| R13 | testes manuais da seção 12 (A5, A9, A11) | M5/M6 |
