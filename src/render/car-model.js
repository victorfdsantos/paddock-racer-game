import * as THREE from '../../vendor/three/three.module.js';

function createWheelSideTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14161B';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#D6232A';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2B303B';
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D6232A';
  ctx.beginPath();
  ctx.arc(64, 64, 8, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

function createSteeringDisplayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0B0D12';
  ctx.fillRect(0, 0, 256, 128);
  const ledColors = ['#22C55E', '#22C55E', '#22C55E', '#EAB308', '#EAB308', '#EF4444', '#EF4444', '#3B82F6'];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = ledColors[i];
    ctx.fillRect(16 + i * 28, 8, 22, 12);
  }
  ctx.fillStyle = '#F2F4F8';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('1', 128, 76);
  ctx.fillStyle = '#9CA3AF';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('KM/H  RPM', 128, 108);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Cria um monolugar de corrida detalhado por código:
 * monocoque, bico, suspensão dianteira, asas, pneus com aro, halo,
 * retrovisores laterais, volante com display/LEDs e capacete.
 */
export function createCarModel({ colors = {}, isRemote = false, castShadow = false } = {}) {
  const group = new THREE.Group();

  const primary = colors.primary || '#D6232A';
  const secondary = colors.secondary || '#141821';
  const accent = colors.accent || '#FFFFFF';

  const matOpts = isRemote
    ? { transparent: true, opacity: 0.65, roughness: 0.4, metalness: 0.3 }
    : { roughness: 0.28, metalness: 0.35 };

  const primaryMat = new THREE.MeshStandardMaterial({ color: primary, ...matOpts });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: secondary, ...matOpts });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, ...matOpts });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#191C22',
    roughness: 0.45,
    metalness: 0.45,
    ...(isRemote ? { transparent: true, opacity: 0.65 } : {}),
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#16181D',
    roughness: 0.85,
    metalness: 0.05,
    ...(isRemote ? { transparent: true, opacity: 0.65 } : {}),
  });
  const wheelSideMat = new THREE.MeshStandardMaterial({
    map: createWheelSideTexture(),
    roughness: 0.6,
    metalness: 0.2,
    ...(isRemote ? { transparent: true, opacity: 0.65 } : {}),
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.94), primaryMat);
  body.position.set(-0.2, 0.32, 0);
  body.castShadow = castShadow;
  group.add(body);

  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.28), primaryMat);
    pod.position.set(-0.35, 0.26, side * 0.54);
    pod.castShadow = castShadow;
    group.add(pod);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.16), carbonMat);
    mirrorArm.position.set(0.38, 0.52, side * 0.48);
    group.add(mirrorArm);

    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.18), primaryMat);
    mirrorHousing.position.set(0.38, 0.56, side * 0.58);
    group.add(mirrorHousing);
  }

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.42), primaryMat);
  nose.position.set(1.55, 0.24, 0);
  nose.castShadow = castShadow;
  group.add(nose);

  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.12), accentMat);
  noseStripe.position.set(1.6, 0.36, 0);
  group.add(noseStripe);

  for (const side of [-1, 1]) {
    const wishbone = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.65), carbonMat);
    wishbone.position.set(1.32, 0.30, side * 0.48);
    group.add(wishbone);
  }

  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 1.9), secondaryMat);
  frontWing.position.set(2.22, 0.11, 0);
  frontWing.castShadow = castShadow;
  group.add(frontWing);

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 1.15), secondaryMat);
  rearWing.position.set(-1.75, 0.88, 0);
  rearWing.castShadow = castShadow;
  group.add(rearWing);

  const rearWingPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.1), carbonMat);
  rearWingPillar.position.set(-1.72, 0.65, 0);
  group.add(rearWingPillar);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.34, 20);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMats = [tireMat, wheelSideMat, wheelSideMat];

  const wheelPositions = [
    [1.35, 0.34, 0.84],
    [1.35, 0.34, -0.84],
    [-1.25, 0.34, 0.86],
    [-1.25, 0.34, -0.86],
  ];

  const wheels = [];
  for (const [wx, wy, wz] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMats);
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = castShadow;
    group.add(wheel);
    wheels.push(wheel);
  }
  group.userData.wheels = wheels;
  group.userData.frontWheels = wheels.slice(0, 2);

  const haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.44, 12), carbonMat);
  haloPillar.position.set(0.44, 0.62, 0);
  haloPillar.rotation.z = -0.36;
  group.add(haloPillar);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.036, 10, 24, Math.PI * 1.18), carbonMat);
  haloRing.position.set(0.08, 0.78, 0);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.rotation.z = -Math.PI * 0.59;
  group.add(haloRing);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.26, 0.53, 0);
  const wheelBody = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.28), carbonMat);
  steeringWheel.add(wheelBody);
  const displayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.09),
    new THREE.MeshBasicMaterial({ map: createSteeringDisplayTexture() }),
  );
  displayMesh.position.set(-0.022, 0.01, 0);
  displayMesh.rotation.y = -Math.PI / 2;
  steeringWheel.add(displayMesh);
  group.add(steeringWheel);
  group.userData.steeringWheel = steeringWheel;

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), accentMat);
  helmet.position.set(-0.18, 0.62, 0);
  group.add(helmet);

  return group;
}
