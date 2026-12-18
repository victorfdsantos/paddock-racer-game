const STORAGE_KEY = 'paddock_save';
export const SAVE_VERSION = 1;

let memoryFallback = null;

export function createDefaultSave(now = Date.now()) {
  return {
    saveVersion: SAVE_VERSION,
    calibration: {
      neutralDeg: 0,
      spanDeg: 45,
      invert: false,
      savedAt: null
    },
    settings: {
      sensitivity: 1.0,
      maxAngleDeg: 45,
      deadZoneDeg: 3,
      camera: 'cockpit',
      audio: true,
      volume: 0.8,
      leftHanded: false,
      autoThrottle: false,
      debug: false
    },
    bestLaps: {},
    lastTeamId: null,
    lastMode: null,
    createdAt: now,
    updatedAt: now
  };
}

export function migrate(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const version = Number(raw.saveVersion ?? raw.schemaVersion ?? 0);
  const migrated = {
    ...base,
    ...raw,
    saveVersion: SAVE_VERSION,
    calibration: {
      ...base.calibration,
      ...(raw.calibration && typeof raw.calibration === 'object' ? raw.calibration : {})
    },
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {})
    },
    bestLaps: raw.bestLaps && typeof raw.bestLaps === 'object' ? { ...raw.bestLaps } : {}
  };

  if (version < 1) {
    migrated.createdAt = migrated.createdAt || base.createdAt;
  }
  migrated.updatedAt = migrated.updatedAt || base.updatedAt;
  return migrated;
}

export function loadSave() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      const text = globalThis.localStorage.getItem(STORAGE_KEY);
      if (text) {
        return migrate(JSON.parse(text));
      }
    }
  } catch {
    // Fallback para memoria quando localStorage falhar ou estiver bloqueado
  }

  if (memoryFallback) {
    return migrate(memoryFallback);
  }
  return createDefaultSave();
}

export function writeSave(data) {
  const next = migrate({
    ...data,
    saveVersion: SAVE_VERSION,
    updatedAt: Date.now()
  });
  memoryFallback = next;

  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignora erro de quota ou privacidade; mantem em memoria
  }
  return next;
}

export function updateSave(patch) {
  const current = loadSave();
  const next = {
    ...current,
    ...patch,
    calibration: patch.calibration
      ? { ...current.calibration, ...patch.calibration }
      : current.calibration,
    settings: patch.settings
      ? { ...current.settings, ...patch.settings }
      : current.settings,
    bestLaps: patch.bestLaps
      ? { ...current.bestLaps, ...patch.bestLaps }
      : current.bestLaps
  };
  return writeSave(next);
}

export function exportSave() {
  return JSON.stringify(loadSave(), null, 2);
}

export function importSave(jsonText) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    throw new Error('Arquivo de save vazio.');
  }
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato de save invalido.');
  }
  return writeSave(migrate(parsed));
}
