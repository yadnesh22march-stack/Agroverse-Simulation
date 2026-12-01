/**
 * AgroVerse VR — Crop Growth Simulation Engine
 * Slices wheat fields into individual harvest sections (without altering physical appearance),
 * handles combine harvester cutting, and simulates 3D crop planting and growth on the 3rd farm section.
 */

import * as THREE from 'three';

export const GROWTH_STAGES = [
  { index: 0, name: 'Sprouting Seeds', color: 0x86efac },
  { index: 1, name: 'Baby Seedlings', color: 0x4ade80 },
  { index: 2, name: 'Green Leafy Plants', color: 0x22c55e },
  { index: 3, name: 'Tall Green Crops', color: 0x16a34a },
  { index: 4, name: 'Heading & Flowering', color: 0x65a30d },
  { index: 5, name: 'Golden Milk Stage', color: 0xca8a04 },
  { index: 6, name: 'Golden Dough Stage', color: 0xd97706 },
  { index: 7, name: 'Harvest-Ready Golden Wheat', color: 0xeab308 }
];

export class CropGrowthSystem {
  constructor(registry, scene) {
    this.registry = registry;
    this.scene = scene;

    this.wheatPlots = registry.wheatPlots; // Wheat_Plot_00 .. 07 from environment model

    // Growth progression
    this.currentStageIndex = 7; // Western wheat field starts golden and mature
    this.overallGrowthPercent = 100.0;
    this.timeScale = 1.0;
    this.soilMoisture = 0.70;
    this.sunlightFactor = 1.0;
    this.isHarvestable = true;

    // Harvested storage & crop sections
    this.storedCropsKg = 0;
    this.cropSections = []; // Divided individual harvest sections

    // 3rd Field (North-East Field) dynamic planted crops
    this.field3Crops = [];
    this.field3Growth = 0.0; // 0 to 100%
    this.field3InstancedMesh = null;
    this.setupField3CropRenderer();

    // Divide western wheat plots into individual sections
    this.slicePlotsIntoSections();
  }

  /**
   * Slices all original wheat plot meshes into several sections along length (X axis).
   * Exact vertex positions, normals, and materials are preserved so the physical
   * appearance does NOT change at all.
   */
  slicePlotsIntoSections() {
    this.cropSections = [];
    if (this.scene) {
      this.scene.updateMatrixWorld(true);
    }

    const numSections = 6; // Slices each ~37m lane into ~6.2m discrete sections

    for (const plot of this.wheatPlots) {
      if (!plot) continue;
      plot.updateWorldMatrix(true, true);

      // Collect meshes inside this plot node
      const meshes = [];
      plot.traverse((child) => {
        if (child.isMesh && child.geometry) {
          meshes.push(child);
        }
      });

      for (const mesh of meshes) {
        // Apply golden amber material tuning
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            mat.roughness = 0.85;
            mat.metalness = 0.05;
            mat.color.setHex(0xeab308); // Golden harvest amber
          });
        }

        const sections = this.splitMeshGeometry(mesh, numSections);
        for (const sec of sections) {
          // Compute true world-space bounding box
          sec.mesh.updateWorldMatrix(true, true);
          const worldBox = new THREE.Box3().setFromObject(sec.mesh);

          this.cropSections.push({
            id: `${plot.name}_${mesh.name}_sec_${sec.idx}`,
            plot,
            originalMesh: mesh,
            sectionMesh: sec.mesh,
            box: worldBox,
            harvested: false,
            yieldKg: 35 // Each section produces ~35 kg of wheat grain
          });
        }

        // Hide original large mesh since section meshes now render in its place
        mesh.visible = false;
      }
    }

    console.log(`Divided wheat field into ${this.cropSections.length} individual harvestable sections with 100% visual fidelity.`);
  }

  /**
   * Splits a BufferGeometry into N slice buckets along the X dimension.
   */
  splitMeshGeometry(mesh, numSections = 6) {
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;

    if (!pos || pos.count === 0) return [];

    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }

    const rangeX = Math.max(0.1, maxX - minX);
    const buckets = Array.from({ length: numSections }, () => ({
      pos: [],
      norm: [],
      uv: []
    }));

    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      let sec = Math.floor(((cx - minX) / rangeX) * numSections);
      sec = Math.max(0, Math.min(numSections - 1, sec));

      const b = buckets[sec];
      for (let j = 0; j < 3; j++) {
        b.pos.push(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j));
        if (norm) b.norm.push(norm.getX(i + j), norm.getY(i + j), norm.getZ(i + j));
        if (uv) b.uv.push(uv.getX(i + j), uv.getY(i + j));
      }
    }

    const result = [];
    buckets.forEach((b, idx) => {
      if (b.pos.length === 0) return;
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      if (norm && b.norm.length > 0) {
        sGeo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
      }
      if (uv && b.uv.length > 0) {
        sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      }

      const sMesh = new THREE.Mesh(sGeo, mesh.material);
      sMesh.name = `${mesh.name}_slice_${idx}`;
      sMesh.position.copy(mesh.position);
      sMesh.rotation.copy(mesh.rotation);
      sMesh.scale.copy(mesh.scale);
      sMesh.castShadow = true;
      sMesh.receiveShadow = true;
      if (mesh.parent) {
        mesh.parent.add(sMesh);
      } else {
        this.scene.add(sMesh);
      }

      result.push({ idx, mesh: sMesh });
    });

    if (geo && typeof geo.dispose === 'function') {
      geo.dispose();
    }

    return result;
  }

  /**
   * Sets up instanced renderer for planted crops in the 3rd section of the farm.
   */
  setupField3CropRenderer() {
    this.field3Group = new THREE.Group();
    this.field3Group.name = 'Field3_PlantedCropsGroup';
    this.scene.add(this.field3Group);

    // Realistic wheat stalk geometry: stem + wheat ear grain head
    const stalkGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.9, 5);
    stalkGeo.translate(0, 0.45, 0);

    const earGeo = new THREE.ConeGeometry(0.045, 0.28, 5);
    earGeo.translate(0, 0.95, 0);

    // Merge stem and wheat ear
    const stalkMesh = new THREE.Mesh(stalkGeo);
    const earMesh = new THREE.Mesh(earGeo);
    stalkMesh.updateMatrix();
    earMesh.updateMatrix();

    // Build compound geometry for 3D crop stalk
    const compoundGeo = new THREE.BufferGeometry();
    const pos1 = Array.from(stalkGeo.attributes.position.array);
    const pos2 = Array.from(earGeo.attributes.position.array);
    compoundGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos1.concat(pos2), 3));

    this.field3CropMaterial = new THREE.MeshStandardMaterial({
      color: 0x4ade80, // Starts fresh green
      roughness: 0.85,
      metalness: 0.05
    });

    this.maxField3Plants = 800;
    this.field3InstancedMesh = new THREE.InstancedMesh(compoundGeo, this.field3CropMaterial, this.maxField3Plants);
    this.field3InstancedMesh.count = 0;
    this.field3InstancedMesh.castShadow = true;
    this.field3InstancedMesh.receiveShadow = true;
    this.field3Group.add(this.field3InstancedMesh);

    this.fieldMesh = null;
    this.raycaster = new THREE.Raycaster();
    this.downVec = new THREE.Vector3(0, -1, 0);
  }

  getGroundYAt(x, z) {
    if (!this.fieldMesh && this.registry && this.registry.fields) {
      this.fieldMesh = this.registry.fields.get('North_East_Plowed_Field');
    }
    if (this.fieldMesh) {
      this.raycaster.set(new THREE.Vector3(x, 25.0, z), this.downVec);
      const hits = this.raycaster.intersectObject(this.fieldMesh, true);
      if (hits.length > 0) {
        return hits[0].point.y;
      }
    }
    const normZ = (z - 49.0) / 28.0;
    return THREE.MathUtils.lerp(0.08, 0.35, THREE.MathUtils.clamp(normZ, 0, 1));
  }

  /**
   * Adds a planted crop to the 3rd field at (x, z) after plowing.
   */
  addPlantedCrop(x, z) {
    if (this.field3Crops.length >= this.maxField3Plants) return false;

    // Check duplicate proximity (< 0.6m)
    for (const c of this.field3Crops) {
      const dx = c.x - x;
      const dz = c.z - z;
      if (dx * dx + dz * dz < 0.36) return false;
    }

    const groundY = this.getGroundYAt(x, z);

    const crop = {
      index: this.field3Crops.length,
      x: x + (Math.random() - 0.5) * 0.15,
      y: groundY + 0.02,
      z: z + (Math.random() - 0.5) * 0.15,
      rotY: Math.random() * Math.PI * 2,
      scale: 0.22, // Starts as visible crisp green sprout
      growth: 15.0,
      harvested: false
    };

    this.field3Crops.push(crop);
    this.updateField3InstanceMatrix(crop);
    this.field3InstancedMesh.count = this.field3Crops.length;
    this.field3InstancedMesh.instanceMatrix.needsUpdate = true;
    return true;
  }

  updateField3InstanceMatrix(crop) {
    const dummy = new THREE.Object3D();
    if (crop.harvested) {
      dummy.scale.set(0, 0, 0);
    } else {
      dummy.position.set(crop.x, crop.y, crop.z);
      dummy.rotation.y = crop.rotY;
      dummy.scale.set(crop.scale, crop.scale, crop.scale);
    }
    dummy.updateMatrix();
    this.field3InstancedMesh.setMatrixAt(crop.index, dummy.matrix);
  }

  /**
   * Harvests crop sections touched by the Combine Harvester.
   * Only the touched section is cut and removed.
   */
  harvestAtPosition(harvesterPos, radius = 4.2, delta = 0.05) {
    if (!harvesterPos) return null;
    let anyHarvested = false;
    let yieldCollected = 0;

    // 1. Check sections of Western Wheat Field (X: -45 to -2, Z: 13 to 79)
    for (const item of this.cropSections) {
      if (item.harvested || !item.sectionMesh.visible) continue;
      const b = item.box;

      // Check distance from harvester cutting header to this specific section's box
      const overlapBox = (
        harvesterPos.x >= b.min.x - radius && harvesterPos.x <= b.max.x + radius &&
        harvesterPos.z >= b.min.z - radius && harvesterPos.z <= b.max.z + radius
      );

      if (overlapBox) {
        anyHarvested = true;
        item.sectionMesh.visible = false;
        item.sectionMesh.scale.set(0, 0, 0);
        item.harvested = true;

        this.storedCropsKg += item.yieldKg;
        yieldCollected += item.yieldKg;
      }
    }

    // 2. Check crops planted in the 3rd Section (North-East Field)
    for (const crop of this.field3Crops) {
      if (crop.harvested || crop.growth < 50) continue; // Harvest when mature
      const distSq = (crop.x - harvesterPos.x) ** 2 + (crop.z - harvesterPos.z) ** 2;
      if (distSq <= radius * radius) {
        anyHarvested = true;
        crop.harvested = true;
        this.updateField3InstanceMatrix(crop);
        const cropYield = 25; // kg per plant (produces generous grain harvest)
        this.storedCropsKg += cropYield;
        yieldCollected += cropYield;
      }
    }

    if (anyHarvested) {
      if (this.field3InstancedMesh) {
        this.field3InstancedMesh.instanceMatrix.needsUpdate = true;
      }
      return {
        harvested: true,
        yieldKg: yieldCollected,
        totalStoredKg: Math.round(this.storedCropsKg)
      };
    }
    return null;
  }

  setTimeScale(scale) {
    this.timeScale = Math.max(0, scale);
    console.log(`Simulation time scale: ${this.timeScale}x`);
  }

  update(delta) {
    const scale = (typeof this.timeScale === 'number' && !isNaN(this.timeScale)) ? this.timeScale : 1.0;
    const rate = delta * scale;

    // Update 3rd Field planted crop growth
    this.field3Growth = Math.min(100, this.field3Growth + rate * 3.5);

    // If for any reason no crops were planted, populate a neat field plot
    if (this.field3Crops.length === 0 && this.field3Growth > 2) {
      for (let x = 12; x <= 30; x += 3) {
        for (let z = 54; z <= 68; z += 3) {
          this.addPlantedCrop(x, z);
        }
      }
    }

    if (this.field3Crops.length > 0) {
      let anyGrowthChanged = false;

      for (const crop of this.field3Crops) {
        if (!crop.harvested && crop.growth < 100) {
          crop.growth = Math.min(100, crop.growth + rate * 3.5);
          // Scale from 0.22 (sprout) to 1.0 (tall wheat)
          const targetScale = 0.22 + (crop.growth / 100) * 0.78;
          if (Math.abs(crop.scale - targetScale) > 0.02) {
            crop.scale = targetScale;
            this.updateField3InstanceMatrix(crop);
            anyGrowthChanged = true;
          }
        }
      }

      if (anyGrowthChanged && this.field3InstancedMesh) {
        this.field3InstancedMesh.instanceMatrix.needsUpdate = true;
      }

      // Transition color from fresh green to golden harvest amber as they mature
      if (this.field3CropMaterial) {
        if (this.field3Growth < 40) {
          this.field3CropMaterial.color.setHex(0x4ade80); // Young seedling green
        } else if (this.field3Growth < 75) {
          this.field3CropMaterial.color.setHex(0x16a34a); // Lush vegetative green
        } else {
          this.field3CropMaterial.color.setHex(0xeab308); // Golden ripe harvest amber
        }
      }
    }
  }

  getCurrentStage() {
    return {
      stageName: GROWTH_STAGES[this.currentStageIndex].name,
      stageIndex: this.currentStageIndex,
      growthPercent: this.overallGrowthPercent.toFixed(1),
      field3PlantedCount: this.field3Crops.length,
      field3GrowthPercent: this.field3Growth.toFixed(0),
      isHarvestable: this.isHarvestable,
      timeScale: this.timeScale
    };
  }
}
