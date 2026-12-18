/**
 * Esboço dos pedais (M1). Polimento e volante por toque ficam no M3.
 * Acelerador à direita, freio à esquerda; modo canhoto inverte.
 * Margem de 24 px, vários ponteiros, touch-action: none.
 */

export {
  pedalFromPoint,
  pedalLayout,
  holdPedal,
  syncPedalsFromPointers,
  createPedalState,
} from './steering.js';
