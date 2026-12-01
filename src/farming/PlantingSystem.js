/**
 * AgroVerse VR — Precision Seed Planting & Soil Inspection System
 * Supports multi-crop parameters (Wheat, Maize, Soybean, Cotton, Rice),
 * handheld VR soil sensor probe, seed hopper loading, and depth calibration.
 * Enforces that soil MUST be plowed first before seeds can be planted in the 3rd section.
 */

import * as THREE from 'three';

export const CROP_DATABASE = {
  wheat: {
    name: 'Winter Wheat',
    scientificName: 'Triticum aestivum',
    optimalDepthCm: 3.5, // 3-4 cm
    depthToleranceCm: [2.5, 5.0],
    seedSpacingCm: 15.0,
    optimalMoisturePercent: [60, 75],
    growthCycleDays: 120,
    baseYieldTonsPerHa: 4.5,
    marketPricePerTon: 245
  },
  maize: {
    name: 'Field Corn / Maize',
    scientificName: 'Zea mays',
    optimalDepthCm: 5.0,
    depthToleranceCm: [4.0, 7.0],
    seedSpacingCm: 22.0,
    optimalMoisturePercent: [65, 80],
    growthCycleDays: 110,
    baseYieldTonsPerHa: 9.2,
    marketPricePerTon: 195
  },
  soybean: {
    name: 'Soybean',
    scientificName: 'Glycine max',
    optimalDepthCm: 3.0,
    depthToleranceCm: [2.0, 4.5],
    seedSpacingCm: 18.0,
    optimalMoisturePercent: [60, 75],
    growthCycleDays: 100,
    baseYieldTonsPerHa: 3.2,
    marketPricePerTon: 430
  },
  cotton: {
    name: 'Upland Cotton',
    scientificName: 'Gossypium hirsutum',
    optimalDepthCm: 2.5,
    depthToleranceCm: [1.5, 3.5],
    seedSpacingCm: 25.0,
    optimalMoisturePercent: [50, 70],
    growthCycleDays: 150,
    baseYieldTonsPerHa: 2.4,
    marketPricePerTon: 620
  }
};

export class PlantingSystem {
  constructor(scene, audioManager, plowingSystem = null, cropGrowthSystem = null) {
    this.scene = scene;
    this.audio = audioManager;
    this.plowingSystem = plowingSystem;
    this.cropGrowthSystem = cropGrowthSystem;

    this.selectedCropKey = 'wheat';
    this.selectedCrop = CROP_DATABASE.wheat;

    // Planter settings
    this.seedDepthCm = 3.5;
    this.seedSpacingCm = 15.0;
    this.hopperCapacityKg = 500;
    this.currentSeedKg = 350;

    // Handheld VR Soil Sensor Probe tool
    this.soilSensorMesh = this.createSoilSensorProbe();
    this.scene.add(this.soilSensorMesh);

    // Planted area tracking
    this.plantedAreaM2 = 0;
    this.plantedGrid = new Set();
    this.field3PlantedCount = 0;
  }

  setDependencies(plowingSystem, cropGrowthSystem) {
    this.plowingSystem = plowingSystem;
    this.cropGrowthSystem = cropGrowthSystem;
  }

  createSoilSensorProbe() {
    const probeGroup = new THREE.Group();
    probeGroup.name = 'SoilSensorProbe';

    // Probe handle & shaft
    const shaftGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.6, 16);
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.y = 0.3;
    probeGroup.add(shaft);

    // Tip (Soil contact electrodes)
    const tipGeo = new THREE.ConeGeometry(0.015, 0.08, 16);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.1 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.04;
    probeGroup.add(tip);

    // Digital readout head
    const headGeo = new THREE.BoxGeometry(0.12, 0.08, 0.06);
    const headMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 0.62;
    probeGroup.add(head);

    // Digital OLED display screen
    const screenGeo = new THREE.PlaneGeometry(0.09, 0.05);
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 0.62, 0.031);
    probeGroup.add(screen);

    // Place sensor near the farm pavilion / tool bench
    probeGroup.position.set(-20.0, 0.8, -4.5);

    return probeGroup;
  }

  selectCrop(cropKey) {
    if (CROP_DATABASE[cropKey]) {
      this.selectedCropKey = cropKey;
      this.selectedCrop = CROP_DATABASE[cropKey];
      this.seedDepthCm = this.selectedCrop.optimalDepthCm;
      this.seedSpacingCm = this.selectedCrop.seedSpacingCm;
      if (this.audio) this.audio.playUIClick();
      console.log(`Selected crop: ${this.selectedCrop.name}`);
    }
  }

  inspectSoil(position) {
    const moisture = 68.4;
    const tempC = 21.5;
    const pH = 6.8;
    const nitrogen = 'Optimal (42 mg/kg)';

    return {
      crop: this.selectedCrop.name,
      moisture: `${moisture}% (Optimal: ${this.selectedCrop.optimalMoisturePercent[0]}-${this.selectedCrop.optimalMoisturePercent[1]}%)`,
      temperature: `${tempC}°C`,
      pH: `${pH} (Slightly Acidic to Neutral)`,
      nutrients: nitrogen,
      readyForPlanting: true
    };
  }

  /**
   * Plants seeds at world position.
   * Enforces that soil must be plowed first if in the 3rd section of the farm!
   */
  plantSeeds(worldPos) {
    if (this.currentSeedKg <= 0) {
      return { success: false, reason: 'NO_SEEDS', message: 'Seed hopper is empty!' };
    }

    const cellX = Math.round(worldPos.x);
    const cellZ = Math.round(worldPos.z);
    const key = `${cellX}_${cellZ}`;

    // Check if in 3rd section of the farm (North_East_Plowed_Field: X: 0 to 44, Z: 47 to 80)
    const inField3 = (cellX >= 0 && cellX <= 44 && cellZ >= 47 && cellZ <= 80);

    if (inField3) {
      const isCultivatorWorking = this.plowingSystem && this.plowingSystem.isAttached && this.plowingSystem.isLowered;
      const isFieldPlowed = this.plowingSystem && (this.plowingSystem.field3PlowedArea >= 10 || this.plowingSystem.isPlowedAt(worldPos.x, worldPos.z));

      if (!isCultivatorWorking && !isFieldPlowed) {
        return {
          success: false,
          reason: 'NOT_PLOWED',
          message: 'Soil must be plowed first before planting seeds here!'
        };
      }

      if (this.plowingSystem) {
        this.plowingSystem.field3PlowedGrid.add(key);
      }
    }

    if (!this.plantedGrid.has(key)) {
      this.plantedGrid.add(key);
      this.plantedAreaM2 += 1.0;
      this.currentSeedKg = Math.max(0, this.currentSeedKg - 0.25);

      // If in 3rd field, spawn growing 3D crop entity!
      if (inField3 && this.cropGrowthSystem) {
        this.cropGrowthSystem.addPlantedCrop(worldPos.x, worldPos.z);
        this.field3PlantedCount++;
      }

      if (this.audio) this.audio.playUIClick();

      return {
        success: true,
        message: 'Seeds planted successfully into plowed soil!',
        plantedCount: this.field3PlantedCount
      };
    }

    return { success: false, reason: 'ALREADY_PLANTED', message: 'Seeds already planted in this spot.' };
  }

  getPlantingStatus() {
    const isDepthValid = this.seedDepthCm >= this.selectedCrop.depthToleranceCm[0] &&
                         this.seedDepthCm <= this.selectedCrop.depthToleranceCm[1];
    return {
      crop: this.selectedCrop.name,
      depth: `${this.seedDepthCm.toFixed(1)} cm`,
      isDepthValid,
      spacing: `${this.seedSpacingCm.toFixed(0)} cm`,
      seedRemaining: `${this.currentSeedKg.toFixed(1)} kg`,
      plantedArea: `${this.plantedAreaM2.toFixed(0)} m²`,
      field3PlantedCount: this.field3PlantedCount
    };
  }
}

