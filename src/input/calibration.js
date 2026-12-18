/**
 * Esboço da calibração em dois passos. Sem gravar no aparelho (isso é o M3).
 * neutral: celular reto. range: giro à direita (sentido e ângulo). recenter: só o neutro.
 */

export function createCalibration() {
  const state = {
    neutral: null,
    range: null,
    persisted: false,
  };

  return {
    neutral(sample = { angle: 0 }) {
      state.neutral = { ...sample };
      return state.neutral;
    },
    range(sample = { angle: 60, sign: 1 }) {
      state.range = { ...sample };
      return state.range;
    },
    recenter(sample = { angle: 0 }) {
      state.neutral = { ...sample };
      return state.neutral;
    },
    state() {
      return {
        neutral: state.neutral ? { ...state.neutral } : null,
        range: state.range ? { ...state.range } : null,
        ready: state.neutral != null && state.range != null,
        persisted: false,
      };
    },
  };
}
