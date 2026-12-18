import * as THREE from '../../vendor/three/three.module.js';

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2A2D34';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    const v = 36 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 60);
  return tex;
}

function createKerbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#D6232A';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#F2F4F8';
  ctx.fillRect(0, 32, 64, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 80);
  return tex;
}

function createStartLineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 64; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#FFFFFF' : '#111318';
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

/**
 * Gera uma pista oval de fallback caso track ainda não esteja carregada.
 */
export function buildFallbackOvalTrack(segments = 80, rx = 180, ry = 100) {
  const samples = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    samples.push([Math.cos(a) * rx, Math.sin(a) * ry]);
  }
  return {
    id: 'teste-fallback',
    centerline: samples,
    width: [[0, segments - 1, 14]],
    kerbs: [],
    runoff: [],
    walls: [{ from: 0, to: segments - 1, distance: 8 }],
    startLine: { index: 0 },
  };
}

function getXY(pt) {
  if (Array.isArray(pt)) return [Number(pt[0]) || 0, Number(pt[1]) || 0];
  return [Number(pt?.x) || 0, Number(pt?.y) || 0];
}

function getWidthAt(track, idx) {
  const sampleW = track.samples?.[idx]?.width;
  if (typeof sampleW === 'number' && Number.isFinite(sampleW)) return sampleW;
  if (typeof track.width === 'number') return track.width;
  if (Array.isArray(track.width)) {
    for (const [s0, s1, w] of track.width) {
      if (idx >= s0 && idx <= s1) return w;
    }
    if (track.width[0]) return track.width[0][2] || 14;
  }
  return 14;
}

export function buildRibbonGeometry(points, widths, yOffset = 0.01) {
  const n = points.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= n; i++) {
    const [cx, cy] = getXY(points[i % n]);
    const [nx0, ny0] = getXY(points[(i + 1) % n]);
    const [px0, py0] = getXY(points[(i - 1 + n) % n]);

    const dx = nx0 - px0;
    const dy = ny0 - py0;
    const len = Math.hypot(dx, dy) || 1;
    // Normal perpendicular no plano (x, z = -y)
    const nx = -dy / len;
    const nz = -dx / len;

    const halfW = (widths[i % n] || 14) * 0.5;
    const cz = -cy;

    positions.push(cx - nx * halfW, yOffset, cz - nz * halfW);
    positions.push(cx + nx * halfW, yOffset, cz + nz * halfW);

    const v = i / n;
    uvs.push(0, v, 1, v);

    if (i < n) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Constrói o grupo 3D da pista: grama de fundo, brita/runoff, asfalto, zebras, muros e linha de largada.
 */
export function createTrackMesh(trackInput) {
  const track = (trackInput && (trackInput.samples || trackInput.centerline))
    ? trackInput
    : buildFallbackOvalTrack();

  const points = track.samples || track.centerline;
  const n = points.length;
  const widths = points.map((_, i) => getWidthAt(track, i));

  const group = new THREE.Group();

  // Grama base (abaixo das faixas para evitar z-fighting em software WebGL)
  const grassMat = new THREE.MeshStandardMaterial({ color: '#244A28', roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  group.add(ground);

  // Área de escape / brita (faixa mais larga sob o asfalto)
  const gravelWidths = widths.map((w) => w + 10);
  const gravelGeo = buildRibbonGeometry(points, gravelWidths, 0.0);
  const gravelMat = new THREE.MeshStandardMaterial({
    color: '#6E6659',
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
  const gravelMesh = new THREE.Mesh(gravelGeo, gravelMat);
  gravelMesh.receiveShadow = true;
  group.add(gravelMesh);

  // Asfalto
  const asphaltGeo = buildRibbonGeometry(points, widths, 0.04);
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.8,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const asphaltMesh = new THREE.Mesh(asphaltGeo, asphaltMat);
  asphaltMesh.receiveShadow = true;
  group.add(asphaltMesh);

  // Zebras nas bordas
  const kerbWidths = widths.map((w) => w + 1.8);
  const kerbGeo = buildRibbonGeometry(points, kerbWidths, 0.02);
  const kerbMat = new THREE.MeshStandardMaterial({
    map: createKerbTexture(),
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  group.add(new THREE.Mesh(kerbGeo, kerbMat));

  // Muros externos simples (postes/segmentos ao longo da pista)
  const wallMat = new THREE.MeshStandardMaterial({ color: '#B8BDC7', roughness: 0.7 });
  const wallDist = (track.walls && track.walls[0]?.distance) || 8;
  const wallGeo = new THREE.BoxGeometry(2.5, 1.1, 0.4);
  const step = Math.max(1, Math.floor(n / 60));
  for (let i = 0; i < n; i += step) {
    const [cx, cy] = getXY(points[i]);
    const [nx0, ny0] = getXY(points[(i + 1) % n]);
    const dx = nx0 - cx;
    const dy = ny0 - cy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const nz = -dx / len;
    const offset = widths[i] * 0.5 + wallDist;

    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(cx + nx * offset, 0.55, -cy + nz * offset);
    wall.rotation.y = Math.atan2(dy, dx);
    group.add(wall);
  }

  // Linha de largada
  const startIdx = track.startLine?.index || 0;
  const [sx0, sy0] = getXY(points[startIdx % n]);
  const [sx1, sy1] = getXY(points[(startIdx + 1) % n]);
  const sAngle = Math.atan2(sy1 - sy0, sx1 - sx0);
  const startGeo = new THREE.PlaneGeometry(2.2, widths[startIdx % n] || 14);
  startGeo.rotateX(-Math.PI / 2);
  const startMat = new THREE.MeshStandardMaterial({
    map: createStartLineTexture(),
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const startMesh = new THREE.Mesh(startGeo, startMat);
  startMesh.position.set(sx0, 0.06, -sy0);
  startMesh.rotation.y = sAngle;
  group.add(startMesh);

  // Pórtico de largada sobre a linha
  const gantryMat = new THREE.MeshStandardMaterial({ color: '#1A1E26', roughness: 0.5, metalness: 0.4 });
  const gantrySpan = (widths[startIdx % n] || 14) + 2;
  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(sx0, 0, -sy0);
  gantryGroup.rotation.y = sAngle;
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), gantryMat);
    post.position.set(0, 2.6, side * (gantrySpan * 0.5));
    gantryGroup.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, gantrySpan + 0.5), gantryMat);
  beam.position.set(0, 5.0, 0);
  gantryGroup.add(beam);
  const lightRedMat = new THREE.MeshBasicMaterial({ color: '#FF3B3B' });
  for (let i = -2; i <= 2; i++) {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lightRedMat);
    light.position.set(-0.42, 4.95, i * 0.75);
    gantryGroup.add(light);
  }
  group.add(gantryGroup);

  // Árvores e arquibancadas simples ao redor da pista
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4A3728', roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#1E5628', roughness: 0.85 });
  const standMat = new THREE.MeshStandardMaterial({ color: '#394150', roughness: 0.7 });
  const envStep = Math.max(1, Math.floor(n / 20));
  for (let i = 0; i < n; i += envStep) {
    const [cx, cy] = getXY(points[i]);
    const [nx0, ny0] = getXY(points[(i + 1) % n]);
    const dx = nx0 - cx;
    const dy = ny0 - cy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const nz = -dx / len;
    const dist = widths[i] * 0.5 + wallDist + 14;
    if (i % (envStep * 4) === 0) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(12, 4.5, 5), standMat);
      stand.position.set(cx + nx * (dist + 4), 2.25, -cy + nz * (dist + 4));
      stand.rotation.y = Math.atan2(dy, dx);
      group.add(stand);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6), trunkMat);
      trunk.position.set(cx + nx * dist, 1.1, -cy + nz * dist);
      group.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.2, 7), foliageMat);
      crown.position.set(cx + nx * dist, 3.8, -cy + nz * dist);
      group.add(crown);
    }
  }

  return group;
}
