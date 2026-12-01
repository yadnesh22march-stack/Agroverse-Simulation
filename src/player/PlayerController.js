/**
 * AgroVerse VR — Unified First-Person Player Controller
 * Handles seamless parity between PC (Keyboard & Mouse) and Meta Quest 3S (IWSDK 6DoF).
 * Supports walking, sprinting, snap-turning, raycast interactions, and vehicle cabin mounting.
 */

import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

export class PlayerController {
  constructor(camera, domElement, scene, iwsdk, physics) {
    this.camera = camera;
    this.domElement = domElement;
    this.scene = scene;
    this.iwsdk = iwsdk;
    this.physics = physics;

    // Movement attributes
    this.walkSpeed = 4.0;    // m/s
    this.sprintSpeed = 7.5;  // m/s
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.canJump = true;

    // Vehicle driving state
    this.mountedVehicle = null; // null or reference to active vehicle system
    this.seatMountPoint = new THREE.Vector3();

    // PC Keyboard & Mouse controls
    this.pcControls = new PointerLockControls(this.camera, this.domElement);
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      interact: false,
      useMachinery: false
    };

    // VR Snap turn cooldown
    this.lastSnapTurn = 0;
    this.snapAngle = Math.PI / 4; // 45 degrees

    // Collision & rigid obstacle system
    this.playerRadius = 0.35;
    // Camera shake effect
    this.cameraShakeIntensity = 0.0;
    this.cameraShakeDecay = 0.0;

    this.bindPCControls();
  }

  addCameraShake(intensity = 0.08, duration = 0.6) {
    this.cameraShakeIntensity = intensity;
    this.cameraShakeDecay = intensity / Math.max(0.05, duration);
  }

  addRigidObstacle(obs) {
    this.rigidObstacles.push(obs);
  }

  resolveCollisions(position) {
    // All rigid obstacle collision resolution removed per user request so player is never stuck anywhere
    const r = this.playerRadius;

    // Soft world perimeter boundaries (matching farm map bounds)
    const minWorldX = -45.0 + r;
    const maxWorldX = 45.0 - r;
    const minWorldZ = -58.0 + r;
    const maxWorldZ = 81.0 - r;

    position.x = Math.max(minWorldX, Math.min(maxWorldX, position.x));
    position.z = Math.max(minWorldZ, Math.min(maxWorldZ, position.z));
  }

  bindPCControls() {
    // Click on canvas to lock pointer when not in VR and no modal dialog is open
    this.domElement.addEventListener('click', () => {
      const quizModal = document.getElementById('quiz-modal');
      if (quizModal && quizModal.style.display !== 'none') return;
      const dashModal = document.getElementById('dashboard-modal');
      if (dashModal && dashModal.style.display !== 'none') return;

      if (!this.iwsdk.isInVR) {
        if (!this.pcControls.isLocked) {
          this.pcControls.lock();
        } else {
          if (this.onInteractPressed) this.onInteractPressed();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      // If quiz modal or dashboard is open, do not capture player movement or vehicle keys
      const quizModal = document.getElementById('quiz-modal');
      if (quizModal && quizModal.style.display !== 'none') {
        this.keys.forward = false;
        this.keys.backward = false;
        this.keys.left = false;
        this.keys.right = false;
        return;
      }
      const dashModal = document.getElementById('dashboard-modal');
      if (dashModal && dashModal.style.display !== 'none') {
        this.keys.forward = false;
        this.keys.backward = false;
        this.keys.left = false;
        this.keys.right = false;
        return;
      }

      switch (e.code) {
        case 'KeyW': this.keys.forward = true; break;
        case 'KeyS': this.keys.backward = true; break;
        case 'KeyA': this.keys.left = true; break;
        case 'KeyD': this.keys.right = true; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.keys.sprint = true; break;
        case 'KeyE':
          if (this.onInteractPressed) this.onInteractPressed();
          break;
        case 'KeyF':
          if (this.onMachineryToggle) this.onMachineryToggle();
          break;
        case 'KeyH':
          if (this.onHitchToggle) this.onHitchToggle();
          break;
        case 'KeyC':
        case 'KeyV':
          if (this.mountedVehicle) this.toggleCameraViewMode();
          break;
        case 'KeyG':
          if (this.onPlowToggle) this.onPlowToggle();
          break;
        case 'KeyT':
          if (this.onNDVIToggle) this.onNDVIToggle();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW': this.keys.forward = false; break;
        case 'KeyS': this.keys.backward = false; break;
        case 'KeyA': this.keys.left = false; break;
        case 'KeyD': this.keys.right = false; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.keys.sprint = false; break;
      }
    });

    // Mouse orbit control when mounted in vehicle
    document.addEventListener('mousemove', (e) => {
      if (this.mountedVehicle && !this.iwsdk.isInVR && this.pcControls.isLocked) {
        this.vehicleCameraOrbitYaw = (this.vehicleCameraOrbitYaw || 0) - e.movementX * 0.003;
        if (this.vehicleCameraOrbitYaw > Math.PI) this.vehicleCameraOrbitYaw -= Math.PI * 2;
        if (this.vehicleCameraOrbitYaw < -Math.PI) this.vehicleCameraOrbitYaw += Math.PI * 2;
      }
    });
  }

  getWorldPosition(target = new THREE.Vector3()) {
    if (this.mountedVehicle && this.mountedVehicle.root) {
      return this.mountedVehicle.root.getWorldPosition(target);
    }
    if (this.iwsdk && this.iwsdk.isInVR) {
      return this.camera.getWorldPosition(target);
    }
    return target.copy(this.camera.position);
  }

  mountVehicle(vehicle, seatOffset = new THREE.Vector3(0.0, 2.48, 0.55)) {
    this.mountedVehicle = vehicle;
    this.seatOffset = seatOffset;
    // In VR, default to FIRST_PERSON so player is seated inside the cabin looking out through windshield
    this.cameraViewMode = this.iwsdk.isInVR ? 'FIRST_PERSON' : 'THIRD_PERSON_GTA';
    this.vehicleCameraOrbitYaw = 0;
    this.currentCamPos = null;
    this.keys.forward = false;
    this.keys.backward = false;
    this.keys.left = false;
    this.keys.right = false;
    console.log('Player mounted vehicle cabin:', vehicle.name, 'View mode:', this.cameraViewMode);

    if (this.iwsdk.isInVR) {
      // In VR, anchor dolly to vehicle cabin
      vehicle.root.add(this.iwsdk.dolly);
      this.updateVRVehicleDollyPosition();
    } else {
      // In PC mode, ensure camera is in world scene for smooth third-person chase follow
      if (this.camera.parent !== this.scene) {
        this.scene.add(this.camera);
      }
      this.updateVehicleCamera(0.1);
    }

    if (typeof window !== 'undefined' && window.game) {
      if (window.game.vrHUD) window.game.vrHUD.root.visible = false;
    }
  }

  updateVRVehicleDollyPosition() {
    if (!this.iwsdk.isInVR || !this.mountedVehicle) return;
    const vehicle = this.mountedVehicle;
    const isHarvester = vehicle.name.toLowerCase().includes('harvester');

    if (this.cameraViewMode === 'FIRST_PERSON') {
      // Account for physical user floor height in VR (~1.2m seated/standing)
      const seat = this.seatOffset || new THREE.Vector3(0.0, 2.48, 0.55);
      const floorAdjustedY = Math.max(0.6, seat.y - 1.25);
      this.iwsdk.dolly.position.set(seat.x, floorAdjustedY, seat.z);
      this.iwsdk.dolly.rotation.set(0, 0, 0);
    } else {
      // 3rd-person chase camera in VR
      const isHigh = this.cameraViewMode === 'THIRD_PERSON_HIGH';
      this.iwsdk.dolly.position.set(
        0,
        isHarvester ? (isHigh ? 5.8 : 4.0) : (isHigh ? 4.8 : 3.4),
        isHarvester ? (isHigh ? 11.0 : 8.0) : (isHigh ? 9.0 : 6.2)
      );
      this.iwsdk.dolly.rotation.set(-0.2, 0, 0);
    }
  }

  unmountVehicle() {
    if (!this.mountedVehicle) return;
    const vehicle = this.mountedVehicle;
    this.mountedVehicle = null;
    this.currentCamPos = null;

    // Place player beside vehicle cabin door in world coordinates
    const exitOffset = new THREE.Vector3(2.4, 0, 0.2).applyQuaternion(vehicle.root.quaternion);
    const exitPos = new THREE.Vector3();
    vehicle.root.getWorldPosition(exitPos);
    exitPos.add(exitOffset);

    if (this.iwsdk.isInVR) {
      this.scene.add(this.iwsdk.dolly);
      this.iwsdk.dolly.position.set(exitPos.x, 0, exitPos.z);
      this.iwsdk.dolly.rotation.set(0, vehicle.root.rotation.y, 0);
      this.resolveCollisions(this.iwsdk.dolly.position);
    } else {
      if (this.camera.parent !== this.scene) {
        this.scene.add(this.camera);
      }
      this.camera.position.set(exitPos.x, 1.6, exitPos.z);
      this.camera.rotation.set(0, vehicle.root.rotation.y, 0);
      this.resolveCollisions(this.camera.position);
    }
    if (typeof window !== 'undefined' && window.game) {
      if (window.game.vrHUD && (window.game.iwsdk?.isInVR || window.game.isVRPreview)) {
        window.game.vrHUD.root.visible = true;
      }
    }
    console.log('Player unmounted vehicle, stepped out to:', exitPos);
  }

  toggleCameraViewMode() {
    const modes = ['FIRST_PERSON', 'THIRD_PERSON_GTA', 'THIRD_PERSON_HIGH'];
    const idx = modes.indexOf(this.cameraViewMode || 'FIRST_PERSON');
    this.cameraViewMode = modes[(idx + 1) % modes.length];
    this.vehicleCameraOrbitYaw = 0;
    console.log('Switched vehicle camera POV mode to:', this.cameraViewMode);

    if (this.iwsdk.isInVR && this.mountedVehicle) {
      this.updateVRVehicleDollyPosition();
    }

    return this.cameraViewMode;
  }

  updateVehicleCamera(delta) {
    if (!this.mountedVehicle || !this.mountedVehicle.root) return;
    const vehicle = this.mountedVehicle;

    if (this.iwsdk.isInVR) return;

    // Compute vehicle world transform
    const vehiclePos = new THREE.Vector3();
    vehicle.root.getWorldPosition(vehiclePos);
    const vehicleQuat = vehicle.root.quaternion;

    const isHarvester = vehicle.name.toLowerCase().includes('harvester');

    if (this.cameraViewMode === 'FIRST_PERSON') {
      // First person view positioned inside cabin at driver seat looking forward through windshield
      const fwdOffset = isHarvester
        ? new THREE.Vector3(0.0, 4.0, -1.8)
        : (this.seatOffset ? this.seatOffset.clone() : new THREE.Vector3(0.0, 2.48, 0.55));
      const eyePos = vehiclePos.clone().add(fwdOffset.applyQuaternion(vehicleQuat));
      this.camera.position.copy(eyePos);

      // Support looking around with mouse orbit yaw
      const orbitYaw = this.vehicleCameraOrbitYaw || 0;
      const forward = new THREE.Vector3(Math.sin(-orbitYaw), -0.04, -Math.cos(-orbitYaw)).normalize().applyQuaternion(vehicleQuat);
      const lookTarget = eyePos.clone().add(forward.multiplyScalar(25));
      this.camera.lookAt(lookTarget);
    } else {
      // 3rd-Person GTA Chase Camera: POV from behind and bit above looking down at tractor & implement
      const isHigh = this.cameraViewMode === 'THIRD_PERSON_HIGH';
      const rearDist = isHarvester ? (isHigh ? 13.5 : 9.5) : (isHigh ? 11.5 : 8.0);
      const elev = isHarvester ? (isHigh ? 6.8 : 4.5) : (isHigh ? 5.8 : 3.6);

      // Local +Z is behind tractor, local -Z is forward
      const orbitYaw = this.vehicleCameraOrbitYaw || 0;
      const offsetLocal = new THREE.Vector3(
        Math.sin(orbitYaw) * rearDist,
        elev,
        Math.cos(orbitYaw) * rearDist
      );
      const targetCamPos = vehiclePos.clone().add(offsetLocal.applyQuaternion(vehicleQuat));

      if (!this.currentCamPos) {
        this.currentCamPos = targetCamPos.clone();
      } else {
        // Smooth lerp trailing chase effect
        const lerpSpeed = Math.min(1.0, delta * 9.0);
        this.currentCamPos.lerp(targetCamPos, lerpSpeed);
      }
      this.camera.position.copy(this.currentCamPos);

      // LookAt target: looking down & forward at tractor hood/center
      const targetLookOffset = isHarvester
        ? new THREE.Vector3(0.0, 2.2, -1.6)
        : new THREE.Vector3(0.0, 1.7, -1.1);
      const lookTarget = vehiclePos.clone().add(targetLookOffset.applyQuaternion(vehicleQuat));
      this.camera.lookAt(lookTarget);

      // When driving forward or backward, gently auto-realign orbit yaw behind vehicle
      if (Math.abs(vehicle.speed || 0) > 0.4) {
        this.vehicleCameraOrbitYaw = THREE.MathUtils.lerp(this.vehicleCameraOrbitYaw || 0, 0, delta * 2.2);
      }
    }
  }

  update(delta) {
    if (this.cameraShakeIntensity > 0) {
      const sx = (Math.random() - 0.5) * this.cameraShakeIntensity;
      const sy = (Math.random() - 0.5) * this.cameraShakeIntensity;
      if (this.iwsdk.isInVR) {
        this.iwsdk.dolly.position.x += sx;
        this.iwsdk.dolly.position.y += sy;
      } else {
        this.camera.position.x += sx;
        this.camera.position.y += sy;
      }
      this.cameraShakeIntensity = Math.max(0, this.cameraShakeIntensity - this.cameraShakeDecay * delta);
    }

    // ALWAYS poll VR controller inputs every frame regardless of mounted state
    if (this.iwsdk.isInVR) {
      this.iwsdk.updateThumbsticks();
    }

    if (this.mountedVehicle) {
      // Update GTA third-person chase camera or first-person cabin view
      this.updateVehicleCamera(delta);
      return;
    }

    if (this.iwsdk.isInVR) {
      this.updateVRLocomotion(delta);
    } else {
      this.updatePCLocomotion(delta);
    }
  }

  updatePCLocomotion(delta) {
    if (this.mountedVehicle) return;

    const speed = this.keys.sprint ? this.sprintSpeed : this.walkSpeed;
    this.direction.z = Number(this.keys.forward) - Number(this.keys.backward);
    this.direction.x = Number(this.keys.right) - Number(this.keys.left);
    this.direction.normalize();

    if (this.keys.forward || this.keys.backward) {
      this.pcControls.moveForward(this.direction.z * speed * delta);
    }
    if (this.keys.left || this.keys.right) {
      this.pcControls.moveRight(this.direction.x * speed * delta);
    }

    // Apply rigid obstacle collision resolution
    this.resolveCollisions(this.camera.position);

    // Keep player at eye height (1.6m) on flat ground
    if (this.camera.position.y !== 1.6) {
      this.camera.position.y = 1.6;
    }
  }

  updateVRLocomotion(delta) {
    this.iwsdk.updateThumbsticks();

    // 1. Left thumbstick: Smooth locomotion
    const leftStick = this.iwsdk.inputStates.left.thumbstick;
    if (Math.abs(leftStick.x) > 0.1 || Math.abs(leftStick.y) > 0.1) {
      const isSprinting = Boolean(this.iwsdk.inputStates.left.thumbstickPress);
      const speed = (isSprinting ? this.sprintSpeed : this.walkSpeed) * delta;
      
      // Calculate head forward direction on XZ plane
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      // Apply movement to dolly
      this.iwsdk.dolly.position.addScaledVector(forward, -leftStick.y * speed);
      this.iwsdk.dolly.position.addScaledVector(right, leftStick.x * speed);

      // Apply rigid obstacle collision resolution to VR dolly
      this.resolveCollisions(this.iwsdk.dolly.position);
    }

    // 2. Right thumbstick: Snap turning (45 degrees)
    const rightStick = this.iwsdk.inputStates.right.thumbstick;
    const now = performance.now();
    if (Math.abs(rightStick.x) > 0.7 && now - this.lastSnapTurn > 350) {
      const turnDir = rightStick.x > 0 ? -1 : 1;
      this.iwsdk.dolly.rotation.y += turnDir * this.snapAngle;
      this.lastSnapTurn = now;
      this.iwsdk.triggerHaptic(this.iwsdk.controllers[0], 0.3, 15);
    }
  }
}
