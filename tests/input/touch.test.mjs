import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pedalFromPoint,
  pedalLayout,
  holdPedal,
  syncPedalsFromPointers,
  createPedalState,
} from '../../src/input/touch.js';
import { createInput } from '../../src/input/steering.js';
import { createCalibration } from '../../src/input/calibration.js';

test('pedais: direita acelera, esquerda freia, canhoto inverte, margem 24', () => {
  assert.equal(pedalFromPoint(10, 100, 400, 200), null);
  assert.equal(pedalFromPoint(200, 10, 400, 200), null);
  assert.equal(pedalFromPoint(300, 100, 400, 200), 'throttle');
  assert.equal(pedalFromPoint(80, 100, 400, 200), 'brake');
  assert.equal(pedalFromPoint(300, 100, 400, 200, { leftHanded: true }), 'brake');
  assert.equal(pedalFromPoint(80, 100, 400, 200, { leftHanded: true }), 'throttle');
});

test('dois ponteiros apertam freio e acelerador juntos', () => {
  const pedals = createPedalState();
  pedals.pointers.set(1, { x: 80, y: 100 });
  pedals.pointers.set(2, { x: 320, y: 100 });
  syncPedalsFromPointers(pedals, 400, 200, { margin: 24 });
  assert.equal(pedals.throttle, 1);
  assert.equal(pedals.brake, 1);
  pedals.pointers.delete(2);
  syncPedalsFromPointers(pedals, 400, 200, { margin: 24 });
  assert.equal(pedals.throttle, 0);
  assert.equal(pedals.brake, 1);
});

test('segurar o pedal manda throttle ou brake 1, os dois juntos, e soltar zera', () => {
  const pedals = createPedalState();
  holdPedal(pedals, 'throttle', 1, true);
  holdPedal(pedals, 'brake', 2, true);
  assert.equal(pedals.throttle, 1);
  assert.equal(pedals.brake, 1);
  holdPedal(pedals, 'throttle', 1, false);
  assert.equal(pedals.throttle, 0);
  assert.equal(pedals.brake, 1);
});

test('pedais visíveis: freio vermelho à esquerda, acelerador verde à direita', () => {
  const layout = pedalLayout();
  const brake = layout.find((item) => item.zone === 'brake');
  const accel = layout.find((item) => item.zone === 'throttle');
  assert.equal(brake.side, 'left');
  assert.equal(brake.color, '#c62828');
  assert.equal(accel.side, 'right');
  assert.equal(accel.color, '#2e7d32');
  assert.equal(pedalLayout({ leftHanded: true }).find((item) => item.zone === 'throttle').side, 'left');
});

test('attach no modo auto desenha os dois botões e o toque acelera e freia', () => {
  const created = [];
  function el(tag) {
    const node = {
      tag,
      style: {},
      children: [],
      dataset: {},
      attrs: {},
      listeners: {},
      setAttribute(name, value) { this.attrs[name] = value; },
      getAttribute(name) { return this.attrs[name]; },
      appendChild(child) { this.children.push(child); child.parent = this; },
      addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
      removeEventListener() {},
      remove() {},
      setPointerCapture() {},
    };
    created.push(node);
    return node;
  }
  const hud = el('div');
  hud.ownerDocument = { createElement: el };
  let t = 0;
  const input = createInput({ mode: 'auto', now: () => t });
  input.attach(hud);
  const buttons = created.filter((node) => node.tag === 'button');
  assert.equal(buttons.length, 2);
  assert.equal(buttons[0].getAttribute('data-pedal'), 'brake');
  assert.equal(buttons[1].getAttribute('data-pedal'), 'throttle');
  assert.match(buttons[0].style.cssText, /#c62828/);
  assert.match(buttons[1].style.cssText, /#2e7d32/);
  buttons[1].listeners.pointerdown[0]({ pointerId: 4, preventDefault() {}, stopPropagation() {} });
  buttons[0].listeners.pointerdown[0]({ pointerId: 5, preventDefault() {}, stopPropagation() {} });
  t += 16;
  const sample = input.sample();
  assert.equal(sample.throttle, 1);
  assert.equal(sample.brake, 1);
  input.destroy();
});

test('calibração: neutro, curso, recentralizar, sem persistir', () => {
  const cal = createCalibration();
  assert.equal(cal.state().ready, false);
  cal.neutral({ angle: 1 });
  cal.range({ angle: 58, sign: 1 });
  assert.equal(cal.state().ready, true);
  assert.equal(cal.state().persisted, false);
  cal.recenter({ angle: 0 });
  assert.equal(cal.state().neutral.angle, 0);
  assert.equal(cal.state().range.angle, 58);
});
