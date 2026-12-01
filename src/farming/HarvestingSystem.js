/**
 * AgroVerse VR — Combine Harvester Simulation Engine
 * Controls the combine harvester machinery: header raising/lowering, rotating reel,
 * cutting auger, grain tank collection, and unloading auger discharge.
 */

import * as THREE from 'three';

export class HarvestingSystem {
  constructor(registry, audioManager) {
    this.name = 'Combine Harvester';
    this.registry = registry;
    this.audio = audioManager;

    this.root = registry.harvester.root;
    this.header = registry.harvester.header;
    this.reel = registry.harvester.reel;
    this.auger = registry.harvester.auger;
    this.unloadingAuger = registry.harvester.unloadingAuger;
    this.wheels = registry.harvester.wheels;

    // Harvester states
    this.isEngineRunning = false;
    this.isMechanismActive = false;
    this.isHeaderLowered = false;
    this.isUnloading = false;

    this.speed = 0.0; // km/h
    this.maxSpeed = 22.0;

    // Grain capacity (10,000 Liters tank)
    this.grainTankCapacityKg = 7500; // ~7.5 tons
    this.collectedGrainKg = 0;
    this.harvestedAreaM2 = 0;
    this.harvestEfficiency = 98.2; // %

    // Seat offset for elevated glass cabin mounting
    this.seatOffset = new THREE.Vector3(0.0, 4.0, -1.8);
  }

  toggleEngine() {
    this.isEngineRunning = !this.isEngineRunning;
    if (!this.isEngineRunning) {
      this.isMechanismActive = false;
      if (this.audio) this.audio.setHarvesterMechanism(false);
    }
    return this.isEngineRunning;
  }

  toggleMechanism() {
    if (!this.isEngineRunning) return false;
    this.isMechanismActive = !this.isMechanismActive;
    if (this.audio) {
      this.audio.setHarvesterMechanism(this.isMechanismActive, 1.0);
    }
    console.log(`Harvester threshing drum & reel: ${this.isMechanismActive ? 'ENGAGED' : 'DISENGAGED'}`);
    return this.isMechanismActive;
  }

  toggleHeaderHeight() {
    this.isHeaderLowered = !this.isHeaderLowered;
    // Visually lower header into cutting position
    if (this.header) {
      this.header.position.y = this.isHeaderLowered ? 0.35 : 0.85;
    }
    if (this.audio) this.audio.playUIClick();
    return this.isHeaderLowered;
  }

  toggleUnloadingAuger() {
    this.isUnloading = !this.isUnloading;
    // Swing unloading auger outwards (rotate ~70 degrees out to side)
    if (this.unloadingAuger) {
      this.unloadingAuger.rotation.y = this.isUnloading ? -Math.PI * 0.45 : 0.0;
    }
    if (this.audio) this.audio.playHitchSnap();
    return this.isUnloading;
  }

  update(delta, input = { throttle: 0, steer: 0 }) {
    if (!this.root) return;

    // Animate mechanical components when mechanism is engaged
    if (this.isMechanismActive) {
      // 1. Reel rotation
      if (this.reel) {
        this.reel.rotation.x += delta * 3.5;
      }
      // 2. Cutting Auger rotation
      if (this.auger) {
        this.auger.rotation.x += delta * 7.0;
      }
    }

    if (!this.isEngineRunning) return;

    // Steering
    const steer = -input.steer * 0.45;
    this.root.rotation.y += steer * (this.speed / 3.6) * delta * 0.5;

    // Throttle & movement
    const targetSpeed = input.throttle * (this.isMechanismActive ? 9.0 : this.maxSpeed);
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, delta * 2.0);

    const speedMs = this.speed / 3.6;
    if (Math.abs(speedMs) > 0.01) {
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.root.quaternion);
      this.root.position.addScaledVector(forward, speedMs * delta);

      // Rotate wheels
      const wheelRoll = (speedMs * delta) / 0.95;
      for (const w of Object.values(this.wheels)) {
        if (w) w.rotation.x += wheelRoll;
      }

      // Check crop cutting if mechanism is active and header lowered
      if (this.isMechanismActive && this.isHeaderLowered && this.collectedGrainKg < this.grainTankCapacityKg) {
        // Collect grain per second based on cutting width (5.5m header)
        const areaCutThisFrame = 5.5 * speedMs * delta;
        this.harvestedAreaM2 += areaCutThisFrame;
        // ~0.55 kg grain per m^2 (average wheat yield)
        this.collectedGrainKg = Math.min(this.grainTankCapacityKg, this.collectedGrainKg + areaCutThisFrame * 0.55);
      }
    }

    // Unload grain if auger is active and near trailer/trolley
    if (this.isUnloading && this.collectedGrainKg > 0) {
      this.collectedGrainKg = Math.max(0, this.collectedGrainKg - delta * 450); // 450 kg/s discharge rate
    }
  }

  getTelemetry() {
    const tankPercent = (this.collectedGrainKg / this.grainTankCapacityKg) * 100;
    return {
      speed: Math.abs(this.speed).toFixed(1),
      isEngineRunning: this.isEngineRunning,
      isMechanismActive: this.isMechanismActive,
      isHeaderLowered: this.isHeaderLowered,
      isUnloading: this.isUnloading,
      grainTankKg: Math.round(this.collectedGrainKg),
      tankPercent: Math.min(100, Math.round(tankPercent)),
      harvestedArea: Math.round(this.harvestedAreaM2),
      grainTons: (this.collectedGrainKg / 1000).toFixed(2)
    };
  }
}
