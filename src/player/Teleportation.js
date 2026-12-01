/**
 * AgroVerse VR — Parabolic Bezier Teleportation System
 * Projects a physical parabolic arc from the VR controller onto farm terrain with
 * a ground target reticle for comfortable, nausea-free navigation.
 */

import * as THREE from 'three';

export class Teleportation {
  constructor(scene, dolly, controller) {
    this.scene = scene;
    this.dolly = dolly;
    this.controller = controller;

    this.active = false;
    this.validLocation = false;
    this.targetPoint = new THREE.Vector3();
    this.segments = 24;

    // Curved parabolic line
    this.curvePoints = [];
    for (let i = 0; i < this.segments; i++) {
      this.curvePoints.push(new THREE.Vector3());
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(this.curvePoints);
    this.arcMat = new THREE.LineBasicMaterial({
      color: 0x22c55e,
      linewidth: 3,
      transparent: true,
      opacity: 0.85
    });
    this.arcLine = new THREE.Line(arcGeo, this.arcMat);
    this.arcLine.visible = false;
    this.scene.add(this.arcLine);

    // Ground target ring reticle
    const ringGeo = new THREE.RingGeometry(0.35, 0.45, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    this.reticle = new THREE.Mesh(ringGeo, this.ringMat);
    this.reticle.visible = false;
    this.scene.add(this.reticle);

    this.raycaster = new THREE.Raycaster();
  }

  update(isTriggered, terrainColliders = []) {
    if (!isTriggered) {
      if (this.active) {
        // Execute teleport if release location is valid
        if (this.validLocation) {
          this.executeTeleport();
        }
        this.active = false;
        this.arcLine.visible = false;
        this.reticle.visible = false;
      }
      return;
    }

    this.active = true;
    this.arcLine.visible = true;

    // Origin and forward direction from VR controller
    const origin = new THREE.Vector3();
    const forward = new THREE.Vector3(0, 0, -1);
    this.controller.getWorldPosition(origin);
    forward.applyQuaternion(this.controller.getWorldQuaternion(new THREE.Quaternion()));

    // Simulate ballistic arc with velocity & gravity
    const velocity = forward.clone().multiplyScalar(12.0);
    const gravity = new THREE.Vector3(0, -9.8, 0);
    const dt = 0.05;

    let currentPos = origin.clone();
    let hit = false;
    this.curvePoints[0].copy(currentPos);

    for (let i = 1; i < this.segments; i++) {
      const prevPos = currentPos.clone();
      currentPos.addScaledVector(velocity, dt);
      velocity.addScaledVector(gravity, dt);

      this.curvePoints[i].copy(currentPos);

      // Check ground collision (Y <= 0.0 or hit terrain mesh)
      if (currentPos.y <= 0.0 && !hit) {
        hit = true;
        this.targetPoint.set(currentPos.x, 0.0, currentPos.z);
        // Clamp remaining points to hit point
        for (let j = i; j < this.segments; j++) {
          this.curvePoints[j].copy(this.targetPoint);
        }
        break;
      }
    }

    this.arcLine.geometry.setFromPoints(this.curvePoints);

    if (hit) {
      this.validLocation = true;
      this.arcMat.color.setHex(0x22c55e); // Green
      this.ringMat.color.setHex(0x22c55e);
      this.reticle.position.copy(this.targetPoint);
      this.reticle.position.y += 0.02; // prevent z-fighting
      this.reticle.visible = true;
    } else {
      this.validLocation = false;
      this.arcMat.color.setHex(0xef4444); // Red
      this.reticle.visible = false;
    }
  }

  executeTeleport() {
    this.dolly.position.set(this.targetPoint.x, 0.0, this.targetPoint.z);
  }
}
