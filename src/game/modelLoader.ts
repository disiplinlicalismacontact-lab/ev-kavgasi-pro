import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type ModelKey =
  | 'soldier'
  | 'michelle'
  | 'chair'
  | 'lamp'
  | 'sofa'
  | 'plant'
  | 'teacup'
  | 'vase';

interface LoadedEntry {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const MODEL_PATHS: Record<ModelKey, string> = {
  soldier: './models/soldier.glb',
  michelle: './models/michelle.glb',
  chair: './models/chair.glb',
  lamp: './models/lamp.glb',
  sofa: './models/sofa.glb',
  plant: './models/plant.glb',
  teacup: './models/teacup.glb',
  vase: './models/vase.glb'
};

export class ModelRegistry {
  private entries = new Map<ModelKey, LoadedEntry>();
  private loader = new GLTFLoader();

  public async loadAll(onProgress?: (percent: number, label: string) => void): Promise<void> {
    const keys = Object.keys(MODEL_PATHS) as ModelKey[];
    let completed = 0;

    await Promise.all(
      keys.map(async (key) => {
        try {
          const gltf: GLTF = await this.loader.loadAsync(MODEL_PATHS[key]);
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              obj.frustumCulled = false;
            }
          });
          this.entries.set(key, {
            scene: gltf.scene,
            animations: gltf.animations || []
          });
        } catch {
          // Graceful fallback handled by character/prop builders
        } finally {
          completed += 1;
          onProgress?.(Math.round((completed / keys.length) * 100), key);
        }
      })
    );
  }

  public has(key: ModelKey): boolean {
    return this.entries.has(key);
  }

  public instantiate(
    key: ModelKey,
    targetHeight: number
  ): { root: THREE.Group; animations: THREE.AnimationClip[] } | null {
    const entry = this.entries.get(key);
    if (!entry) return null;

    const cloned = SkeletonUtils.clone(entry.scene) as THREE.Group;
    cloned.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
      }
      const sm = obj as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh && sm.skeleton) {
        sm.skeleton.update();
      }
    });

    const wrapper = new THREE.Group();

    // Skinned character models (soldier & michelle) are already authored standing on y=0
    if (key === 'soldier' || key === 'michelle') {
      const baseH = key === 'soldier' ? 1.78 : 1.59;
      const scale = targetHeight / baseH;
      cloned.scale.setScalar(scale);
      cloned.position.set(0, 0, 0);
      wrapper.add(cloned);
      return { root: wrapper, animations: entry.animations };
    }

    // Static prop GLBs (chair, lamp): normalize bounding box to ground y=0, centered XZ
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale = size.y > 0.001 && Number.isFinite(size.y) ? targetHeight / size.y : 1;
    cloned.scale.setScalar(scale);
    cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    wrapper.add(cloned);

    return {
      root: wrapper,
      animations: entry.animations
    };
  }
}
