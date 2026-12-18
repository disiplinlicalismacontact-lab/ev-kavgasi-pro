import * as THREE from 'three';

interface PItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

/**
 * Thermal-optimized ParticleSystem:
 * Reuses shared geometries & cached materials to prevent GPU memory churn on phones.
 */
export class ParticleSystem {
  public readonly group = new THREE.Group();
  private items: PItem[] = [];
  private maxParticles = 120;
  private boxGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  private sphereGeo = new THREE.SphereGeometry(0.08, 6, 6);
  private matCache = new Map<string, THREE.MeshBasicMaterial>();

  public setMaxParticles(max: number): void {
    this.maxParticles = max;
  }

  public clear(): void {
    for (const p of this.items) {
      this.group.remove(p.mesh);
    }
    this.items = [];
  }

  private getMat(color: string): THREE.MeshBasicMaterial {
    let m = this.matCache.get(color);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color });
      this.matCache.set(color, m);
    }
    return m;
  }

  private spawn(
    sphere: boolean,
    color: string,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    life: number,
    gravity: number,
    scale = 1
  ): void {
    if (this.items.length >= this.maxParticles) return;
    const mesh = new THREE.Mesh(sphere ? this.sphereGeo : this.boxGeo, this.getMat(color));
    mesh.position.copy(pos);
    mesh.scale.setScalar(scale);
    this.group.add(mesh);
    this.items.push({ mesh, vel, life, maxLife: life, gravity });
  }

  public emitBurst(pos: THREE.Vector3, color: string, count = 10, speed = 6.5): void {
    for (let i = 0; i < count; i++) {
      this.spawn(
        i % 2 === 0,
        i % 3 === 0 ? '#ffffff' : color,
        pos.clone(),
        new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          2 + Math.random() * 4.5,
          (Math.random() - 0.5) * speed
        ),
        0.48,
        -16,
        0.8 + Math.random() * 0.5
      );
    }
  }

  public emitDash(pos: THREE.Vector3): void {
    for (let i = 0; i < 5; i++) {
      this.spawn(
        true,
        '#f8f9fa',
        new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.35, 0.16, pos.z + (Math.random() - 0.5) * 0.35),
        new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2),
        0.32,
        -2,
        0.85
      );
    }
  }

  public emitHeal(pos: THREE.Vector3): void {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.spawn(
        true,
        '#00ff88',
        new THREE.Vector3(pos.x + Math.cos(a) * 0.35, 0.7, pos.z + Math.sin(a) * 0.35),
        new THREE.Vector3(Math.cos(a) * 1.2, 3.0, Math.sin(a) * 1.2),
        0.55,
        -1,
        0.9
      );
    }
  }

  public update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.items.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) {
        p.mesh.position.y = 0.05;
        p.vel.y = Math.abs(p.vel.y) * 0.3;
      }
      const s = Math.max(0.1, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }
}
