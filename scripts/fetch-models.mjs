import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODELS_DIR = path.resolve(__dirname, '..', 'public', 'models');

fs.mkdirSync(MODELS_DIR, { recursive: true });

const MODELS = [
  {
    name: 'michelle.glb',
    url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Michelle.glb'
  },
  {
    name: 'soldier.glb',
    url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb'
  },
  {
    name: 'chair.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SheenChair/glTF-Binary/SheenChair.glb'
  },
  {
    name: 'lamp.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/IridescenceLamp/glTF-Binary/IridescenceLamp.glb'
  },
  {
    name: 'sofa.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/GlamVelvetSofa/glTF-Binary/GlamVelvetSofa.glb'
  },
  {
    name: 'plant.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DiffuseTransmissionPlant/glTF-Binary/DiffuseTransmissionPlant.glb'
  },
  {
    name: 'teacup.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DiffuseTransmissionTeacup/glTF-Binary/DiffuseTransmissionTeacup.glb'
  },
  {
    name: 'vase.glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/GlassVaseFlowers/glTF-Binary/GlassVaseFlowers.glb'
  }
];

async function downloadModel({ name, url }) {
  const dest = path.join(MODELS_DIR, name);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1024) {
    console.log(`[SKIP] ${name} (${(fs.statSync(dest).size / 1024).toFixed(1)} KB)`);
    return true;
  }
  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
      console.error(`[FAIL] ${name}: HTTP ${res.status}`);
      return false;
    }
    const ab = await res.arrayBuffer();
    const buf = Buffer.from(ab);
    if (buf.length < 16 || buf.toString('ascii', 0, 4) !== 'glTF') {
      console.error(`[FAIL] ${name}: invalid GLB header (${buf.length} bytes)`);
      return false;
    }
    if (buf.length > 8 * 1024 * 1024) {
      console.error(`[SKIP_LARGE] ${name}: ${(buf.length / (1024 * 1024)).toFixed(2)} MB (>8MB limit)`);
      return false;
    }
    fs.writeFileSync(dest, buf);
    console.log(`[OK]   ${name} (${(buf.length / 1024).toFixed(1)} KB)`);
    return true;
  } catch (err) {
    console.error(`[ERR]  ${name}:`, err.message);
    return false;
  }
}

await Promise.all(MODELS.map(downloadModel));
