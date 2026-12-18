import { createRouter } from './ui/router.js';
import { createSplashScreen } from './ui/screens/splash.js';
import { createMenuScreen } from './ui/screens/menu.js';
import { createSettingsScreen } from './ui/screens/settings.js';
import { createRaceScreen } from './ui/screens/race.js';
import { createCalibrationScreen } from './ui/screens/calibration.js';
import { createPairingScreen } from './ui/screens/pairing.js';
import { createTeamScreen } from './ui/screens/team.js';
import { createGridScreen } from './ui/screens/grid.js';
import { createResultScreen } from './ui/screens/result.js';
import { loadSave } from './storage/save.js';
import { createAudio } from './audio/audio.js';

function createFallbackBus() {
  const listeners = new Map();
  return {
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => listeners.get(event)?.delete(fn);
    },
    off(event, fn) {
      listeners.get(event)?.delete(fn);
    },
    emit(event, payload) {
      listeners.get(event)?.forEach((fn) => fn(payload));
    }
  };
}

async function optionalImport(path) {
  try {
    return await import(path);
  } catch {
    return null;
  }
}

async function bootstrap() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const coreEvents = await optionalImport('./core/events.js');
  const coreConfig = await optionalImport('./core/config.js');
  const bus = coreEvents?.createBus ? coreEvents.createBus() : createFallbackBus();
  const appVersion = coreConfig?.APP_VERSION || '0.1.0';
  const step = coreConfig?.STEP || 1 / 120;
  const loadJSON = coreConfig?.loadJSON || (async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Falha ao carregar ${url}`);
    return res.json();
  });

  const container = document.getElementById('app');
  const router = createRouter({ bus, container });
  const save = loadSave();
  const audio = createAudio({ bus, settings: save.settings });

  bus.on('audio:settings', (s) => {
    audio.setMuted(s.audio === false);
    if (typeof s.volume === 'number') audio.setVolume(s.volume);
  });

  function loadResources() {
    const fontsReady = document.fonts?.ready ? document.fonts.ready : Promise.resolve();
    const jsonReady = Promise.all([
      loadJSON('./data/teams.json').catch(() => null),
      loadJSON('./data/physics.json').catch(() => null)
    ]);
    const trackReady = loadJSON('./data/tracks/intermares.json').catch(() => loadJSON('./data/tracks/teste.json').catch(() => null));
    const carReady = Promise.resolve();
    const audioReady = Promise.resolve();
    return [fontsReady, jsonReady, trackReady, carReady, audioReady];
  }

  async function startRace({ canvas, hud, notice }) {
    const [simMod, renderMod, inputMod, trackMod] = await Promise.all([
      optionalImport('./sim/race.js'),
      optionalImport('./render/renderer.js'),
      optionalImport('./input/steering.js'),
      optionalImport('./track/track-loader.js')
    ]);

    if (!simMod?.createSimulation || !renderMod?.createRenderer || !inputMod?.createInput) {
      if (notice) {
        notice.hidden = false;
        notice.textContent = 'Modulos de simulacao, render ou controles ainda em construcao.';
      }
      return () => {};
    }

    const [teams, physics] = await Promise.all([
      loadJSON('./data/teams.json'),
      loadJSON('./data/physics.json')
    ]);
    const loadTrackFn = trackMod?.loadTrack
      ? (url) => trackMod.loadTrack(url)
      : (url) => loadJSON(url);
    const track = await loadTrackFn('./data/tracks/intermares.json').catch(() =>
      loadTrackFn('./data/tracks/teste.json')
    );

    const teamId = save.lastTeamId || teams?.[0]?.id || 'equipe_1';
    const input = inputMod.createInput({ bus, mode: 'touch', settings: save.settings, target: window });
    input.attach?.(hud);
    const participants = [{ id: 'p1', teamId, seat: 1, isLocal: true, getInput: () => input.sample() }];
    let botIdx = 1;
    for (const t of teams || []) {
      for (const seat of [1, 2]) {
        if (t.id === teamId && seat === 1) continue;
        participants.push({ id: `b${botIdx++}`, teamId: t.id, seat, isLocal: false });
      }
    }

    const sim = simMod.createSimulation({
      track,
      teams,
      physics,
      participants,
      seed: Date.now() & 0xffff,
      laps: physics?.race?.lapsDefault ?? 3
    });

    const renderer = renderMod.createRenderer({ canvas, bus, teams, track, input, debug: save.settings.debug });
    renderer.attachHud?.(hud);
    renderer.setLocalCarId?.('p1');

    const onResize = () => {
      renderer.resize?.(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2));
    };
    onResize();
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastMs = performance.now();
    let accumulator = 0;
    let prevState = sim.state();

    function frame(nowMs) {
      const dt = Math.min((nowMs - lastMs) / 1000, 0.1);
      lastMs = nowMs;
      accumulator += dt;

      while (accumulator >= step) {
        prevState = sim.state();
        sim.step();
        accumulator -= step;
      }

      const alpha = accumulator / step;
      const curState = sim.state();
      renderer.frame(prevState, curState, alpha);
      audio.update(curState, dt);
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      audio.silence();
      input.destroy?.();
      renderer.dispose?.();
    };
  }

  router.register('splash', (ctx) => createSplashScreen({
    ...ctx,
    loadResources,
    save,
    onBeforeComplete: () => audio.unlock({ playRev: true })
  }));
  router.register('menu', (ctx) => createMenuScreen({ ...ctx, version: appVersion }));
  router.register('settings', createSettingsScreen);
  router.register('race', (ctx) => createRaceScreen({ ...ctx, startRace }));
  router.register('calibration', createCalibrationScreen);
  router.register('pairing', createPairingScreen);
  router.register('team', createTeamScreen);
  router.register('grid', createGridScreen);
  router.register('result', createResultScreen);

  router.go('splash');
}

bootstrap();
