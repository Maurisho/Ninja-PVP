import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ElementType, FighterState } from './types';
import { ELEMENT_COLORS } from './seals';

export interface FighterVisual {
  root: THREE.Group;
  model: THREE.Object3D;
  hips: THREE.Object3D | null;
  torso: THREE.Object3D | null;
  head: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  cape: THREE.Object3D | null;
  sealRing: THREE.Mesh;
  shieldDome: THREE.Mesh;
  slowRing: THREE.Mesh;
  hpBarBg: THREE.Mesh | null;
  hpBarFill: THREE.Mesh | null;
  animTime: number;
  sealFlashTimer: number;
  robeMaterials: THREE.MeshStandardMaterial[];
}

let cachedMonkGltf: THREE.Group | null = null;

export async function preloadMonkModel(): Promise<void> {
  if (cachedMonkGltf) return;
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('assets/models/monk_warrior.glb');
  cachedMonkGltf = gltf.scene;
}

export function createFighterVisual(
  scene: THREE.Scene,
  isLocal: boolean
): FighterVisual {
  const root = new THREE.Group();
  const model = cachedMonkGltf ? cachedMonkGltf.clone(true) : new THREE.Group();

  // Normalize bottom to y = 0
  const box = new THREE.Box3().setFromObject(model);
  if (!box.isEmpty()) {
    model.position.y -= box.min.y;
  }

  const robeMaterials: THREE.MeshStandardMaterial[] = [];

  // Apply crisp distinct faction palettes while keeping GLB mesh & shading intact
  const primaryColor = isLocal ? 0x264b8a : 0x8f242c; // Indigo vs Crimson
  const trimColor = isLocal ? 0xe0b65c : 0xc99c52;    // Warm Gold
  const sashColor = isLocal ? 0xf27d29 : 0x2a1e2e;    // Saffron vs Obsidian
  const emblemColor = isLocal ? 0x38bdf8 : 0xf97316;

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const orig = mesh.material as THREE.MeshStandardMaterial;
      if (orig && orig.isMeshStandardMaterial) {
        const cloned = orig.clone();
        if (orig.name === 'RobePrimary') {
          cloned.color.setHex(primaryColor);
        } else if (orig.name === 'RobeTrim') {
          cloned.color.setHex(trimColor);
        } else if (orig.name === 'SashAccent') {
          cloned.color.setHex(sashColor);
        } else if (orig.name === 'SpiritSeal') {
          cloned.color.setHex(emblemColor);
          cloned.emissive.setHex(emblemColor);
          cloned.emissiveIntensity = 1.6;
        }
        mesh.material = cloned;
        robeMaterials.push(cloned);
      }
    }
  });

  root.add(model);

  // Floating glowing hand-seal ring in front of hands
  const sealRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.032, 6, 18),
    new THREE.MeshBasicMaterial({
      color: 0xf8d483,
      transparent: true,
      opacity: 0,
    })
  );
  sealRing.position.set(0, 1.25, 0.55);
  root.add(sealRing);

  // Defensive Muro Pétreo / Spirit shield dome
  const shieldDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
    })
  );
  shieldDome.position.y = 1.0;
  shieldDome.visible = false;
  root.add(shieldDome);

  // Water Prison slow aura ring
  const slowRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 1.9, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    })
  );
  slowRing.position.y = 0.95;
  slowRing.visible = false;
  root.add(slowRing);

  // Overhead diegetic HP bar for rival
  let hpBarBg: THREE.Mesh | null = null;
  let hpBarFill: THREE.Mesh | null = null;
  if (!isLocal) {
    hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x16121a, side: THREE.DoubleSide })
    );
    hpBarBg.position.set(0, 2.38, 0);
    root.add(hpBarBg);

    hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
    );
    hpBarFill.position.set(0, 2.38, 0.01);
    root.add(hpBarFill);
  }

  scene.add(root);

  return {
    root,
    model,
    hips: model.getObjectByName('Hips') ?? null,
    torso: model.getObjectByName('Torso') ?? null,
    head: model.getObjectByName('Head') ?? null,
    armL: model.getObjectByName('ArmL') ?? null,
    armR: model.getObjectByName('ArmR') ?? null,
    legL: model.getObjectByName('LegL') ?? null,
    legR: model.getObjectByName('LegR') ?? null,
    cape: model.getObjectByName('Cape') ?? null,
    sealRing,
    shieldDome,
    slowRing,
    hpBarBg,
    hpBarFill,
    animTime: 0,
    sealFlashTimer: 0,
    robeMaterials,
  };
}

export function triggerSealPoseVisual(vis: FighterVisual, colorHex: string): void {
  vis.sealFlashTimer = 0.35;
  const mat = vis.sealRing.material as THREE.MeshBasicMaterial;
  mat.color.set(colorHex);
  mat.opacity = 0.92;
  vis.sealRing.scale.setScalar(0.65);
}

export function updateFighterVisual(
  vis: FighterVisual,
  state: FighterState,
  camera: THREE.Camera,
  dt: number
): void {
  vis.root.position.set(state.pos.x, state.pos.y, state.pos.z);
  vis.root.rotation.y = state.yaw;

  const hSpeed = Math.hypot(state.vel.x, state.vel.z);
  vis.animTime += dt * (hSpeed > 0.6 ? 9.5 : 2.6);

  // Articulated procedural martial-arts motion
  const stride = hSpeed > 0.6 && state.grounded ? Math.sin(vis.animTime) * 0.68 : 0;
  const idleBob = Math.sin(vis.animTime * 0.9) * 0.03;

  if (vis.hips) {
    vis.hips.position.y = 0.9 + (state.alive ? idleBob : -0.45);
  }
  if (vis.legL && vis.legR) {
    if (!state.grounded) {
      vis.legL.rotation.x = -0.45;
      vis.legR.rotation.x = 0.32;
    } else {
      vis.legL.rotation.x = stride;
      vis.legR.rotation.x = -stride;
    }
  }
  if (vis.torso) {
    const lean = state.dashTimer > 0 ? 0.42 : hSpeed > 0.6 ? 0.14 : 0.03;
    vis.torso.rotation.x = state.alive ? lean : 0.55;
  }
  if (vis.cape) {
    vis.cape.rotation.x = -(0.12 + Math.min(hSpeed * 0.06, 0.55) + Math.sin(vis.animTime * 1.3) * 0.08);
  }

  // Arms: weave hand seals, cast thrust, or agile sprint swing
  if (vis.armL && vis.armR) {
    if (state.castAnimTimer > 0) {
      // Thrust palms forward on technique cast
      vis.armL.rotation.x = -1.45;
      vis.armR.rotation.x = -1.45;
      vis.armL.rotation.z = -0.22;
      vis.armR.rotation.z = 0.22;
    } else if (state.sealQueue.length > 0 || vis.sealFlashTimer > 0) {
      // Crisp hand-seal weaving pose in front of chest
      const snap = Math.sin(vis.sealFlashTimer * 24) * 0.25;
      vis.armL.rotation.x = -0.95 + snap;
      vis.armR.rotation.x = -0.95 - snap;
      vis.armL.rotation.z = -0.52;
      vis.armR.rotation.z = 0.52;
    } else {
      vis.armL.rotation.x = -stride * 0.72 + 0.12;
      vis.armR.rotation.x = stride * 0.72 + 0.12;
      vis.armL.rotation.z = 0.12;
      vis.armR.rotation.z = -0.12;
    }
  }

  // Seal ring pulse decay
  if (vis.sealFlashTimer > 0) {
    vis.sealFlashTimer = Math.max(0, vis.sealFlashTimer - dt);
    const mat = vis.sealRing.material as THREE.MeshBasicMaterial;
    mat.opacity = (vis.sealFlashTimer / 0.35) * 0.9;
    vis.sealRing.rotation.z += dt * 7;
    vis.sealRing.scale.setScalar(1.0 + (1 - vis.sealFlashTimer / 0.35) * 0.5);
  } else if (state.castAnimTimer > 0 && state.castElement) {
    const mat = vis.sealRing.material as THREE.MeshBasicMaterial;
    mat.color.set(ELEMENT_COLORS[state.castElement as ElementType]);
    mat.opacity = 0.75;
    vis.sealRing.rotation.z += dt * 11;
    vis.sealRing.scale.setScalar(1.35);
  } else {
    (vis.sealRing.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  // Shield & slow visual auras
  vis.shieldDome.visible = state.shieldTimer > 0;
  if (vis.shieldDome.visible) {
    vis.shieldDome.rotation.y += dt * 1.8;
  }
  vis.slowRing.visible = state.slowTimer > 0;
  if (vis.slowRing.visible) {
    vis.slowRing.rotation.y -= dt * 3.5;
  }

  // Hit flash tint
  const flash = state.hitFlash > 0 ? 0.55 : 0;
  for (const m of vis.robeMaterials) {
    if (m.name !== 'SpiritSeal') {
      m.emissive.setRGB(flash, flash * 0.25, flash * 0.15);
    }
  }

  // Overhead HP bar facing camera
  if (vis.hpBarBg && vis.hpBarFill) {
    vis.hpBarBg.quaternion.copy(camera.quaternion);
    vis.hpBarFill.quaternion.copy(camera.quaternion);
    const ratio = Math.max(0.001, state.hp / state.maxHp);
    vis.hpBarFill.scale.x = ratio;
  }
}
