const DEFAULT_TIMING = {
  logoFadeMs: 400,
  lightIntervalMs: 400,
  lightsOffMs: 2500,
  promptAtMs: 2900
};

export function createSplashController({
  timing = DEFAULT_TIMING,
  reducedMotion = false,
  isPortrait = () => false,
  loadGroups,
  onUnlock = async () => {},
  onComplete = () => {},
  onStateChange = () => {},
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id)
} = {}) {
  const timers = [];
  const state = {
    logoVisible: false,
    lights: [false, false, false, false, false],
    lightsExtinguished: false,
    loadedCount: 0,
    allLoaded: false,
    minTimeReached: false,
    ready: false,
    portrait: Boolean(isPortrait()),
    error: null,
    unlocking: false
  };

  function emit() {
    onStateChange({ ...state, lights: [...state.lights] });
  }

  function later(fn, ms) {
    const id = setTimer(fn, ms);
    timers.push(id);
    return id;
  }

  function clearAllTimers() {
    while (timers.length) {
      clearTimer(timers.pop());
    }
  }

  function checkReady() {
    if (state.allLoaded && state.minTimeReached && !state.error) {
      state.ready = true;
      emit();
    }
  }

  async function start() {
    clearAllTimers();
    state.error = null;
    state.ready = false;
    state.allLoaded = false;
    state.minTimeReached = false;
    state.lightsExtinguished = false;
    state.loadedCount = 0;
    state.lights = [false, false, false, false, false];
    state.logoVisible = true;
    emit();

    if (reducedMotion) {
      state.lights = [true, true, true, true, true];
      emit();
      later(() => {
        state.lights = [false, false, false, false, false];
        state.lightsExtinguished = true;
        state.minTimeReached = true;
        checkReady();
      }, timing.logoFadeMs);
    } else {
      for (let i = 0; i < 5; i += 1) {
        later(() => {
          if (!state.lightsExtinguished) {
            state.lights[i] = true;
            emit();
          }
        }, timing.logoFadeMs + i * timing.lightIntervalMs);
      }

      later(() => {
        state.lights = [false, false, false, false, false];
        state.lightsExtinguished = true;
        emit();
      }, timing.lightsOffMs);

      later(() => {
        state.minTimeReached = true;
        checkReady();
      }, timing.promptAtMs);
    }

    try {
      const groups = typeof loadGroups === 'function' ? loadGroups() : [];
      if (Array.isArray(groups) && groups.length > 0) {
        for (const groupPromise of groups) {
          await groupPromise;
          state.loadedCount += 1;
          emit();
        }
      }
      state.allLoaded = true;
      checkReady();
    } catch (err) {
      state.error = err?.message || 'Falha ao carregar recursos.';
      state.ready = false;
      emit();
    }
  }

  function setPortrait(portrait) {
    state.portrait = Boolean(portrait);
    emit();
  }

  async function handleTap() {
    if (!state.ready || state.portrait || state.unlocking || state.error) {
      return false;
    }
    state.unlocking = true;
    emit();
    try {
      await onUnlock();
      clearAllTimers();
      onComplete();
      return true;
    } catch (err) {
      state.unlocking = false;
      state.error = err?.message || 'Não foi possível iniciar.';
      emit();
      return false;
    }
  }

  function destroy() {
    clearAllTimers();
  }

  return {
    start,
    handleTap,
    setPortrait,
    destroy,
    getState: () => ({ ...state, lights: [...state.lights] })
  };
}

export async function unlockDeviceFeatures({ bus } = {}) {
  try {
    if (typeof globalThis.DeviceMotionEvent?.requestPermission === 'function') {
      const res = await globalThis.DeviceMotionEvent.requestPermission();
      bus?.emit?.('input:permission', { granted: res === 'granted' });
    }
  } catch {
    bus?.emit?.('input:permission', { granted: false });
  }

  try {
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      await ctx.close?.();
    }
  } catch {
    // Audio opcional
  }

  try {
    const el = globalThis.document?.documentElement;
    if (el?.requestFullscreen && !globalThis.document.fullscreenElement) {
      await el.requestFullscreen();
    }
  } catch {
    // Fullscreen opcional
  }

  try {
    if (globalThis.screen?.orientation?.lock) {
      await globalThis.screen.orientation.lock('landscape');
    }
  } catch {
    // Orientacao opcional
  }

  try {
    if (globalThis.navigator?.wakeLock?.request) {
      await globalThis.navigator.wakeLock.request('screen');
    }
  } catch {
    // Wake Lock opcional
  }
}

export function createSplashScreen({ bus, router, loadResources, save, onBeforeComplete }) {
  let controller = null;
  let root = null;
  let onResize = null;

  function isPortraitNow() {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth;
  }

  function render(state) {
    if (!root) return;
    const logo = root.querySelector('.splash-logo');
    const dots = root.querySelectorAll('.light-dot');
    const prompt = root.querySelector('.splash-prompt');
    const errBox = root.querySelector('.splash-error');
    const portraitBox = root.querySelector('.portrait-warning');

    if (logo) logo.classList.toggle('visible', state.logoVisible);
    dots.forEach((dot, idx) => dot.classList.toggle('on', Boolean(state.lights[idx])));
    if (prompt) {
      prompt.classList.toggle('ready', state.ready && !state.error);
      prompt.hidden = !state.ready || Boolean(state.error);
    }
    if (errBox) {
      errBox.hidden = !state.error;
      const msg = errBox.querySelector('.splash-error-msg');
      if (msg && state.error) msg.textContent = state.error;
    }
    if (portraitBox) {
      portraitBox.hidden = !state.portrait;
    }
  }

  return {
    mount(container) {
      const reduced = typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      container.innerHTML = `
        <div class="screen splash-screen" tabindex="0">
          <div class="splash-logo">PAD<span class="gp">DOCK</span></div>
          <div class="lights-row" aria-label="Luzes de largada">
            <span class="light-dot"></span>
            <span class="light-dot"></span>
            <span class="light-dot"></span>
            <span class="light-dot"></span>
            <span class="light-dot"></span>
          </div>
          <div class="splash-prompt" hidden>Toque para começar</div>
          <div class="splash-error" hidden>
            <div class="splash-error-msg">Falha ao carregar.</div>
            <button type="button" class="btn btn-primary" data-action="retry">Tentar de novo</button>
          </div>
          <div class="portrait-warning" hidden>
            <div>Gire o celular para a horizontal</div>
          </div>
        </div>
      `;
      root = container.querySelector('.splash-screen');

      controller = createSplashController({
        reducedMotion: reduced,
        isPortrait: isPortraitNow,
        loadGroups: loadResources,
        onUnlock: async () => {
          await unlockDeviceFeatures({ bus });
          await onBeforeComplete?.();
        },
        onComplete: () => {
          const firstRun = !save?.calibration?.savedAt;
          router.go(firstRun ? 'calibration' : 'menu');
        },
        onStateChange: render
      });

      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-action="retry"]')) {
          e.stopPropagation();
          controller.start();
          return;
        }
        controller.handleTap();
      });

      root.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          controller.handleTap();
        }
      });

      onResize = () => controller?.setPortrait(isPortraitNow());
      window.addEventListener('resize', onResize);

      controller.start();
    },
    unmount() {
      if (onResize) window.removeEventListener('resize', onResize);
      controller?.destroy();
      controller = null;
      root = null;
    }
  };
}
