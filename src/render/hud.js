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
    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:10px 14px;gap:12px;">
      <div style="background:rgba(11,13,18,0.78);padding:8px 12px;border-radius:8px;border-left:3px solid #D6232A;min-width:148px;">
        <div data-hud="lap" style="font-size:12px;font-weight:700;letter-spacing:0.5px;margin-bottom:4px;">VOLTA 1 / 3</div>
        <div data-hud="leaderboard" style="font-size:11px;line-height:1.45;font-variant-numeric:tabular-nums;"></div>
      </div>
      <div style="background:rgba(11,13,18,0.78);padding:8px 12px;border-radius:8px;text-align:right;min-width:158px;">
        <div data-hud="pos" style="font-size:16px;font-weight:800;color:#FF3B3B;">POS 1 / 10</div>
        <div data-hud="time" style="font-size:17px;font-weight:700;font-variant-numeric:tabular-nums;">00:00.000</div>
        <div data-hud="sectors" style="font-size:10px;opacity:0.8;margin-top:2px;font-variant-numeric:tabular-nums;">S1 --.-  S2 --.-  S3 --.-</div>
        <div data-hud="best" style="font-size:10px;color:#A78BFA;margin-top:2px;">MELHOR --:--.---</div>
        <div data-hud="fps" style="font-size:11px;color:#8CE99A;margin-top:3px;display:${debug ? 'block' : 'none'};">-- FPS</div>
      </div>
    </div>
    <div style="position:absolute;bottom:16px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:14px;background:rgba(11,13,18,0.82);padding:8px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.1);">
      <svg data-hud="wheel" width="34" height="34" viewBox="0 0 40 40" style="transition:transform 40ms linear;">
        <circle cx="20" cy="20" r="16" fill="none" stroke="#F2F4F8" stroke-width="3.5"/>
        <line x1="20" y1="20" x2="20" y2="4" stroke="#D6232A" stroke-width="3"/>
        <line x1="6" y1="20" x2="34" y2="20" stroke="#F2F4F8" stroke-width="2.5"/>
      </svg>
      <div style="text-align:center;">
        <div data-hud="speed" style="font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;">0</div>
        <div style="font-size:9px;opacity:0.7;">KM/H</div>
      </div>
      <div style="text-align:center;min-width:30px;">
        <div data-hud="gear" style="font-size:22px;font-weight:800;color:#FF3B3B;">1</div>
        <div style="font-size:9px;opacity:0.7;">MARCHA</div>
      </div>
    </div>
    <canvas data-hud="minimap" width="110" height="110" style="position:absolute;bottom:14px;right:14px;background:rgba(11,13,18,0.7);border-radius:8px;border:1px solid rgba(255,255,255,0.08);"></canvas>
  `;

  container.appendChild(root);

  const elPos = root.querySelector('[data-hud="pos"]');
  const elLap = root.querySelector('[data-hud="lap"]');
  const elLeaderboard = root.querySelector('[data-hud="leaderboard"]');
  const elTime = root.querySelector('[data-hud="time"]');
  const elSectors = root.querySelector('[data-hud="sectors"]');
  const elBest = root.querySelector('[data-hud="best"]');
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
      const positions = state.race?.positions || state.cars?.map((c) => c.id) || [];
      const posIdx = positions.indexOf(localCar.id);
      const pos = posIdx >= 0 ? posIdx + 1 : 1;
      const totalCars = state.cars?.length || 1;

      elPos.textContent = `POS ${pos} / ${totalCars}`;
      elLap.textContent = `VOLTA ${Math.max(1, (localCar.lap || 0) + 1)} / ${state.race?.laps || 3}`;
      elTime.textContent = formatTimeMs((state.t || 0) * 1000);
      elBest.textContent = `MELHOR ${formatTimeMs(localCar.bestLapMs ?? state.race?.bestLapMs)}`;

      const sec = localCar.sectors || [null, null, null];
      const fmtS = (v) => (v == null ? '--.-' : (v / 1000).toFixed(1));
      elSectors.textContent = `S1 ${fmtS(sec[0])}  S2 ${fmtS(sec[1])}  S3 ${fmtS(sec[2])}`;

      const top5 = positions.slice(0, 5).map((id, i) => {
        const mark = id === localCar.id ? '▶ ' : '';
        const gap = i === 0 ? 'LÍDER' : `+${(i * 0.4).toFixed(1)}s`;
        return `<div style="display:flex;justify-content:space-between;gap:10px;${id === localCar.id ? 'color:#FF3B3B;font-weight:700;' : ''}"><span>${mark}${i + 1}. ${id.toUpperCase()}</span><span>${gap}</span></div>`;
      }).join('');
      elLeaderboard.innerHTML = top5;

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
