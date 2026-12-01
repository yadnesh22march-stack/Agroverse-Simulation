const fs = require('fs');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

// Load GLB using pure buffer parsing to get all node/mesh bounds in Three.js
const fd = fs.openSync('public/models/tractor.glb', 'r');
const buf = Buffer.alloc(20);
fs.readSync(fd, buf, 0, 20, 0);
const chunkLen = buf.readUInt32LE(12);
const jsonBuf = Buffer.alloc(chunkLen);
fs.readSync(fd, jsonBuf, 0, chunkLen, 20);
const data = JSON.parse(jsonBuf.toString('utf8'));

// Binary buffer
const binHeader = Buffer.alloc(8);
fs.readSync(fd, binHeader, 0, 8, 20 + chunkLen);
const binLen = binHeader.readUInt32LE(0);
const binBuf = Buffer.alloc(binLen);
fs.readSync(fd, binBuf, 0, binLen, 28 + chunkLen);

function getAccessorData(accIdx) {
  const acc = data.accessors[accIdx];
  const bv = data.bufferViews[acc.bufferView];
  const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  return { acc, bv, offset };
}

// Emulate AssetManager createNormalizedContainer
// 1. RawBox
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

console.log('Raw model bounds (cm):', { minX, maxX, minY, maxY, minZ, maxZ });
// Note: In Three.js, node 37 has scale 0.01!
const scale = 0.01;
const rawCenter = new THREE.Vector3((minX + maxX)/2 * scale, (minY + maxY)/2 * scale, (minZ + maxZ)/2 * scale);
const rawMinY = minY * scale;

console.log('Scale 0.01 rawCenter (m):', rawCenter);
console.log('Scale 0.01 rawMinY (m):', rawMinY);

// Test normalized pivot with yRotation = -Math.PI / 2
const pivot = new THREE.Group();
const inner = new THREE.Group();
inner.rotation.y = -Math.PI / 2;
const rawScene = new THREE.Group();
rawScene.position.set(-rawCenter.x, -rawMinY, -rawCenter.z);
inner.add(rawScene);
pivot.add(inner);

// Now test points in the model in meters (glTF cm * 0.01):
function toPivotSpace(x_cm, y_cm, z_cm) {
  const pt = new THREE.Vector3(x_cm * scale, y_cm * scale, z_cm * scale);
  rawScene.localToWorld(pt); // pt is now in world coordinates (which is pivot coordinates)
  return pt;
}

console.log('\n--- Object Positions in Pivot Space (yRotation = -Math.PI / 2) ---');
console.log('Front Left Wheel (-119.7, 75.2, -138.4):', toPivotSpace(-119.7, 75.2, -138.4));
console.log('Rear Left Wheel (-101.8, 101.4, 119.9):', toPivotSpace(-101.8, 101.4, 119.9));
console.log('Windshield Bottom Center (0, 161, -9.5):', toPivotSpace(0, 161, -9.5));
console.log('Windshield Top Center (0, 308, 3.1):', toPivotSpace(0, 308, 3.1));
console.log('Driver Seat Cushion (0, 195, 60):', toPivotSpace(0, 195, 60));
console.log('Driver Head Location (0, 250, 60):', toPivotSpace(0, 250, 60));
console.log('Steering Wheel (0, 220, 10):', toPivotSpace(0, 220, 10));
console.log('Tractor Hood Nose (0, 160, -250):', toPivotSpace(0, 160, -250));
console.log('Cabin Roof (0, 333, 40):', toPivotSpace(0, 333, 40));

console.log('\n--- Current Camera Position in PlayerController.js ---');
console.log('fwdOffset:', new THREE.Vector3(0.0, 2.15, -0.7));
console.log('Look direction:', new THREE.Vector3(0, 0, -1));
