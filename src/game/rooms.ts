import * as THREE from 'three';
import { ModelRegistry } from './modelLoader';
import { ApartmentTextures } from './textures';
import { FloorThemeKey, ObstacleBox, PropKind } from './types';

export interface RoomPropSpawn {
  kind: PropKind;
  pos: THREE.Vector3;
}

export interface FloorThemeLighting {
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  roomLightColor: string;
  roomLightIntensity: number;
}

interface FloorThemeSpec extends FloorThemeLighting {
  wallColor: string;
  accentWallColor: string;
  floorColor: string;
  rugColor: string;
  trimColor: string;
  trimMetalness: number;
  trimRoughness: number;
  ceilingColor: string;
  windowSkyTint: string;
  panelEmissive: string;
  panelEmissiveInt: number;
  wallRoughness: number;
  floorRoughness: number;
  floorMetalness: number;
}

export const FLOOR_THEMES: Record<FloorThemeKey, FloorThemeSpec> = {
  normal: {
    wallColor: '#dcd4c8',
    accentWallColor: '#323c4a',
    floorColor: '#ccb295',
    rugColor: '#b5a898',
    trimColor: '#d9ccb8',
    trimMetalness: 0.12,
    trimRoughness: 0.45,
    ceilingColor: '#ece7df',
    windowSkyTint: '#cfe6ff',
    panelEmissive: '#fff7e6',
    panelEmissiveInt: 0.85,
    wallRoughness: 0.78,
    floorRoughness: 0.36,
    floorMetalness: 0.06,
    sunColor: '#fff0d4',
    sunIntensity: 2.1,
    hemiSky: '#f5efe6',
    hemiGround: '#2f2923',
    hemiIntensity: 0.55,
    roomLightColor: '#ffe7be',
    roomLightIntensity: 2.2
  },
  1: {
    // 1. kat (İspiyoncu Meslektaş): soğuk, soluk yeşil-gri duvarlar, loş soğuk ışık, eskimiş halı
    wallColor: '#8a9990',
    accentWallColor: '#5c6b64',
    floorColor: '#8c897e',
    rugColor: '#6b716a',
    trimColor: '#98a39b',
    trimMetalness: 0.08,
    trimRoughness: 0.65,
    ceilingColor: '#bfc7c1',
    windowSkyTint: '#a6c4d4',
    panelEmissive: '#d6eef8',
    panelEmissiveInt: 0.55,
    wallRoughness: 0.9,
    floorRoughness: 0.62,
    floorMetalness: 0.02,
    sunColor: '#c9e2f2',
    sunIntensity: 1.55,
    hemiSky: '#c6dce8',
    hemiGround: '#2a3330',
    hemiIntensity: 0.46,
    roomLightColor: '#cbe4f2',
    roomLightIntensity: 1.45
  },
  2: {
    // 2. kat (Takım Lideri): biraz daha sıcak bej/kahve tonları
    wallColor: '#c8b8a2',
    accentWallColor: '#6b5744',
    floorColor: '#b59676',
    rugColor: '#8a7a68',
    trimColor: '#b89f82',
    trimMetalness: 0.12,
    trimRoughness: 0.5,
    ceilingColor: '#e5ddd2',
    windowSkyTint: '#d4e8fa',
    panelEmissive: '#fff4de',
    panelEmissiveInt: 0.72,
    wallRoughness: 0.82,
    floorRoughness: 0.44,
    floorMetalness: 0.05,
    sunColor: '#ffecd0',
    sunIntensity: 1.9,
    hemiSky: '#f0e6d8',
    hemiGround: '#33281f',
    hemiIntensity: 0.52,
    roomLightColor: '#ffebd0',
    roomLightIntensity: 1.85
  },
  3: {
    // 3. kat (Şef): sıcak duvarlar, kahverengi ofis havası
    wallColor: '#b69b7e',
    accentWallColor: '#5c3f2e',
    floorColor: '#a67f5c',
    rugColor: '#7a5f49',
    trimColor: '#b08b63',
    trimMetalness: 0.2,
    trimRoughness: 0.42,
    ceilingColor: '#dfd4c5',
    windowSkyTint: '#ffe3bd',
    panelEmissive: '#ffe9c4',
    panelEmissiveInt: 0.78,
    wallRoughness: 0.75,
    floorRoughness: 0.36,
    floorMetalness: 0.08,
    sunColor: '#ffe4bd',
    sunIntensity: 2.05,
    hemiSky: '#f4e3cc',
    hemiGround: '#38271b',
    hemiIntensity: 0.56,
    roomLightColor: '#ffe0b2',
    roomLightIntensity: 2.05
  },
  4: {
    // 4. kat (Departman Müdürü): daha koyu kahve, şık sıcak ışık
    wallColor: '#967658',
    accentWallColor: '#452e20',
    floorColor: '#8d6646',
    rugColor: '#664638',
    trimColor: '#c29b58',
    trimMetalness: 0.42,
    trimRoughness: 0.35,
    ceilingColor: '#cfc1b0',
    windowSkyTint: '#ffd3a1',
    panelEmissive: '#ffdfa8',
    panelEmissiveInt: 0.85,
    wallRoughness: 0.68,
    floorRoughness: 0.3,
    floorMetalness: 0.12,
    sunColor: '#ffd9a3',
    sunIntensity: 2.2,
    hemiSky: '#f0d8ba',
    hemiGround: '#322015',
    hemiIntensity: 0.58,
    roomLightColor: '#ffd89e',
    roomLightIntensity: 2.25
  },
  5: {
    // 5. kat (Müdür Yardımcısı): lacivert duvarlar, altın süslemeler
    wallColor: '#1e2f52',
    accentWallColor: '#13203b',
    floorColor: '#7a5c44',
    rugColor: '#262c3d',
    trimColor: '#d4af37',
    trimMetalness: 0.78,
    trimRoughness: 0.25,
    ceilingColor: '#25324a',
    windowSkyTint: '#a6c4ff',
    panelEmissive: '#fff0cc',
    panelEmissiveInt: 0.9,
    wallRoughness: 0.58,
    floorRoughness: 0.24,
    floorMetalness: 0.16,
    sunColor: '#ffe7be',
    sunIntensity: 2.35,
    hemiSky: '#cddcff',
    hemiGround: '#1b2030',
    hemiIntensity: 0.6,
    roomLightColor: '#ffe4b0',
    roomLightIntensity: 2.5
  },
  6: {
    // 6. kat (Genel Müdür): koyu ahşap duvarlar, parlak altın süsler, bordo halı
    wallColor: '#3b2419',
    accentWallColor: '#24140d',
    floorColor: '#694734',
    rugColor: '#6e1220',
    trimColor: '#e8c04a',
    trimMetalness: 0.88,
    trimRoughness: 0.18,
    ceilingColor: '#2d1c15',
    windowSkyTint: '#ffbe8a',
    panelEmissive: '#ffdca0',
    panelEmissiveInt: 0.95,
    wallRoughness: 0.48,
    floorRoughness: 0.2,
    floorMetalness: 0.2,
    sunColor: '#ffd79a',
    sunIntensity: 2.45,
    hemiSky: '#f5d7b3',
    hemiGround: '#24120c',
    hemiIntensity: 0.62,
    roomLightColor: '#ffd08a',
    roomLightIntensity: 2.7
  },
  7: {
    // 7. kat (Büyük Patron): koyu ahşap duvarlar, parlak altın süsler, kırmızı halı, en sıcak/dramatik ışık
    wallColor: '#2c1614',
    accentWallColor: '#1b0b0a',
    floorColor: '#4f3126',
    rugColor: '#850d1c',
    trimColor: '#f2ca52',
    trimMetalness: 0.92,
    trimRoughness: 0.16,
    ceilingColor: '#21100e',
    windowSkyTint: '#ff7043',
    panelEmissive: '#ffc480',
    panelEmissiveInt: 1.0,
    wallRoughness: 0.45,
    floorRoughness: 0.18,
    floorMetalness: 0.24,
    sunColor: '#ffbe7d',
    sunIntensity: 2.6,
    hemiSky: '#ffcfb0',
    hemiGround: '#290d0e',
    hemiIntensity: 0.66,
    roomLightColor: '#ffb570',
    roomLightIntensity: 2.95
  }
};

export interface ApartmentRoom {
  roomNumber: number;
  group: THREE.Group;
  obstacles: ObstacleBox[];
  spawns: RoomPropSpawn[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  doorPos: THREE.Vector3;
  doorPivot: THREE.Group;
  doorBeaconMat: THREE.MeshStandardMaterial;
  doorBeaconLight: THREE.PointLight;
  setDoorUnlocked: (unlocked: boolean) => void;
  setInteriorVisibility: (visible: boolean) => void;
  applyTheme: (themeKey: FloorThemeKey) => FloorThemeLighting;
  dispose: () => void;
}

export function buildApartmentRoom(
  roomNumber: number,
  tex: ApartmentTextures,
  models: ModelRegistry
): ApartmentRoom {
  const group = new THREE.Group();
  const ceilingGroup = new THREE.Group();
  const frontWallGroup = new THREE.Group();
  const obstacles: ObstacleBox[] = [];
  const spawns: RoomPropSpawn[] = [];
  const createdGeo: THREE.BufferGeometry[] = [];
  const createdMat: THREE.Material[] = [];

  const track = <T extends THREE.Object3D>(obj: T): T => {
    obj.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh) {
        if (m.geometry) createdGeo.push(m.geometry);
        if (Array.isArray(m.material)) createdMat.push(...m.material);
        else if (m.material) createdMat.push(m.material);
      }
    });
    return obj;
  };

  const addObs = (cx: number, cz: number, w: number, d: number, h: number, label: string) => {
    obstacles.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height: h,
      label
    });
  };

  // Real office dimensions: height ~3.4m
  const W = 15;
  const D = 11;
  const H = 3.4;

  // Dynamic rank-themed materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.oakFloor,
    roughnessMap: tex.oakRough,
    bumpMap: tex.oakBump,
    bumpScale: 0.015,
    roughness: 0.36,
    metalness: 0.06
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.plasterWall,
    bumpMap: tex.plasterBump,
    bumpScale: 0.008,
    roughness: 0.78
  });
  const accentWallMat = new THREE.MeshStandardMaterial({
    color: '#323c4a',
    bumpMap: tex.plasterBump,
    bumpScale: 0.01,
    roughness: 0.7
  });
  const rugMat = new THREE.MeshStandardMaterial({
    map: tex.rugVivid,
    bumpMap: tex.fabricBump,
    bumpScale: 0.012,
    roughness: 0.92
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#d9ccb8',
    metalness: 0.12,
    roughness: 0.45
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: '#ece7df',
    roughness: 0.88,
    side: THREE.FrontSide
  });
  const panelMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fff7e6',
    emissiveIntensity: 0.85,
    roughness: 0.2
  });
  const winSkyMat = new THREE.MeshBasicMaterial({
    map: tex.cityWindow,
    color: '#cfe6ff'
  });
  const wallCapMat = new THREE.MeshStandardMaterial({
    color: '#14161c',
    roughness: 0.75,
    metalness: 0.1
  });

  // --- EXTERIOR BUILDING FLOOR & NEIGHBORING OFFICE WALLS (zero black void on wide screens!) ---
  const extFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 44),
    new THREE.MeshStandardMaterial({ color: '#14171f', roughness: 0.92, metalness: 0.05 })
  );
  extFloor.rotation.x = -Math.PI / 2;
  extFloor.position.y = -0.04;
  group.add(track(extFloor));

  const extWallMat = new THREE.MeshStandardMaterial({ color: '#1c202b', roughness: 0.86, metalness: 0.08 });
  const extCapMat = new THREE.MeshStandardMaterial({ color: '#0f1117', roughness: 0.8 });
  const addExtWall = (x: number, z: number, w: number, d: number, h = H) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), extWallMat);
    m.position.set(x, h / 2 - 0.02, z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), extCapMat);
    cap.position.set(x, h + 0.01, z);
    group.add(track(m), track(cap));
  };
  // Neighboring wing dividers & corridor exterior framing
  addExtWall(-14.5, 0, 0.35, 28, H * 0.95);
  addExtWall(14.5, 0, 0.35, 28, H * 0.95);
  addExtWall(0, -11.5, 32, 0.35, H * 0.95);
  addExtWall(-10.8, -5.6, 6.2, 0.25, H * 0.88);
  addExtWall(10.8, -5.6, 6.2, 0.25, H * 0.88);
  addExtWall(-10.8, 5.6, 6.2, 0.25, H * 0.88);
  addExtWall(10.8, 5.6, 6.2, 0.25, H * 0.88);

  // Subtle exterior desk silhouettes in adjacent offices (low-poly, zero cost)
  const extDeskMat = new THREE.MeshStandardMaterial({ color: '#242a38', roughness: 0.78 });
  for (const [dx, dz] of [
    [-11.0, -1.8],
    [11.0, -1.8],
    [-11.0, 2.2],
    [11.0, 2.2]
  ]) {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.0), extDeskMat);
    desk.position.set(dx, 0.36, dz);
    group.add(track(desk));
  }

  // --- MAIN OFFICE FLOOR ---
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(track(floor));

  // --- TOGGLEABLE CEILING & RECESSED OFFICE LIGHT PANELS ---
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  ceilingGroup.add(track(ceiling));

  const panelFrameMat = new THREE.MeshStandardMaterial({ color: '#2a2e38', roughness: 0.5, metalness: 0.4 });
  for (const [px, pz] of [
    [-3.6, -2.0],
    [3.6, -2.0],
    [-3.6, 2.0],
    [3.6, 2.0]
  ]) {
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.78), panelFrameMat);
    pFrame.position.set(px, H - 0.025, pz);
    const pLight = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.64), panelMat);
    pLight.rotation.x = Math.PI / 2;
    pLight.position.set(px, H - 0.052, pz);
    ceilingGroup.add(track(pFrame), track(pLight));
  }
  group.add(ceilingGroup);

  // --- 3 PERMANENT WALLS (Back, Left, Right) + DARK TOP CAPS ---
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, H, 0.25), accentWallMat);
  backWall.position.set(0, H / 2, -D / 2 - 0.125);
  backWall.receiveShadow = true;
  const capBack = new THREE.Mesh(new THREE.BoxGeometry(W + 0.56, 0.07, 0.31), wallCapMat);
  capBack.position.set(0, H + 0.035, -D / 2 - 0.125);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, H, D), wallMat);
  leftWall.position.set(-W / 2 - 0.125, H / 2, 0);
  leftWall.receiveShadow = true;
  const capLeft = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.07, D + 0.06), wallCapMat);
  capLeft.position.set(-W / 2 - 0.125, H + 0.035, 0);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, H, D), wallMat);
  rightWall.position.set(W / 2 + 0.125, H / 2, 0);
  rightWall.receiveShadow = true;
  const capRight = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.07, D + 0.06), wallCapMat);
  capRight.position.set(W / 2 + 0.125, H + 0.035, 0);

  group.add(
    track(backWall),
    track(capBack),
    track(leftWall),
    track(capLeft),
    track(rightWall),
    track(capRight)
  );

  // --- 4TH FRONT WALL (Toggleable: visible in 1st/3rd person & menu, hidden in Arena cutaway) ---
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, H, 0.25), wallMat);
  frontWall.position.set(0, H / 2, D / 2 + 0.125);
  frontWall.receiveShadow = true;
  const capFront = new THREE.Mesh(new THREE.BoxGeometry(W + 0.56, 0.07, 0.31), wallCapMat);
  capFront.position.set(0, H + 0.035, D / 2 + 0.125);
  const bbFront = new THREE.Mesh(new THREE.BoxGeometry(W, 0.15, 0.05), trimMat);
  bbFront.position.set(0, 0.075, D / 2 - 0.025);
  frontWallGroup.add(track(frontWall), track(capFront), track(bbFront));
  group.add(frontWallGroup);

  // --- BASEBOARDS, CHAIR-RAIL & GOLD/RANK CROWN TRIM ---
  const bbBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.15, 0.05), trimMat);
  bbBack.position.set(0, 0.075, -D / 2 + 0.025);
  const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, D), trimMat);
  bbLeft.position.set(-W / 2 + 0.025, 0.075, 0);
  const bbRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, D), trimMat);
  bbRight.position.set(W / 2 - 0.025, 0.075, 0);

  const railBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.065, 0.05), trimMat);
  railBack.position.set(0, 1.02, -D / 2 + 0.025);
  const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.065, D), trimMat);
  railRight.position.set(W / 2 - 0.025, 1.02, 0);
  const crownBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.08), trimMat);
  crownBack.position.set(0, H - 0.06, -D / 2 + 0.04);
  const crownLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, D), trimMat);
  crownLeft.position.set(-W / 2 + 0.04, H - 0.06, 0);
  const crownRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, D), trimMat);
  crownRight.position.set(W / 2 - 0.04, H - 0.06, 0);
  group.add(
    track(bbBack),
    track(bbLeft),
    track(bbRight),
    track(railBack),
    track(railRight),
    track(crownBack),
    track(crownLeft),
    track(crownRight)
  );

  // --- OFFICE WINDOW WITH CITY SKYLINE (Aligned to 3.4m wall height) ---
  const winGroup = new THREE.Group();
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.56, 3.28), trimMat);
  const winMullionV1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.06), trimMat);
  winMullionV1.position.z = -0.98;
  const winMullionV2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.06), trimMat);
  winMullionV2.position.z = 0.98;
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 3.12), trimMat);
  winMullionH.position.y = -0.18;
  const winSky = new THREE.Mesh(new THREE.PlaneGeometry(3.08, 1.4), winSkyMat);
  winSky.rotation.y = Math.PI / 2;
  winSky.position.x = 0.07;
  winGroup.add(winFrame, winMullionV1, winMullionV2, winMullionH, winSky);
  winGroup.position.set(-W / 2 + 0.04, 1.9, -0.5);
  group.add(track(winGroup));

  // --- OFFICE WALL DECOR: "Ayın Çalışanı", "Satış Grafiği" & Wall Clock (Aligned to 3.4m) ---
  const addFramedArt = (t: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const f = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), trimMat);
    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.48 })
    );
    pic.position.z = 0.036;
    f.add(frame, pic);
    f.position.set(x, y, z);
    f.rotation.y = ry;
    group.add(track(f));
  };
  addFramedArt(tex.posterEmployee, 1.0, 1.25, -3.7, 2.05, -D / 2 + 0.04, 0);
  addFramedArt(tex.posterSalesChart, 1.65, 1.12, W / 2 - 0.04, 2.02, 0.35, -Math.PI / 2);

  // Corporate Analog Wall Clock (above back center wall)
  const clockGroup = new THREE.Group();
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), trimMat);
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 24),
    new THREE.MeshStandardMaterial({ map: tex.wallClock, roughness: 0.4 })
  );
  clockFace.position.z = 0.034;
  clockGroup.add(clockRim, clockFace);
  clockGroup.position.set(0.35, 2.55, -D / 2 + 0.04);
  group.add(track(clockGroup));

  // --- EXIT / ELEVATOR DOOR TO NEXT FLOOR (Back wall right: x = 4.2, z = -5.48) ---
  const doorPos = new THREE.Vector3(4.2, 0, -D / 2 + 0.12);
  const doorFrameGroup = new THREE.Group();
  doorFrameGroup.position.set(doorPos.x, 0, -D / 2 + 0.02);

  const frameWoodMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.48 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 0.18), frameWoodMat);
  postL.position.set(-0.68, 1.19, 0);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 0.18), frameWoodMat);
  postR.position.set(0.68, 1.19, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.2), trimMat);
  lintel.position.set(0, 2.42, 0);
  doorFrameGroup.add(postL, postR, lintel);

  const portalBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 2.32),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  portalBack.position.set(0, 1.16, -0.02);
  doorFrameGroup.add(portalBack);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.6, 0, 0.05);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.32, 0.08),
    new THREE.MeshStandardMaterial({ map: tex.woodDoor, bumpMap: tex.doorBump, bumpScale: 0.02, roughness: 0.45 })
  );
  doorLeaf.position.set(0.6, 1.16, 0);
  doorLeaf.castShadow = true;
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.85, roughness: 0.2 })
  );
  knob.position.set(1.06, 1.0, 0.06);
  doorPivot.add(doorLeaf, knob);
  doorFrameGroup.add(doorPivot);

  const doorBeaconMat = new THREE.MeshStandardMaterial({
    color: '#ff2a4b',
    emissive: '#ff2a4b',
    emissiveIntensity: 1.2,
    roughness: 0.2
  });
  const beaconMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.15, 0.12), doorBeaconMat);
  beaconMesh.position.set(0, 2.72, 0.08);
  const doorBeaconLight = new THREE.PointLight('#ff2a4b', 1.35, 5);
  doorBeaconLight.position.set(0, 2.68, 0.45);
  doorFrameGroup.add(beaconMesh, doorBeaconLight);
  group.add(track(doorFrameGroup));

  // --- UNIFORM EXECUTIVE OFFICE FURNITURE LAYOUT ---
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodFurniture, roughness: 0.36, metalness: 0.06 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b1d24', metalness: 0.65, roughness: 0.3 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.18, metalness: 0.08 });

  // Center Rug (color changes cleanly by floor rank!)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.02, 4.0), rugMat);
  rug.position.set(0, 0.01, 0.3);
  rug.receiveShadow = true;
  group.add(track(rug));

  // Slatted Walnut Office Credenza / Console (Back wall left: x = -4.2, z = -4.9)
  const sb = new THREE.Group();
  const sbBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.74), woodMat);
  sbBody.position.y = 0.48;
  sbBody.castShadow = true;
  sbBody.receiveShadow = true;
  const sbTop = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.06, 0.8), marbleMat);
  sbTop.position.y = 0.87;
  sbTop.castShadow = true;
  sbTop.receiveShadow = true;
  sb.add(sbBody, sbTop);
  for (let s = -1.0; s <= 1.0; s += 0.25) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.64, 0.03), darkMetal);
    slat.position.set(s, 0.48, 0.38);
    sb.add(slat);
  }
  for (const lx of [-1.1, 1.1]) {
    for (const lz of [-0.26, 0.26]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.12, 8), trimMat);
      leg.position.set(lx, 0.06, lz);
      sb.add(leg);
    }
  }
  sb.position.set(-4.2, 0, -4.9);
  group.add(track(sb));
  addObs(-4.2, -4.9, 2.7, 0.85, 0.92, 'Dosya Konsolu');

  // Corner Real GLB Houseplant (Back-left corner)
  const cornerPlant = models.instantiate('plant', 1.25);
  if (cornerPlant) {
    cornerPlant.root.position.set(-6.45, 0, -4.55);
    group.add(cornerPlant.root);
    addObs(-6.45, -4.55, 0.9, 0.9, 1.25, 'Ofis Bitkisi');
  }

  // Real GLB Executive Sofa on Left Wall
  const realSofa = models.instantiate('sofa', 0.94);
  if (realSofa) {
    realSofa.root.position.set(-5.2, 0, 0.4);
    realSofa.root.rotation.y = Math.PI / 2;
    group.add(realSofa.root);
  } else {
    const sBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.42, 2.9),
      new THREE.MeshStandardMaterial({ color: '#2d3748', bumpMap: tex.fabricBump, bumpScale: 0.01, roughness: 0.85 })
    );
    sBase.position.set(-5.2, 0.23, 0.4);
    sBase.castShadow = true;
    group.add(track(sBase));
  }
  addObs(-5.2, 0.4, 1.5, 2.95, 1.05, 'Koltuk');

  // Designer Smoked-Glass & Walnut Coffee Table w/ Rank Trim Legs (x = -0.3, z = 0.4)
  const ctGroup = new THREE.Group();
  const cFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.07, 1.22), woodMat);
  cFrame.position.y = 0.58;
  cFrame.castShadow = true;
  const cGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.04, 1.04),
    new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.1, metalness: 0.25, transparent: true, opacity: 0.85 })
  );
  cGlass.position.y = 0.625;
  cGlass.receiveShadow = true;
  ctGroup.add(cFrame, cGlass);
  for (const lx of [-0.84, 0.84]) {
    for (const lz of [-0.48, 0.48]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.56, 10), trimMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      ctGroup.add(leg);
    }
  }
  ctGroup.position.set(-0.3, 0, 0.4);
  group.add(track(ctGroup));
  addObs(-0.3, 0.4, 1.95, 1.25, 0.66, 'Sehpa');

  // Executive Desk w/ Marble/Dark Steel Top (x = 4.6, z = 1.1)
  const dGroup = new THREE.Group();
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 2.3), marbleMat);
  dTop.position.y = 0.92;
  dTop.castShadow = true;
  dTop.receiveShadow = true;
  const dApron = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.07, 2.12), woodMat);
  dApron.position.y = 0.85;
  dGroup.add(dTop, dApron);
  for (const lx of [-0.66, 0.66]) {
    for (const lz of [-0.95, 0.95]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.88, 10), darkMetal);
      leg.position.set(lx, 0.44, lz);
      leg.castShadow = true;
      dGroup.add(leg);
    }
  }
  dGroup.position.set(4.6, 0, 1.1);
  group.add(track(dGroup));
  addObs(4.6, 1.1, 1.65, 2.35, 0.96, 'Patron Masası');

  // Office prop spawns across desk, credenza, coffee table, and floor
  spawns.push(
    { kind: 'pillow', pos: new THREE.Vector3(-5.0, 0.56, -0.3) },
    { kind: 'pillow', pos: new THREE.Vector3(-5.0, 0.56, 1.1) },
    { kind: 'mug', pos: new THREE.Vector3(-0.6, 0.74, 0.3) },
    { kind: 'book', pos: new THREE.Vector3(0.1, 0.74, 0.6) },
    { kind: 'terlik', pos: new THREE.Vector3(-3.8, 0.05, 3.8) },
    { kind: 'bottle', pos: new THREE.Vector3(4.5, 1.0, 0.5) },
    { kind: 'lamp', pos: new THREE.Vector3(4.6, 1.0, 1.8) },
    { kind: 'plate', pos: new THREE.Vector3(-4.5, 0.92, -4.9) },
    { kind: 'plant', pos: new THREE.Vector3(-6.4, 0.05, -4.4) },
    { kind: 'chair', pos: new THREE.Vector3(2.8, 0.05, 1.2) },
    { kind: 'chair', pos: new THREE.Vector3(-2.3, 0.05, 3.6) },
    { kind: 'pan', pos: new THREE.Vector3(5.6, 0.05, 3.8) },
    { kind: 'boombox', pos: new THREE.Vector3(-3.5, 0.92, -4.9) },
    { kind: 'tv', pos: new THREE.Vector3(0.2, 0.05, -4.5) },
    { kind: 'shelf', pos: new THREE.Vector3(6.2, 0.05, -2.5) }
  );

  if (roomNumber >= 4) {
    spawns.push({ kind: 'chair', pos: new THREE.Vector3(1.5, 0.05, -2.8) });
  }
  if (roomNumber === 7) {
    spawns.push(
      { kind: 'tv', pos: new THREE.Vector3(-5.8, 0.05, 3.9) },
      { kind: 'shelf', pos: new THREE.Vector3(5.9, 0.05, 3.6) }
    );
  }

  const applyTheme = (themeKey: FloorThemeKey): FloorThemeLighting => {
    const t = FLOOR_THEMES[themeKey] || FLOOR_THEMES.normal;
    wallMat.color.set(t.wallColor);
    wallMat.roughness = t.wallRoughness;
    accentWallMat.color.set(t.accentWallColor);
    floorMat.color.set(t.floorColor);
    floorMat.roughness = t.floorRoughness;
    floorMat.metalness = t.floorMetalness;
    rugMat.color.set(t.rugColor);
    trimMat.color.set(t.trimColor);
    trimMat.metalness = t.trimMetalness;
    trimMat.roughness = t.trimRoughness;
    ceilingMat.color.set(t.ceilingColor);
    panelMat.emissive.set(t.panelEmissive);
    panelMat.emissiveIntensity = t.panelEmissiveInt;
    winSkyMat.color.set(t.windowSkyTint);
    return {
      sunColor: t.sunColor,
      sunIntensity: t.sunIntensity,
      hemiSky: t.hemiSky,
      hemiGround: t.hemiGround,
      hemiIntensity: t.hemiIntensity,
      roomLightColor: t.roomLightColor,
      roomLightIntensity: t.roomLightIntensity
    };
  };

  // Apply initial theme based on roomNumber (1..7)
  applyTheme(roomNumber >= 1 && roomNumber <= 7 ? (roomNumber as FloorThemeKey) : 'normal');

  const setInteriorVisibility = (visible: boolean) => {
    ceilingGroup.visible = visible;
    frontWallGroup.visible = visible;
  };

  const setDoorUnlocked = (unlocked: boolean) => {
    if (unlocked) {
      doorBeaconMat.color.set('#00ff88');
      doorBeaconMat.emissive.set('#00ff88');
      doorBeaconLight.color.set('#00ff88');
      doorBeaconLight.intensity = 2.6;
    } else {
      doorBeaconMat.color.set('#ff2a4b');
      doorBeaconMat.emissive.set('#ff2a4b');
      doorBeaconLight.color.set('#ff2a4b');
      doorBeaconLight.intensity = 1.35;
    }
  };

  const dispose = () => {
    for (const g of createdGeo) g.dispose();
    for (const m of createdMat) m.dispose();
  };

  return {
    roomNumber,
    group,
    obstacles,
    spawns,
    bounds: {
      minX: -W / 2 + 0.35,
      maxX: W / 2 - 0.35,
      minZ: -D / 2 + 0.35,
      maxZ: D / 2 - 0.35
    },
    doorPos,
    doorPivot,
    doorBeaconMat,
    doorBeaconLight,
    setDoorUnlocked,
    setInteriorVisibility,
    applyTheme,
    dispose
  };
}
