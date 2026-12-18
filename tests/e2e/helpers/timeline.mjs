// Interpreta as amostras gravadas por helpers/splash-recorder.mjs.
// Funcao pura, sem DOM: facil de testar e de reaproveitar em outros cenarios.

/**
 * @param {Array<{at:number, splashVisible:boolean, lightCount:number, lit:boolean[], promptVisible:boolean, promptText:string}>} samples
 */
export function analisarTimeline(samples) {
  const lista = Array.isArray(samples) ? samples : [];
  let splashAtMs = null;
  let promptAtMs = null;
  let promptText = '';
  let lightCount = 0;
  const lightsOnAtMs = [null, null, null, null, null];
  let prevLit = [false, false, false, false, false];
  let promptApareceuAntesDasCinco = false;

  for (const s of lista) {
    if (splashAtMs === null && s.splashVisible) splashAtMs = s.at;
    if (typeof s.lightCount === 'number') lightCount = Math.max(lightCount, s.lightCount);
    const lit = Array.isArray(s.lit) ? s.lit : [];
    for (let i = 0; i < 5; i += 1) {
      const agora = Boolean(lit[i]);
      if (agora && !prevLit[i] && lightsOnAtMs[i] === null) lightsOnAtMs[i] = s.at;
    }
    const todasJaAcenderam = lightsOnAtMs.every((t) => t !== null);
    if (s.promptVisible) {
      if (!todasJaAcenderam) promptApareceuAntesDasCinco = true;
      if (promptAtMs === null) {
        promptAtMs = s.at;
        promptText = s.promptText || '';
      }
    }
    prevLit = [0, 1, 2, 3, 4].map((i) => Boolean(lit[i]));
  }

  const intervalosLuzesMs = [];
  for (let i = 1; i < 5; i += 1) {
    if (lightsOnAtMs[i] !== null && lightsOnAtMs[i - 1] !== null) {
      intervalosLuzesMs.push(lightsOnAtMs[i] - lightsOnAtMs[i - 1]);
    }
  }

  return {
    totalAmostras: lista.length,
    splashAtMs,
    lightCount,
    lightsOnAtMs,
    todasAsCincoAcenderam: lightsOnAtMs.every((t) => t !== null),
    intervalosLuzesMs,
    promptAtMs,
    promptText,
    promptApareceuAntesDasCinco,
    // Quanto tempo passou entre a 5a luz acender e o convite aparecer (null se incompleto).
    esperaDepoisDaQuintaLuzMs:
      promptAtMs !== null && lightsOnAtMs[4] !== null ? promptAtMs - lightsOnAtMs[4] : null,
    // Splash -> convite: tempo total de abertura medido dentro da pagina.
    aberturaAteConviteMs: promptAtMs !== null && splashAtMs !== null ? promptAtMs - splashAtMs : null
  };
}
