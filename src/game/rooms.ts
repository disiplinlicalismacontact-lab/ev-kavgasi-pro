import * as THREE from 'three';
import { ModelRegistry } from './modelLoader';
import { ApartmentTextures } from './textures';
import { ObstacleBox, PropKind } from './types';

export interface RoomPropSpawn {
  kind: PropKind;
  pos: THREE.Vector3;
}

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
  dispose: () => void;
}

export function buildApartmentRoom(
  roomNumber: number,
  tex: ApartmentTextures,
  models: ModelRegistry
): ApartmentRoom {
  const group = new THREE.Group();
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

  const W = 15;
  const D = 11;
  const H = 4.2;

  // Choose room theme based on roomNumber (1..7)
  let floorMat: THREE.MeshStandardMaterial;
  let wallMat: THREE.MeshStandardMaterial;
  let accentWallMat: THREE.MeshStandardMaterial;
  let ceilingColor = '#f4efe6';
  let chandelierColor = '#fff4d2';

  if (roomNumber === 2) {
    // Mutfak
    floorMat = new THREE.MeshStandardMaterial({ map: tex.kitchenTileFloor, roughness: 0.35, metalness: 0.05 });
    wallMat = new THREE.MeshStandardMaterial({ map: tex.kitchenWallTile, roughness: 0.45 });
    accentWallMat = new THREE.MeshStandardMaterial({ color: '#dce6ea', roughness: 0.5 });
  } else if (roomNumber === 3) {
    // Yatak Odası
    floorMat = new THREE.MeshStandardMaterial({ map: tex.oakFloor, roughnessMap: tex.oakRough, bumpMap: tex.oakBump, bumpScale: 0.015, roughness: 0.45 });
    wallMat = new THREE.MeshStandardMaterial({ map: tex.bedroomWallpaper, bumpMap: tex.plasterBump, bumpScale: 0.008, roughness: 0.72 });
    accentWallMat = new THREE.MeshStandardMaterial({ color: '#394a6d', bumpMap: tex.plasterBump, bumpScale: 0.008, roughness: 0.7 });
  } else if (roomNumber === 6) {
    // Lüks Çatı Katı
    floorMat = new THREE.MeshStandardMaterial({ map: tex.marbleFloor, roughness: 0.16, metalness: 0.18 });
    wallMat = new THREE.MeshStandardMaterial({ color: '#2b303c', bumpMap: tex.plasterBump, bumpScale: 0.008, roughness: 0.55 });
    accentWallMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', bumpMap: tex.plasterBump, bumpScale: 0.008, roughness: 0.5 });
    ceilingColor = '#2b303c';
  } else if (roomNumber === 7) {
    // Alevli Boss Salonu
    floorMat = new THREE.MeshStandardMaterial({ map: tex.marbleFloor, color: '#cfa6a6', roughness: 0.2, metalness: 0.22 });
    wallMat = new THREE.MeshStandardMaterial({ map: tex.bossCrimsonWall, bumpMap: tex.plasterBump, bumpScale: 0.01, roughness: 0.55 });
    accentWallMat = new THREE.MeshStandardMaterial({ color: '#26080f', roughness: 0.5 });
    ceilingColor = '#1e090d';
    chandelierColor = '#ff7b47';
  } else {
    // Oda 1, 4, 5: Architectural Stone-Plaster & Dark Slate/Walnut Accent Wall
    floorMat = new THREE.MeshStandardMaterial({ map: tex.oakFloor, roughnessMap: tex.oakRough, bumpMap: tex.oakBump, bumpScale: 0.015, roughness: 0.34, metalness: 0.05 });
    wallMat = new THREE.MeshStandardMaterial({ map: tex.plasterWall, bumpMap: tex.plasterBump, bumpScale: 0.009, roughness: 0.8 });
    const accentColors: Record<number, string> = { 1: '#2a333d', 4: '#313946', 5: '#3e2d24' };
    accentWallMat = new THREE.MeshStandardMaterial({ color: accentColors[roomNumber] || '#2a333d', bumpMap: tex.plasterBump, bumpScale: 0.01, roughness: 0.72 });
  }

  // Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(track(floor));

  // Ceiling (positioned high enough so FPS/shoulder cameras stay inside, and Side/Corner cameras stay below y=4.15)
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: ceilingColor, roughness: 0.85, side: THREE.FrontSide })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  group.add(track(ceiling));

  // Chandelier / Ceiling Fixture
  const fixture = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: '#222222', metalness: 0.7 })
  );
  cord.position.y = H - 0.28;
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.52, 0.26, 20),
    new THREE.MeshStandardMaterial({
      color: chandelierColor,
      emissive: chandelierColor,
      emissiveIntensity: roomNumber === 7 ? 0.95 : 0.65
    })
  );
  shade.position.y = H - 0.62;
  fixture.add(cord, shade);
  group.add(track(fixture));

  // 4 Enclosed Walls (Back z=-5.5, Front z=+5.5, Left x=-7.5, Right x=+7.5)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, H, 0.25), accentWallMat);
  backWall.position.set(0, H / 2, -D / 2 - 0.125);
  backWall.receiveShadow = true;

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, H, 0.25), wallMat);
  frontWall.position.set(0, H / 2, D / 2 + 0.125);
  frontWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, H, D), wallMat);
  leftWall.position.set(-W / 2 - 0.125, H / 2, 0);
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, H, D), wallMat);
  rightWall.position.set(W / 2 + 0.125, H / 2, 0);
  rightWall.receiveShadow = true;

  group.add(track(backWall), track(frontWall), track(leftWall), track(rightWall));

  // White Baseboards around all 4 walls
  const trimMat = new THREE.MeshStandardMaterial({ color: roomNumber >= 6 ? '#3e4452' : '#f8f9fa', roughness: 0.45 });
  const bbBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 0.05), trimMat);
  bbBack.position.set(0, 0.08, -D / 2 + 0.025);
  const bbFront = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 0.05), trimMat);
  bbFront.position.set(0, 0.08, D / 2 - 0.025);
  const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, D), trimMat);
  bbLeft.position.set(-W / 2 + 0.025, 0.08, 0);
  const bbRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, D), trimMat);
  bbRight.position.set(W / 2 - 0.025, 0.08, 0);
  group.add(track(bbBack), track(bbFront), track(bbLeft), track(bbRight));

  // Architectural Wainscoting & Chair-Rail Molding on Back & Right Walls
  const railMat = new THREE.MeshStandardMaterial({ color: roomNumber >= 6 ? '#2a2e38' : '#e5dfd5', roughness: 0.55 });
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(W, 0.07, 0.05), railMat);
  backRail.position.set(0, 1.08, -D / 2 + 0.025);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, D), railMat);
  rightRail.position.set(W / 2 - 0.025, 1.08, 0);
  const crownBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, 0.08), trimMat);
  crownBack.position.set(0, H - 0.06, -D / 2 + 0.04);
  group.add(track(backRail), track(rightRail), track(crownBack));

  // Realistic Window on Left Wall + Mullions + Golden-Hour Sun Shaft
  const winGroup = new THREE.Group();
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 3.0), trimMat);
  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.08), trimMat);
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 2.8), trimMat);
  const winSky = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.65),
    new THREE.MeshBasicMaterial({ color: roomNumber === 7 ? '#ff5938' : roomNumber === 6 ? '#1c2541' : '#8ce4ff' })
  );
  winSky.rotation.y = Math.PI / 2;
  winSky.position.x = 0.07;
  const curtainMat = new THREE.MeshStandardMaterial({
    color: roomNumber === 7 ? '#5c0f14' : '#e6ccb2',
    bumpMap: tex.fabricBump,
    bumpScale: 0.015,
    roughness: 0.85
  });
  const curt1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.45), curtainMat);
  curt1.position.set(0.08, -0.1, -1.55);
  const curt2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.45), curtainMat);
  curt2.position.set(0.08, -0.1, 1.55);
  winGroup.add(winFrame, winMullionV, winMullionH, winSky, curt1, curt2);
  winGroup.position.set(-W / 2 + 0.04, 2.25, -0.6);
  group.add(track(winGroup));

  if (roomNumber !== 6 && roomNumber !== 7) {
    const sunShaft = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 5.2),
      new THREE.MeshBasicMaterial({
        color: '#fff1c1',
        transparent: true,
        opacity: 0.06,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      })
    );
    sunShaft.position.set(-4.8, 1.45, -0.6);
    sunShaft.rotation.set(0, Math.PI / 2, 0.62);
    group.add(track(sunShaft));
  }

  // Framed Wall Paintings
  const addArt = (t: THREE.Texture, x: number, y: number, z: number, ry: number) => {
    const f = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.15, 0.07),
      new THREE.MeshStandardMaterial({ color: '#2b2d42', roughness: 0.4 })
    );
    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.96),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })
    );
    pic.position.z = 0.04;
    f.add(frame, pic);
    f.position.set(x, y, z);
    f.rotation.y = ry;
    group.add(track(f));
  };
  addArt(tex.paintingLandscape, -3.5, 2.45, -D / 2 + 0.04, 0);
  addArt(tex.paintingAbstract, W / 2 - 0.04, 2.45, 0.2, -Math.PI / 2);

  // --- REAL 3D EXIT DOOR (Back wall right: x = 4.2, z = -5.48) ---
  const doorPos = new THREE.Vector3(4.2, 0, -D / 2 + 0.12);
  const doorFrameGroup = new THREE.Group();
  doorFrameGroup.position.set(doorPos.x, 0, -D / 2 + 0.02);

  const frameWoodMat = new THREE.MeshStandardMaterial({ color: '#472614', roughness: 0.5 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.18), frameWoodMat);
  postL.position.set(-0.68, 1.275, 0);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.18), frameWoodMat);
  postR.position.set(0.68, 1.275, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.2), frameWoodMat);
  lintel.position.set(0, 2.55, 0);
  doorFrameGroup.add(postL, postR, lintel);

  // Black portal backing behind the door
  const portalBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 2.45),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  portalBack.position.set(0, 1.225, -0.02);
  doorFrameGroup.add(portalBack);

  // Door leaf pivot at left post
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.6, 0, 0.05);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.45, 0.08),
    new THREE.MeshStandardMaterial({ map: tex.woodDoor, bumpMap: tex.doorBump, bumpScale: 0.02, roughness: 0.45 })
  );
  doorLeaf.position.set(0.6, 1.225, 0);
  doorLeaf.castShadow = true;
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.85, roughness: 0.2 })
  );
  knob.position.set(1.06, 1.05, 0.06);
  doorPivot.add(doorLeaf, knob);
  doorFrameGroup.add(doorPivot);

  // Overhead Door Lock Beacon (Red = Locked, Green = Unlocked!)
  const doorBeaconMat = new THREE.MeshStandardMaterial({
    color: '#ff2a4b',
    emissive: '#ff2a4b',
    emissiveIntensity: 1.2,
    roughness: 0.2
  });
  const beaconMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.12), doorBeaconMat);
  beaconMesh.position.set(0, 2.78, 0.08);
  const doorBeaconLight = new THREE.PointLight('#ff2a4b', 1.4, 5);
  doorBeaconLight.position.set(0, 2.75, 0.45);
  doorFrameGroup.add(beaconMesh, doorBeaconLight);
  group.add(track(doorFrameGroup));

  // --- ROOM-SPECIFIC REALISTIC FURNITURE & TUCKED PROP SPAWNS ---
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodFurniture, roughness: 0.36, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a252', metalness: 0.85, roughness: 0.22 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b1d24', metalness: 0.65, roughness: 0.3 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.18, metalness: 0.08 });

  // Center Rug (all rooms except kitchen)
  if (roomNumber !== 2) {
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.02, 3.8),
      new THREE.MeshStandardMaterial({ map: tex.rugVivid, bumpMap: tex.fabricBump, bumpScale: 0.01, roughness: 0.92 })
    );
    rug.position.set(0, 0.01, 0.3);
    rug.receiveShadow = true;
    group.add(track(rug));
  }

  // Luxury Slatted Walnut Media Console w/ Marble Top (Back wall left: x = -4.2, z = -4.9)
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
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.12, 8), brassMat);
      leg.position.set(lx, 0.06, lz);
      sb.add(leg);
    }
  }
  sb.position.set(-4.2, 0, -4.9);
  group.add(track(sb));
  addObs(-4.2, -4.9, 2.7, 0.85, 0.92, 'Konsol');

  // Corner Real GLB Houseplant (Front-Left corner)
  const cornerPlant = models.instantiate('plant', 1.25);
  if (cornerPlant) {
    cornerPlant.root.position.set(-6.45, 0, -4.55);
    group.add(cornerPlant.root);
    addObs(-6.45, -4.55, 0.9, 0.9, 1.25, 'Salon Bitkisi');
  }

  // Sofa or Bed or Counter based on room
  if (roomNumber === 2) {
    // Mutfak Ada Tezgahı
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.92, 1.15),
      new THREE.MeshStandardMaterial({ color: '#f8f9fa', roughness: 0.3 })
    );
    counter.position.set(-2.5, 0.46, 0.2);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const granite = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.08, 1.25),
      new THREE.MeshStandardMaterial({ color: '#2b2d42', roughness: 0.2, metalness: 0.2 })
    );
    granite.position.set(-2.5, 0.96, 0.2);
    group.add(track(counter), track(granite));
    addObs(-2.5, 0.2, 2.9, 1.25, 1.0, 'Mutfak Tezgahı');

    spawns.push(
      { kind: 'pan', pos: new THREE.Vector3(-2.1, 1.05, 0.2) },
      { kind: 'mug', pos: new THREE.Vector3(-3.2, 1.05, 0.1) },
      { kind: 'plate', pos: new THREE.Vector3(-1.5, 1.05, 0.3) },
      { kind: 'bottle', pos: new THREE.Vector3(-4.2, 0.95, -4.9) }
    );
  } else if (roomNumber === 3) {
    // Yatak Odası: Çift Kişilik Yatak
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 2.8), woodMat);
    bedFrame.position.set(-4.5, 0.24, -0.4);
    bedFrame.castShadow = true;
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.26, 2.6),
      new THREE.MeshStandardMaterial({ color: '#f1faee', roughness: 0.75 })
    );
    mattress.position.set(-4.5, 0.61, -0.4);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.24, 0.28, 1.65),
      new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.7 })
    );
    blanket.position.set(-4.5, 0.62, 0.1);
    group.add(track(bedFrame), track(mattress), track(blanket));
    addObs(-4.5, -0.4, 2.45, 2.85, 0.85, 'Yatak');

    spawns.push(
      { kind: 'pillow', pos: new THREE.Vector3(-4.9, 0.82, -1.2) },
      { kind: 'pillow', pos: new THREE.Vector3(-4.0, 0.82, -1.2) },
      { kind: 'terlik', pos: new THREE.Vector3(-3.0, 0.05, 1.2) },
      { kind: 'lamp', pos: new THREE.Vector3(-4.2, 0.92, -4.9) }
    );
  } else {
    // Real GLB Luxury Velvet Sofa (GlamVelvetSofa.glb)
    const realSofa = models.instantiate('sofa', 0.94);
    if (realSofa) {
      realSofa.root.position.set(-5.2, 0, 0.4);
      realSofa.root.rotation.y = Math.PI / 2;
      group.add(realSofa.root);
    } else {
      const sofaColor = roomNumber === 7 ? '#4a1218' : '#2d3748';
      const sofaMat = new THREE.MeshStandardMaterial({ color: sofaColor, bumpMap: tex.fabricBump, bumpScale: 0.01, roughness: 0.85 });
      const sBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 2.9), sofaMat);
      sBase.position.set(-5.2, 0.23, 0.4);
      sBase.castShadow = true;
      group.add(track(sBase));
    }
    addObs(-5.2, 0.4, 1.5, 2.95, 1.05, 'Koltuk');

    spawns.push(
      { kind: 'pillow', pos: new THREE.Vector3(-5.0, 0.56, -0.3) },
      { kind: 'pillow', pos: new THREE.Vector3(-5.0, 0.56, 1.1) }
    );
  }

  // Designer Smoked-Glass & Walnut Coffee Table w/ Brass Legs (x = -0.3, z = 0.4)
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
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.56, 10), brassMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      ctGroup.add(leg);
    }
  }
  ctGroup.position.set(-0.3, 0, 0.4);
  group.add(track(ctGroup));
  addObs(-0.3, 0.4, 1.95, 1.25, 0.66, 'Sehpa');

  // Marble-Top Dining / Work Desk w/ Matte Black Angled Steel Legs (x = 4.6, z = 1.1)
  const dGroup = new THREE.Group();
  const dTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.07, 2.3),
    roomNumber >= 6 ? darkMetal : marbleMat
  );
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
  addObs(4.6, 1.1, 1.65, 2.35, 0.96, 'Masa');

  // Tucked-away realistic prop spawns across corners, tables, and shelves
  spawns.push(
    { kind: 'mug', pos: new THREE.Vector3(-0.6, 0.74, 0.3) },
    { kind: 'book', pos: new THREE.Vector3(0.1, 0.74, 0.6) },
    { kind: 'terlik', pos: new THREE.Vector3(-3.8, 0.05, 3.8) },
    { kind: 'bottle', pos: new THREE.Vector3(4.5, 1.0, 0.5) },
    { kind: 'lamp', pos: new THREE.Vector3(4.6, 1.0, 1.8) },
    { kind: 'plate', pos: new THREE.Vector3(-4.5, 0.92, -4.9) },
    { kind: 'plant', pos: new THREE.Vector3(-6.4, 0.05, -4.4) },
    { kind: 'chair', pos: new THREE.Vector3(2.8, 0.05, 1.2) },
    { kind: 'chair', pos: new THREE.Vector3(-2.3, 0.05, 3.6) },
    { kind: 'boombox', pos: new THREE.Vector3(-3.5, 0.92, -4.9) },
    { kind: 'tv', pos: new THREE.Vector3(0.2, 0.05, -4.5) },
    { kind: 'shelf', pos: new THREE.Vector3(6.2, 0.05, -2.5) }
  );

  // Room-specific extra chaos props for higher rooms
  if (roomNumber >= 4) {
    spawns.push(
      { kind: 'pan', pos: new THREE.Vector3(5.6, 0.05, 3.8) },
      { kind: 'chair', pos: new THREE.Vector3(1.5, 0.05, -2.8) }
    );
  }
  if (roomNumber === 7) {
    spawns.push(
      { kind: 'tv', pos: new THREE.Vector3(-5.8, 0.05, 3.9) },
      { kind: 'shelf', pos: new THREE.Vector3(5.9, 0.05, 3.6) }
    );
  }

  const setDoorUnlocked = (unlocked: boolean) => {
    if (unlocked) {
      doorBeaconMat.color.set('#00ff88');
      doorBeaconMat.emissive.set('#00ff88');
      doorBeaconLight.color.set('#00ff88');
      doorBeaconLight.intensity = 2.8;
    } else {
      doorBeaconMat.color.set('#ff2a4b');
      doorBeaconMat.emissive.set('#ff2a4b');
      doorBeaconLight.color.set('#ff2a4b');
      doorBeaconLight.intensity = 1.4;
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
    dispose
  };
}
