import * as THREE from 'three';
import { ElementType, ObstacleBox, Vec3 } from './types';
import { ELEMENT_COLORS } from './seals';

export interface ActiveProjectile {
  id: string;
  ownerId: string;
  techniqueId: string;
  element: ElementType;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  knockback: number;
  life: number;
  mesh: THREE.Group;
  isUltimate: boolean;
}

export interface ActiveBarrier {
  id: string;
  ownerId: string;
  mesh: THREE.Mesh;
  obstacle: ObstacleBox;
  life: number;
  targetY: number;
}

export interface ActiveAreaEffect {
  id: string;
  ownerId: string;
  techniqueId: string;
  element: ElementType;
  pos: THREE.Vector3;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  appliedHit: boolean;
  mesh: THREE.Group;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
}

export class VfxManager {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private particleGeo: THREE.BufferGeometry;
  public projectiles: ActiveProjectile[] = [];
  public barriers: ActiveBarrier[] = [];
  public areas: ActiveAreaEffect[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.particleGeo = new THREE.OctahedronGeometry(0.16, 0);
  }

  public spawnBurst(
    pos: Vec3,
    colorHex: string,
    count: number,
    speed = 6,
    scale = 1.0,
    gravity = 6
  ): void {
    const color = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) break;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + (Math.random() - 0.5) * 0.4,
        pos.z + (Math.random() - 0.5) * 0.4
      );
      mesh.scale.setScalar(scale * (0.6 + Math.random() * 0.8));
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.abs(Math.sin(phi)) * spd + 1.5,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      this.scene.add(mesh);
      const maxLife = 0.32 + Math.random() * 0.36;
      this.particles.push({ mesh, vel, life: maxLife, maxLife, scale, gravity });
    }
  }

  public spawnProjectile(
    ownerId: string,
    techniqueId: string,
    element: ElementType,
    origin: Vec3,
    dir: Vec3,
    speed: number,
    radius: number,
    damage: number,
    knockback: number,
    isUltimate: boolean
  ): ActiveProjectile {
    const grp = new THREE.Group();
    const col = new THREE.Color(ELEMENT_COLORS[element]);

    if (techniqueId === 'bola_ignea') {
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(radius, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff0b3 })
      );
      const shell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(radius * 1.35, 0),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65, wireframe: true })
      );
      grp.add(core, shell);
    } else if (techniqueId === 'onda_cortante') {
      const crescent = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.2, 0.18, 5, 12, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      crescent.rotation.x = Math.PI / 2;
      crescent.rotation.z = -Math.PI / 2;
      grp.add(crescent);
    } else if (techniqueId === 'tifon_cortante') {
      const funnel = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 1.15, 3.6, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          wireframe: true,
        })
      );
      funnel.rotation.x = Math.PI;
      funnel.position.y = 0.6;
      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.45, radius * 0.85, 3.2, 7, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      inner.position.y = 0.6;
      grp.add(funnel, inner);
    } else {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      grp.add(orb);
    }

    grp.position.set(origin.x, origin.y, origin.z);
    const yaw = Math.atan2(dir.x, dir.z);
    grp.rotation.y = yaw;
    this.scene.add(grp);

    const proj: ActiveProjectile = {
      id: `${ownerId}_${Date.now()}_${Math.random()}`,
      ownerId,
      techniqueId,
      element,
      pos: new THREE.Vector3(origin.x, origin.y, origin.z),
      vel: new THREE.Vector3(dir.x * speed, dir.y * speed, dir.z * speed),
      radius,
      damage,
      knockback,
      life: isUltimate ? 3.2 : 2.1,
      mesh: grp,
      isUltimate,
    };
    this.projectiles.push(proj);
    return proj;
  }

  public spawnStoneWall(
    ownerId: string,
    pos: Vec3,
    yaw: number,
    stoneMaterial: THREE.MeshStandardMaterial
  ): ActiveBarrier {
    const geo = new THREE.BoxGeometry(3.4, 2.3, 0.75);
    const mesh = new THREE.Mesh(geo, stoneMaterial);
    mesh.position.set(pos.x, -1.2, pos.z);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    const isZAligned = Math.abs(Math.sin(yaw)) > 0.7;
    const hx = isZAligned ? 0.55 : 1.75;
    const hz = isZAligned ? 1.75 : 0.55;
    const obstacle: ObstacleBox = {
      id: `muro_${ownerId}_${Date.now()}`,
      minX: pos.x - hx,
      maxX: pos.x + hx,
      minY: 0,
      maxY: 2.35,
      minZ: pos.z - hz,
      maxZ: pos.z + hz,
      temporary: true,
    };

    const barrier: ActiveBarrier = {
      id: obstacle.id,
      ownerId,
      mesh,
      obstacle,
      life: 6.0,
      targetY: 1.15,
    };
    this.barriers.push(barrier);
    this.spawnBurst({ x: pos.x, y: 0.4, z: pos.z }, '#d97706', 14, 5, 1.3, 9);
    return barrier;
  }

  public spawnAreaEffect(
    ownerId: string,
    techniqueId: string,
    element: ElementType,
    pos: Vec3,
    radius: number,
    damage: number,
    duration: number
  ): ActiveAreaEffect {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.05, pos.z);

    if (techniqueId === 'tormenta_fuego') {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.75, radius * 0.95, 7.5, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
        })
      );
      pillar.position.y = 3.75;
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.35, radius * 0.48, 7.8, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        })
      );
      core.position.y = 3.9;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.7, radius, 20),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      grp.add(pillar, core, ring);
    } else if (techniqueId === 'prision_acuatica') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.85, 12, 8),
        new THREE.MeshBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.45,
          wireframe: true,
        })
      );
      dome.position.y = 1.4;
      const vortex = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.85, 0.18, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      vortex.rotation.x = Math.PI / 2;
      vortex.position.y = 1.0;
      grp.add(dome, vortex);
    } else if (techniqueId === 'terremoto_ruinas') {
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 5), spikeMat);
        spike.position.set(Math.cos(ang) * radius * 0.68, 1.1, Math.sin(ang) * radius * 0.68);
        spike.rotation.z = -Math.cos(ang) * 0.25;
        spike.rotation.x = Math.sin(ang) * 0.25;
        grp.add(spike);
      }
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.8, radius, 20),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = -Math.PI / 2;
      grp.add(ring);
    } else {
      // Air gust shockwave ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.7, 0.16, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.0;
      grp.add(ring);
    }

    this.scene.add(grp);
    const fx: ActiveAreaEffect = {
      id: `${ownerId}_area_${Date.now()}_${Math.random()}`,
      ownerId,
      techniqueId,
      element,
      pos: new THREE.Vector3(pos.x, pos.y, pos.z),
      radius,
      damage,
      life: duration,
      maxLife: duration,
      appliedHit: false,
      mesh: grp,
    };
    this.areas.push(fx);
    this.spawnBurst({ x: pos.x, y: 1.0, z: pos.z }, ELEMENT_COLORS[element], 22, 8.5, 1.4, 7);
    return fx;
  }

  public update(dt: number): void {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 5;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale * ratio);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
    }

    // Update rising stone barriers
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      b.life -= dt;
      if (b.life > 0.6) {
        b.mesh.position.y += (b.targetY - b.mesh.position.y) * Math.min(1, dt * 12);
      } else {
        b.mesh.position.y -= dt * 3.5;
      }
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        this.barriers.splice(i, 1);
      }
    }

    // Update area effects
    for (let i = this.areas.length - 1; i >= 0; i--) {
      const a = this.areas[i];
      a.life -= dt;
      a.mesh.rotation.y += dt * 3.8;
      const t = 1 - a.life / a.maxLife;
      if (a.techniqueId === 'rafaga_veloz') {
        a.mesh.scale.setScalar(0.5 + t * 1.4);
      } else if (a.life < 0.35) {
        a.mesh.scale.setScalar(Math.max(0.05, a.life / 0.35));
      }
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        this.areas.splice(i, 1);
      }
    }
  }

  public clearAll(): void {
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const b of this.barriers) this.scene.remove(b.mesh);
    for (const a of this.areas) this.scene.remove(a.mesh);
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.projectiles = [];
    this.barriers = [];
    this.areas = [];
    this.particles = [];
  }
}
