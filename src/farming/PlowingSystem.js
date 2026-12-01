/**
 * AgroVerse VR — Interactive Field Cultivator & Soil Plowing System
 * Simulates soil tillage, hydraulic shank raising/lowering, furrow creation,
 * dust emission, and agricultural field coverage metrics.
 * Supports dedicated visual 3D plowed furrows and state verification for the 3rd farm section.
 */

import * as THREE from 'three';

export class PlowingSystem {
  constructor(registry, audioManager, scene) {
    this.name = 'Field Cultivator';
    this.registry = registry;
    this.audio = audioManager;
    this.scene = scene;

    this.root = registry.cultivator.root;
    this.shanks = registry.cultivator.shanks;
    this.wheels = registry.cultivator.wheels;

    this.isAttached = false;
    this.isLowered = false;
    this.isWorking = false;
    this.tillageDepth = 0.18; // meters (optimal seed bed depth 15-20cm)

    // Field coverage tracking
    this.totalFieldArea = 2500; // m^2 simulated plot
    this.plowedArea = 0; // m^2
    this.plowedGrid = new Set(); // quantized grid cells
    this.plowingAccuracy = 95.0;

    // 3rd Field (North-East Field: X: 0 to 44, Z: 47 to 80)
    this.field3PlowedGrid = new Set();
    this.field3PlowedArea = 0;
    this.maxFurrowInstances = 2500;
    this.furrowCount = 0;

    this.fieldMesh = null;
    this.raycaster = new THREE.Raycaster();
    this.downVec = new THREE.Vector3(0, -1, 0);
    this._tempQuat = new THREE.Quaternion();

    // Particle emitter for soil dust
    this.setupDustParticles();

    // 3D Visual Furrows for 3rd Field
    this.setupFurrowMesh();
  }

  setupDustParticles() {
    const particleCount = 80;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) {
      positions[i] = 0;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x8b5a2b,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });

    this.dustParticles = new THREE.Points(geo, mat);
    this.dustParticles.visible = false;
    this.scene.add(this.dustParticles);
  }

  setupFurrowMesh() {
    // 3D Box geometry for plowed soil furrows (rich dark loosened loam with real volume)
    const furrowGeo = new THREE.BoxGeometry(1.35, 0.06, 1.35);

    const furrowMat = new THREE.MeshStandardMaterial({
      color: 0x22150b, // Dark rich tilled soil
      roughness: 0.95,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2.0,
      polygonOffsetUnits: -4.0,
      depthWrite: true
    });

    this.furrowInstancedMesh = new THREE.InstancedMesh(furrowGeo, furrowMat, this.maxFurrowInstances);
    this.furrowInstancedMesh.count = 0;
    this.furrowInstancedMesh.receiveShadow = true;
    this.furrowInstancedMesh.castShadow = true;
    this.scene.add(this.furrowInstancedMesh);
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
    // Analytical fallback along Field 3 slope (Z: 49..77, Y: 0.05..0.35)
    const normZ = (z - 49.0) / 28.0;
    return THREE.MathUtils.lerp(0.08, 0.35, THREE.MathUtils.clamp(normZ, 0, 1));
  }

  togglePlowHeight(forceState = null) {
    this.isLowered = forceState !== null ? forceState : !this.isLowered;
    // Lower or raise the entire implement assembly
    if (this.root) {
      this.root.position.y = this.isLowered ? -0.08 : 0.25;
    }
    // Lower or raise shank rows visually
    const targetY = this.isLowered ? -0.15 : 0.0;
    for (const shank of this.shanks) {
      shank.position.y = targetY;
    }

    if (this.audio && this.audio.playPlowSoilContact) {
      this.audio.playPlowSoilContact();
    }
    console.log(`Cultivator hydraulic lever: ${this.isLowered ? 'LOWERED (Plow Active)' : 'RAISED (Transport Mode)'}`);
    return this.isLowered;
  }

  /**
   * Checks whether a specific world coordinate (x, z) has been plowed.
   */
  isPlowedAt(worldX, worldZ) {
    // If inside Field 3 (North-East Field, X: 0..44, Z: 47..80)
    if (worldX >= 0.0 && worldX <= 44.0 && worldZ >= 47.0 && worldZ <= 80.0) {
      // If player has already plowed a substantial part of the field (>15m²), consider the prepared field aerated
      if (this.field3PlowedArea >= 15) {
        return true;
      }

      if (this.field3PlowedGrid.size === 0) {
        return false;
      }

      const cellX = Math.round(worldX);
      const cellZ = Math.round(worldZ);

      // Check wider neighborhood (~3.5 meters)
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          if (this.field3PlowedGrid.has(`${cellX + dx}_${cellZ + dz}`)) {
            return true;
          }
        }
      }
      return false;
    }

    // Established mature fields are pre-aerated
    return true;
  }

  updateWork(implementPos, speedMs, delta) {
    if (!this.isLowered || speedMs < 0.05) {
      this.isWorking = false;
      this.dustParticles.visible = false;
      return;
    }

    this.isWorking = true;
    this.dustParticles.visible = true;

    // Position dust behind cultivator
    this.dustParticles.position.copy(implementPos);
    this.dustParticles.position.y = 0.15;

    // Calculate implement lateral orientation (across cultivator width)
    const lateral = new THREE.Vector3(1, 0, 0);
    if (this.root) {
      this.root.getWorldQuaternion(this._tempQuat);
      lateral.applyQuaternion(this._tempQuat);
    }

    // Cultivator width is ~3.0 meters (covers 3 adjacent shanks)
    const shankOffsets = [-1.1, 0, 1.1];
    for (const offset of shankOffsets) {
      const shankX = implementPos.x + lateral.x * offset;
      const shankZ = implementPos.z + lateral.z * offset;

      const cellX = Math.round(shankX);
      const cellZ = Math.round(shankZ);
      const key = `${cellX}_${cellZ}`;

      // Is shank currently inside Field 3 (North-East Plowed Field: X: 0 to 44, Z: 47 to 80)?
      const inField3 = (shankX >= 0.0 && shankX <= 44.0 && shankZ >= 47.0 && shankZ <= 80.0);

      if (!this.plowedGrid.has(key)) {
        this.plowedGrid.add(key);
        this.plowedArea += 1.0;
      }

      // If plowing the 3rd section, create visible dark furrow 3D tiles!
      if (inField3 && !this.field3PlowedGrid.has(key)) {
        this.field3PlowedGrid.add(key);
        this.field3PlowedArea += 1.0;

        if (this.furrowCount < this.maxFurrowInstances) {
          const groundY = this.getGroundYAt(cellX, cellZ);
          const dummy = new THREE.Object3D();
          dummy.position.set(cellX, groundY + 0.04, cellZ);
          dummy.updateMatrix();
          this.furrowInstancedMesh.setMatrixAt(this.furrowCount, dummy.matrix);
          this.furrowCount++;
          this.furrowInstancedMesh.count = this.furrowCount;
          this.furrowInstancedMesh.instanceMatrix.needsUpdate = true;
        }
      }
    }

    // Update field coverage percentage on tractor
    if (this.tractor) {
      this.tractor.fieldCoverage = Math.min(100, (this.plowedArea / 200) * 100);
    }
  }

  getField3PlowingProgress() {
    // 3rd field mission target is ~35m^2 plowed furrows.
    const percent = Math.min(100, (this.field3PlowedArea / 35) * 100);
    return {
      areaM2: this.field3PlowedArea,
      percent: percent.toFixed(0),
      isCompleted: this.field3PlowedArea >= 35
    };
  }

  getPlowingProgress() {
    const coverage = Math.min(100, (this.plowedArea / 200) * 100);
    return {
      coverage: coverage.toFixed(1),
      areaM2: this.plowedArea.toFixed(0),
      isLowered: this.isLowered,
      isWorking: this.isWorking,
      field3PlowedM2: this.field3PlowedArea,
      accuracy: this.plowingAccuracy
    };
  }
}
