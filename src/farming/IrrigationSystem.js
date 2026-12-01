/**
 * AgroVerse VR — Irrigation & Water Resource Management System
 * Simulates agricultural field sprinklers directly inside the plowed 3rd field,
 * water pump station controls, rotating impact sprinkler nozzles,
 * arcing water spray particles, and soil moisture replenishment.
 */

import * as THREE from 'three';

export class IrrigationSystem {
  constructor(scene, audioManager) {
    this.scene = scene;
    this.audio = audioManager;

    this.isActive = false;
    this.method = 'field_sprinkler';
    this.valveOpenPercent = 0.0;
    this.waterUsedLiters = 0;
    this.waterFlowRateLps = 24.0; // 24 liters per second across field sprinkler lines

    // Soil moisture impact
    this.currentSoilMoisture = 55.0; // %
    this.optimalRange = [65.0, 80.0];

    // Station location at entrance of Field 3 (Plowed Farm)
    this.pumpPosition = new THREE.Vector3(21.0, 0.12, 51.5);

    // Sprinkler positions inside the plowed field (Field 3)
    this.sprinklerPositions = [
      new THREE.Vector3(12.0, 0.12, 63.0),
      new THREE.Vector3(21.5, 0.10, 63.0),
      new THREE.Vector3(31.0, 0.12, 63.0)
    ];

    this.sprinklers = [];
    this.sprinklerRisers = [];

    // Build 3D Water Pump Station at the entrance of Field 3
    this.pumpStation = this.createPumpStation();
    this.scene.add(this.pumpStation);

    // Build 3D Field Sprinkler Towers inside Field 3
    this.sprinklerGroup = this.createFieldSprinklers();
    this.scene.add(this.sprinklerGroup);
  }

  createPumpStation() {
    const station = new THREE.Group();
    station.name = 'Field3_WaterPumpStation';
    station.position.copy(this.pumpPosition);

    // 1. Concrete foundation slab
    const slabGeo = new THREE.BoxGeometry(1.6, 0.22, 1.3);
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = 0.11;
    slab.receiveShadow = true;
    station.add(slab);

    // 2. High-capacity cast iron pump motor
    const motorGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.65, 20);
    motorGeo.rotateZ(Math.PI / 2);
    const motorMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.7, roughness: 0.3 });
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(0, 0.44, 0);
    motor.castShadow = true;
    station.add(motor);

    // 3. Brass intake & discharge pipes connecting to field
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 });
    const dischargeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.8, 16);
    const discharge = new THREE.Mesh(dischargeGeo, pipeMat);
    discharge.position.set(0.4, 0.55, 0.2);
    station.add(discharge);

    // Elbow pipe leading straight into the plowed field (+Z direction)
    const feederGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.8, 16);
    feederGeo.rotateX(Math.PI / 2);
    const feeder = new THREE.Mesh(feederGeo, pipeMat);
    feeder.position.set(0.4, 0.25, 1.1);
    station.add(feeder);

    // 4. Large manual control valve wheel
    const valveGroup = new THREE.Group();
    const wheelGeo = new THREE.TorusGeometry(0.18, 0.028, 12, 24);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.4 });
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    valveGroup.add(wheel);

    // Valve stem spoke cross
    const spokeGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8);
    spokeGeo.rotateZ(Math.PI / 2);
    const spokeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6 });
    const spoke1 = new THREE.Mesh(spokeGeo, spokeMat);
    const spoke2 = new THREE.Mesh(spokeGeo, spokeMat);
    spoke2.rotation.y = Math.PI / 2;
    valveGroup.add(spoke1);
    valveGroup.add(spoke2);

    valveGroup.position.set(0.4, 0.96, 0.2);
    station.add(valveGroup);
    this.valveWheel = valveGroup;

    // 5. LED Status Beacon Light
    const ledGeo = new THREE.SphereGeometry(0.05, 16, 16);
    this.ledMat = new THREE.MeshBasicMaterial({ color: 0xeab308 }); // Yellow when idle, Green when active
    const led = new THREE.Mesh(ledGeo, this.ledMat);
    led.position.set(-0.35, 0.8, 0);
    station.add(led);

    // 6. 3D Floating Station Label
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 96, 16);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIELD 3 IRRIGATION PUMP', 256, 74);

    const texture = new THREE.CanvasTexture(canvas);
    const labelGeo = new THREE.PlaneGeometry(1.6, 0.4);
    const labelMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(0, 1.45, 0);
    station.add(labelMesh);

    return station;
  }

  createFieldSprinklers() {
    const group = new THREE.Group();
    group.name = 'Field3_SprinklerNetwork';

    // Pipe material connecting sprinklers across the field
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });

    // Connect sprinklers with horizontal ground feeder pipe
    const lineGeo = new THREE.CylinderGeometry(0.04, 0.04, 20.0, 12);
    lineGeo.rotateZ(Math.PI / 2);
    const lineMesh = new THREE.Mesh(lineGeo, pipeMat);
    lineMesh.position.set(21.5, 0.08, 63.0);
    group.add(lineMesh);

    // Feeder line from entrance to center of field
    const mainFeedGeo = new THREE.CylinderGeometry(0.045, 0.045, 11.5, 12);
    mainFeedGeo.rotateX(Math.PI / 2);
    const mainFeedMesh = new THREE.Mesh(mainFeedGeo, pipeMat);
    mainFeedMesh.position.set(21.0, 0.08, 57.2);
    group.add(mainFeedMesh);

    // Build each of the 3 sprinkler stations inside Field 3
    for (let sIdx = 0; sIdx < this.sprinklerPositions.length; sIdx++) {
      const pos = this.sprinklerPositions[sIdx];
      const sGroup = new THREE.Group();
      sGroup.position.copy(pos);

      // 1. Galvanized Riser Pipe
      const riserGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.35, 16);
      const riserMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
      const riser = new THREE.Mesh(riserGeo, riserMat);
      riser.position.y = 0.68;
      riser.castShadow = true;
      sGroup.add(riser);

      // Concrete tripod base anchor
      const baseGeo = new THREE.CylinderGeometry(0.2, 0.28, 0.16, 8);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.08;
      sGroup.add(base);

      // 2. Rotating Impact Brass Sprinkler Head
      const headGroup = new THREE.Group();
      headGroup.position.y = 1.38;

      const nozzleGeo = new THREE.ConeGeometry(0.04, 0.14, 12);
      nozzleGeo.rotateZ(-Math.PI / 3.2);
      const nozzleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.1 });
      const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
      headGroup.add(nozzle);

      // Counter-balance hammer arm
      const armGeo = new THREE.BoxGeometry(0.02, 0.02, 0.12);
      const armMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8 });
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.position.set(0, 0.03, -0.05);
      headGroup.add(arm);

      sGroup.add(headGroup);

      // 3. Arcing Water Droplet Particle Cloud (180 droplets per sprinkler)
      const dropletCount = 180;
      const dropletGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(dropletCount * 3);
      for (let i = 0; i < dropletCount * 3; i++) {
        positions[i] = 0;
      }
      dropletGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const dropletMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.18,
        transparent: true,
        opacity: 0.82,
        depthWrite: false
      });

      const sprayParticles = new THREE.Points(dropletGeo, dropletMat);
      sprayParticles.visible = false;
      sGroup.add(sprayParticles);

      this.sprinklers.push({
        group: sGroup,
        head: headGroup,
        particles: sprayParticles,
        sprayAngleOffset: sIdx * (Math.PI * 0.65) // staggered spray angles for rich aesthetic
      });

      group.add(sGroup);
    }

    return group;
  }

  toggleValve(forceState = null, plotIndex = null) {
    this.isActive = forceState !== null ? forceState : !this.isActive;
    this.valveOpenPercent = this.isActive ? 1.0 : 0.0;

    // Toggle LED color & water particles
    if (this.ledMat) {
      this.ledMat.color.setHex(this.isActive ? 0x22c55e : 0xeab308); // Green when pumping
    }

    for (const s of this.sprinklers) {
      s.particles.visible = this.isActive;
    }

    if (this.audio) {
      if (this.audio.playUIClick) this.audio.playUIClick();
      if (this.isActive && this.audio.playWheatRustle) {
        this.audio.playWheatRustle();
      }
    }

    console.log(`Field 3 Irrigation Sprinklers: ${this.isActive ? 'ACTIVE (Watering Plowed Crops)' : 'OFF'}`);
    return this.isActive;
  }

  update(delta) {
    // Spin valve wheel smoothly during state transitions
    if (this.valveWheel && this.isActive) {
      this.valveWheel.rotation.y += delta * 2.0;
    }

    if (!this.isActive) return;

    // Accumulate water usage
    const flow = this.waterFlowRateLps * this.valveOpenPercent * delta;
    this.waterUsedLiters += flow;

    // Increase soil moisture
    this.currentSoilMoisture = Math.min(100, this.currentSoilMoisture + delta * 2.5);

    // Update each of the 3 field sprinklers
    for (const s of this.sprinklers) {
      // Rapid rotating & oscillating impact sprinkler head
      s.head.rotation.y += delta * 4.2;

      const positions = s.particles.geometry.attributes.position.array;
      const count = positions.length / 3;
      const currentAngle = s.head.rotation.y + s.sprayAngleOffset;

      for (let i = 0; i < count; i++) {
        const radius = 1.2 + (i / count) * 11.0; // 11 meter wide spray radius covering field
        const jitter = (Math.random() - 0.5) * 0.35;
        const sprayAngle = currentAngle + jitter;

        positions[i * 3] = Math.sin(sprayAngle) * radius;
        // Natural ballistic parabolic arc from nozzle (y=1.38m) down to ground (y=0.0m)
        const t = radius / 11.0;
        positions[i * 3 + 1] = 1.38 + Math.sin(t * Math.PI) * 0.65 - (t * t) * 1.45;
        positions[i * 3 + 2] = Math.cos(sprayAngle) * radius;
      }
      s.particles.geometry.attributes.position.needsUpdate = true;
    }
  }

  getIrrigationStatus() {
    let evaluation = 'Sub-optimal (Under-watered)';
    if (this.currentSoilMoisture >= this.optimalRange[0] && this.currentSoilMoisture <= this.optimalRange[1]) {
      evaluation = 'Optimal (Conserving Water)';
    } else if (this.currentSoilMoisture > this.optimalRange[1]) {
      evaluation = 'Warning: Over-watering Risk';
    }

    return {
      isActive: this.isActive,
      moisture: this.currentSoilMoisture.toFixed(1) + '%',
      waterUsed: Math.round(this.waterUsedLiters) + ' L',
      status: evaluation,
      location: '3rd Field (Plowed Farm)'
    };
  }
}
