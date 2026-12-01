const fs = require('fs');
const THREE = require('three');
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');

const glbBuffer = fs.readFileSync('public/models/tractor.glb');
const loader = new GLTFLoader();

loader.parse(glbBuffer.buffer, '', (gltf) => {
  const scene = gltf.scene;
  
  // Emulate AssetManager createNormalizedContainer
  const rawBox = new THREE.Box3().setFromObject(scene);
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const rawMinY = rawBox.min.y;
  
  const pivot = new THREE.Group();
  const inner = new THREE.Group();
  scene.position.set(-rawCenter.x, -rawMinY, -rawCenter.z);
  inner.add(scene);
  inner.rotation.y = -Math.PI / 2;
  pivot.add(inner);
  pivot.updateMatrixWorld(true);

  console.log('Scene bounding box (raw):', rawBox.min, rawBox.max);
  console.log('rawCenter:', rawCenter, 'rawMinY:', rawMinY);

  pivot.traverse((child) => {
    if (child.isMesh && child.name.includes('LOD0')) {
      const box = new THREE.Box3().setFromObject(child);
      const center = box.getCenter(new THREE.Vector3());
      console.log(`Mesh ${child.name}: center=${center.x.toFixed(2)}, ${center.y.toFixed(2)}, ${center.z.toFixed(2)} | bounds Y: [${box.min.y.toFixed(2)}, ${box.max.y.toFixed(2)}], Z: [${box.min.z.toFixed(2)}, ${box.max.z.toFixed(2)}], X: [${box.min.x.toFixed(2)}, ${box.max.x.toFixed(2)}]`);
    }
  });

  // Now test camera position:
  // In PlayerController:
  // fwdOffset was (0.0, 2.15, -0.7)
  // Eye pos relative to pivot = (0.0, 2.15, -0.7)
  const eye = new THREE.Vector3(0.0, 2.15, -0.7);
  console.log('\nCamera eye in pivot:', eye);
  console.log('Look direction:', new THREE.Vector3(0, 0, -1));
}, (err) => {
  console.error(err);
});
