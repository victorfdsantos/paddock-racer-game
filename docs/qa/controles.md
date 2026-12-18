# Roteiro de aparelho — controles do Paddock (M1, teclado)

O volante por inclinação e a calibração gravada ficam para o marco M3. Neste marco o aparelho só precisa provar o plano B por teclado e que os pedais não quebram o toque.

## Teclado (A4 neste marco)

1. Abrir a corrida com `createInput({ mode: 'keyboard' })`.
2. Sem tecla: carro reto, sem acelerar e sem frear.
3. Seta direita ou D: vira à direita. Soltar: volta ao reto na hora.
4. Seta esquerda ou A: vira à esquerda.
5. W ou seta para cima: acelera. S ou seta para baixo: freia.
6. A e D juntos: reto. Soltar as duas: continua reto.

## Pedais (esboço)

1. Toque na metade direita, longe de 24 px da borda: acelera.
2. Metade esquerda: freia.
3. Os dois dedos ao mesmo tempo: acelera e freia juntos.
4. Modo canhoto: os lados trocam.
5. Toque na faixa de 24 px da borda: não conta.

## Fora deste roteiro

- Giro de 60° = esterçamento 1,0 (A3) e permissão do iPhone (A2): M3, com painel de depuração.
- Sensor negado deve cair para toque. No M1 isso só está coberto por teste automático (`sensorAvailable: false`).
