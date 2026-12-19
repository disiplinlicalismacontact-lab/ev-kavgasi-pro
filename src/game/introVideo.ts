import * as THREE from 'three';
import { SoundFX } from './audio';

export interface IntroFrameState {
  subtitle: string;
  progress: number; // 0..1
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
  whiteAlpha: number;
  finished: boolean;
}

interface IntroSceneDef {
  endSec: number;
  subtitle: string;
  speech: string;
}

const SCENES: IntroSceneDef[] = [
  {
    endSec: 3.4,
    subtitle: '3 yıldır aynı maaş... Ama patron yeni araba aldı! ZAM KAVGASI 3D başlıyor!',
    speech: 'Üç yıldır aynı maaş. Ama patron yeni araba aldı. Zam Kavgası üç de başlıyor.'
  },
  {
    endSec: 6.8,
    subtitle: 'Klasör, kupa, laptop ve ofis koltuğunu kap! Her eşyanın canı ve ağırlığı var.',
    speech: 'Masadaki klasörü, kupayı, laptopu ve ofis koltuğunu kapıp patronuna fırlat.'
  },
  {
    endSec: 10.2,
    subtitle: '7 kat, 7 yönetici! İspiyoncu Meslektaştan Büyük Patrona kadar savaş.',
    speech: 'Yedi kat, yedi yönetici. İspiyoncu meslektaştan Büyük Patrona kadar yüksel.'
  },
  {
    endSec: 13.2,
    subtitle: 'Katı kazan, +zırhını al ve yanan kapıdan üst kata ışınlan!',
    speech: 'Katı kazan, zırhını al ve kapıdan üst kata geç. Şirket artık senin!'
  }
];

export class IntroDirector {
  private elapsed = 0;
  private paused = false;
  private voiceEnabled = true;
  private lastSceneIdx = -1;
  private finished = false;

  public start(sfx: SoundFX): void {
    this.elapsed = 0;
    this.paused = false;
    this.lastSceneIdx = -1;
    this.finished = false;
    this.triggerScene(0, sfx);
  }

  public stop(): void {
    this.finished = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (p) window.speechSynthesis.pause();
        else window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private triggerScene(idx: number, sfx: SoundFX): void {
    if (idx === this.lastSceneIdx || idx >= SCENES.length) return;
    this.lastSceneIdx = idx;
    if (idx === 3) {
      sfx.playDoorOpenTeleport();
    } else {
      sfx.playTauntPop();
    }

    if (this.voiceEnabled && !sfx.isMuted() && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(SCENES[idx].speech);
        utter.lang = 'tr-TR';
        utter.rate = 1.05;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch {
        // Graceful if browser blocks TTS before gesture
      }
    }
  }

  public update(dt: number, sfx: SoundFX): IntroFrameState {
    if (!this.paused && !this.finished) {
      this.elapsed += dt;
    }

    const total = SCENES[SCENES.length - 1].endSec;
    if (this.elapsed >= total) {
      this.finished = true;
      return {
        subtitle: SCENES[SCENES.length - 1].subtitle,
        progress: 1,
        camPos: new THREE.Vector3(4.2, 1.5, -4.1),
        camLook: new THREE.Vector3(4.2, 1.3, -5.5),
        whiteAlpha: 0,
        finished: true
      };
    }

    let sceneIdx = 0;
    for (let i = 0; i < SCENES.length; i++) {
      if (this.elapsed < SCENES[i].endSec) {
        sceneIdx = i;
        break;
      }
    }
    this.triggerScene(sceneIdx, sfx);

    const prevEnd = sceneIdx === 0 ? 0 : SCENES[sceneIdx - 1].endSec;
    const localT = (this.elapsed - prevEnd) / (SCENES[sceneIdx].endSec - prevEnd);

    let camPos: THREE.Vector3;
    let camLook: THREE.Vector3;
    let whiteAlpha = 0;

    if (sceneIdx === 0) {
      const ang = -0.55 + localT * 1.1;
      camPos = new THREE.Vector3(
        THREE.MathUtils.clamp(-2.6 + Math.sin(ang) * 2.4, -6.8, 6.8),
        1.55 + localT * 0.18,
        THREE.MathUtils.clamp(1.5 + Math.cos(ang) * 2.2, -4.8, 4.8)
      );
      camLook = new THREE.Vector3(-2.6, 1.25, 1.5);
    } else if (sceneIdx === 1) {
      camPos = new THREE.Vector3(
        THREE.MathUtils.lerp(-4.2, 4.2, localT),
        THREE.MathUtils.lerp(2.2, 1.8, localT),
        THREE.MathUtils.lerp(3.8, 2.2, localT)
      );
      camLook = new THREE.Vector3(THREE.MathUtils.lerp(-0.5, 2.5, localT), 0.75, 0.2);
    } else if (sceneIdx === 2) {
      camPos = new THREE.Vector3(
        THREE.MathUtils.lerp(-6.0, 0.0, localT),
        THREE.MathUtils.lerp(2.85, 2.2, localT),
        THREE.MathUtils.lerp(4.2, 4.4, localT)
      );
      camLook = new THREE.Vector3(0, 1.15, -0.4);
    } else {
      camPos = new THREE.Vector3(
        THREE.MathUtils.lerp(2.2, 4.2, localT),
        1.5,
        THREE.MathUtils.lerp(-1.2, -4.5, localT)
      );
      camLook = new THREE.Vector3(4.2, 1.35, -5.5);
      if (localT > 0.65) {
        whiteAlpha = Math.min(1, (localT - 0.65) / 0.32);
      }
    }

    return {
      subtitle: SCENES[sceneIdx].subtitle,
      progress: Math.min(1, this.elapsed / total),
      camPos,
      camLook,
      whiteAlpha,
      finished: false
    };
  }
}
