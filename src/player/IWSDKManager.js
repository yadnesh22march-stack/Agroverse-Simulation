/**
 * AgroVerse VR — Meta Immersive Web SDK (IWSDK) & WebXR Controller Rig
 * Manages 6DoF Meta Quest 3S controllers, hand tracking, spatial haptics,
 * dynamic laser pointer raycasting, full gamepad button polling (A/B/X/Y, Stick Clicks, Grips, Triggers),
 * and WebXR session lifecycles.
 */

import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';

export class IWSDKManager {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    // XR Camera Dolly (World-space player origin for VR movement and vehicle mounting)
    this.dolly = new THREE.Group();
    this.dolly.position.set(0, 0, 5);
    this.scene.add(this.dolly);
    this.dolly.add(this.camera);

    this.isInVR = false;
    this.controllers = [];
    this.controllerGrips = [];
    this.raycaster = new THREE.Raycaster();
    this.tempMatrix = new THREE.Matrix4();

    // Comprehensive 6DoF Controller Input States
    this.inputStates = {
      left: {
        thumbstick: { x: 0, y: 0 },
        thumbstickPress: false,
        thumbstickPressJustPressed: false,
        grip: false,
        gripJustPressed: false,
        gripValue: 0,
        trigger: false,
        triggerJustPressed: false,
        triggerValue: 0,
        primary: false, // X button on Quest
        primaryJustPressed: false,
        secondary: false, // Y button on Quest
        secondaryJustPressed: false
      },
      right: {
        thumbstick: { x: 0, y: 0 },
        thumbstickPress: false,
        thumbstickPressJustPressed: false,
        grip: false,
        gripJustPressed: false,
        gripValue: 0,
        trigger: false,
        triggerJustPressed: false,
        triggerValue: 0,
        primary: false, // A button on Quest
        primaryJustPressed: false,
        secondary: false, // B button on Quest
        secondaryJustPressed: false
      }
    };

    // Controller model factory
    this.controllerModelFactory = new XRControllerModelFactory();

    // Visual elements for pointers
    this.lasers = [];
    this.reticles = [];

    this.setupControllers();
    this.setupSessionListeners();
  }

  setupControllers() {
    for (let i = 0; i < 2; i++) {
      // 1. Controller Ray / Pointer
      const controller = this.renderer.xr.getController(i);
      controller.userData.index = i;
      controller.userData.hand = i === 0 ? 'right' : 'left'; // default, updated on 'connected'
      controller.userData.isXRController = true;

      // Dynamic Laser Pointer Line (Visual beam with glow)
      const laserGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -2.5)
      ]);
      const laserMat = new THREE.LineBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.75,
        linewidth: 2
      });
      const laser = new THREE.Line(laserGeo, laserMat);
      laser.name = 'laser';
      controller.add(laser);
      this.lasers.push(laser);

      // Hit reticle dot at beam end with glowing core
      const dotGroup = new THREE.Group();
      dotGroup.name = 'reticle';

      const dotCoreGeo = new THREE.SphereGeometry(0.015, 16, 16);
      const dotCoreMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      const dotCore = new THREE.Mesh(dotCoreGeo, dotCoreMat);
      dotGroup.add(dotCore);

      const dotRingGeo = new THREE.RingGeometry(0.02, 0.035, 24);
      const dotRingMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7
      });
      const dotRing = new THREE.Mesh(dotRingGeo, dotRingMat);
      dotGroup.add(dotRing);

      dotGroup.position.set(0, 0, -2.5);
      controller.add(dotGroup);
      this.reticles.push(dotGroup);

      this.dolly.add(controller);
      this.controllers.push(controller);

      // 2. Controller Grip (3D Controller Visual Model)
      const grip = this.renderer.xr.getControllerGrip(i);
      grip.userData.index = i;
      grip.userData.hand = i === 0 ? 'right' : 'left';

      // Load official glTF model
      const model = this.controllerModelFactory.createControllerModel(grip);
      grip.add(model);

      // Add high-tech fallback stylized Quest Touch controller mesh
      const fallbackMesh = this.createFallbackControllerMesh(i === 0 ? 'right' : 'left');
      grip.add(fallbackMesh);

      this.dolly.add(grip);
      this.controllerGrips.push(grip);

      // WebXR Controller Connection Listener
      controller.addEventListener('connected', (event) => {
        const hand = event.data.handedness || (i === 0 ? 'right' : 'left');
        controller.userData.hand = hand;
        controller.userData.inputSource = event.data;
        grip.userData.hand = hand;
        console.log(`XR Controller ${i} connected as: ${hand} hand`);
      });

      controller.addEventListener('disconnected', () => {
        controller.userData.inputSource = null;
        console.log(`XR Controller ${i} disconnected`);
      });

      // Three.js standard select (trigger) and squeeze (grip) listeners
      controller.addEventListener('selectstart', (e) => this.onSelectStart(e));
      controller.addEventListener('selectend', (e) => this.onSelectEnd(e));
      controller.addEventListener('squeezestart', (e) => this.onSqueezeStart(e));
      controller.addEventListener('squeezeend', (e) => this.onSqueezeEnd(e));
    }
  }

  createFallbackControllerMesh(hand) {
    const group = new THREE.Group();
    group.name = 'FallbackControllerMesh';

    // Ergonomic carbon grip handle
    const handleGeo = new THREE.CylinderGeometry(0.016, 0.02, 0.12, 16);
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.6
    });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.rotation.x = Math.PI / 4;
    handle.position.set(0, -0.04, 0.04);
    group.add(handle);

    // Sensor tracking ring
    const ringGeo = new THREE.TorusGeometry(0.045, 0.007, 12, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.8,
      emissive: 0x22c55e,
      emissiveIntensity: 0.2
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 3;
    ring.position.set(0, 0.015, -0.02);
    group.add(ring);

    // Thumbstick & Face Buttons
    const stickGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.set(hand === 'right' ? -0.012 : 0.012, 0.012, 0.01);
    group.add(stick);

    // Primary button (A on right, X on left)
    const btnAGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12);
    const btnAMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const btnA = new THREE.Mesh(btnAGeo, btnAMat);
    btnA.position.set(hand === 'right' ? 0.012 : -0.012, 0.012, 0.02);
    group.add(btnA);

    // Secondary button (B on right, Y on left)
    const btnBGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12);
    const btnBMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const btnB = new THREE.Mesh(btnBGeo, btnBMat);
    btnB.position.set(hand === 'right' ? 0.016 : -0.016, 0.014, 0.005);
    group.add(btnB);

    return group;
  }

  setupSessionListeners() {
    this.renderer.xr.addEventListener('sessionstart', () => {
      this.isInVR = true;
      console.log('WebXR Session Started (Meta Quest 3S 6DoF Mode Active)');

      // Ensure loading screen is hidden when session begins
      const loadingScreen = document.getElementById('loading-screen');
      if (loadingScreen) loadingScreen.style.display = 'none';
      const gameHUD = document.getElementById('game-hud');
      if (gameHUD) gameHUD.style.display = 'none';

      // Ensure camera is mounted within the dolly at local origin for 6DoF head tracking
      if (this.camera.parent !== this.dolly) {
        this.dolly.add(this.camera);
      }
      this.camera.position.set(0, 0, 0);
      this.camera.rotation.set(0, 0, 0);

      if (this.onSessionChange) this.onSessionChange(true);
    });

    this.renderer.xr.addEventListener('sessionend', () => {
      this.isInVR = false;
      console.log('WebXR Session Ended');
      if (this.onSessionChange) this.onSessionChange(false);
    });
  }

  async enterVR() {
    if (!navigator.xr) {
      console.warn('WebXR not available in navigator');
      return false;
    }

    // Call requestSession immediately to preserve transient user activation token from user click
    const sessionInit = {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
    };

    try {
      const session = await navigator.xr.requestSession('immersive-vr', sessionInit);
      await this.renderer.xr.setSession(session);
      return true;
    } catch (err) {
      console.warn('Requesting VR session with optional features failed, trying minimal session...', err);
      try {
        const fallbackSession = await navigator.xr.requestSession('immersive-vr');
        await this.renderer.xr.setSession(fallbackSession);
        return true;
      } catch (err2) {
        console.error('Failed to start WebXR session:', err2);
        return false;
      }
    }
  }

  onSelectStart(event) {
    const controller = event.target;
    this.triggerHaptic(controller, 0.45, 25);
    if (this.onSelectStartCallback) this.onSelectStartCallback(controller);
  }

  onSelectEnd(event) {
    const controller = event.target;
    if (this.onSelectEndCallback) this.onSelectEndCallback(controller);
  }

  onSqueezeStart(event) {
    const controller = event.target;
    this.triggerHaptic(controller, 0.75, 35);
    if (this.onSqueezeStartCallback) this.onSqueezeStartCallback(controller);
  }

  onSqueezeEnd(event) {
    const controller = event.target;
    if (this.onSqueezeEndCallback) this.onSqueezeEndCallback(controller);
  }

  triggerHaptic(controllerOrHand, intensity = 0.5, durationMs = 25) {
    const session = this.renderer.xr.getSession();
    if (!session || !session.inputSources) return;

    let targetIndex = -1;
    if (typeof controllerOrHand === 'string') {
      // 'left' or 'right'
      for (let i = 0; i < session.inputSources.length; i++) {
        if (session.inputSources[i].handedness === controllerOrHand) {
          targetIndex = i;
          break;
        }
      }
    } else if (controllerOrHand && controllerOrHand.userData) {
      targetIndex = controllerOrHand.userData.index;
    }

    if (targetIndex >= 0 && session.inputSources[targetIndex]) {
      const source = session.inputSources[targetIndex];
      if (source.gamepad && source.gamepad.hapticActuators && source.gamepad.hapticActuators[0]) {
        try {
          source.gamepad.hapticActuators[0].pulse(intensity, durationMs);
        } catch (e) {}
      }
    }
  }

  updateLaserPointer(controllerIndex, hitDistance = 2.5, hitInteractable = false) {
    const laser = this.lasers[controllerIndex];
    const reticle = this.reticles[controllerIndex];
    if (!laser || !reticle) return;

    // Update laser line length
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -hitDistance)
    ];
    laser.geometry.setFromPoints(points);

    // Update reticle position
    reticle.position.set(0, 0, -hitDistance);

    // Color feedback
    if (hitInteractable) {
      laser.material.color.setHex(0x38bdf8); // Cyan hover glow
      laser.material.opacity = 0.95;
      reticle.children[0].material.color.setHex(0x38bdf8);
      reticle.children[1].material.color.setHex(0x38bdf8);
    } else {
      laser.material.color.setHex(0x22c55e); // Green idle beam
      laser.material.opacity = 0.65;
      reticle.children[0].material.color.setHex(0x4ade80);
      reticle.children[1].material.color.setHex(0x22c55e);
    }
  }

  updateThumbsticks() {
    this.updateInputs();
  }

  updateInputs() {
    const session = this.renderer.xr.getSession();
    if (!session || !session.inputSources) return;

    for (let i = 0; i < session.inputSources.length; i++) {
      const source = session.inputSources[i];
      if (!source.gamepad) continue;
      let hand = source.handedness; // 'left' or 'right'
      if (!hand || hand === 'none') {
        hand = i === 0 ? 'right' : 'left';
      }
      const state = this.inputStates[hand];
      if (!state) continue;

      const gamepad = source.gamepad;

      // 1. Thumbstick Axes (handles both standard [2, 3] and alternate [0, 1])
      const axes = gamepad.axes;
      if (axes && axes.length > 0) {
        let stickX = 0;
        let stickY = 0;
        if (axes.length >= 4) {
          stickX = axes[2];
          stickY = axes[3];
          if (Math.abs(stickX) < 0.05 && Math.abs(stickY) < 0.05 && (Math.abs(axes[0]) > 0.08 || Math.abs(axes[1]) > 0.08)) {
            stickX = axes[0];
            stickY = axes[1];
          }
        } else if (axes.length >= 2) {
          stickX = axes[0];
          stickY = axes[1];
        }
        state.thumbstick.x = Math.abs(stickX) > 0.08 ? stickX : 0;
        state.thumbstick.y = Math.abs(stickY) > 0.08 ? stickY : 0;
      }

      // 2. Buttons
      const buttons = gamepad.buttons;
      if (buttons && buttons.length > 0) {
        // Trigger: button 0
        const triggerBtn = buttons[0];
        const isTrigger = triggerBtn ? (triggerBtn.pressed || triggerBtn.value > 0.5) : false;
        state.triggerJustPressed = isTrigger && !state.trigger;
        state.trigger = isTrigger;
        state.triggerValue = triggerBtn ? triggerBtn.value : 0;

        // Grip / Squeeze: button 1
        const gripBtn = buttons[1];
        const isGrip = gripBtn ? (gripBtn.pressed || gripBtn.value > 0.5) : false;
        state.gripJustPressed = isGrip && !state.grip;
        state.grip = isGrip;
        state.gripValue = gripBtn ? gripBtn.value : 0;

        // Thumbstick Click: button 3
        const stickBtn = buttons[3];
        const isStick = stickBtn ? stickBtn.pressed : false;
        state.thumbstickPressJustPressed = isStick && !state.thumbstickPress;
        state.thumbstickPress = isStick;

        // Primary Button (A on Right, X on Left): button 4
        const primBtn = buttons[4];
        const isPrim = primBtn ? primBtn.pressed : false;
        state.primaryJustPressed = isPrim && !state.primary;
        state.primary = isPrim;

        // Secondary Button (B on Right, Y on Left): button 5
        const secBtn = buttons[5];
        const isSec = secBtn ? secBtn.pressed : false;
        state.secondaryJustPressed = isSec && !state.secondary;
        state.secondary = isSec;

        // Dispatch button press callbacks
        if (state.primaryJustPressed && this.onButtonPress) {
          this.onButtonPress(hand, 'primary');
        }
        if (state.secondaryJustPressed && this.onButtonPress) {
          this.onButtonPress(hand, 'secondary');
        }
        if (state.thumbstickPressJustPressed && this.onButtonPress) {
          this.onButtonPress(hand, 'thumbstickPress');
        }
        if (state.triggerJustPressed && this.onButtonPress) {
          this.onButtonPress(hand, 'trigger');
        }
        if (state.gripJustPressed && this.onButtonPress) {
          this.onButtonPress(hand, 'grip');
        }
      }
    }
  }
}

