import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSave, migrate, writeSave, loadSave, exportSave, importSave } from '../../src/storage/save.js';

test('save cria schema v1 e migra saves antigos', () => {
  const def = createDefaultSave(1000);
  assert.equal(def.saveVersion, 1);
  assert.equal(def.settings.camera, 'cockpit');

  const migrated = migrate({ schemaVersion: 0, settings: { audio: false } });
  assert.equal(migrated.saveVersion, 1);
  assert.equal(migrated.settings.audio, false);
  assert.equal(migrated.settings.camera, 'cockpit');
});

test('save exporta e importa .pdksave com fallback em memoria', () => {
  writeSave({ lastTeamId: 'equipe_2', settings: { debug: true } });
  const exported = exportSave();
  assert.ok(exported.includes('"equipe_2"'));

  const imported = importSave(exported);
  assert.equal(imported.lastTeamId, 'equipe_2');
  assert.equal(loadSave().settings.debug, true);
});
