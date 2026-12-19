import * as THREE from 'three';
import { HumanCharacter } from './character';
import { ModelRegistry } from './modelLoader';
import { ApartmentTextures } from './textures';
import { RoomPropSpawn } from './rooms';
import { NetPropState, ObstacleBox, PropInspectInfo, PropKind, PropSpec } from './types';

export const PROP_SPECS: Record<PropKind, PropSpec> = {
  terlik: {
    kind: 'terlik',
    name: 'Dosya Klasörü',
    weightLabel: 'Hafif',
    maxHp: 25,
    requiredStrength: 1,
    damage: 14,
    knockback: 5,
    radius: 0.22,
    throwSpeedMin: 15,
    throwSpeedMax: 22,
    arcLift: 4.0,
    bounciness: 0.35,
    catchable: true
  },
  mug: {
    kind: 'mug',
    name: 'Kahve Kupası',
    weightLabel: 'Hafif',
    maxHp: 15,
    requiredStrength: 1,
    damage: 15,
    knockback: 4.5,
    radius: 0.22,
    throwSpeedMin: 14.5,
    throwSpeedMax: 21,
    arcLift: 4.1,
    bounciness: 0.2,
    catchable: true,
    glbKey: 'teacup'
  },
  plate: {
    kind: 'plate',
    name: 'Klavye',
    weightLabel: 'Hafif',
    maxHp: 16,
    requiredStrength: 1,
    damage: 17,
    knockback: 4.2,
    radius: 0.24,
    throwSpeedMin: 16,
    throwSpeedMax: 23,
    arcLift: 3.4,
    bounciness: 0.15,
    catchable: true
  },
  pillow: {
    kind: 'pillow',
    name: 'Koltuk Minderi',
    weightLabel: 'Hafif',
    maxHp: 40,
    requiredStrength: 1,
    damage: 10,
    knockback: 9.5,
    radius: 0.32,
    throwSpeedMin: 13,
    throwSpeedMax: 18.5,
    arcLift: 4.5,
    bounciness: 0.45,
    catchable: true
  },
  book: {
    kind: 'book',
    name: 'Kalın Klasör',
    weightLabel: 'Hafif',
    maxHp: 35,
    requiredStrength: 1,
    damage: 18,
    knockback: 5.8,
    radius: 0.26,
    throwSpeedMin: 14,
    throwSpeedMax: 20,
    arcLift: 3.9,
    bounciness: 0.25,
    catchable: true
  },
  bottle: {
    kind: 'bottle',
    name: 'Cam Vazo',
    weightLabel: 'Hafif',
    maxHp: 16,
    requiredStrength: 1,
    damage: 19,
    knockback: 5.2,
    radius: 0.22,
    throwSpeedMin: 14.5,
    throwSpeedMax: 21.5,
    arcLift: 4.2,
    bounciness: 0.2,
    catchable: true,
    glbKey: 'vase'
  },
  plant: {
    kind: 'plant',
    name: 'Ofis Saksısı',
    weightLabel: 'Orta',
    maxHp: 30,
    requiredStrength: 2,
    damage: 25,
    knockback: 7.5,
    radius: 0.32,
    throwSpeedMin: 12,
    throwSpeedMax: 18,
    arcLift: 4.4,
    bounciness: 0.2,
    catchable: true,
    glbKey: 'plant'
  },
  lamp: {
    kind: 'lamp',
    name: 'Masa Lambası',
    weightLabel: 'Orta',
    maxHp: 45,
    requiredStrength: 2,
    damage: 27,
    knockback: 7.8,
    radius: 0.34,
    throwSpeedMin: 12,
    throwSpeedMax: 18,
    arcLift: 4.5,
    bounciness: 0.25,
    catchable: true,
    glbKey: 'lamp'
  },
  pan: {
    kind: 'pan',
    name: 'Laptop',
    weightLabel: 'Orta',
    maxHp: 75,
    requiredStrength: 2,
    damage: 30,
    knockback: 9.0,
    radius: 0.3,
    throwSpeedMin: 12.5,
    throwSpeedMax: 19,
    arcLift: 4.1,
    bounciness: 0.4,
    catchable: false
  },
  chair: {
    kind: 'chair',
    name: 'Ofis Koltuğu',
    weightLabel: 'Ağır',
    maxHp: 50,
    requiredStrength: 2,
    damage: 36,
    knockback: 12.5,
    radius: 0.45,
    throwSpeedMin: 9.8,
    throwSpeedMax: 15.2,
    arcLift: 4.8,
    bounciness: 0.25,
    catchable: false,
    glbKey: 'chair'
  },
  boombox: {
    kind: 'boombox',
    name: 'Yazıcı',
    weightLabel: 'Ağır',
    maxHp: 55,
    requiredStrength: 3,
    damage: 38,
    knockback: 11.5,
    radius: 0.36,
    throwSpeedMin: 10.2,
    throwSpeedMax: 15.6,
    arcLift: 4.7,
    bounciness: 0.28,
    catchable: false
  },
  tv: {
    kind: 'tv',
    name: 'Sunum Monitörü',
    weightLabel: 'Çok Ağır',
    maxHp: 80,
    requiredStrength: 3,
    damage: 48,
    knockback: 15.0,
    radius: 0.48,
    throwSpeedMin: 8.5,
    throwSpeedMax: 13.5,
    arcLift: 5.0,
    bounciness: 0.2,
    catchable: false
  },
  shelf: {
    kind: 'shelf',
    name: 'Arşiv Dolabı',
    weightLabel: 'Çok Ağır',
    maxHp: 110,
    requiredStrength: 4,
    damage: 62,
    knockback: 17.5,
    radius: 0.56,
    throwSpeedMin: 7.8,
    throwSpeedMax: 12.2,
    arcLift: 5.2,
    bounciness: 0.15,
    catchable: false
  }
};

export interface WorldProp {
  id: number;
  kind: PropKind;
  spec: PropSpec;
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  hp: number;
  maxHp: number;
  state: 'ground' | 'held' | 'thrown';
  ownerSlot: 0 | 1 | 2;
  fullChargeThrow: boolean;
  shakeTimer: number;
}

export interface BulletProjectile {
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  ownerSlot: 1 | 2;
  damage: number;
  life: number;
  color: string;
}

export interface PropHitResult {
  victimSlot: 1 | 2;
  attackerSlot: 1 | 2;
  damage: number;
  critical: boolean;
  heavy: boolean;
  knockbackDir: THREE.Vector3;
  knockbackForce: number;
  impactPos: THREE.Vector3;
  propShattered: boolean;
  propKind: PropKind;
}

export function buildPropVisual(
  kind: PropKind,
  models: ModelRegistry,
  tex: ApartmentTextures
): THREE.Group {
  const spec = PROP_SPECS[kind];
  if (spec.glbKey) {
    const heightMap: Record<string, number> = {
      chair: 0.86,
      lamp: 0.54,
      plant: 0.72,
      teacup: 0.22,
      vase: 0.42
    };
    const inst = models.instantiate(spec.glbKey, heightMap[spec.glbKey] || 0.52);
    if (inst) return inst.root;
  }

  const g = new THREE.Group();
  const shadow = (obj: THREE.Object3D) => {
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
  };

  switch (kind) {
    case 'terlik': {
      // Office folder
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.05, 0.36),
        new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55 })
      );
      cover.position.y = 0.025;
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.032, 0.33),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 })
      );
      paper.position.set(0.01, 0.03, 0);
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.02, 0.07),
        new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4 })
      );
      tab.position.set(-0.06, 0.052, -0.14);
      g.add(cover, paper, tab);
      break;
    }
    case 'mug': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.1, 0.22, 14),
        new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.22 })
      );
      body.position.y = 0.11;
      g.add(body);
      break;
    }
    case 'plate': {
      // Slim office keyboard
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.026, 0.18),
        new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.2 })
      );
      base.position.y = 0.014;
      const keys = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.016, 0.14),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 })
      );
      keys.position.y = 0.03;
      g.add(base, keys);
      break;
    }
    case 'pillow': {
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.18, 0.46),
        new THREE.MeshStandardMaterial({ color: '#ffbe0b', roughness: 0.8 })
      );
      pil.position.y = 0.1;
      g.add(pil);
      break;
    }
    case 'book': {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.12, 0.46),
        new THREE.MeshStandardMaterial({ color: '#1d3557', roughness: 0.45 })
      );
      b.position.y = 0.06;
      g.add(b);
      break;
    }
    case 'bottle': {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.34, 12),
        new THREE.MeshStandardMaterial({ color: '#2ec4b6', transparent: true, opacity: 0.85, roughness: 0.1 })
      );
      b.position.y = 0.17;
      g.add(b);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.14, 0.32, 12),
        new THREE.MeshStandardMaterial({ color: '#d66853', roughness: 0.6 })
      );
      pot.position.y = 0.16;
      const leaves = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: '#2a9d8f', roughness: 0.45 })
      );
      leaves.position.y = 0.44;
      g.add(pot, leaves);
      break;
    }
    case 'pan': {
      // Open silver office laptop
      const silver = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.72, roughness: 0.26 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.3), silver);
      base.position.y = 0.015;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.022), silver);
      lid.position.set(0, 0.15, -0.145);
      lid.rotation.x = -0.18;
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.38, 0.24),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      screen.position.set(0, 0.15, -0.132);
      screen.rotation.x = -0.18;
      g.add(base, lid, screen);
      break;
    }
    case 'boombox': {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.34, 0.24),
        new THREE.MeshStandardMaterial({ color: '#2b2d42', roughness: 0.35, metalness: 0.4 })
      );
      box.position.y = 0.17;
      for (const sx of [-0.18, 0.18]) {
        const spk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14),
          new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.3 })
        );
        spk.rotation.x = Math.PI / 2;
        spk.position.set(sx, 0.17, 0.12);
        g.add(spk);
      }
      g.add(box);
      break;
    }
    case 'tv': {
      // Sleek Modern Flatscreen TV on Brushed Steel Stand
      const metal = new THREE.MeshStandardMaterial({ color: '#1b1d24', metalness: 0.8, roughness: 0.22 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.26), metal);
      base.position.y = 0.02;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 10), metal);
      neck.position.y = 0.13;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.56, 0.05), metal);
      bezel.position.y = 0.48;
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.5),
        new THREE.MeshStandardMaterial({
          map: tex.tvScreen,
          emissiveMap: tex.tvScreen,
          emissive: '#ffffff',
          emissiveIntensity: 0.35,
          roughness: 0.12
        })
      );
      screen.position.set(0, 0.48, 0.028);
      g.add(base, neck, bezel, screen);
      break;
    }
    case 'shelf': {
      // Dark Walnut Multi-Tier Architectural Bookcase
      const wMat = new THREE.MeshStandardMaterial({ map: tex.woodFurniture, roughness: 0.4 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.18, 0.04), wMat);
      back.position.set(0, 0.59, -0.19);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.18, 0.4), wMat);
      sideL.position.set(-0.4, 0.59, 0);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.18, 0.4), wMat);
      sideR.position.set(0.4, 0.59, 0);
      g.add(back, sideL, sideR);
      for (const sy of [0.04, 0.42, 0.8, 1.16]) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.045, 0.42), wMat);
        plank.position.set(0, sy, 0);
        g.add(plank);
      }
      const bookCols = ['#7f1d1d', '#1e3a8a', '#d97706', '#065f46'];
      for (let i = 0; i < 4; i++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.28, 0.24),
          new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.5 })
        );
        bk.position.set(-0.24 + i * 0.14, 0.58, 0.02);
        g.add(bk);
      }
      break;
    }
    default: {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        new THREE.MeshStandardMaterial({ map: tex.cardboard, roughness: 0.7 })
      );
      box.position.y = 0.25;
      g.add(box);
      break;
    }
  }
  shadow(g);
  return g;
}

export class PropManager {
  public readonly group = new THREE.Group();
  public props: WorldProp[] = [];
  public bullets: BulletProjectile[] = [];
  private nextId = 1;
  private refillTimer = 0;

  private highlightRing: THREE.Mesh;
  private arcDots: THREE.Mesh[] = [];
  private bulletGeo = new THREE.SphereGeometry(0.065, 8, 8);

  constructor(
    private readonly models: ModelRegistry,
    private readonly tex: ApartmentTextures
  ) {
    this.highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 24),
      new THREE.MeshBasicMaterial({ color: '#00f5d4', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.highlightRing.rotation.x = -Math.PI / 2;
    this.highlightRing.visible = false;
    this.group.add(this.highlightRing);

    const dotGeo = new THREE.SphereGeometry(0.065, 8, 8);
    for (let i = 0; i < 14; i++) {
      const dot = new THREE.Mesh(
        dotGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#ffbe0b' : '#00f5d4',
          transparent: true,
          opacity: 0.85 - i * 0.04
        })
      );
      dot.visible = false;
      this.arcDots.push(dot);
      this.group.add(dot);
    }
  }

  public clear(): void {
    for (const p of this.props) this.group.remove(p.mesh);
    for (const b of this.bullets) {
      this.group.remove(b.mesh);
      (b.mesh.material as THREE.Material).dispose();
    }
    this.props = [];
    this.bullets = [];
    this.highlightRing.visible = false;
    this.hideTrajectory();
  }

  public spawnRoomProps(spawns: RoomPropSpawn[]): void {
    this.clear();
    this.nextId = 1;
    this.refillTimer = 0;
    for (const sp of spawns) {
      this.spawnProp(sp.kind, sp.pos.clone());
    }
  }

  public spawnProp(kind: PropKind, pos: THREE.Vector3, drop = false): WorldProp {
    const spec = PROP_SPECS[kind];
    const mesh = buildPropVisual(kind, this.models, this.tex);
    const startPos = pos.clone();
    if (drop) startPos.y = 3.5;
    mesh.position.copy(startPos);
    this.group.add(mesh);

    const prop: WorldProp = {
      id: this.nextId++,
      kind,
      spec,
      mesh,
      position: startPos,
      velocity: new THREE.Vector3(0, drop ? -1 : 0, 0),
      spin: new THREE.Vector3(),
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      state: 'ground',
      ownerSlot: 0,
      fullChargeThrow: false,
      shakeTimer: 0
    };
    this.props.push(prop);
    return prop;
  }

  public getPropById(id: number | null): WorldProp | undefined {
    if (id === null) return undefined;
    return this.props.find((p) => p.id === id);
  }

  public findNearestGrabbable(pos: THREE.Vector3, maxDist = 2.4): WorldProp | null {
    let best: WorldProp | null = null;
    let bestD2 = maxDist * maxDist;
    for (const p of this.props) {
      if (p.state !== 'ground') continue;
      const dx = p.position.x - pos.x;
      const dz = p.position.z - pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = p;
      }
    }
    return best;
  }

  public inspectNearest(pos: THREE.Vector3, playerStrength: number): PropInspectInfo | null {
    const p = this.findNearestGrabbable(pos, 2.75);
    if (!p) return null;
    return {
      name: p.spec.name,
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      requiredStrength: p.spec.requiredStrength,
      locked: p.spec.requiredStrength > playerStrength,
      damage: p.spec.damage
    };
  }

  public findCatchableIncoming(char: HumanCharacter, maxDist = 2.45): WorldProp | null {
    for (const p of this.props) {
      if (p.state !== 'thrown' || p.ownerSlot === char.slot || !p.spec.catchable) continue;
      const dx = p.position.x - char.position.x;
      const dy = p.position.y - (char.y + 1.0);
      const dz = p.position.z - char.position.z;
      if (dx * dx + dy * dy + dz * dz <= maxDist * maxDist) return p;
    }
    return null;
  }

  public grabProp(char: HumanCharacter, prop: WorldProp): void {
    prop.state = 'held';
    prop.ownerSlot = char.slot;
    prop.velocity.set(0, 0, 0);
    prop.spin.set(0, 0, 0);
    char.heldPropId = prop.id;
  }

  public throwHeldProp(
    char: HumanCharacter,
    dirX: number,
    dirZ: number,
    chargeRatio: number
  ): WorldProp | null {
    const prop = this.getPropById(char.heldPropId);
    if (!prop) return null;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const speed = THREE.MathUtils.lerp(prop.spec.throwSpeedMin, prop.spec.throwSpeedMax, chargeRatio);

    prop.state = 'thrown';
    prop.ownerSlot = char.slot;
    prop.fullChargeThrow = chargeRatio >= 0.82;
    prop.position.set(char.position.x + nx * 0.65, char.y + 1.45, char.position.z + nz * 0.65);
    prop.velocity.set(nx * speed, prop.spec.arcLift + chargeRatio * 1.4, nz * speed);
    prop.spin.set((Math.random() - 0.5) * 12, 8, (Math.random() - 0.5) * 12);
    prop.mesh.position.copy(prop.position);

    char.heldPropId = null;
    char.isCharging = false;
    char.chargeRatio = 0;
    return prop;
  }

  public spawnBullet(
    shooter: HumanCharacter,
    dirX: number,
    dirZ: number,
    gold: boolean
  ): void {
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const color = gold ? '#ffd700' : '#ff9f1c';
    const mesh = new THREE.Mesh(
      this.bulletGeo,
      new THREE.MeshBasicMaterial({ color })
    );
    const pos = new THREE.Vector3(shooter.position.x + nx * 0.6, shooter.y + 1.25, shooter.position.z + nz * 0.6);
    mesh.position.copy(pos);
    this.group.add(mesh);
    this.bullets.push({
      mesh,
      position: pos,
      velocity: new THREE.Vector3(nx * 28, 0, nz * 28),
      ownerSlot: shooter.slot,
      damage: gold ? 28 : 18,
      life: 0.9,
      color
    });
  }

  public updateTrajectory(
    char: HumanCharacter,
    dirX: number,
    dirZ: number,
    chargeRatio: number
  ): void {
    const prop = this.getPropById(char.heldPropId);
    if (!prop || !char.isCharging) {
      this.hideTrajectory();
      return;
    }
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const speed = THREE.MathUtils.lerp(prop.spec.throwSpeedMin, prop.spec.throwSpeedMax, chargeRatio);
    let px = char.position.x + nx * 0.65;
    let py = char.y + 1.45;
    let pz = char.position.z + nz * 0.65;
    const vx = nx * speed;
    let vy = prop.spec.arcLift + chargeRatio * 1.4;
    const vz = nz * speed;
    const step = 0.048;

    for (let i = 0; i < this.arcDots.length; i++) {
      px += vx * step;
      vy -= 22 * step;
      py += vy * step;
      pz += vz * step;
      const dot = this.arcDots[i];
      if (py <= 0.06) {
        dot.visible = false;
      } else {
        dot.visible = true;
        dot.position.set(px, py, pz);
      }
    }
  }

  public hideTrajectory(): void {
    for (const d of this.arcDots) d.visible = false;
  }

  public updateHighlight(localChar: HumanCharacter, strengthLv: number, time: number): void {
    if (localChar.heldPropId !== null || localChar.hp <= 0) {
      this.highlightRing.visible = false;
      return;
    }
    const nearest = this.findNearestGrabbable(localChar.position);
    if (!nearest) {
      this.highlightRing.visible = false;
      return;
    }
    this.highlightRing.visible = true;
    const locked = nearest.spec.requiredStrength > strengthLv;
    (this.highlightRing.material as THREE.MeshBasicMaterial).color.set(locked ? '#ff3b5c' : '#00f5d4');
    this.highlightRing.position.set(nearest.position.x, Math.max(0.03, nearest.position.y + 0.02), nearest.position.z);
    const pulse = 1 + Math.sin(time * 9) * 0.12;
    this.highlightRing.scale.set(pulse, pulse, 1);
  }

  public updatePhysics(
    dt: number,
    chars: [HumanCharacter, HumanCharacter],
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
    obstacles: ObstacleBox[],
    spawns: RoomPropSpawn[]
  ): { propHits: PropHitResult[]; bulletHits: { victimSlot: 1 | 2; attackerSlot: 1 | 2; damage: number; pos: THREE.Vector3; dir: THREE.Vector3; color: string }[] } {
    const propHits: PropHitResult[] = [];
    const bulletHits: { victimSlot: 1 | 2; attackerSlot: 1 | 2; damage: number; pos: THREE.Vector3; dir: THREE.Vector3; color: string }[] = [];
    const toRemove = new Set<number>();

    // Continuously replenish room props so the apartment never runs dry
    const groundCount = this.props.filter((p) => p.state === 'ground').length;
    if (groundCount < 11 && this.props.length < 16 && spawns.length > 0) {
      this.refillTimer += dt;
      if (this.refillTimer > 1.8) {
        this.refillTimer = 0;
        const refillKinds: PropKind[] = [
          'terlik',
          'mug',
          'plate',
          'pillow',
          'book',
          'bottle',
          'plant',
          'lamp',
          'pan',
          'chair',
          'tv'
        ];
        const sp = spawns[Math.floor(Math.random() * spawns.length)];
        const kind = refillKinds[Math.floor(Math.random() * refillKinds.length)];
        this.spawnProp(kind, sp.pos.clone(), true);
      }
    } else {
      this.refillTimer = 0;
    }

    for (const prop of this.props) {
      if (prop.shakeTimer > 0) {
        prop.shakeTimer = Math.max(0, prop.shakeTimer - dt);
        prop.mesh.position.x = prop.position.x + Math.sin(prop.shakeTimer * 45) * 0.08;
      }

      if (prop.state === 'held') {
        const owner = chars.find((c) => c.slot === prop.ownerSlot);
        if (owner && owner.heldPropId === prop.id) {
          const wp = new THREE.Vector3();
          owner.holdAnchor.getWorldPosition(wp);
          prop.position.copy(wp);
          prop.mesh.position.copy(wp);
          prop.mesh.rotation.set(0, owner.facing, 0);
        } else {
          prop.state = 'ground';
          prop.ownerSlot = 0;
        }
        continue;
      }

      if (prop.state === 'thrown' || prop.position.y > 0.02 || prop.velocity.y !== 0) {
        prop.velocity.y -= 22 * dt;
        prop.position.addScaledVector(prop.velocity, dt);
      }

      if (prop.state === 'thrown') {
        prop.mesh.rotation.x += prop.spin.x * dt;
        prop.mesh.rotation.y += prop.spin.y * dt;
        prop.mesh.rotation.z += prop.spin.z * dt;

        for (const target of chars) {
          if (target.slot === prop.ownerSlot || target.hp <= 0 || target.invulnTimer > 0) continue;
          const dx = prop.position.x - target.position.x;
          const dz = prop.position.z - target.position.z;
          const hitR = target.radius + prop.spec.radius;
          if (
            prop.position.y >= target.y - 0.1 &&
            prop.position.y <= target.y + 1.95 &&
            dx * dx + dz * dz <= hitR * hitR
          ) {
            const crit = prop.fullChargeThrow;
            const dmg = Math.round(prop.spec.damage * (crit ? 1.25 : 1));
            const kb = new THREE.Vector3(prop.velocity.x, 0, prop.velocity.z);
            if (kb.lengthSq() < 0.01) kb.set(dx, 0, dz);
            kb.normalize();

            // Damage prop's own HP!
            prop.hp = Math.max(0, prop.hp - (crit ? 22 : 16));
            const shattered = prop.hp <= 0;

            propHits.push({
              victimSlot: target.slot,
              attackerSlot: prop.ownerSlot as 1 | 2,
              damage: dmg,
              critical: crit,
              heavy: prop.spec.damage >= 30,
              knockbackDir: kb,
              knockbackForce: prop.spec.knockback * (crit ? 1.2 : 1),
              impactPos: prop.position.clone(),
              propShattered: shattered,
              propKind: prop.kind
            });

            if (shattered) {
              toRemove.add(prop.id);
            } else {
              prop.velocity.x = -prop.velocity.x * 0.35;
              prop.velocity.z = -prop.velocity.z * 0.35;
              prop.velocity.y = 3.6;
              prop.state = 'ground';
              prop.ownerSlot = 0;
              prop.fullChargeThrow = false;
            }
            break;
          }
        }
        if (toRemove.has(prop.id)) continue;
      }

      // Room Wall Bounds
      if (prop.position.x < bounds.minX + prop.spec.radius) {
        prop.position.x = bounds.minX + prop.spec.radius;
        prop.velocity.x = Math.abs(prop.velocity.x) * 0.5;
      } else if (prop.position.x > bounds.maxX - prop.spec.radius) {
        prop.position.x = bounds.maxX - prop.spec.radius;
        prop.velocity.x = -Math.abs(prop.velocity.x) * 0.5;
      }
      if (prop.position.z < bounds.minZ + prop.spec.radius) {
        prop.position.z = bounds.minZ + prop.spec.radius;
        prop.velocity.z = Math.abs(prop.velocity.z) * 0.5;
      } else if (prop.position.z > bounds.maxZ - prop.spec.radius) {
        prop.position.z = bounds.maxZ - prop.spec.radius;
        prop.velocity.z = -Math.abs(prop.velocity.z) * 0.5;
      }

      // Furniture support
      let supportY = 0;
      for (const box of obstacles) {
        const insideXZ =
          prop.position.x >= box.minX - prop.spec.radius * 0.35 &&
          prop.position.x <= box.maxX + prop.spec.radius * 0.35 &&
          prop.position.z >= box.minZ - prop.spec.radius * 0.35 &&
          prop.position.z <= box.maxZ + prop.spec.radius * 0.35;
        if (!insideXZ) continue;
        if (prop.position.y >= box.height - 0.14 && prop.velocity.y <= 0) {
          supportY = Math.max(supportY, box.height);
        } else if (prop.position.y < box.height - 0.15) {
          const cx = (box.minX + box.maxX) * 0.5;
          const cz = (box.minZ + box.maxZ) * 0.5;
          if (Math.abs(prop.position.x - cx) > Math.abs(prop.position.z - cz)) {
            prop.velocity.x = -prop.velocity.x * 0.45;
          } else {
            prop.velocity.z = -prop.velocity.z * 0.45;
          }
        }
      }

      if (prop.position.y <= supportY) {
        prop.position.y = supportY;
        if (Math.abs(prop.velocity.y) > 3.2) {
          if (prop.state === 'thrown') {
            prop.hp = Math.max(0, prop.hp - 8);
            if (prop.hp <= 0) {
              toRemove.add(prop.id);
              continue;
            }
          }
          prop.velocity.y = Math.abs(prop.velocity.y) * prop.spec.bounciness;
          prop.velocity.x *= 0.65;
          prop.velocity.z *= 0.65;
        } else {
          prop.velocity.y = 0;
          prop.velocity.x *= Math.max(0, 1 - dt * 6);
          prop.velocity.z *= Math.max(0, 1 - dt * 6);
          if (Math.hypot(prop.velocity.x, prop.velocity.z) < 0.7) {
            prop.velocity.set(0, 0, 0);
            prop.state = 'ground';
            prop.ownerSlot = 0;
            prop.fullChargeThrow = false;
            prop.mesh.rotation.x = THREE.MathUtils.lerp(prop.mesh.rotation.x, 0, Math.min(1, dt * 12));
            prop.mesh.rotation.z = THREE.MathUtils.lerp(prop.mesh.rotation.z, 0, Math.min(1, dt * 12));
          }
        }
      }
      prop.mesh.position.copy(prop.position);
    }

    if (toRemove.size > 0) {
      this.props = this.props.filter((p) => {
        if (toRemove.has(p.id)) {
          this.group.remove(p.mesh);
          return false;
        }
        return true;
      });
    }

    // Update Pistol Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      b.position.addScaledVector(b.velocity, dt);
      b.mesh.position.copy(b.position);

      let hitWall =
        b.life <= 0 ||
        b.position.x < bounds.minX ||
        b.position.x > bounds.maxX ||
        b.position.z < bounds.minZ ||
        b.position.z > bounds.maxZ;

      if (!hitWall) {
        for (const box of obstacles) {
          if (
            b.position.y < box.height &&
            b.position.x >= box.minX &&
            b.position.x <= box.maxX &&
            b.position.z >= box.minZ &&
            b.position.z <= box.maxZ
          ) {
            hitWall = true;
            break;
          }
        }
      }

      let hitTarget = false;
      if (!hitWall) {
        for (const target of chars) {
          if (target.slot === b.ownerSlot || target.hp <= 0 || target.invulnTimer > 0) continue;
          const dx = b.position.x - target.position.x;
          const dz = b.position.z - target.position.z;
          if (dx * dx + dz * dz <= (target.radius + 0.14) ** 2) {
            const dir = b.velocity.clone().setY(0).normalize();
            bulletHits.push({
              victimSlot: target.slot,
              attackerSlot: b.ownerSlot,
              damage: b.damage,
              pos: b.position.clone(),
              dir,
              color: b.color
            });
            hitTarget = true;
            break;
          }
        }
      }

      if (hitWall || hitTarget) {
        this.group.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.bullets.splice(i, 1);
      }
    }

    return { propHits, bulletHits };
  }

  public serializeProps(): NetPropState[] {
    return this.props.map((p) => ({
      id: p.id,
      kind: p.kind,
      x: Number(p.position.x.toFixed(2)),
      y: Number(p.position.y.toFixed(2)),
      z: Number(p.position.z.toFixed(2)),
      rx: Number(p.mesh.rotation.x.toFixed(2)),
      ry: Number(p.mesh.rotation.y.toFixed(2)),
      rz: Number(p.mesh.rotation.z.toFixed(2)),
      hp: Math.ceil(p.hp),
      state: p.state,
      ownerSlot: p.ownerSlot
    }));
  }

  public applyNetworkState(netProps: NetPropState[], chars: [HumanCharacter, HumanCharacter], dt: number): void {
    const ids = new Set(netProps.map((n) => n.id));
    this.props = this.props.filter((p) => {
      if (!ids.has(p.id)) {
        this.group.remove(p.mesh);
        return false;
      }
      return true;
    });

    for (const np of netProps) {
      let existing = this.props.find((p) => p.id === np.id);
      if (!existing) {
        const mesh = buildPropVisual(np.kind, this.models, this.tex);
        this.group.add(mesh);
        existing = {
          id: np.id,
          kind: np.kind,
          spec: PROP_SPECS[np.kind],
          mesh,
          position: new THREE.Vector3(np.x, np.y, np.z),
          velocity: new THREE.Vector3(),
          spin: new THREE.Vector3(),
          hp: np.hp,
          maxHp: PROP_SPECS[np.kind].maxHp,
          state: np.state,
          ownerSlot: np.ownerSlot,
          fullChargeThrow: false,
          shakeTimer: 0
        };
        this.props.push(existing);
      }
      existing.state = np.state;
      existing.ownerSlot = np.ownerSlot;
      existing.hp = np.hp;

      if (np.state === 'held') {
        const owner = chars.find((c) => c.slot === np.ownerSlot);
        if (owner) {
          const wp = new THREE.Vector3();
          owner.holdAnchor.getWorldPosition(wp);
          existing.position.copy(wp);
          existing.mesh.position.copy(wp);
          existing.mesh.rotation.set(0, owner.facing, 0);
          continue;
        }
      }
      existing.position.lerp(new THREE.Vector3(np.x, np.y, np.z), Math.min(1, dt * 18));
      existing.mesh.position.copy(existing.position);
      existing.mesh.rotation.set(np.rx, np.ry, np.rz);
    }
  }
}
