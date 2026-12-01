/**
 * AgroVerse VR — 6DoF VR Interaction, Laser Raycasting, Grabbable & Snap-Socket System
 * Implements Meta IWSDK interaction patterns:
 * 1. 6DoF Controller Laser Raycasting with surface collision, dynamic reticles, and hover states.
 * 2. World-Space UI and 3D machinery interaction (Cabin boarding, Hitching, Valves, Doors, Consoles).
 * 3. Direct Hand Proximity detection (Grip squeeze on steering wheels, door handles, hitch pins).
 * 4. Dual-hand haptic feedback and holographic snap previewing.
 */

import * as THREE from 'three';

export class VRInteractionSystem {
  constructor(scene, iwsdkManager, audioManager) {
    this.scene = scene;
    this.iwsdk = iwsdkManager;
    this.audio = audioManager;

    // Registered interactable targets
    this.interactables = [];    // World objects clickable with laser or reachable with hand
    this.grabbables = [];       // Meshes/groups that can be physically grabbed & moved
    this.sockets = [];          // Target attachment receptors
    this.clickableUI = [];      // 3D world UI panels & buttons
    this.cockpitControls = [];  // Steering wheels, ignition keys, levers

    // Currently grabbed objects per hand: 'left' -> object, 'right' -> object
    this.grabbedObjects = { left: null, right: null };

    // Raycaster for laser pointers
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 18.0;

    // Last hovered object for haptic edge triggers
    this.lastHovered = { left: null, right: null };

    // Holographic snap preview mesh
    this.snapPreview = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.2, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.6
      })
    );
    this.snapPreview.visible = false;
    this.scene.add(this.snapPreview);

    this.bindEvents();
  }

  registerInteractable(object, options = {}) {
    if (!object) return;
    object.userData.isInteractable = true;
    object.userData.interactType = options.type || 'generic';
    object.userData.onInteract = options.onInteract || null;
    object.userData.hoverLabel = options.hoverLabel || '';
    object.userData.interactRadius = options.radius || 2.2;
    this.interactables.push(object);
  }

  registerGrabbable(object, options = {}) {
    if (!object) return;
    object.userData.isGrabbable = true;
    object.userData.grabOptions = Object.assign({
      snapPosition: null,
      snapRotation: null,
      onGrab: null,
      onRelease: null
    }, options);
    this.grabbables.push(object);
  }

  registerSocket(socketMesh, acceptedType, onAttach) {
    if (!socketMesh) return;
    socketMesh.userData.isSocket = true;
    socketMesh.userData.acceptedType = acceptedType;
    socketMesh.userData.onAttach = onAttach;
    socketMesh.userData.attachedObject = null;
    this.sockets.push(socketMesh);
  }

  registerCockpitControl(controlMesh, type, onManipulate) {
    if (!controlMesh) return;
    controlMesh.userData.isCockpitControl = true;
    controlMesh.userData.controlType = type; // 'steeringWheel', 'ignition', 'lever'
    controlMesh.userData.onManipulate = onManipulate;
    this.cockpitControls.push(controlMesh);
  }

  bindEvents() {
    this.iwsdk.onSqueezeStartCallback = (controller) => this.handleGripStart(controller);
    this.iwsdk.onSqueezeEndCallback = (controller) => this.handleGripEnd(controller);
    this.iwsdk.onSelectStartCallback = (controller) => this.handleTriggerStart(controller);
  }

  handleGripStart(controller) {
    const hand = controller.userData.hand || 'right';
    if (this.grabbedObjects[hand]) return;

    const controllerPos = new THREE.Vector3();
    controller.getWorldPosition(controllerPos);

    // 1. Check direct proximity to interactive objects (handles, wheels, hitch pins, pump valves)
    let bestCandidate = null;
    let minDistance = Infinity;

    for (const item of this.interactables) {
      const itemPos = new THREE.Vector3();
      item.getWorldPosition(itemPos);
      const dist = controllerPos.distanceTo(itemPos);
      const maxRadius = item.userData.interactRadius || 2.5;
      if (dist < maxRadius && dist < minDistance) {
        minDistance = dist;
        bestCandidate = item;
      }
    }

    if (bestCandidate && bestCandidate.userData.onInteract) {
      bestCandidate.userData.onInteract(controller);
      this.iwsdk.triggerHaptic(controller, 0.85, 40);
      if (this.audio) this.audio.playUIClick();
      return;
    }

    // 2. Check grabbables (0.35m radius)
    let bestGrab = null;
    let minGrabDist = 0.35;
    for (const item of this.grabbables) {
      if (item.userData.isGrabbed) continue;
      const itemPos = new THREE.Vector3();
      item.getWorldPosition(itemPos);
      const dist = controllerPos.distanceTo(itemPos);
      if (dist < minGrabDist) {
        minGrabDist = dist;
        bestGrab = item;
      }
    }

    if (bestGrab) {
      this.grabObject(controller, bestGrab, hand);
    }
  }

  grabObject(controller, object, hand) {
    object.userData.isGrabbed = true;
    object.userData.grabbedBy = hand;
    this.grabbedObjects[hand] = object;

    // Attach to controller space
    controller.attach(object);

    this.iwsdk.triggerHaptic(controller, 0.8, 30);
    if (this.audio) this.audio.playUIClick();

    if (object.userData.grabOptions?.onGrab) {
      object.userData.grabOptions.onGrab(hand);
    }
  }

  handleGripEnd(controller) {
    const hand = controller.userData.hand || 'right';
    const grabbed = this.grabbedObjects[hand];
    if (!grabbed) return;

    // Check if near a valid snap socket
    const grabbedPos = new THREE.Vector3();
    grabbed.getWorldPosition(grabbedPos);

    let attached = false;
    for (const socket of this.sockets) {
      const socketPos = new THREE.Vector3();
      socket.getWorldPosition(socketPos);
      if (grabbedPos.distanceTo(socketPos) < 0.6) {
        // Snap attach
        socket.attach(grabbed);
        grabbed.position.set(0, 0, 0);
        grabbed.rotation.set(0, 0, 0);
        socket.userData.attachedObject = grabbed;
        attached = true;

        if (this.audio) this.audio.playHitchSnap();
        this.iwsdk.triggerHaptic(controller, 1.0, 50);

        if (socket.userData.onAttach) {
          socket.userData.onAttach(grabbed);
        }
        break;
      }
    }

    if (!attached) {
      this.scene.attach(grabbed);
    }

    grabbed.userData.isGrabbed = false;
    grabbed.userData.grabbedBy = null;
    this.grabbedObjects[hand] = null;
    this.snapPreview.visible = false;

    if (grabbed.userData.grabOptions?.onRelease) {
      grabbed.userData.grabOptions.onRelease();
    }
  }

  handleTriggerStart(controller) {
    const hand = controller.userData.hand || 'right';

    // 1. If holding a tool with special trigger action
    const grabbed = this.grabbedObjects[hand];
    if (grabbed && grabbed.userData.onUseTool) {
      grabbed.userData.onUseTool();
      this.iwsdk.triggerHaptic(controller, 0.5, 25);
      return;
    }

    // 2. Click laser-hovered interactive object or 3D button
    const hoveredTarget = controller.userData.hoveredTarget;
    if (hoveredTarget && hoveredTarget.userData.onInteract) {
      hoveredTarget.userData.onInteract(controller);
      this.iwsdk.triggerHaptic(controller, 0.85, 40);
      if (this.audio) this.audio.playUIClick();
    }
  }

  updateRaycasting() {
    if (!this.iwsdk.isInVR) return;

    const controllerCount = this.iwsdk.controllers.length;
    for (let i = 0; i < controllerCount; i++) {
      const controller = this.iwsdk.controllers[i];
      if (!controller) continue;

      const hand = controller.userData.hand || (i === 0 ? 'right' : 'left');

      // Origin and forward vector of the controller
      const origin = new THREE.Vector3();
      controller.getWorldPosition(origin);

      const forward = new THREE.Vector3(0, 0, -1);
      const quat = new THREE.Quaternion();
      controller.getWorldQuaternion(quat);
      forward.applyQuaternion(quat).normalize();

      this.raycaster.set(origin, forward);

      // Collect raycast candidates
      const candidates = [];
      for (const item of this.interactables) {
        if (item.visible) candidates.push(item);
      }
      for (const ui of this.clickableUI) {
        if (ui.visible) candidates.push(ui);
      }

      const intersects = this.raycaster.intersectObjects(candidates, true);

      if (intersects.length > 0) {
        const hit = intersects[0];
        // Trace back to registered interactable root
        let rootTarget = hit.object;
        while (rootTarget && !rootTarget.userData.onInteract && rootTarget.parent && rootTarget !== this.scene) {
          rootTarget = rootTarget.parent;
        }

        const isInteractable = Boolean(rootTarget && rootTarget.userData.onInteract);
        controller.userData.hoveredTarget = isInteractable ? rootTarget : null;

        // Visual laser length and hit reticle placement
        this.iwsdk.updateLaserPointer(i, hit.distance, isInteractable);

        // Haptic tick upon first entering hover state
        if (isInteractable && this.lastHovered[hand] !== rootTarget) {
          this.iwsdk.triggerHaptic(controller, 0.25, 12);
        }
        this.lastHovered[hand] = isInteractable ? rootTarget : null;
      } else {
        controller.userData.hoveredTarget = null;
        this.lastHovered[hand] = null;
        this.iwsdk.updateLaserPointer(i, 2.5, false);
      }
    }
  }

  update() {
    // 1. 6DoF Laser Raycasting every frame
    this.updateRaycasting();

    // 2. Check sockets proximity to display holographic snap guide
    let nearSocket = false;
    for (const hand of ['left', 'right']) {
      const grabbed = this.grabbedObjects[hand];
      if (grabbed) {
        const grabbedPos = new THREE.Vector3();
        grabbed.getWorldPosition(grabbedPos);
        for (const socket of this.sockets) {
          const socketPos = new THREE.Vector3();
          socket.getWorldPosition(socketPos);
          if (grabbedPos.distanceTo(socketPos) < 0.6) {
            this.snapPreview.position.copy(socketPos);
            this.snapPreview.visible = true;
            nearSocket = true;
            break;
          }
        }
      }
    }
    if (!nearSocket) {
      this.snapPreview.visible = false;
    }
  }
}

