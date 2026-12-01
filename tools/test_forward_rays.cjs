const fs = require('fs');
const THREE = require('three');

const fd = fs.openSync('public/models/tractor.glb', 'r');
const buf = Buffer.alloc(20);
fs.readSync(fd, buf, 0, 20, 0);
const chunkLen = buf.readUInt32LE(12);
const jsonBuf = Buffer.alloc(chunkLen);
fs.readSync(fd, jsonBuf, 0, chunkLen, 20);
const data = JSON.parse(jsonBuf.toString('utf8'));

const binHeader = Buffer.alloc(8);
fs.readSync(fd, binHeader, 0, 8, 20 + chunkLen);
const binLen = binHeader.readUInt32LE(0);
const binBuf = Buffer.alloc(binLen);
fs.readSync(fd, binBuf, 0, binLen, 28 + chunkLen);

let minX = Infinity, maxX = -Infinity;
let minY = Infinity, maxY = -Infinity;
let minZ = Infinity, maxZ = -Infinity;

data.meshes.forEach(m => {
  m.primitives.forEach(p => {
    const acc = data.accessors[p.attributes.POSITION];
    if (acc.min[0] < minX) minX = acc.min[0];
    if (acc.max[0] > maxX) maxX = acc.max[0];
    if (acc.min[1] < minY) minY = acc.min[1];
    if (acc.max[1] > maxY) maxY = acc.max[1];
    if (acc.min[2] < minZ) minZ = acc.min[2];
    if (acc.max[2] > maxZ) maxZ = acc.max[2];
  });
});

const scale = 0.01;
const rawCenter = new THREE.Vector3((minX + maxX)/2 * scale, (minY + maxY)/2 * scale, (minZ + maxZ)/2 * scale);
const rawMinY = minY * scale;

const pivot = new THREE.Group();
const inner = new THREE.Group();
inner.rotation.y = -Math.PI / 2;
const rawScene = new THREE.Group();
rawScene.position.set(-rawCenter.x, -rawMinY, -rawCenter.z);
inner.add(rawScene);
pivot.add(inner);

// Let's test eye positions inside the cabin:
// Center of cabin in pivot space:
// X: -0.45 (seat)
// Z: 0.0 (center)
// Y: test 2.8, 2.9, 3.0, 3.1, 3.2
// Direction: forward along +X (towards the hood at +X=2.5)

function cast(eye, dir, meshName) {
  const mesh = data.meshes.find(m => m.name === meshName);
  if (!mesh) return [];
  const prim = mesh.primitives[0];
  const posAcc = data.accessors[prim.attributes.POSITION];
  const posBv = data.bufferViews[posAcc.bufferView];
  const posOffset = (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);

  const idxAcc = data.accessors[prim.indices];
  const idxBv = data.bufferViews[idxAcc.bufferView];
  const idxOffset = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);

  const hits = [];
  for (let i = 0; i < idxAcc.count; i += 3) {
    let i0, i1, i2;
    if (idxAcc.componentType === 5123) {
      i0 = binBuf.readUInt16LE(idxOffset + i * 2);
      i1 = binBuf.readUInt16LE(idxOffset + (i+1) * 2);
      i2 = binBuf.readUInt16LE(idxOffset + (i+2) * 2);
    } else {
      i0 = binBuf.readUInt32LE(idxOffset + i * 4);
      i1 = binBuf.readUInt32LE(idxOffset + (i+1) * 4);
      i2 = binBuf.readUInt32LE(idxOffset + (i+2) * 4);
    }

    function getV(idx) {
      const o = posOffset + idx * 12;
      const v = new THREE.Vector3(
        binBuf.readFloatLE(o) * scale,
        binBuf.readFloatLE(o + 4) * scale,
        binBuf.readFloatLE(o + 8) * scale
      );
      rawScene.localToWorld(v);
      return v;
    }

    const v0 = getV(i0), v1 = getV(i1), v2 = getV(i2);
    const ray = new THREE.Ray(eye, dir);
    const target = new THREE.Vector3();
    const hit = ray.intersectTriangle(v0, v1, v2, false, target);
    if (hit) {
      hits.push({ dist: target.distanceTo(eye), pt: target });
    }
  }
  hits.sort((a,b) => a.dist - b.dist);
  return hits;
}

console.log('--- Testing Forward Rays from Cabin Seat (direction = +X) ---');
for (let y of [2.85, 2.95, 3.05, 3.15, 3.25]) {
  const eye = new THREE.Vector3(-0.45, y, 0.0);
  const dir = new THREE.Vector3(1, -0.05, 0).normalize();
  const bodyHits = cast(eye, dir, 'Car_Body_LOD0_Mat_Tractor_0');
  const glassHits = cast(eye, dir, 'Car_Body_LOD0_Mat_Emergency_Mask_0');
  console.log(`\nEye (-0.45, ${y}, 0.0):`);
  console.log(`  Glass hits: ${glassHits.length} -> closest at dist=${glassHits[0]?.dist.toFixed(2)}m (at X=${glassHits[0]?.pt.x.toFixed(2)}, Y=${glassHits[0]?.pt.y.toFixed(2)})`);
  console.log(`  Body hits: ${bodyHits.length} -> closest at dist=${bodyHits[0]?.dist.toFixed(2)}m (at X=${bodyHits[0]?.pt.x.toFixed(2)}, Y=${bodyHits[0]?.pt.y.toFixed(2)})`);
}
