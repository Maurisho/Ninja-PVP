import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type RAPIER_NS from '@dimforge/rapier3d-compat';
import { ObstacleBox } from './types';

export interface ArenaData {
  group: THREE.Group;
  obstacles: ObstacleBox[];
  radius: number;
  stoneMaterial: THREE.MeshStandardMaterial;
  brazierFlames: THREE.Mesh[];
}

export async function buildRuinsArena(
  scene: THREE.Scene,
  RAPIER: typeof RAPIER_NS,
  world: RAPIER_NS.World
): Promise<ArenaData> {
  const group = new THREE.Group();
  const obstacles: ObstacleBox[] = [];
  const brazierFlames: THREE.Mesh[] = [];
  const radius = 25.5;

  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();

  const loadTex = (url: string, isColor: boolean, repeat = 1): THREE.Texture => {
    const t = texLoader.load(url);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    if (isColor) {
      t.colorSpace = THREE.SRGBColorSpace;
    }
    t.anisotropy = 4;
    return t;
  };

  const floorAlbedo = loadTex('assets/textures/ruin_floor.png', true, 12);
  const floorNormal = loadTex('assets/textures/ruin_floor_normal.png', false, 12);
  const floorRough = loadTex('assets/textures/ruin_floor_roughness.png', false, 12);

  const stoneAlbedo = loadTex('assets/textures/ruin_stone.png', true, 1.5);
  const stoneNormal = loadTex('assets/textures/ruin_stone_normal.png', false, 1.5);
  const stoneRough = loadTex('assets/textures/ruin_stone_roughness.png', false, 1.5);

  const stoneMaterial = new THREE.MeshStandardMaterial({
    map: stoneAlbedo,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: stoneRough,
    roughness: 0.9,
    metalness: 0.05,
  });

  // 1. Courtyard stone floor (octagonal-circular raised ancient ruin platform)
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorAlbedo,
    normalMap: floorNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: floorRough,
    roughness: 0.92,
    metalness: 0.04,
  });

  const floorGeo = new THREE.CylinderGeometry(radius + 1.5, radius + 2.8, 1.4, 24);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -0.7;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Subtle carved elemental medallion ring at arena center
  const ringGeo = new THREE.RingGeometry(4.2, 4.65, 32);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd4a95a,
    emissive: 0x4b3112,
    emissiveIntensity: 0.45,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const centerRing = new THREE.Mesh(ringGeo, ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.025;
  centerRing.receiveShadow = true;
  group.add(centerRing);

  // Rapier static ground collider
  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(radius + 4, 0.5, radius + 4), groundBody);

  // 2. Twilight mountain sky dome + distant mountain silhouettes
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x141b30) },
      midColor: { value: new THREE.Color(0x3a2e47) },
      horizonColor: { value: new THREE.Color(0xd98752) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Distant low-poly mountain ring outside the arena
  const mtMat = new THREE.MeshStandardMaterial({
    color: 0x262334,
    roughness: 0.98,
    flatShading: true,
  });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 62 + (i % 3) * 14;
    const h = 18 + (i % 4) * 9;
    const r = 14 + (i % 3) * 6;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mtMat);
    cone.position.set(Math.cos(ang) * dist, h * 0.42 - 4, Math.sin(ang) * dist);
    cone.rotation.y = ang * 1.7;
    group.add(cone);
  }

  // 3. Load GLB ruin models
  const [pillarGltf, wallGltf, archGltf] = await Promise.all([
    gltfLoader.loadAsync('assets/models/ruin_pillar.glb'),
    gltfLoader.loadAsync('assets/models/ruin_wall.glb'),
    gltfLoader.loadAsync('assets/models/ruin_arch.glb'),
  ]);

  const applyStonePbr = (root: THREE.Object3D) => {
    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.material = stoneMaterial;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  };

  applyStonePbr(pillarGltf.scene);
  applyStonePbr(wallGltf.scene);
  applyStonePbr(archGltf.scene);

  const registerStaticBox = (id: string, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number) => {
    const rb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, cy, cz));
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), rb);
    obstacles.push({
      id,
      minX: cx - hx,
      maxX: cx + hx,
      minY: cy - hy,
      maxY: cy + hy,
      minZ: cz - hz,
      maxZ: cz + hz,
    });
  };

  // 4. Grand Temple Archways on North & South landmarks (keeps opening center sightline completely clear!)
  const archPositions = [
    { x: 0, z: -22.5, rotY: 0 },
    { x: 0, z: 22.5, rotY: Math.PI },
  ];
  archPositions.forEach((ap, idx) => {
    const clone = archGltf.scene.clone(true);
    clone.position.set(ap.x, 0, ap.z);
    clone.rotation.y = ap.rotY;
    group.add(clone);
    // Arch side pillars as colliders
    registerStaticBox(`arch_${idx}_l`, ap.x - 2.6, 2.5, ap.z, 0.9, 2.5, 0.85);
    registerStaticBox(`arch_${idx}_r`, ap.x + 2.6, 2.5, ap.z, 0.9, 2.5, 0.85);
  });

  // 5. Tactical Ruin Walls (6 walls arranged symmetrically off center sightline for cover)
  const wallPlacements = [
    { x: -6.8, z: 5.5, rotY: 0.28 },
    { x: 6.8, z: 5.5, rotY: -0.28 },
    { x: -6.8, z: -5.5, rotY: -0.28 },
    { x: 6.8, z: -5.5, rotY: 0.28 },
    { x: -13.5, z: 0, rotY: Math.PI / 2 },
    { x: 13.5, z: 0, rotY: Math.PI / 2 },
  ];
  wallPlacements.forEach((wp, idx) => {
    const clone = wallGltf.scene.clone(true);
    clone.position.set(wp.x, 0, wp.z);
    clone.rotation.y = wp.rotY;
    group.add(clone);

    const isVertical = Math.abs(Math.sin(wp.rotY)) > 0.7;
    const hx = isVertical ? 0.65 : 2.25;
    const hz = isVertical ? 2.25 : 0.65;
    registerStaticBox(`wall_${idx}`, wp.x, 1.25, wp.z, hx, 1.25, hz);
  });

  // 6. Broken Ancient Pillars (8 pillars creating mid-range cover and silhouettes)
  const pillarPlacements = [
    { x: -4.4, z: -0.5, scale: 1.0, rot: 0.4 },
    { x: 4.4, z: 0.5, scale: 0.95, rot: 2.1 },
    { x: -10.8, z: 11.2, scale: 1.15, rot: 1.2 },
    { x: 10.8, z: 11.2, scale: 1.1, rot: 3.4 },
    { x: -10.8, z: -11.2, scale: 1.12, rot: 2.6 },
    { x: 10.8, z: -11.2, scale: 1.18, rot: 0.8 },
    { x: -18.0, z: 6.5, scale: 1.25, rot: 1.7 },
    { x: 18.0, z: -6.5, scale: 1.25, rot: 4.1 },
  ];
  pillarPlacements.forEach((pp, idx) => {
    const clone = pillarGltf.scene.clone(true);
    clone.position.set(pp.x, 0, pp.z);
    clone.scale.setScalar(pp.scale);
    clone.rotation.y = pp.rot;
    group.add(clone);
    const r = 0.82 * pp.scale;
    registerStaticBox(`pillar_${idx}`, pp.x, 2.2 * pp.scale, pp.z, r, 2.2 * pp.scale, r);
  });

  // 7. Perimeter Low Ruin Stone Rim & Flickering Elemental Braziers
  const brazierMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85, flatShading: true });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9b3d });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(ang) * (radius - 1.4);
    const bz = Math.sin(ang) * (radius - 1.4);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.3, 6), brazierMat);
    stand.position.set(bx, 0.65, bz);
    stand.castShadow = true;
    stand.receiveShadow = true;
    group.add(stand);

    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), flameMat);
    flame.position.set(bx, 1.58, bz);
    group.add(flame);
    brazierFlames.push(flame);
  }

  scene.add(group);
  return { group, obstacles, radius, stoneMaterial, brazierFlames };
}
