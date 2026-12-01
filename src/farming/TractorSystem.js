/**
 * AgroVerse VR — John Deere 8530 Tractor System & Cabin Vehicle Dynamics
 * Simulates realistic agricultural vehicle mechanics, 4-wheel rotation & steering pivots,
 * 3-point rear implement hitching, engine RPM acoustics, and interactive 3D dashboard.
 */

import * as THREE from 'three';

export class TractorSystem {
  constructor(registry, audioManager, physicsManager, scene = null) {
    this.name = 'John Deere 8530';
    this.registry = registry;
    this.audio = audioManager;
    this.physics = physicsManager;
    this.scene = scene;

    this.root = registry.tractor.root;
    this.wheels = registry.tractor.wheels;
    this.cabin = registry.tractor.cabin;

    // Operational vehicle states
    this.isEngineRunning = false;
    this.parkingBrake = true;
    this.gear = 'N'; // 'P', 'R', 'N', 'D'
    this.speed = 0.0; // km/h
    this.targetSpeed = 0.0;
    this.maxForwardSpeed = 35.0; // km/h road speed (field speed ~12 km/h)
    this.maxReverseSpeed = -10.0;
    this.steeringAngle = 0.0; // radians
    this.maxSteeringAngle = Math.PI * 0.22; // ~40 degrees
    this.rpm = 800; // idle RPM
    this.fuelLevel = 92.5; // percent

    // Implements attached to tractor rear hitch
    this.attachedImplement = null; // e.g. Cultivator or Trolley

    // Field work coverage metric
    this.fieldCoverage = 0.0; // percent

    // Cabin driver seat position in local space (positioned directly on the driver seat cushion looking forward over the steering wheel)
    this.seatOffset = new THREE.Vector3(0.0, 2.48, 0.55);

    this.obstacles = [];
    this.wheelRollAngle = 0.0;
    this.bumpCooldown = 0.0;

    this.setupVisuals();
  }

  setupVisuals() {
    if (!this.root) return;
    this.wheelRollAngle = 0.0;
    for (const wheelKey of Object.keys(this.wheels)) {
      const wheel = this.wheels[wheelKey];
      if (wheel) {
        wheel.rotation.order = 'YXZ';
        wheel.rotation.set(0, 0, 0);
      }
    }

    // Ensure cabin windows & windshield are transparent from inside out & outside in
    if (this.root) {
      this.root.traverse((child) => {
        const name = (child.name || '').toLowerCase();
        if (child.isMesh && (name.includes('emergency_mask') || name.includes('glass') || name.includes('window') || name.includes('windshield'))) {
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
        }
      });
    }

    console.log('Tractor System configured for model:', this.root.name);
  }

  addObstacle(obs) {
    this.obstacles.push(obs);
  }

  setObstacles(obsList) {
    this.obstacles = obsList || [];
  }

  resolveCollisions(position) {
    // Tractor footprint half-extents
    const halfWidth = 1.4;
    const halfLength = this.attachedImplement ? 4.2 : 2.5;

    // Farm world boundaries (X: [-44, 44], Z: [-57, 80])
    const minWX = -43.0 + halfWidth;
    const maxWX = 43.0 - halfWidth;
    const minWZ = -56.0 + halfLength;
    const maxWZ = 79.0 - halfLength;

    if (position.x < minWX) { position.x = minWX; this.onCollide(); }
    if (position.x > maxWX) { position.x = maxWX; this.onCollide(); }
    if (position.z < minWZ) { position.z = minWZ; this.onCollide(); }
    if (position.z > maxWZ) { position.z = maxWZ; this.onCollide(); }

    // Test against rigid obstacles (buildings, fences, pavilions)
    for (const obs of this.obstacles) {
      if (!obs) continue;
      let b = obs;
      if (obs.getBounds) {
        b = obs.getBounds();
      }
      if (!b) continue;

      const minX = b.minX - halfWidth;
      const maxX = b.maxX + halfWidth;
      const minZ = b.minZ - halfLength;
      const maxZ = b.maxZ + halfLength;

      if (position.x > minX && position.x < maxX && position.z > minZ && position.z < maxZ) {
        const dLeft = position.x - minX;
        const dRight = maxX - position.x;
        const dFront = position.z - minZ;
        const dBack = maxZ - position.z;

        const minOverlap = Math.min(dLeft, dRight, dFront, dBack);
        if (minOverlap === dLeft) position.x = minX;
        else if (minOverlap === dRight) position.x = maxX;
        else if (minOverlap === dFront) position.z = minZ;
        else position.z = maxZ;

        this.onCollide();
      }
    }
  }

  onCollide() {
    // Zero out penetrating momentum on solid impact
    this.speed = 0.0;
    this.targetSpeed = 0.0;
    if (this.bumpCooldown <= 0 && this.audio && this.audio.playVehicleBump) {
      this.audio.playVehicleBump();
      this.bumpCooldown = 0.4;
    }
  }

  toggleEngine() {
    this.isEngineRunning = !this.isEngineRunning;
    if (this.isEngineRunning) {
      this.rpm = 850;
      this.parkingBrake = false;
      this.gear = 'D';
      if (this.audio) this.audio.setTractorEngine(true, 0.0);
    } else {
      this.speed = 0.0;
      this.rpm = 0;
      this.gear = 'P';
      this.parkingBrake = true;
      if (this.audio) this.audio.setTractorEngine(false, 0.0);
    }
    return this.isEngineRunning;
  }

  setGear(gear) {
    if (['P', 'R', 'N', 'D'].includes(gear)) {
      this.gear = gear;
      if (this.audio) this.audio.playUIClick();
    }
  }

  attachImplement(implement) {
    if (!implement || !implement.root || !this.root) return false;
    this.attachedImplement = implement;
    implement.isAttached = true;
    implement.tractor = this;

    // Parent implement behind tractor
    this.root.add(implement.root);

    if (implement.isTrolley || (implement.name && implement.name.includes('Trolley'))) {
      // Connect grain trolley drawbar tongue directly to tractor hitch pin (+5.95m local Z, Y=0.0)
      implement.root.position.set(0.0, 0.0, 5.95);
      implement.root.rotation.set(0, 0, 0);
    } else {
      // Connect cultivator 3-point hitch (+5.85m local Z, Y=0.25)
      implement.root.position.set(0.0, 0.25, 5.85);
      implement.root.rotation.set(0, 0, 0);
    }

    if (this.audio) this.audio.playHitchSnap();
    console.log('Attached implement to tractor hitch:', implement.name);
    return true;
  }

  detachImplement() {
    if (!this.attachedImplement || !this.attachedImplement.root || !this.root) return false;
    const implement = this.attachedImplement;

    // Preserve world position and rotation before unparenting
    const worldPos = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    implement.root.getWorldPosition(worldPos);
    implement.root.getWorldQuaternion(worldQuat);

    // Unparent from tractor and re-attach to scene root
    this.root.remove(implement.root);
    if (this.scene) {
      this.scene.add(implement.root);
    } else if (this.root.parent) {
      this.root.parent.add(implement.root);
    }

    // Ground implement safely in parking state
    implement.root.position.copy(worldPos);
    implement.root.position.y = 0.05;
    implement.root.quaternion.copy(worldQuat);

    implement.isAttached = false;
    implement.tractor = null;
    this.attachedImplement = null;

    if (this.audio) this.audio.playHitchSnap();
    console.log('Detached implement from tractor 3-point hitch:', implement.name);
    return true;
  }

  toggleImplementHitch(candidateImplement) {
    if (this.attachedImplement) {
      return this.detachImplement();
    } else if (candidateImplement) {
      return this.attachImplement(candidateImplement);
    }
    return false;
  }

  update(delta, input = { throttle: 0, steer: 0, brake: false }) {
    if (!this.root) return;

    if (this.bumpCooldown > 0) {
      this.bumpCooldown -= delta;
    }

    if (!this.isEngineRunning) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 5.0);
      return;
    }

    const maxFwd = (this.attachedImplement && this.attachedImplement.isWorking) ? 14.0 : this.maxForwardSpeed;
    const maxRev = this.maxReverseSpeed; // -10.0
    const accelRate = 2.8;

    // 1. Smooth, responsive throttle & transmission dynamics
    if (input.throttle > 0.05) {
      // Player presses W / Forward
      if (this.speed < -0.3) {
        // Active braking to stop reversing first
        this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 9.0);
        this.targetSpeed = 0;
      } else {
        this.gear = 'D';
        this.targetSpeed = input.throttle * maxFwd;
        this.speed = THREE.MathUtils.lerp(this.speed, this.targetSpeed, delta * accelRate);
      }
    } else if (input.throttle < -0.05) {
      // Player presses S / Reverse
      if (this.speed > 0.3) {
        // Active braking to stop forward drive first
        this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 9.0);
        this.targetSpeed = 0;
      } else {
        this.gear = 'R';
        this.targetSpeed = input.throttle * Math.abs(maxRev); // negative value
        this.speed = THREE.MathUtils.lerp(this.speed, this.targetSpeed, delta * 2.2);
      }
    } else {
      // Throttle released: natural engine drag & compression braking decelerates smoothly to 0
      this.targetSpeed = 0;
      let decelRate = (input.brake || this.parkingBrake) ? 16.0 : 5.0;
      if (this.attachedImplement && this.attachedImplement.isWorking) {
        decelRate += 4.5;
      }

      if (Math.abs(this.speed) > 0.05) {
        const sign = Math.sign(this.speed);
        this.speed -= sign * decelRate * delta;
        if (sign > 0 && this.speed < 0) this.speed = 0;
        if (sign < 0 && this.speed > 0) this.speed = 0;
      } else {
        this.speed = 0;
      }
    }

    // 2. Wheel Steering & Visual Rolling Rotation (matching harvester tyre rotation)
    const targetSteer = input.steer * this.maxSteeringAngle;
    this.steeringAngle = THREE.MathUtils.lerp(this.steeringAngle, targetSteer, delta * 7.0);

    const speedMs = this.speed / 3.6;
    // Rolling along ground matching harvester wheel speed
    const wheelRoll = (speedMs * delta) / 0.95;
    this.wheelRollAngle = (this.wheelRollAngle || 0) + wheelRoll;

    // Fallback binding if wheels were not bound
    if (!this.wheels || !this.wheels.frontLeft) {
      this.wheels = this.wheels || {};
      this.root.traverse((c) => {
        if (c.name === 'LF_Wheel_LOD0') this.wheels.frontLeft = c;
        else if (c.name === 'RF_Wheel_LOD0') this.wheels.frontRight = c;
        else if (c.name === 'LB_Wheel_LOD0') this.wheels.rearLeft = c;
        else if (c.name === 'RB_Wheel_LOD0') this.wheels.rearRight = c;
      });
    }

    // Apply rotation order 'YXZ' to prevent Euler cross-axis distortion
    const frontWheels = [this.wheels.frontLeft, this.wheels.frontRight];
    for (const wheel of frontWheels) {
      if (wheel) {
        wheel.rotation.order = 'YXZ';
        wheel.rotation.y = -this.steeringAngle;
        wheel.rotation.x = this.wheelRollAngle;
        wheel.rotation.z = 0;
      }
    }

    const rearWheels = [this.wheels.rearLeft, this.wheels.rearRight];
    for (const wheel of rearWheels) {
      if (wheel) {
        wheel.rotation.order = 'YXZ';
        wheel.rotation.y = 0;
        wheel.rotation.x = this.wheelRollAngle;
        wheel.rotation.z = 0;
      }
    }

    // 3. Engine RPM audio modulation
    const speedRatio = Math.abs(this.speed) / this.maxForwardSpeed;
    this.rpm = 850 + speedRatio * 1350 + (Math.abs(input.throttle) > 0.05 ? 300 : 0);
    if (this.audio && this.audio.setTractorEngine) {
      this.audio.setTractorEngine(true, speedRatio);
    }

    // 4. Vehicle Translation & Collision Resolution
    if (Math.abs(speedMs) > 0.005) {
      // Rotate heading according to steering angle
      const turnRate = (-this.steeringAngle * speedMs) / 3.0; // ~3.0m wheelbase
      this.root.rotation.y += turnRate * delta;

      // Translate along forward vector (-Z in normalized tractor model)
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.root.quaternion);
      this.root.position.addScaledVector(forward, speedMs * delta);

      // Enforce rigid obstacle collision resolution
      this.resolveCollisions(this.root.position);

      // If plowing or working, pass update to attached implement
      if (this.attachedImplement && this.attachedImplement.updateWork) {
        const implementPos = new THREE.Vector3();
        this.attachedImplement.root.getWorldPosition(implementPos);
        this.attachedImplement.updateWork(implementPos, Math.abs(speedMs), delta);
      }
    }
  }

  getTelemetry() {
    return {
      speed: Math.abs(this.speed).toFixed(1),
      rpm: Math.round(this.rpm),
      gear: this.gear,
      fuel: this.fuelLevel.toFixed(1),
      isRunning: this.isEngineRunning,
      hasImplement: !!this.attachedImplement,
      coverage: Math.min(100, Math.round(this.fieldCoverage))
    };
  }
}

