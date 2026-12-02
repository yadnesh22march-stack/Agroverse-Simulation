/**
 * AgroVerse VR — Asset & Model Registry Manager
 * Handles GLTF loading of Untitled.glb and modular farm assets.
 * Traverses mesh hierarchies, binds object references, configures PBR materials and shadows.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class AssetManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.models = new Map();
    this.objectRegistry = {
      tractor: { root: null, wheels: {}, cabin: null, steeringWheel: null, hitch: null },
      harvester: { root: null, wheels: {}, header: null, reel: null, auger: null, unloadingAuger: null },
      cultivator: { root: null, shanks: [], wheels: [], hitch: null },
      trolley: { root: null, wheels: {}, bed: null, tailgate: null },
      fields: new Map(),
      wheatPlots: [],
      buildings: new Map(),
      fences: []
    };
    this.loadedCount = 0;
    this.totalToLoad = 6;
  }

  async loadAll(onProgress) {
    const rawBase = import.meta.env?.BASE_URL || '/';
    const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const assets = [
      { key: 'tractor', url: `${base}models/tractor.glb?v=clear_glass_v3`, weight: 15 },
      { key: 'harvester', url: `${base}models/combine_harvester.glb`, weight: 20 },
      { key: 'cultivator', url: `${base}models/cultivator.glb`, weight: 15 },
      { key: 'trolley', url: `${base}models/trolley.glb`, weight: 10 },
      { key: 'market', url: `${base}models/market.glb`, weight: 15 },
      { key: 'environment', url: `${base}models/farm_environment.glb`, weight: 25 }
    ];

    let totalWeightLoaded = 0;
    const updateProgress = (addWeight, status) => {
      totalWeightLoaded = Math.min(100, totalWeightLoaded + addWeight);
      if (onProgress) {
        onProgress(totalWeightLoaded, status);
      }
    };

    for (const asset of assets) {
      try {
        const baseWeight = totalWeightLoaded;
        updateProgress(0, `Loading ${asset.key}...`);
        const gltf = await this.loadGLTF(asset.url, (ratio) => {
          if (onProgress && ratio > 0 && ratio < 1) {
            const currentSubProgress = baseWeight + (asset.weight * ratio * 0.9);
            onProgress(currentSubProgress, `Loading ${asset.key} (${Math.round(ratio * 100)}%)...`);
          }
        });
        this.models.set(asset.key, gltf);
        this.processModel(asset.key, gltf.scene);
        updateProgress(asset.weight, `Loaded ${asset.key}`);
      } catch (err) {
        console.warn(`Failed loading ${asset.url}:`, err);
        // Ensure progress advances so loading screen does not get stuck
        updateProgress(asset.weight, `Loaded ${asset.key} (ready)`);
      }
    }

    if (onProgress) {
      onProgress(100, 'Farm simulation assets ready!');
    }

    // Build the interactive object registry
    this.buildRegistry();
    return this.objectRegistry;
  }

  loadGLTF(url, onSubProgress) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          resolve(gltf);
        },
        (xhr) => {
          if (xhr && xhr.lengthComputable && xhr.total > 0 && onSubProgress) {
            onSubProgress(xhr.loaded / xhr.total);
          } else if (xhr && xhr.loaded > 0 && onSubProgress) {
            // If total header is missing, estimate ratio up to 90%
            const estTotal = url.includes('environment') ? 50 * 1024 * 1024 : 15 * 1024 * 1024;
            onSubProgress(Math.min(0.9, xhr.loaded / estTotal));
          }
        },
        (err) => {
          reject(err);
        }
      );
    });
  }

  processModel(key, scene) {
    scene.traverse((child) => {
      if (child.isMesh) {
        const lowerMeshName = (child.name || '').toLowerCase();
        const matName = (child.material?.name || '').toLowerCase();
        const isGlass = lowerMeshName.includes('emergency_mask') ||
                        lowerMeshName.includes('glass') ||
                        lowerMeshName.includes('window') ||
                        lowerMeshName.includes('windshield') ||
                        matName.includes('emergency_mask') ||
                        matName.includes('glass');

        if (isGlass) {
          child.castShadow = false;
          child.receiveShadow = false;
          child.renderOrder = 20;
          child.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xd8ecf8),
            transparent: true,
            opacity: 0.12,
            roughness: 0.05,
            metalness: 0.05,
            depthWrite: false,
            depthTest: true,
            side: THREE.DoubleSide
          });
        } else {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat) => this.tuneMaterial(mat, child.name));
            } else {
              this.tuneMaterial(child.material, child.name);
            }
          }
        }
      }
    });
  }

  tuneMaterial(material, meshName) {
    if (!material) return;

    const lowerName = (meshName || '').toLowerCase();
    const matName = (material.name || '').toLowerCase();
    const isGlass = lowerName.includes('glass') || lowerName.includes('emergency_mask') ||
                    lowerName.includes('windshield') || lowerName.includes('window') ||
                    matName.includes('glass') || matName.includes('emergency_mask') ||
                    matName.includes('window');

    if (isGlass) {
      material.transparent = true;
      material.opacity = 0.22;
      material.roughness = 0.05;
      material.metalness = 0.05;
      material.reflectivity = 0.9;
      material.clearcoat = 1.0;
      material.clearcoatRoughness = 0.05;
      material.depthWrite = false;
      material.side = THREE.DoubleSide;
      material.color = new THREE.Color(0xd4ebf7);
      material.map = null;
      material.needsUpdate = true;
      return;
    }

    material.roughness = Math.max(0.3, material.roughness !== undefined ? material.roughness : 0.6);
    material.metalness = material.metalness !== undefined ? material.metalness : 0.2;

    // Soil, fields, and dirt tracks smoothing
    if (lowerName.includes('soil') || lowerName.includes('field') || lowerName.includes('track') || lowerName.includes('grass')) {
      material.roughness = 0.96;
      material.metalness = 0.0;
      
      // Prevent z-fighting and harsh layer stepping
      if (lowerName.includes('track') || lowerName.includes('rut') || lowerName.includes('stones')) {
        material.polygonOffset = true;
        material.polygonOffsetFactor = -1.0;
        material.polygonOffsetUnits = -2.0;
        material.depthWrite = true;
      }

      // Smooth texture filtering to eliminate blocky square pixelation
      if (material.map) {
        material.map.anisotropy = 16;
        material.map.minFilter = THREE.LinearMipmapLinearFilter;
        material.map.magFilter = THREE.LinearFilter;
        material.map.generateMipmaps = true;
        material.map.needsUpdate = true;
      }
    } else if (lowerName.includes('rubber') || lowerName.includes('tyre')) {
      material.roughness = 0.9;
      material.metalness = 0.05;
    } else if (lowerName.includes('steel') || lowerName.includes('panel') || lowerName.includes('enamel')) {
      material.metalness = 0.65;
      material.roughness = 0.35;
    }
  }

  /**
   * Removes any stray floating windshield decal plate triangles that block driver visibility
   */
  removeWindshieldDecalTriangles(geometry) {
    if (!geometry || !geometry.index || !geometry.attributes.position) return;
    const pos = geometry.attributes.position;
    const indices = geometry.index.array;
    const newIndices = [];

    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i];
      const i1 = indices[i + 1];
      const i2 = indices[i + 2];

      const z0 = pos.getZ(i0), z1 = pos.getZ(i1), z2 = pos.getZ(i2);
      const y0 = pos.getY(i0), y1 = pos.getY(i1), y2 = pos.getY(i2);
      const x0 = pos.getX(i0), x1 = pos.getX(i1), x2 = pos.getX(i2);

      // Decal plate in glTF is at z: [-13, -9.5], y: [155, 240], x: [-40, 40]
      const isDecal = (
        z0 > -13.0 && z0 < -9.5 && y0 > 155.0 && y0 < 240.0 && Math.abs(x0) < 40.0 &&
        z1 > -13.0 && z1 < -9.5 && y1 > 155.0 && y1 < 240.0 && Math.abs(x1) < 40.0 &&
        z2 > -13.0 && z2 < -9.5 && y2 > 155.0 && y2 < 240.0 && Math.abs(x2) < 40.0
      );

      if (!isDecal) {
        newIndices.push(i0, i1, i2);
      }
    }

    if (newIndices.length !== indices.length) {
      console.log(`Filtered out ${indices.length - newIndices.length} decal indices blocking tractor windshield.`);
      geometry.setIndex(newIndices);
    }
  }

  buildRegistry() {
    // 1. Tractor Normalization — Restored to original pavilion parking bay
    const rawTractorScene = this.models.get('tractor')?.scene;
    if (rawTractorScene) {
      const { pivot, inner } = this.createNormalizedContainer(rawTractorScene, -Math.PI / 2);
      pivot.name = 'JohnDeere8530_Pivot';
      // Restored to original pavilion shed bay (facing +X out toward courtyard)
      pivot.position.set(-34.5, 0.0, 6.2);
      pivot.rotation.y = Math.PI / 2;

      this.objectRegistry.tractor.root = pivot;
      this.objectRegistry.tractor.modelInner = inner;

      pivot.traverse((c) => {
        const name = c.name;
        // Hide overlapping static LOD1 and LOD2 geometry so animated LOD0 wheels and body are completely unobscured
        if (name && (name.includes('LOD1') || name.includes('LOD2'))) {
          c.visible = false;
        }
        if (name === 'LF_Wheel_LOD0') this.objectRegistry.tractor.wheels.frontLeft = c;
        else if (name === 'RF_Wheel_LOD0') this.objectRegistry.tractor.wheels.frontRight = c;
        else if (name === 'LB_Wheel_LOD0') this.objectRegistry.tractor.wheels.rearLeft = c;
        else if (name === 'RB_Wheel_LOD0') this.objectRegistry.tractor.wheels.rearRight = c;
        else if (name === 'Car_Body_LOD0') this.objectRegistry.tractor.cabin = c;

        // Ensure tractor cabin glass is pristine transparent from inside out & outside in
        const lowerName = (name || '').toLowerCase();
        if (lowerName.includes('emergency_mask') || lowerName.includes('glass') || lowerName.includes('window') || lowerName.includes('windshield')) {
          c.castShadow = false;
          c.receiveShadow = false;
          c.renderOrder = 20;
          c.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xd8ecf8),
            transparent: true,
            opacity: 0.12,
            roughness: 0.05,
            metalness: 0.05,
            depthWrite: false,
            depthTest: true,
            side: THREE.DoubleSide
          });
        }

        // Safety filter: strip any decal plate triangles in front of windshield if present
        if (name === 'Car_Body_LOD0_Mat_Tractor_0' && c.geometry) {
          this.removeWindshieldDecalTriangles(c.geometry);
        }
      });
    }

    // 2. Harvester Normalization — Restored to original pavilion parking bay
    const rawHarvesterScene = this.models.get('harvester')?.scene;
    if (rawHarvesterScene) {
      const { pivot, inner } = this.createNormalizedContainer(rawHarvesterScene, Math.PI / 2);
      pivot.name = 'CombineHarvester_Pivot';
      // Restored to original pavilion shed bay (facing +X out toward courtyard)
      pivot.position.set(-32.5, 0.0, -4.55);
      pivot.rotation.y = Math.PI / 2;

      this.objectRegistry.harvester.root = pivot;
      this.objectRegistry.harvester.modelInner = inner;

      pivot.traverse((c) => {
        const name = c.name;
        const lowerHarvName = (name || '').toLowerCase();
        if (lowerHarvName.includes('glass') || lowerHarvName.includes('window')) {
          c.castShadow = false;
          c.receiveShadow = false;
          c.renderOrder = 20;
          c.material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xd8ecf8),
            transparent: true,
            opacity: 0.12,
            roughness: 0.05,
            metalness: 0.05,
            depthWrite: false,
            depthTest: true,
            side: THREE.DoubleSide
          });
        }
        if (name === 'Header') this.objectRegistry.harvester.header = c;
        else if (name === 'Header_Reel') this.objectRegistry.harvester.reel = c;
        else if (name === 'Header_Auger') this.objectRegistry.harvester.auger = c;
        else if (name === 'Unloading_Auger') this.objectRegistry.harvester.unloadingAuger = c;
        else if (name === 'Front_Left_Wheel') this.objectRegistry.harvester.wheels.frontLeft = c;
        else if (name === 'Front_Right_Wheel') this.objectRegistry.harvester.wheels.frontRight = c;
        else if (name === 'Rear_Left_Wheel') this.objectRegistry.harvester.wheels.rearLeft = c;
        else if (name === 'Rear_Right_Wheel') this.objectRegistry.harvester.wheels.rearRight = c;
      });
    }

    // 3. Cultivator Normalization (Field Plow) — Rotated 180° (Math.PI) so hitch tongue connects forward to tractor
    const rawCultivatorScene = this.models.get('cultivator')?.scene;
    if (rawCultivatorScene) {
      const { pivot, inner } = this.createNormalizedContainer(rawCultivatorScene, Math.PI);
      pivot.name = 'FieldCultivator_Pivot';
      // Start in transport/lifted mode: 25cm above the ground
      pivot.position.set(0.0, 0.25, 0.0);

      this.objectRegistry.cultivator.root = pivot;
      this.objectRegistry.cultivator.modelInner = inner;

      pivot.traverse((c) => {
        const name = c.name;
        if (name.startsWith('Shank_Row')) this.objectRegistry.cultivator.shanks.push(c);
        else if (name.startsWith('Depth_Wheel')) this.objectRegistry.cultivator.wheels.push(c);
      });
    }

    // 4. Trolley Normalization (Grain Trailer)
    const rawTrolleyScene = this.models.get('trolley')?.scene;
    if (rawTrolleyScene) {
      const { pivot, inner } = this.createNormalizedContainer(rawTrolleyScene, Math.PI);
      pivot.name = 'TractorTrolley_Pivot';
      // Park in yard rotated 180 degrees with hitch tongue ready for tractor hookup
      pivot.position.set(-12.0, 0.0, -12.0);
      pivot.rotation.y = Math.PI;

      this.objectRegistry.trolley.root = pivot;
      this.objectRegistry.trolley.modelInner = inner;

      pivot.traverse((c) => {
        const name = c.name;
        if (name === 'Cargo_Bed') this.objectRegistry.trolley.bed = c;
        else if (name === 'Rear_Tailgate') this.objectRegistry.trolley.tailgate = c;
      });
    }

    // 5. Environment & Fields
    const envScene = this.models.get('environment')?.scene;
    if (envScene) {
      envScene.traverse((c) => {
        const name = c.name;
        if (name.includes('Field') || name.includes('Soil') || name.includes('Track')) {
          this.objectRegistry.fields.set(name, c);
        }
        if (name.startsWith('Wheat_Plot')) {
          this.objectRegistry.wheatPlots.push(c);
        }
        if (name.startsWith('Wooden_Farm_Fence')) {
          this.objectRegistry.fences.push(c);
        }
      });
    }

    console.log('Object Registry initialized with normalized models:', {
      hasTractor: !!this.objectRegistry.tractor.root,
      tractorPos: this.objectRegistry.tractor.root?.position,
      hasHarvester: !!this.objectRegistry.harvester.root,
      hasCultivator: !!this.objectRegistry.cultivator.root,
      hasTrolley: !!this.objectRegistry.trolley.root,
      fieldsCount: this.objectRegistry.fields.size,
      wheatPlotsCount: this.objectRegistry.wheatPlots.length
    });
  }

  /**
   * Helper to normalize raw modular GLTF models:
   * 1. Centers horizontal pivot at (0, 0, 0).
   * 2. Sets lowest point (wheels/base) flush with ground at Y = 0.
   * 3. Reorients model so standard forward is along local -Z and rear along +Z.
   */
  createNormalizedContainer(rawScene, yRotation = 0) {
    const rawBox = new THREE.Box3().setFromObject(rawScene);
    const rawCenter = rawBox.getCenter(new THREE.Vector3());
    const rawMinY = rawBox.min.y;

    const pivot = new THREE.Group();
    const inner = new THREE.Group();
    inner.name = `${rawScene.name || 'Model'}_InnerNormalized`;

    // Shift scene inside inner group
    rawScene.position.set(-rawCenter.x, -rawMinY, -rawCenter.z);
    inner.add(rawScene);

    if (yRotation !== 0) {
      inner.rotation.y = yRotation;
    }

    pivot.add(inner);
    pivot.updateMatrixWorld(true);

    return { pivot, inner };
  }
}
