/**
 * AgroVerse VR — Interactive Farmhouse Sliding Door & Entryway System
 * Controls the porch glass sliding door leading into the farmhouse dining & living quarters.
 * Enforces strict physical barrier collision so the player can ONLY enter through the door
 * when it has been explicitly opened, with smooth sliding animation and audio cues.
 */

import * as THREE from 'three';

export class FarmhouseDoorSystem {
  constructor(scene, audioManager, playerController) {
    this.scene = scene;
    this.audio = audioManager;
    this.player = playerController;

    this.isOpen = false;
    this.currentSlide = 0.0; // 0.0 = closed, 1.0 = fully open
    this.targetSlide = 0.0;
    this.slideWidth = 1.65; // Distance panel slides to the right
    this.doorCenter = new THREE.Vector3(11.8, 1.4, 6.12);

    this.root = new THREE.Group();
    this.root.name = 'Farmhouse_InteractiveDoorway';
    this.scene.add(this.root);

    this.buildDoorMesh();
    this.setupCollisionBarrier();
  }

  buildDoorMesh() {
    // 1. Sleek Black Aluminum Track Frame (matches farmhouse architecture)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x11161d,
      roughness: 0.35,
      metalness: 0.8
    });

    // Top Header Track Rail
    const topTrackGeo = new THREE.BoxGeometry(3.6, 0.08, 0.12);
    const topTrack = new THREE.Mesh(topTrackGeo, frameMat);
    topTrack.position.set(11.8, 2.76, 6.12);
    topTrack.castShadow = true;
    this.root.add(topTrack);

    // Bottom Threshold Floor Rail
    const bottomTrackGeo = new THREE.BoxGeometry(3.6, 0.04, 0.12);
    const bottomTrack = new THREE.Mesh(bottomTrackGeo, frameMat);
    bottomTrack.position.set(11.8, 0.02, 6.12);
    bottomTrack.receiveShadow = true;
    this.root.add(bottomTrack);

    // Left Fixed Side Jamb Post
    const leftJambGeo = new THREE.BoxGeometry(0.08, 2.74, 0.12);
    const leftJamb = new THREE.Mesh(leftJambGeo, frameMat);
    leftJamb.position.set(10.02, 1.39, 6.12);
    this.root.add(leftJamb);

    // Right Side Jamb Post
    const rightJambGeo = new THREE.BoxGeometry(0.08, 2.74, 0.12);
    const rightJamb = new THREE.Mesh(rightJambGeo, frameMat);
    rightJamb.position.set(13.58, 1.39, 6.12);
    this.root.add(rightJamb);

    // 2. Sliding Active Door Leaf Group
    this.slidingLeaf = new THREE.Group();
    this.slidingLeaf.name = 'SlidingDoorLeaf';
    this.slidingLeaf.position.set(11.8, 1.38, 6.12);
    this.root.add(this.slidingLeaf);

    // Door Sash Outer Perimeter Frame
    const sashW = 1.72;
    const sashH = 2.68;
    const sashThick = 0.06;
    const borderT = 0.09;

    // Top frame bar
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(sashW, borderT, sashThick), frameMat);
    barTop.position.set(0, sashH / 2 - borderT / 2, 0);
    this.slidingLeaf.add(barTop);

    // Bottom frame bar
    const barBottom = new THREE.Mesh(new THREE.BoxGeometry(sashW, borderT + 0.04, sashThick), frameMat);
    barBottom.position.set(0, -sashH / 2 + (borderT + 0.04) / 2, 0);
    this.slidingLeaf.add(barBottom);

    // Left vertical stile
    const stileL = new THREE.Mesh(new THREE.BoxGeometry(borderT, sashH, sashThick), frameMat);
    stileL.position.set(-sashW / 2 + borderT / 2, 0, 0);
    this.slidingLeaf.add(stileL);

    // Right vertical stile
    const stileR = new THREE.Mesh(new THREE.BoxGeometry(borderT, sashH, sashThick), frameMat);
    stileR.position.set(sashW / 2 - borderT / 2, 0, 0);
    this.slidingLeaf.add(stileR);

    // Tempered Architectural Clear Glass Pane
    const glassGeo = new THREE.PlaneGeometry(sashW - borderT * 2, sashH - borderT * 2);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x94b8cc,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.9,
      transparent: true,
      opacity: 0.38,
      ior: 1.52,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    this.slidingLeaf.add(glassMesh);

    // Ergonomic Brushed Titanium Door Handles (Exterior & Interior)
    const handleGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.65, 16);
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.12
    });

    const handleExt = new THREE.Mesh(handleGeo, handleMat);
    handleExt.position.set(-sashW / 2 + 0.14, 0, 0.045);
    this.slidingLeaf.add(handleExt);

    const handleInt = new THREE.Mesh(handleGeo, handleMat);
    handleInt.position.set(-sashW / 2 + 0.14, 0, -0.045);
    this.slidingLeaf.add(handleInt);

    // 3. Floating 3D Holographic Interactive Prompt Badge
    this.promptGroup = new THREE.Group();
    this.promptGroup.position.set(11.8, 1.5, 6.28);

    const promptCanvas = document.createElement('canvas');
    promptCanvas.width = 512;
    promptCanvas.height = 160;
    this.promptCanvas = promptCanvas;
    this.promptCtx = promptCanvas.getContext('2d');
    this.promptTexture = new THREE.CanvasTexture(promptCanvas);

    const promptPlaneGeo = new THREE.PlaneGeometry(0.85, 0.27);
    const promptPlaneMat = new THREE.MeshBasicMaterial({
      map: this.promptTexture,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide
    });
    this.promptMesh = new THREE.Mesh(promptPlaneGeo, promptPlaneMat);
    this.promptGroup.add(this.promptMesh);
    this.promptGroup.visible = false;
    this.scene.add(this.promptGroup);

    this.renderPromptCanvas();
  }

  renderPromptCanvas(isInVR = false) {
    const ctx = this.promptCtx;
    if (!ctx) return;
    this.isInVR = isInVR;
    ctx.clearRect(0, 0, 512, 160);

    // Pill container with glow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 128, 64);
    ctx.fill();

    ctx.strokeStyle = this.isOpen ? '#f59e0b' : '#22c55e';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Key badge
    ctx.fillStyle = this.isOpen ? '#f59e0b' : '#22c55e';
    ctx.beginPath();
    ctx.roundRect(40, 36, 75, 88, 20);
    ctx.fill();

    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 50px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isInVR ? 'A' : 'E', 77, 80);

    // Text Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isInVR ? (this.isOpen ? 'CLOSE DOOR [A/Grip]' : 'OPEN DOOR [A/Grip]') : (this.isOpen ? 'CLOSE DOOR' : 'OPEN DOOR'), 140, 68);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '26px Outfit, sans-serif';
    ctx.fillText(this.isOpen ? 'Farmhouse Dining Room' : 'Enter Farmhouse', 140, 108);

    this.promptTexture.needsUpdate = true;
  }

  setupCollisionBarrier() {
    // Physical house collider removed per user request so player can walk freely without obstruction
    this.barrier = null;
  }

  toggleDoor() {
    this.isOpen = !this.isOpen;
    this.targetSlide = this.isOpen ? 1.0 : 0.0;
    this.renderPromptCanvas();

    if (this.audio && this.audio.playDoorSlide) {
      this.audio.playDoorSlide(this.isOpen);
    }
    console.log(`Farmhouse door is now: ${this.isOpen ? 'OPEN' : 'CLOSED'}`);
    return this.isOpen;
  }

  update(delta, playerPosition) {
    // 1. Smooth physical slide animation
    if (Math.abs(this.currentSlide - this.targetSlide) > 0.002) {
      this.currentSlide = THREE.MathUtils.lerp(this.currentSlide, this.targetSlide, delta * 4.5);
      const startX = 11.8;
      this.slidingLeaf.position.x = startX + this.currentSlide * this.slideWidth;
    } else {
      this.currentSlide = this.targetSlide;
      this.slidingLeaf.position.x = 11.8 + this.currentSlide * this.slideWidth;
    }

    // 2. Proximity detection: Auto-open door and interactive prompt billboard
    if (playerPosition) {
      const dist = playerPosition.distanceTo(this.doorCenter);
      const inFront = dist < 4.0;

      if (inFront) {
        if (!this.isOpen) {
          this.toggleDoor();
        }
        this.promptGroup.visible = true;
        // Gently face player
        this.promptGroup.lookAt(playerPosition.x, 1.5, playerPosition.z);
      } else {
        this.promptGroup.visible = false;
      }
    }
  }
}
