import * as THREE from '../../vendor/three/three.module.js';

/**
 * Cria um monolugar estilizado por código:
 * monocoque, bico, asa dianteira, asa traseira, 4 pneus, halo e capacete.
 */
export function createCarModel({ colors = {}, isRemote = false, castShadow = false } = {}) {
  const group = new THREE.Group();

  const primary = colors.primary || '#D6232A';
  const secondary = colors.secondary || '#141821';
  const accent = colors.accent || '#FFFFFF';

  const matOpts = isRemote
    ? { transparent: true, opacity: 0.65, roughness: 0.45, metalness: 0.2 }
    : { roughness: 0.35, metalness: 0.25 };

  const primaryMat = new THREE.MeshStandardMaterial({ color: primary, ...matOpts });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: secondary, ...matOpts });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, ...matOpts });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#181A1F',
    roughness: 0.85,
    metalness: 0.05,
    ...(isRemote ? { transparent: true, opacity: 0.65 } : {}),
  });

  // Corpo / monocoque (eixo +X é a frente do carro)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.92), primaryMat);
  body.position.set(-0.2, 0.32, 0);
  body.castShadow = castShadow;
  group.add(body);

  // Bico afilado à frente (visível do cockpit)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.44), primaryMat);
  nose.position.set(1.55, 0.24, 0);
  nose.castShadow = castShadow;
  group.add(nose);

  // Faixa de destaque no bico
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.14), accentMat);
  noseStripe.position.set(1.6, 0.37, 0);
  group.add(noseStripe);

  // Asa dianteira
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.85), secondaryMat);
  frontWing.position.set(2.2, 0.12, 0);
  frontWing.castShadow = castShadow;
  group.add(frontWing);

  // Asa traseira
  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 1.15), secondaryMat);
  rearWing.position.set(-1.75, 0.88, 0);
  rearWing.castShadow = castShadow;
  group.add(rearWing);

  const rearWingPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.12), secondaryMat);
  rearWingPillar.position.set(-1.72, 0.65, 0);
  group.add(rearWingPillar);

  // 4 pneus
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.32, 16);
  wheelGeo.rotateX(Math.PI / 2);

  const wheelPositions = [
    [1.35, 0.33, 0.82],   // dianteiro direito
    [1.35, 0.33, -0.82],  // dianteiro esquerdo
    [-1.25, 0.33, 0.85],  // traseiro direito
    [-1.25, 0.33, -0.85], // traseiro esquerdo
  ];

  for (const [wx, wy, wz] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = castShadow;
    group.add(wheel);
  }

  // Halo (arco de proteção visível no cockpit)
  const haloMat = new THREE.MeshStandardMaterial({
    color: '#20242E',
    roughness: 0.4,
    metalness: 0.5,
    ...(isRemote ? { transparent: true, opacity: 0.65 } : {}),
  });
  const haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 10), haloMat);
  haloPillar.position.set(0.42, 0.62, 0);
  haloPillar.rotation.z = -0.35;
  group.add(haloPillar);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 20, Math.PI * 1.15), haloMat);
  haloRing.position.set(0.08, 0.78, 0);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.rotation.z = -Math.PI * 0.575;
  group.add(haloRing);

  // Capacete do piloto
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), accentMat);
  helmet.position.set(-0.18, 0.62, 0);
  group.add(helmet);

  return group;
}
