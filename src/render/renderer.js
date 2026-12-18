import * as THREE from '../../vendor/three/three.module.js';
import { computeCockpitTransform, interpolateCarState } from './camera.js';
import { createCarModel } from './car-model.js';
import { createTrackMesh } from './track-mesh.js';
import { createHud } from './hud.js';
import { createSplash } from './splash.js';

export function showWebglError({ canvas, bus }) {
  if (bus && typeof bus.emit === 'function') {
    bus.emit('ui:error', { code: 'webgl' });
  }
  const parent = canvas?.parentElement;
  if (parent) {
    const msg = document.createElement('div');
    msg.className = 'pdk-webgl-error';
    msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0B0D12;color:#F2F4F8;padding:24px;text-align:center;font-family:system-ui,sans-serif;';
    msg.textContent = 'Não foi possível iniciar o WebGL neste dispositivo. Verifique se a aceleração de hardware está ativa.';
    parent.appendChild(msg);
  }
}

export function createRenderer({ canvas, bus, teams = [], track = null, input = null, debug = false } = {}) {
  let webglRenderer;
  try {
    webglRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    showWebglError({ canvas, bus });
    return {
      resize() {},
      setCameraMode() {},
      setLocalCarId() {},
      frame() {},
      attachHud() {},
      showSplash() {},
      dispose() {},
      failed: true,
    };
  }

  webglRenderer.shadowMap.enabled = true;
  webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#7EC0EE');
  scene.fog = new THREE.Fog('#7EC0EE', 120, 650);

  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 1000);

  // Iluminação direcional com sombras suaves + luz ambiente
  const ambient = new THREE.HemisphereLight('#DCEEFF', '#2E3A2A', 0.75);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight('#FFF7E8', 1.35);
  sun.position.set(80, 140, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const trackGroup = createTrackMesh(track);
  scene.add(trackGroup);

  const teamMap = new Map((teams || []).map((t) => [t.id, t]));
  const carMeshes = new Map();

  let cameraMode = 'cockpit';
  let localCarId = 'p1';
  let hud = null;
  let splash = null;

  function getOrCreateCarMesh(car) {
    if (carMeshes.has(car.id)) return carMeshes.get(car.id);
    const team = teamMap.get(car.teamId);
    const isLocal = car.id === localCarId || car.isLocal;
    const mesh = createCarModel({
      colors: team?.colors || {},
      isRemote: Boolean(car.isRemote),
      castShadow: isLocal, // sombras só do carro do jogador
    });
    scene.add(mesh);
    carMeshes.set(car.id, mesh);
    return mesh;
  }

  return {
    resize(w, h, dpr = 1) {
      const safeW = Math.max(1, w || 1);
      const safeH = Math.max(1, h || 1);
      webglRenderer.setPixelRatio(Math.min(dpr || 1, 2));
      webglRenderer.setSize(safeW, safeH, false);
      camera.aspect = safeW / safeH;
      camera.updateProjectionMatrix();
    },

    setCameraMode(mode) {
      cameraMode = mode === 'north' ? 'north' : 'cockpit';
    },

    setLocalCarId(id) {
      localCarId = id;
    },

    frame(prevState, curState, alpha = 1) {
      if (!curState || !Array.isArray(curState.cars)) return;

      const prevById = new Map((prevState?.cars || []).map((c) => [c.id, c]));
      let localCarInterp = null;

      for (const curCar of curState.cars) {
        const prevCar = prevById.get(curCar.id);
        const interp = interpolateCarState(prevCar, curCar, alpha);
        const mesh = getOrCreateCarMesh(interp);

        mesh.position.set(interp.x || 0, 0, -(interp.y || 0));
        mesh.rotation.y = interp.heading || 0;
        if (mesh.userData.steeringWheel) {
          mesh.userData.steeringWheel.rotation.x = -(interp.steer || 0) * 0.85;
        }
        for (const wheel of mesh.userData.frontWheels || []) wheel.rotation.y = (interp.wheelAngle || 0) * 0.7;
        for (const wheel of mesh.userData.wheels || []) wheel.rotation.z = (wheel.rotation.z + (interp.speed || 0) * (alpha || 1) / 0.34) % (Math.PI * 2);

        if (interp.id === localCarId || interp.id === curState.localCarId) {
          localCarInterp = interp;
        }
      }

      if (localCarInterp) {
        const tf = computeCockpitTransform(localCarInterp, cameraMode);
        camera.position.set(tf.position[0], tf.position[1], tf.position[2]);
        camera.lookAt(tf.lookAt[0], tf.lookAt[1], tf.lookAt[2]);
        camera.rotateZ(tf.roll);
        if (camera.fov !== tf.fov) {
          camera.fov = tf.fov;
          camera.updateProjectionMatrix();
        }

        if (hud) {
          hud.update({
            state: curState,
            localCar: localCarInterp,
            track,
            visualSteer: input?.visualSteer ? input.visualSteer() : (localCarInterp.steer || 0),
          });
        }
      }

      webglRenderer.render(scene, camera);
    },

    attachHud(container) {
      if (hud) hud.dispose();
      hud = createHud({ container, debug });
    },

    showSplash(state) {
      if (!splash && canvas?.parentElement) {
        splash = createSplash({ container: canvas.parentElement });
      }
      splash?.show(state);
    },

    dispose() {
      hud?.dispose();
      splash?.dispose();
      webglRenderer.dispose();
    },
  };
}
