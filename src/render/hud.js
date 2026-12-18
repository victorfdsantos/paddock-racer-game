export function computeGear(speedMs) {
  const kmh = Math.max(0, (speedMs || 0) * 3.6);
  if (kmh < 45) return 1;
  if (kmh < 85) return 2;
  if (kmh < 130) return 3;
  if (kmh < 175) return 4;
  if (kmh < 220) return 5;
  if (kmh < 260) return 6;
  if (kmh < 295) return 7;
  return 8;
}

export function formatTimeMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '--:--.---';
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export function createHud({ container, debug = false } = {}) {
  if (!container) {
    return { update() {}, dispose() {} };
  }

  const root = document.createElement('div');
  root.className = 'pdk-hud';
  root.style.cssText = 'position:absolute;inset:0;pointer-events:none;font-family:system-ui,sans-serif;color:#F2F4F8;user-select:none;';

  root.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:12px 16px;">
      <div style="background:rgba(11,13,18,0.72);padding:8px 12px;border-radius:8px;border-left:3px solid #D6232A;">
        <div style="font-size:12px;opacity:0.75;">POSIÇÃO</div>
        <div data-hud="pos" style="font-size:22px;font-weight:700;">1 / 10</div>
        <div data-hud="lap" style="font-size:13px;margin-top:2px;">VOLTA 1 / 3</div>
      </div>
      <div style="background:rgba(11,13,18,0.72);padding:8px 12px;border-radius:8px;text-align:right;">
        <div style="font-size:12px;opacity:0.75;">TEMPO</div>
        <div data-hud="time" style="font-size:18px;font-variant-numeric:tabular-nums;">00:00.000</div>
        <div data-hud="fps" style="font-size:11px;color:#8CE99A;margin-top:4px;display:${debug ? 'block' : 'none'};">-- FPS</div>
      </div>
    </div>
    <div style="position:absolute;bottom:18px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;background:rgba(11,13,18,0.78);padding:8px 18px;border-radius:12px;">
      <svg data-hud="wheel" width="38" height="38" viewBox="0 0 40 40" style="transition:transform 40ms linear;">
        <circle cx="20" cy="20" r="16" fill="none" stroke="#F2F4F8" stroke-width="3.5"/>
        <line x1="20" y1="20" x2="20" y2="4" stroke="#D6232A" stroke-width="3"/>
        <line x1="6" y1="20" x2="34" y2="20" stroke="#F2F4F8" stroke-width="2.5"/>
      </svg>
      <div style="text-align:center;">
        <div data-hud="speed" style="font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;">0</div>
        <div style="font-size:10px;opacity:0.7;">KM/H</div>
      </div>
      <div style="text-align:center;min-width:34px;">
        <div data-hud="gear" style="font-size:24px;font-weight:800;color:#FF3B3B;">1</div>
        <div style="font-size:10px;opacity:0.7;">MARCHA</div>
      </div>
    </div>
    <canvas data-hud="minimap" width="110" height="110" style="position:absolute;bottom:16px;right:16px;background:rgba(11,13,18,0.65);border-radius:8px;"></canvas>
  `;

  container.appendChild(root);

  const elPos = root.querySelector('[data-hud="pos"]');
  const elLap = root.querySelector('[data-hud="lap"]');
  const elTime = root.querySelector('[data-hud="time"]');
  const elFps = root.querySelector('[data-hud="fps"]');
  const elSpeed = root.querySelector('[data-hud="speed"]');
  const elGear = root.querySelector('[data-hud="gear"]');
  const elWheel = root.querySelector('[data-hud="wheel"]');
  const minimap = root.querySelector('[data-hud="minimap"]');
  const miniCtx = minimap.getContext('2d');

  let frameCount = 0;
  let lastFpsAt = performance.now();

  function drawMinimap(track, cars, localCarId) {
    const pts = track?.samples || track?.centerline;
    if (!pts || pts.length < 2) return;
    const w = minimap.width;
    const h = minimap.height;
    miniCtx.clearRect(0, 0, w, h);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pt of pts) {
      const x = Array.isArray(pt) ? pt[0] : pt.x;
      const y = Array.isArray(pt) ? pt[1] : pt.y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const scale = (w - 16) / span;
    const toPx = (x, y) => [8 + (x - minX) * scale, h - 8 - (y - minY) * scale];

    miniCtx.strokeStyle = '#6C7382';
    miniCtx.lineWidth = 2.5;
    miniCtx.beginPath();
    pts.forEach((pt, i) => {
      const x = Array.isArray(pt) ? pt[0] : pt.x;
      const y = Array.isArray(pt) ? pt[1] : pt.y;
      const [px, py] = toPx(x, y);
      if (i === 0) miniCtx.moveTo(px, py);
      else miniCtx.lineTo(px, py);
    });
    miniCtx.closePath();
    miniCtx.stroke();

    if (Array.isArray(cars)) {
      for (const car of cars) {
        const [px, py] = toPx(car.x || 0, car.y || 0);
        miniCtx.fillStyle = car.id === localCarId ? '#FF3B3B' : '#FFFFFF';
        miniCtx.beginPath();
        miniCtx.arc(px, py, car.id === localCarId ? 3.5 : 2, 0, Math.PI * 2);
        miniCtx.fill();
      }
    }
  }

  return {
    update({ state, localCar, track, visualSteer = 0 }) {
      if (!state || !localCar) return;
      const positions = state.race?.positions || [];
      const posIdx = positions.indexOf(localCar.id);
      const pos = posIdx >= 0 ? posIdx + 1 : 1;
      const totalCars = state.cars?.length || 1;

      elPos.textContent = `${pos} / ${totalCars}`;
      elLap.textContent = `VOLTA ${Math.max(1, (localCar.lap || 0) + 1)} / ${state.race?.laps || 3}`;
      elTime.textContent = formatTimeMs((state.t || 0) * 1000);
      elSpeed.textContent = String(Math.round((localCar.speed || 0) * 3.6));
      elGear.textContent = String(localCar.gear || computeGear(localCar.speed));
      elWheel.style.transform = `rotate(${(visualSteer || 0) * 110}deg)`;

      if (debug) {
        frameCount++;
        const now = performance.now();
        if (now - lastFpsAt >= 500) {
          const fps = Math.round((frameCount * 1000) / (now - lastFpsAt));
          elFps.textContent = `${fps} FPS`;
          frameCount = 0;
          lastFpsAt = now;
        }
      }

      drawMinimap(track, state.cars, localCar.id);
    },
    dispose() {
      root.remove();
    },
  };
}
