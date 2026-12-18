import * as THREE from 'three';
import { HumanCharacter } from './character';
import { PropManager } from './props';
import { CombatMemory, InputState, ObstacleBox, RoomTierSpec } from './types';

export class AdaptiveAI {
  private chargeTimer = 0;
  private isCharging = false;
  private strafeSign = 1;
  private strafeTimer = 1.2;
  private stuckTimer = 0;
  private lastPos = new THREE.Vector3();
  private threatCd = 0;
  private aimJitter = 0;

  // Learned counters derived from CombatMemory
  private extraDodgeVsHeavy = 0;
  private preferCoverVsGun = false;
  private antiKickSpacing = false;
  private counterStrafeDir = 0;

  public configureFromMemory(tier: RoomTierSpec, memory: CombatMemory): string {
    this.chargeTimer = 0;
    this.isCharging = false;
    this.stuckTimer = 0;
    this.threatCd = 0;

    this.extraDodgeVsHeavy = memory.heavyThrows >= 3 ? 0.18 : 0;
    this.preferCoverVsGun = memory.gunShots >= 4;
    this.antiKickSpacing = memory.kicksUsed >= 3;
    if (memory.leftStrafeTime > memory.rightStrafeTime + 2) {
      this.counterStrafeDir = -1;
    } else if (memory.rightStrafeTime > memory.leftStrafeTime + 2) {
      this.counterStrafeDir = 1;
    } else {
      this.counterStrafeDir = 0;
    }

    if (tier.roomNumber === 1 && memory.playerLossesCount === 0 && memory.heavyThrows === 0) {
      return `${tier.tierName} Seviye: Temel ev kavgası taktikleri aktif.`;
    }
    const notes: string[] = [];
    if (this.extraDodgeVsHeavy > 0) notes.push('ağır eşya attığını çözdüm');
    if (this.preferCoverVsGun) notes.push('silaha karşı siper arıyorum');
    if (this.antiKickSpacing) notes.push('tekme mesafeni öğrendim');
    if (this.counterStrafeDir !== 0) notes.push('kaçış yönünü tahmin ediyorum');

    if (notes.length === 0) {
      return `${tier.tierName}: Önceki maç stilini analiz ettim!`;
    }
    return `AI Öğrendi (${tier.tierName}): ${notes.join(', ')}!`;
  }

  public computeInput(
    dt: number,
    tier: RoomTierSpec,
    bot: HumanCharacter,
    player: HumanCharacter,
    propMgr: PropManager,
    obstacles: ObstacleBox[],
    _onTaunt: (text: string) => void
  ): InputState {
    const inp: InputState = {
      moveX: 0,
      moveZ: 0,
      aimDirX: player.position.x - bot.position.x,
      aimDirZ: player.position.z - bot.position.z,
      aimPitch: 0,
      chargeHeld: false,
      firePressed: false,
      grabPressed: false,
      kickPressed: false,
      dashPressed: false,
      jumpPressed: false,
      healPressed: false,
      tauntPressed: false
    };

    if (bot.hp <= 0 || player.hp <= 0) return inp;

    // Anti-stuck
    if (bot.position.distanceTo(this.lastPos) < 0.025 && !bot.isCharging) {
      this.stuckTimer += dt;
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt * 2);
    }
    this.lastPos.copy(bot.position);

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeTimer = 1.0 + Math.random() * 1.3;
      this.strafeSign *= -1;
    }

    // 1. Incoming projectile defense (Catch or Dodge)
    this.threatCd = Math.max(0, this.threatCd - dt);
    for (const p of propMgr.props) {
      if (p.state !== 'thrown' || p.ownerSlot === bot.slot) continue;
      const tx = bot.position.x - p.position.x;
      const tz = bot.position.z - p.position.z;
      const dist = Math.hypot(tx, tz);
      const spd = Math.hypot(p.velocity.x, p.velocity.z);
      if (dist < 4.8 && spd > 2) {
        const dot = (p.velocity.x * tx + p.velocity.z * tz) / (dist * spd);
        if (dot > 0.72 && this.threatCd <= 0) {
          this.threatCd = tier.aiReactionCd;
          if (bot.heldPropId === null && p.spec.catchable && dist < 2.35 && Math.random() < tier.aiCatchChance) {
            inp.grabPressed = true;
            return inp;
          }
          const dodgeProb = Math.min(0.95, tier.aiDodgeChance + (p.spec.damage >= 30 ? this.extraDodgeVsHeavy : 0));
          if (bot.dashCooldown <= 0 && Math.random() < dodgeProb) {
            const px = -p.velocity.z;
            const pz = p.velocity.x;
            const pl = Math.hypot(px, pz) || 1;
            inp.moveX = (px / pl) * this.strafeSign;
            inp.moveZ = (pz / pl) * this.strafeSign;
            inp.dashPressed = true;
            return inp;
          }
        }
      }
    }

    const dxP = player.position.x - bot.position.x;
    const dzP = player.position.z - bot.position.z;
    const distP = Math.hypot(dxP, dzP) || 1;
    const nxP = dxP / distP;
    const nzP = dzP / distP;

    // 2. Melee Kick if close
    if (distP < 1.55 && bot.kickCooldown <= 0 && Math.random() < tier.aiMeleeChance) {
      inp.kickPressed = true;
    }

    // 3. If holding a prop -> aim with learned lead & throw
    if (bot.heldPropId !== null) {
      const held = propMgr.getPropById(bot.heldPropId);
      const estSpeed = held ? held.spec.throwSpeedMax * 0.8 : 14;
      const tFlight = Math.min(0.65, distP / estSpeed) * tier.aiThrowLead;
      const targetX = player.position.x + player.velocity.x * tFlight + this.counterStrafeDir * 0.25;
      const targetZ = player.position.z + player.velocity.z * tFlight;
      const ang = Math.atan2(targetX - bot.position.x, targetZ - bot.position.z) + this.aimJitter;
      inp.aimDirX = Math.sin(ang);
      inp.aimDirZ = Math.cos(ang);

      const minPref = this.antiKickSpacing ? 3.8 : 2.6;
      if (distP > 7.5) {
        inp.moveX = nxP * tier.aiSpeedMult;
        inp.moveZ = nzP * tier.aiSpeedMult;
      } else if (distP < minPref) {
        inp.moveX = -nxP * tier.aiSpeedMult;
        inp.moveZ = -nzP * tier.aiSpeedMult;
      } else {
        inp.moveX = (-nzP * this.strafeSign + nxP * 0.2) * tier.aiSpeedMult;
        inp.moveZ = (nxP * this.strafeSign + nzP * 0.2) * tier.aiSpeedMult;
      }

      if (distP < 8.8) {
        if (!this.isCharging) {
          this.isCharging = true;
          this.chargeTimer = 0;
          const maxErr = (1 - tier.aiAccuracy) * 0.4;
          this.aimJitter = (Math.random() * 2 - 1) * maxErr;
        }
        this.chargeTimer += dt;
        const holdGoal = 0.2 + tier.aiAccuracy * 0.38;
        if (this.chargeTimer < holdGoal) {
          inp.chargeHeld = true;
        } else {
          inp.chargeHeld = false;
          this.isCharging = false;
          this.chargeTimer = 0;
        }
      }
      return this.avoidObstacles(inp, bot, obstacles);
    }

    this.isCharging = false;
    this.chargeTimer = 0;

    // 4. Seek nearest liftable prop (bots respect tier strength!)
    let bestProp = null;
    let bestScore = Infinity;
    for (const p of propMgr.props) {
      if (p.state !== 'ground') continue;
      if (p.spec.requiredStrength > tier.naturalStrengthLevel) continue;
      const d = p.position.distanceTo(bot.position);
      const score = d - p.spec.damage * 0.05;
      if (score < bestScore) {
        bestScore = score;
        bestProp = p;
      }
    }

    if (bestProp) {
      const dx = bestProp.position.x - bot.position.x;
      const dz = bestProp.position.z - bot.position.z;
      const d = Math.hypot(dx, dz) || 1;
      inp.moveX = (dx / d) * tier.aiSpeedMult;
      inp.moveZ = (dz / d) * tier.aiSpeedMult;
      if (d < 2.2) {
        inp.grabPressed = true;
      }
    } else if (this.preferCoverVsGun && obstacles.length > 0) {
      // Strafe near cover
      inp.moveX = (-nzP * this.strafeSign) * tier.aiSpeedMult;
      inp.moveZ = (nxP * this.strafeSign) * tier.aiSpeedMult;
    } else if (distP > 1.7) {
      // Close in for melee kick when out of props
      inp.moveX = nxP * tier.aiSpeedMult;
      inp.moveZ = nzP * tier.aiSpeedMult;
    }

    return this.avoidObstacles(inp, bot, obstacles);
  }

  private avoidObstacles(inp: InputState, bot: HumanCharacter, obstacles: ObstacleBox[]): InputState {
    if (this.stuckTimer > 0.35) {
      inp.moveX = -inp.moveZ * this.strafeSign;
      inp.moveZ = inp.moveX * this.strafeSign;
      if (bot.grounded && Math.random() < 0.3) inp.jumpPressed = true;
      return inp;
    }
    const lx = bot.position.x + inp.moveX * 0.9;
    const lz = bot.position.z + inp.moveZ * 0.9;
    for (const box of obstacles) {
      if (lx > box.minX - 0.5 && lx < box.maxX + 0.5 && lz > box.minZ - 0.5 && lz < box.maxZ + 0.5) {
        const cx = (box.minX + box.maxX) * 0.5;
        const cz = (box.minZ + box.maxZ) * 0.5;
        const ax = bot.position.x - cx;
        const az = bot.position.z - cz;
        const l = Math.hypot(ax, az) || 1;
        inp.moveX = inp.moveX * 0.4 + (ax / l) * 0.85;
        inp.moveZ = inp.moveZ * 0.4 + (az / l) * 0.85;
        break;
      }
    }
    return inp;
  }
}
