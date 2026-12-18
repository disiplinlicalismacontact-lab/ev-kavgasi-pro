import * as THREE from 'three';

function mkCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTex(c: HTMLCanvasElement, srgb: boolean, rx = 1, ry = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export interface ApartmentTextures {
  oakFloor: THREE.CanvasTexture;
  oakRough: THREE.CanvasTexture;
  oakBump: THREE.CanvasTexture;
  kitchenTileFloor: THREE.CanvasTexture;
  marbleFloor: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  kitchenWallTile: THREE.CanvasTexture;
  bedroomWallpaper: THREE.CanvasTexture;
  bossCrimsonWall: THREE.CanvasTexture;
  woodDoor: THREE.CanvasTexture;
  doorBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  rugVivid: THREE.CanvasTexture;
  paintingLandscape: THREE.CanvasTexture;
  paintingAbstract: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  cardboard: THREE.CanvasTexture;
  woodFurniture: THREE.CanvasTexture;
}

export function createApartmentTextures(): ApartmentTextures {
  // 1. Realistic Oak Parquet Floor + Roughness + Bump
  const [fC, fCtx] = mkCanvas(512, 512);
  const [frC, frCtx] = mkCanvas(512, 512);
  const [fbC, fbCtx] = mkCanvas(512, 512);
  fCtx.fillStyle = '#bd8348';
  fCtx.fillRect(0, 0, 512, 512);
  frCtx.fillStyle = '#747474';
  frCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#909090';
  fbCtx.fillRect(0, 0, 512, 512);

  const tones = ['#7c5333', '#734b2d', '#875c3a', '#6b4528', '#805635'];
  const rows = 8;
  const cols = 2;
  const ph = 512 / rows;
  const pw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (pw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * pw + off;
      const y = r * ph;
      fCtx.fillStyle = tones[(r * 3 + c + 5) % tones.length];
      fCtx.fillRect(x, y, pw, ph);
      const rv = 72 + ((r * 19 + c * 29) % 32);
      frCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      frCtx.fillRect(x, y, pw, ph);
      for (let g = 0; g < 18; g++) {
        const gy = y + 3 + ((g * 7 + r * 3) % (ph - 6));
        fCtx.fillStyle = g % 2 === 0 ? 'rgba(35,18,6,0.18)' : 'rgba(210,160,115,0.09)';
        fCtx.fillRect(x + 2, gy, pw - 4, 2);
        fbCtx.fillStyle = g % 2 === 0 ? 'rgba(195,195,195,0.2)' : 'rgba(100,100,100,0.16)';
        fbCtx.fillRect(x + 2, gy, pw - 4, 1.5);
      }
      fCtx.strokeStyle = 'rgba(28,14,5,0.58)';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(x, y, pw, ph);
      fbCtx.strokeStyle = '#252525';
      fbCtx.lineWidth = 3;
      fbCtx.strokeRect(x, y, pw, ph);
    }
  }

  // 2. Kitchen Checkered Ceramic Floor
  const [ktC, ktCtx] = mkCanvas(512, 512);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ktCtx.fillStyle = (x + y) % 2 === 0 ? '#f4f1ea' : '#2d3a4b';
      ktCtx.fillRect(x * 64, y * 64, 64, 64);
      ktCtx.strokeStyle = 'rgba(150,150,150,0.4)';
      ktCtx.lineWidth = 2;
      ktCtx.strokeRect(x * 64, y * 64, 64, 64);
    }
  }

  // 3. Dark Luxury Penthouse Marble Floor
  const [mbC, mbCtx] = mkCanvas(512, 512);
  mbCtx.fillStyle = '#1f2430';
  mbCtx.fillRect(0, 0, 512, 512);
  mbCtx.strokeStyle = 'rgba(225, 195, 130, 0.32)';
  mbCtx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    mbCtx.beginPath();
    mbCtx.moveTo((i * 73) % 512, 0);
    mbCtx.bezierCurveTo(
      (i * 117) % 512,
      170,
      (i * 211) % 512,
      340,
      (i * 97 + 140) % 512,
      512
    );
    mbCtx.stroke();
  }
  mbCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let g = 0; g < 512; g += 128) {
    mbCtx.strokeRect(g, 0, 128, 512);
    mbCtx.strokeRect(0, g, 512, 128);
  }

  // 4. Realistic Warm Plaster Wall + Vertical AO + Bump
  const [plC, plCtx] = mkCanvas(256, 256);
  const [plbC, plbCtx] = mkCanvas(256, 256);
  const aoGrad = plCtx.createLinearGradient(0, 0, 0, 256);
  aoGrad.addColorStop(0, '#dfd4c1');
  aoGrad.addColorStop(0.14, '#f2e9da');
  aoGrad.addColorStop(0.86, '#efe5d5');
  aoGrad.addColorStop(1, '#d8cab4');
  plCtx.fillStyle = aoGrad;
  plCtx.fillRect(0, 0, 256, 256);
  plbCtx.fillStyle = '#808080';
  plbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    const px = (i * 37) % 256;
    const py = (i * 61) % 256;
    plCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(130,110,85,0.07)';
    plCtx.fillRect(px, py, 3, 3);
    plbCtx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    plbCtx.fillRect(px, py, 3, 3);
  }

  // 5. Kitchen Subway Tile Wall
  const [kwC, kwCtx] = mkCanvas(256, 256);
  kwCtx.fillStyle = '#e7ecef';
  kwCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      kwCtx.fillStyle = (r + c) % 3 === 0 ? '#dbe7ec' : '#f4f7f9';
      kwCtx.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28);
    }
  }

  // 6. Bedroom Vertical Striped Luxury Wallpaper
  const [bwC, bwCtx] = mkCanvas(256, 256);
  bwCtx.fillStyle = '#2d4059';
  bwCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    bwCtx.fillStyle = 'rgba(255,255,255,0.07)';
    bwCtx.fillRect(x, 0, 14, 256);
  }

  // 7. Boss Crimson Hall Wall
  const [crC, crCtx] = mkCanvas(256, 256);
  const crGrad = crCtx.createLinearGradient(0, 0, 0, 256);
  crGrad.addColorStop(0, '#3a0d16');
  crGrad.addColorStop(1, '#1a060b');
  crCtx.fillStyle = crGrad;
  crCtx.fillRect(0, 0, 256, 256);
  crCtx.strokeStyle = 'rgba(255, 80, 40, 0.25)';
  crCtx.lineWidth = 4;
  for (let x = 0; x < 256; x += 64) {
    crCtx.strokeRect(x + 6, 12, 52, 232);
  }

  // 8. Paneled Wooden Exit Door + Bump & Woven Fabric Bump
  const [drC, drCtx] = mkCanvas(256, 512);
  const [drbC, drbCtx] = mkCanvas(256, 512);
  drCtx.fillStyle = '#6b3e26';
  drCtx.fillRect(0, 0, 256, 512);
  drCtx.strokeStyle = '#472614';
  drCtx.lineWidth = 10;
  drCtx.strokeRect(8, 8, 240, 496);
  drCtx.fillStyle = '#7d492d';
  drCtx.fillRect(36, 42, 184, 180);
  drCtx.strokeRect(36, 42, 184, 180);
  drCtx.fillRect(36, 268, 184, 198);
  drCtx.strokeRect(36, 268, 184, 198);

  drbCtx.fillStyle = '#909090';
  drbCtx.fillRect(0, 0, 256, 512);
  drbCtx.strokeStyle = '#303030';
  drbCtx.lineWidth = 12;
  drbCtx.strokeRect(36, 42, 184, 180);
  drbCtx.strokeRect(36, 268, 184, 198);

  const [fabC, fabCtx] = mkCanvas(128, 128);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      fabCtx.fillStyle = (x + y) % 8 === 0 ? '#a8a8a8' : '#585858';
      fabCtx.fillRect(x, y, 2, 2);
    }
  }

  // 9. Luxury Muted Woven Wool Rug (Charcoal, Warm Cream & Terracotta)
  const [rgC, rgCtx] = mkCanvas(512, 512);
  rgCtx.fillStyle = '#ddd4c6';
  rgCtx.fillRect(0, 0, 512, 512);
  rgCtx.strokeStyle = '#2d3138';
  rgCtx.lineWidth = 18;
  rgCtx.strokeRect(22, 22, 468, 468);
  rgCtx.strokeStyle = '#9c523b';
  rgCtx.lineWidth = 6;
  rgCtx.strokeRect(48, 48, 416, 416);
  rgCtx.fillStyle = '#cfc4b2';
  rgCtx.beginPath();
  rgCtx.moveTo(256, 118);
  rgCtx.lineTo(394, 256);
  rgCtx.lineTo(256, 394);
  rgCtx.lineTo(118, 256);
  rgCtx.closePath();
  rgCtx.fill();
  rgCtx.strokeStyle = '#5a534a';
  rgCtx.lineWidth = 3;
  rgCtx.stroke();
  for (let y = 0; y < 512; y += 3) {
    rgCtx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)';
    rgCtx.fillRect(0, y, 512, 1.5);
  }

  // 10. Paintings & TV
  const [p1C, p1Ctx] = mkCanvas(256, 256);
  const g1 = p1Ctx.createLinearGradient(0, 0, 0, 256);
  g1.addColorStop(0, '#ff7b54');
  g1.addColorStop(0.55, '#ffd166');
  g1.addColorStop(1, '#118ab2');
  p1Ctx.fillStyle = g1;
  p1Ctx.fillRect(0, 0, 256, 256);
  p1Ctx.fillStyle = '#fff3b0';
  p1Ctx.beginPath();
  p1Ctx.arc(185, 74, 34, 0, Math.PI * 2);
  p1Ctx.fill();
  p1Ctx.fillStyle = '#073b4c';
  p1Ctx.beginPath();
  p1Ctx.moveTo(0, 256);
  p1Ctx.lineTo(95, 118);
  p1Ctx.lineTo(190, 256);
  p1Ctx.closePath();
  p1Ctx.fill();

  const [p2C, p2Ctx] = mkCanvas(256, 256);
  p2Ctx.fillStyle = '#f8f5f0';
  p2Ctx.fillRect(0, 0, 256, 256);
  p2Ctx.fillStyle = '#e63946';
  p2Ctx.beginPath();
  p2Ctx.arc(92, 96, 58, 0, Math.PI * 2);
  p2Ctx.fill();
  p2Ctx.fillStyle = '#457b9d';
  p2Ctx.fillRect(118, 114, 104, 104);
  p2Ctx.fillStyle = '#ffb703';
  p2Ctx.beginPath();
  p2Ctx.moveTo(32, 224);
  p2Ctx.lineTo(132, 134);
  p2Ctx.lineTo(160, 224);
  p2Ctx.closePath();
  p2Ctx.fill();

  const [tvC, tvCtx] = mkCanvas(256, 192);
  const bars = ['#ffffff', '#ffdd00', '#00e5ff', '#00e676', '#ff2e93', '#ff3d00', '#2962ff'];
  bars.forEach((col, i) => {
    tvCtx.fillStyle = col;
    tvCtx.fillRect(i * (256 / 7), 0, 256 / 7 + 1, 148);
  });
  tvCtx.fillStyle = '#111827';
  tvCtx.fillRect(0, 148, 256, 44);
  tvCtx.fillStyle = '#00f5d4';
  tvCtx.font = 'bold 20px sans-serif';
  tvCtx.textAlign = 'center';
  tvCtx.fillText('EV KAVGASI TV', 128, 177);

  // 11. Cardboard & Wood Furniture
  const [cbC, cbCtx] = mkCanvas(256, 256);
  cbCtx.fillStyle = '#c4905a';
  cbCtx.fillRect(0, 0, 256, 256);
  cbCtx.strokeStyle = '#8d5b2d';
  cbCtx.lineWidth = 10;
  cbCtx.strokeRect(8, 8, 240, 240);
  cbCtx.fillStyle = '#e5c18c';
  cbCtx.fillRect(106, 0, 44, 256);

  const [wfC, wfCtx] = mkCanvas(256, 256);
  wfCtx.fillStyle = '#5a3a22';
  wfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    wfCtx.fillStyle = i % 2 === 0 ? 'rgba(25,12,4,0.22)' : 'rgba(190,145,105,0.08)';
    wfCtx.fillRect(0, i * 4, 256, 2);
  }

  return {
    oakFloor: toTex(fC, true, 4, 3),
    oakRough: toTex(frC, false, 4, 3),
    oakBump: toTex(fbC, false, 4, 3),
    kitchenTileFloor: toTex(ktC, true, 3, 2),
    marbleFloor: toTex(mbC, true, 3, 2),
    plasterWall: toTex(plC, true, 3, 1),
    plasterBump: toTex(plbC, false, 3, 1),
    kitchenWallTile: toTex(kwC, true, 5, 2),
    bedroomWallpaper: toTex(bwC, true, 4, 1),
    bossCrimsonWall: toTex(crC, true, 4, 1),
    woodDoor: toTex(drC, true, 1, 1),
    doorBump: toTex(drbC, false, 1, 1),
    fabricBump: toTex(fabC, false, 6, 6),
    rugVivid: toTex(rgC, true, 1, 1),
    paintingLandscape: toTex(p1C, true, 1, 1),
    paintingAbstract: toTex(p2C, true, 1, 1),
    tvScreen: toTex(tvC, true, 1, 1),
    cardboard: toTex(cbC, true, 1, 1),
    woodFurniture: toTex(wfC, true, 1, 1)
  };
}
