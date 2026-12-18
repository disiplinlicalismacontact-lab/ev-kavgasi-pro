import * as THREE from 'three';
import { ModelRegistry } from './modelLoader';
import {
  AccessoryKind,
  CharacterCustomization,
  GenderRole,
  ObstacleBox,
  OutfitStyle,
  ShowcasePose,
  WeaponKind
} from './types';

const OUTFIT_COLORS: Record<OutfitStyle, { tint: string; emissive: string; emissiveInt: number }> = {
  classic: { tint: '#ffffff', emissive: '#000000', emissiveInt: 0 },
  street: { tint: '#8ecae6', emissive: '#023e8a', emissiveInt: 0.06 },
  royal: { tint: '#ebd29b', emissive: '#5e4010', emissiveInt: 0.06 },
  cyber: { tint: '#72efdd', emissive: '#0b4f6c', emissiveInt: 0.1 },
  crimson: { tint: '#e07a88', emissive: '#590d22', emissiveInt: 0.08 }
};

const TMP_ACC_POS = new THREE.Vector3();
const TMP_ACC_Q1 = new THREE.Quaternion();
const TMP_ACC_Q2 = new THREE.Quaternion();
const TMP_BONE_E = new THREE.Euler();
const TMP_BONE_Q = new THREE.Quaternion();

interface MixamoRigBones {
  head?: THREE.Object3D;
  spine2?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftForeArm?: THREE.Object3D;
  rightForeArm?: THREE.Object3D;
  leftUpLeg?: THREE.Object3D;
  rightUpLeg?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
}

export class HumanCharacter {
  public readonly slot: 1 | 2;
  public readonly root = new THREE.Group();
  public readonly modelAnchor = new THREE.Group();
  public readonly holdAnchor = new THREE.Group();
  public readonly handWeaponAnchor = new THREE.Group();
  public readonly groundRing: THREE.Mesh;
  public readonly chargeAura: THREE.Mesh;
  private bossHornsGroup: THREE.Group | null = null;
  private accessoryGroup: THREE.Group | null = null;
  private glbRoot: THREE.Object3D | null = null;
  private weaponMesh: THREE.Group | null = null;
  private hitFlashMesh: THREE.Mesh;

  private mixer: THREE.AnimationMixer | null = null;
  private actions: Record<string, THREE.AnimationAction> = {};
  private currentAnim = '';
  private showcasePose: ShowcasePose = 'idle';
  private rigBones: MixamoRigBones = {};
  private rigRest: Partial<Record<keyof MixamoRigBones, THREE.Quaternion>> = {};
  private accessoryKind: AccessoryKind = 'none';

  public gender: GenderRole = 'male';
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public y = 0;
  public vy = 0;
  public grounded = true;
  public facing = 0;
  public radius = 0.48;

  // Call of Duty Health + Armor system
  public hp = 100;
  public maxHp = 100;
  public armor = 50;
  public maxArmor = 50;
  public lastDamagedAt = 0;

  public dashCooldown = 0;
  public dashTimer = 0;
  public dashDir = new THREE.Vector3(0, 0, 1);
  public kickCooldown = 0;
  public kickTimer = 0;
  public fireCooldown = 0;
  public invulnTimer = 0;
  public hitFlashTimer = 0;
  public stunTimer = 0;

  public heldPropId: number | null = null;
  public equippedWeapon: WeaponKind = 'none';
  public isCharging = false;
  public chargeRatio = 0;

  // Guest network interpolation
  public netTargetPos = new THREE.Vector3();
  public netTargetY = 0;
  public netTargetFacing = 0;

  constructor(slot: 1 | 2, private readonly models: ModelRegistry) {
    this.slot = slot;
    this.root.add(this.modelAnchor);

    const ringCol = slot === 1 ? '#00f5d4' : '#ff4d2e';
    this.groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.65, 28),
      new THREE.MeshBasicMaterial({
        color: ringCol,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    this.groundRing.rotation.x = -Math.PI / 2;
    this.groundRing.position.y = 0.03;
    this.root.add(this.groundRing);

    this.chargeAura = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.86, 28),
      new THREE.MeshBasicMaterial({
        color: slot === 1 ? '#ffbe0b' : '#ff1e42',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      })
    );
    this.chargeAura.rotation.x = -Math.PI / 2;
    this.chargeAura.position.y = 0.04;
    this.root.add(this.chargeAura);

    // Lightweight translucent hit-flash cylinder around character
    this.hitFlashMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.75, 14),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.hitFlashMesh.position.y = 0.9;
    this.modelAnchor.add(this.hitFlashMesh);

    // Hold anchor above head / in front
    this.holdAnchor.position.set(0, 1.95, 0.32);
    this.modelAnchor.add(this.holdAnchor);

    // Hand weapon anchor (right hand)
    this.handWeaponAnchor.position.set(0.32, 1.15, 0.32);
    this.modelAnchor.add(this.handWeaponAnchor);
  }

  public setAppearance(gender: GenderRole, bossLevel = 1): void {
    this.gender = gender;
    // Clear previous model children except persistent anchors
    for (let i = this.modelAnchor.children.length - 1; i >= 0; i--) {
      const ch = this.modelAnchor.children[i];
      if (ch !== this.holdAnchor && ch !== this.handWeaponAnchor && ch !== this.hitFlashMesh) {
        this.modelAnchor.remove(ch);
      }
    }
    this.mixer = null;
    this.actions = {};
    this.currentAnim = '';
    this.bossHornsGroup = null;
    this.accessoryGroup = null;
    this.glbRoot = null;
    this.rigBones = {};

    const modelKey = gender === 'female' ? 'michelle' : 'soldier';
    const inst = this.models.instantiate(modelKey, gender === 'female' ? 1.66 : 1.78);
    if (inst) {
      // Soldier faces -Z while Michelle faces +Z in Three.js examples
      inst.root.rotation.y = gender === 'female' ? 0 : Math.PI;
      // Tune GLB PBR materials for natural, lifelike skin/cloth under apartment lights
      inst.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm.isMeshStandardMaterial) {
              sm.envMapIntensity = 0.85;
              if (sm.roughness < 0.35 && sm.metalness < 0.3) sm.roughness = 0.48;
            }
          }
        }
      });
      this.glbRoot = inst.root;
      this.modelAnchor.add(inst.root);

      // Collect Mixamo bones & capture exact rest quaternions for upright procedural animation
      this.rigBones = {};
      this.rigRest = {};
      inst.root.traverse((obj) => {
        const n = obj.name.toLowerCase();
        if (n.endsWith('head')) this.rigBones.head = obj;
        else if (n.endsWith('spine2')) this.rigBones.spine2 = obj;
        else if (n.endsWith('leftarm')) this.rigBones.leftArm = obj;
        else if (n.endsWith('rightarm')) this.rigBones.rightArm = obj;
        else if (n.endsWith('leftforearm')) this.rigBones.leftForeArm = obj;
        else if (n.endsWith('rightforearm')) this.rigBones.rightForeArm = obj;
        else if (n.endsWith('leftupleg')) this.rigBones.leftUpLeg = obj;
        else if (n.endsWith('rightupleg')) this.rigBones.rightUpLeg = obj;
        else if (n.endsWith('leftleg')) this.rigBones.leftLeg = obj;
        else if (n.endsWith('rightleg')) this.rigBones.rightLeg = obj;
      });
      (Object.keys(this.rigBones) as (keyof MixamoRigBones)[]).forEach((k) => {
        const bone = this.rigBones[k];
        if (bone) this.rigRest[k] = bone.quaternion.clone();
      });

      const hasIdleOrWalk = inst.animations.some((c) => {
        const ln = c.name.toLowerCase();
        return ln.includes('idle') || ln.includes('walk') || ln.includes('run');
      });

      if (hasIdleOrWalk && inst.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(inst.root);
        for (const clip of inst.animations) {
          const act = this.mixer.clipAction(clip);
          const name = clip.name.toLowerCase();
          if (name.includes('idle')) this.actions.idle = act;
          else if (name.includes('run')) this.actions.run = act;
          else if (name.includes('walk')) this.actions.walk = act;
        }
        if (!this.actions.run) {
          this.actions.run = this.actions.walk || this.actions.idle;
        }
        if (this.actions.idle) {
          this.actions.idle.play();
          this.currentAnim = 'idle';
          this.mixer.update(0.02);
        }
      } else {
        // Apply immediate natural fighting/standing pose on frame 0
        this.applyProceduralBones(0, 0, false);
      }
    } else {
      // Fallback stylized humanoid if GLB not loaded
      const col = this.slot === 1 ? '#00a8ff' : '#ff4d2e';
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 0.85, 6, 12),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
      );
      body.position.y = 0.9;
      body.castShadow = true;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#ffcaa6', roughness: 0.5 })
      );
      head.position.y = 1.6;
      head.castShadow = true;
      this.modelAnchor.add(body, head);
    }

    // Boss Visual Escalation (rooms 3-7): crimson rage tint, glowing eyes, curved horns, Room 7 scale-up
    if (this.slot === 2 && bossLevel >= 3) {
      const ringMat = this.groundRing.material as THREE.MeshBasicMaterial;
      ringMat.color.set(bossLevel >= 7 ? '#ff0022' : bossLevel >= 5 ? '#ff2a1a' : '#ff592e');

      if (this.glbRoot) {
        const rageScale = bossLevel >= 7 ? 1.07 : bossLevel >= 5 ? 1.04 : 1.01;
        this.glbRoot.scale.setScalar(rageScale);
        const rageTint =
          bossLevel >= 7 ? '#c24a58' : bossLevel >= 5 ? '#e07a80' : '#ffd2c8';
        const rageEmissive = bossLevel >= 5 ? '#8a0a1b' : '#4a0610';
        const rageIntensity = bossLevel >= 7 ? 0.42 : bossLevel >= 5 ? 0.28 : 0.14;
        this.glbRoot.traverse((obj) => {
          const m = (obj as THREE.Mesh).material;
          if (!m) return;
          const mats = Array.isArray(m) ? m : [m];
          for (const mat of mats) {
            const sm = mat as THREE.MeshStandardMaterial;
            if (!sm.isMeshStandardMaterial) continue;
            sm.color.multiply(new THREE.Color(rageTint));
            sm.emissive.set(rageEmissive);
            sm.emissiveIntensity = rageIntensity;
          }
        });
      }

      const horns = new THREE.Group();
      // Glowing angry eyes centered on Mixamo Head bone origin
      const eyeMat = new THREE.MeshBasicMaterial({ color: bossLevel >= 7 ? '#ff0028' : '#ff2a14' });
      for (const ex of [-0.036, 0.036]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), eyeMat);
        eye.position.set(ex, 0.1, 0.105);
        horns.add(eye);
      }
      if (bossLevel >= 5) {
        const hornBaseMat = new THREE.MeshStandardMaterial({ color: '#1b090f', roughness: 0.3, metalness: 0.25 });
        const hornTipMat = new THREE.MeshStandardMaterial({
          color: '#ff2b3a',
          emissive: bossLevel >= 7 ? '#ff1e00' : '#9b0918',
          emissiveIntensity: bossLevel >= 7 ? 0.85 : 0.45,
          roughness: 0.25
        });
        const hScale = bossLevel >= 7 ? 1.15 : bossLevel === 6 ? 0.92 : 0.72;
        for (const side of [-1, 1]) {
          const horn = new THREE.Group();
          horn.position.set(side * 0.068, 0.172, 0.018);
          horn.rotation.z = -side * 0.34;
          horn.rotation.x = 0.22;
          horn.scale.setScalar(hScale);
          const lower = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 8), hornBaseMat);
          lower.position.y = 0.048;
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.085, 8), hornTipMat);
          tip.position.set(-side * 0.014, 0.118, 0.022);
          tip.rotation.z = side * 0.38;
          tip.rotation.x = 0.25;
          horn.add(lower, tip);
          horns.add(horn);
        }
      }
      this.bossHornsGroup = horns;
      this.modelAnchor.add(horns);
      this.syncAccessoryToBones();
    }
  }

  public setEquippedWeapon(w: WeaponKind): void {
    this.equippedWeapon = w;
    if (this.weaponMesh) {
      this.handWeaponAnchor.remove(this.weaponMesh);
      this.weaponMesh = null;
    }
    if (w === 'none') return;

    const g = new THREE.Group();
    if (w === 'pan') {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: '#2b2d42', roughness: 0.5 })
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.1;
      const pan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.17, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: '#343a40', metalness: 0.8, roughness: 0.25 })
      );
      pan.position.z = 0.34;
      g.add(handle, pan);
    } else {
      const isGold = w === 'gold_pistol';
      const gunMat = new THREE.MeshStandardMaterial({
        color: isGold ? '#ffd700' : '#22262e',
        metalness: 0.85,
        roughness: 0.22
      });
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.28), gunMat);
      slide.position.set(0, 0.04, 0.14);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.07), gunMat);
      grip.position.set(0, -0.04, 0.04);
      grip.rotation.x = 0.22;
      g.add(slide, grip);
    }
    this.weaponMesh = g;
    this.handWeaponAnchor.add(g);
  }

  public resetPosition(x: number, z: number, facing: number): void {
    this.position.set(x, 0, z);
    this.velocity.set(0, 0, 0);
    this.y = 0;
    this.vy = 0;
    this.grounded = true;
    this.facing = facing;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.kickCooldown = 0;
    this.kickTimer = 0;
    this.fireCooldown = 0;
    this.invulnTimer = 0;
    this.hitFlashTimer = 0;
    this.stunTimer = 0;
    this.heldPropId = null;
    this.isCharging = false;
    this.chargeRatio = 0;
    this.netTargetPos.set(x, 0, z);
    this.netTargetY = 0;
    this.netTargetFacing = facing;
    this.modelAnchor.rotation.set(0, facing, 0);
    this.syncTransform();
  }

  /**
   * Call of Duty Health + Armor Damage Rule:
   * Armor ALWAYS absorbs damage first. Main HP cannot be touched until Armor == 0.
   */
  public applyDamage(amount: number, nowSec: number): { armorBroken: boolean; hpDamage: number } {
    this.lastDamagedAt = nowSec;
    this.hitFlashTimer = 0.2;
    let remaining = Math.max(1, Math.round(amount));
    let armorBroken = false;

    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, remaining);
      this.armor -= absorbed;
      remaining -= absorbed;
      if (this.armor === 0) {
        armorBroken = true;
      }
    }

    let hpDamage = 0;
    if (remaining > 0) {
      hpDamage = Math.min(this.hp, remaining);
      this.hp = Math.max(0, this.hp - remaining);
    }
    return { armorBroken, hpDamage };
  }

  public syncTransform(): void {
    this.root.position.set(this.position.x, 0, this.position.z);
    this.modelAnchor.position.y = this.y;
    this.syncAccessoryToBones();
  }

  private syncAccessoryToBones(): void {
    const syncToBone = (group: THREE.Group | null, bone: THREE.Object3D | undefined, fallbackY: number) => {
      if (!group) return;
      if (!bone) {
        group.position.set(0, fallbackY, 0);
        group.quaternion.identity();
        return;
      }
      this.modelAnchor.updateMatrixWorld(true);
      bone.getWorldPosition(TMP_ACC_POS);
      this.modelAnchor.worldToLocal(TMP_ACC_POS);
      bone.getWorldQuaternion(TMP_ACC_Q1);
      this.modelAnchor.getWorldQuaternion(TMP_ACC_Q2);
      TMP_ACC_Q2.invert().multiply(TMP_ACC_Q1);
      group.position.copy(TMP_ACC_POS);
      group.quaternion.copy(TMP_ACC_Q2);
    };

    if (this.accessoryGroup && this.accessoryKind !== 'none') {
      const bone = this.accessoryKind === 'cape' ? this.rigBones.spine2 : this.rigBones.head;
      const fallbackY =
        this.accessoryKind === 'cape' ? 1.2 : this.gender === 'female' ? 1.54 : 1.62;
      syncToBone(this.accessoryGroup, bone, fallbackY);
    }
    if (this.bossHornsGroup) {
      syncToBone(this.bossHornsGroup, this.rigBones.head, this.gender === 'female' ? 1.54 : 1.62);
    }
  }

  public applyCustomization(cust: CharacterCustomization): void {
    // 1. Apply outfit PBR tint & sheen on GLB meshes
    const palette = OUTFIT_COLORS[cust.outfitStyle] || OUTFIT_COLORS.classic;
    if (this.glbRoot) {
      this.glbRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const sm = m as THREE.MeshStandardMaterial;
          if (!sm.isMeshStandardMaterial) continue;
          sm.color.set(palette.tint);
          sm.emissive.set(palette.emissive);
          sm.emissiveIntensity = palette.emissiveInt;
        }
      });
    }

    // 2. Rebuild 3D Accessory centered on skeleton bone origin (synced every frame)
    if (this.accessoryGroup) {
      this.modelAnchor.remove(this.accessoryGroup);
      this.accessoryGroup = null;
    }
    this.accessoryKind = cust.accessory;
    if (cust.accessory !== 'none') {
      const acc = new THREE.Group();
      const fem = this.gender === 'female';
      if (cust.accessory === 'sunglasses') {
        const frameMat = new THREE.MeshStandardMaterial({
          color: '#111827',
          metalness: 0.88,
          roughness: 0.14
        });
        const eyeY = fem ? 0.098 : 0.105;
        const eyeZ = fem ? 0.084 : 0.09;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.042, 0.028), frameMat);
        bar.position.set(0, eyeY, eyeZ);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.11), frameMat);
        armL.position.set(-0.08, eyeY + 0.004, eyeZ - 0.055);
        const armR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.11), frameMat);
        armR.position.set(0.08, eyeY + 0.004, eyeZ - 0.055);
        acc.add(bar, armL, armR);
      } else if (cust.accessory === 'crown') {
        const gold = new THREE.MeshStandardMaterial({
          color: '#e5b842',
          metalness: 0.9,
          roughness: 0.2
        });
        const topY = fem ? 0.17 : 0.178;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.094, 0.048, 16), gold);
        band.position.set(0, topY, -0.005);
        acc.add(band);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 6), gold);
          sp.position.set(Math.cos(a) * 0.08, topY + 0.048, -0.005 + Math.sin(a) * 0.08);
          acc.add(sp);
        }
      } else if (cust.accessory === 'cap') {
        const capMat = new THREE.MeshStandardMaterial({ color: '#9e2a2b', roughness: 0.58 });
        const capY = fem ? 0.132 : 0.14;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
          capMat
        );
        dome.position.set(0, capY, -0.005);
        dome.rotation.x = -0.1;
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.018, 0.13), capMat);
        brim.position.set(0, capY - 0.005, 0.105);
        brim.rotation.x = 0.08;
        acc.add(dome, brim);
      } else if (cust.accessory === 'cape') {
        const capeMat = new THREE.MeshStandardMaterial({
          color: '#5a189a',
          roughness: 0.7,
          side: THREE.DoubleSide
        });
        const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.08), capeMat);
        shoulders.position.set(0, 0.12, -0.1);
        const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.025), capeMat);
        cape.position.set(0, -0.34, -0.17);
        cape.rotation.x = 0.12;
        acc.add(shoulders, cape);
      }
      this.accessoryGroup = acc;
      this.modelAnchor.add(acc);
      this.syncAccessoryToBones();
    }

    // 3. Aura ring color
    const ringMat = this.groundRing.material as THREE.MeshBasicMaterial;
    if (cust.aura === 'gold') ringMat.color.set('#ffd700');
    else if (cust.aura === 'fire') ringMat.color.set('#ff4500');
    else if (cust.aura === 'cyan') ringMat.color.set('#00f5d4');
    else ringMat.color.set(this.slot === 1 ? '#00a8ff' : '#ff4d2e');
    this.groundRing.visible = cust.aura !== 'none';
  }

  public setShowcasePose(pose: ShowcasePose): void {
    this.showcasePose = pose;
  }

  private applyBoneDelta(key: keyof MixamoRigBones, rx: number, ry: number, rz: number): void {
    const bone = this.rigBones[key];
    const rest = this.rigRest[key];
    if (!bone || !rest) return;
    TMP_BONE_E.set(rx, ry, rz);
    TMP_BONE_Q.setFromEuler(TMP_BONE_E);
    bone.quaternion.copy(rest).multiply(TMP_BONE_Q);
  }

  private applyProceduralBones(speed: number, time: number, holding: boolean): void {
    if (!this.rigBones.leftArm || !this.rigBones.rightArm) return;

    const stride = speed > 0.65 ? Math.sin(time * speed * 2.1) * 0.55 : 0;
    const breathe = Math.sin(time * 2.6) * 0.04;

    if (holding) {
      // Arms raised overhead holding prop (delta from Mixamo T-pose rest quaternions)
      this.applyBoneDelta('leftArm', -0.95, 0, 1.05);
      this.applyBoneDelta('rightArm', -0.95, 0, -1.05);
      this.applyBoneDelta('leftForeArm', 0, 0, 0.75);
      this.applyBoneDelta('rightForeArm', 0, 0, -0.75);
    } else {
      // Natural lowered athletic/guard stance (no T-pose, arms down + elbows forward)
      this.applyBoneDelta('leftArm', 1.12 + breathe, 0, 0.32 - stride * 0.6);
      this.applyBoneDelta('rightArm', 1.12 + breathe, 0, -0.32 - stride * 0.6);
      this.applyBoneDelta('leftForeArm', 0, 0, 0.58);
      this.applyBoneDelta('rightForeArm', 0, 0, -0.58);
    }

    // Preserve Mixamo 180-deg UpLeg rest quaternions so legs always point down!
    if (this.kickTimer > 0) {
      this.applyBoneDelta('leftUpLeg', -0.25, 0, 0);
      this.applyBoneDelta('rightUpLeg', 1.25, 0, 0);
      this.applyBoneDelta('leftLeg', -0.15, 0, 0);
      this.applyBoneDelta('rightLeg', 0, 0, 0);
    } else {
      this.applyBoneDelta('leftUpLeg', stride, 0, 0);
      this.applyBoneDelta('rightUpLeg', -stride, 0, 0);
      this.applyBoneDelta('leftLeg', -Math.max(0, stride * 0.65), 0, 0);
      this.applyBoneDelta('rightLeg', -Math.max(0, -stride * 0.65), 0, 0);
    }
  }

  public updateShowcase(dt: number, time: number): void {
    let diff = this.facing - this.modelAnchor.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.modelAnchor.rotation.y += diff * Math.min(1, dt * 14);

    if (this.showcasePose === 'wave') {
      this.modelAnchor.position.y = Math.abs(Math.sin(time * 5)) * 0.1;
      this.modelAnchor.rotation.z = Math.sin(time * 6) * 0.05;
    } else if (this.showcasePose === 'combat') {
      this.modelAnchor.position.y = 0;
      this.modelAnchor.rotation.x = 0.08;
      this.modelAnchor.rotation.z = 0;
    } else {
      this.modelAnchor.position.y = 0;
      this.modelAnchor.rotation.x = 0;
      this.modelAnchor.rotation.z = 0;
    }

    if (this.mixer) {
      const targetKey =
        this.showcasePose === 'run'
          ? 'run'
          : this.showcasePose === 'combat' && this.actions.walk
          ? 'walk'
          : 'idle';
      if (targetKey !== this.currentAnim && this.actions[targetKey]) {
        const prev = this.actions[this.currentAnim];
        const next = this.actions[targetKey];
        if (prev) prev.fadeOut(0.15);
        next.reset().fadeIn(0.15).play();
        this.currentAnim = targetKey;
      }
      this.mixer.update(dt);
    } else {
      this.applyProceduralBones(this.showcasePose === 'run' ? 5.2 : 0, time, false);
    }
    this.syncTransform();
  }

  public setVisibleForFirstPerson(isFirstPersonLocal: boolean): void {
    // Hide full body in FPS so camera inside head doesn't clip face, keep held items visible via engine viewmodel
    this.modelAnchor.visible = !isFirstPersonLocal;
    this.groundRing.visible = !isFirstPersonLocal;
  }

  public updateVisuals(dt: number, time: number): void {
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    }
    (this.hitFlashMesh.material as THREE.MeshBasicMaterial).opacity =
      this.hitFlashTimer > 0 ? 0.52 : 0;

    // Charge aura
    const auraMat = this.chargeAura.material as THREE.MeshBasicMaterial;
    if (this.isCharging && this.heldPropId !== null) {
      auraMat.opacity = 0.38 + this.chargeRatio * 0.5;
      const s = 0.92 + this.chargeRatio * 0.4;
      this.chargeAura.scale.set(s, s, 1);
    } else {
      auraMat.opacity = 0;
    }

    // Weapon visibility (hide gun while carrying a heavy prop)
    if (this.weaponMesh) {
      this.weaponMesh.visible = this.heldPropId === null;
    }

    if (this.hp <= 0) {
      this.modelAnchor.rotation.x = THREE.MathUtils.lerp(
        this.modelAnchor.rotation.x,
        -Math.PI / 2,
        Math.min(1, dt * 8)
      );
      this.modelAnchor.position.y = Math.max(0.24, this.y);
      return;
    }

    // Smooth facing rotation
    let diff = this.facing - this.modelAnchor.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.modelAnchor.rotation.y += diff * Math.min(1, dt * 16);

    // Kick or Dash lean
    if (this.kickTimer > 0) {
      this.modelAnchor.rotation.x = -0.28;
    } else if (this.dashTimer > 0) {
      this.modelAnchor.rotation.x = 0.34;
    } else {
      this.modelAnchor.rotation.x = THREE.MathUtils.lerp(this.modelAnchor.rotation.x, 0, Math.min(1, dt * 12));
    }

    // Skeletal animation blending OR procedural Mixamo bone animation
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.mixer) {
      const targetKey = speed > 0.65 ? 'run' : 'idle';
      if (targetKey !== this.currentAnim && this.actions[targetKey]) {
        const prev = this.actions[this.currentAnim];
        const next = this.actions[targetKey];
        if (prev) prev.fadeOut(0.14);
        next.reset().fadeIn(0.14).play();
        this.currentAnim = targetKey;
      }
      this.mixer.update(dt * (targetKey === 'run' ? Math.max(0.85, speed / 5.5) : 1));
    } else {
      this.applyProceduralBones(speed, time, this.heldPropId !== null);
    }

    this.syncTransform();
  }

  public resolveCollisions(
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
    obstacles: ObstacleBox[]
  ): void {
    this.position.x = THREE.MathUtils.clamp(
      this.position.x,
      bounds.minX + this.radius,
      bounds.maxX - this.radius
    );
    this.position.z = THREE.MathUtils.clamp(
      this.position.z,
      bounds.minZ + this.radius,
      bounds.maxZ - this.radius
    );

    for (const box of obstacles) {
      if (this.y >= box.height - 0.12) continue;
      const cx = THREE.MathUtils.clamp(this.position.x, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(this.position.z, box.minZ, box.maxZ);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < this.radius * this.radius) {
        if (d2 > 0.00001) {
          const d = Math.sqrt(d2);
          const push = this.radius - d;
          this.position.x += (dx / d) * push;
          this.position.z += (dz / d) * push;
        } else {
          this.position.x = box.maxX + this.radius;
        }
      }
    }
  }
}
