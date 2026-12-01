/**
 * AgroVerse VR — Flying Sci-Fi Companion Robot Instructor ("AERO-1")
 * Replaces primitive/humanoid models with an advanced autonomous agricultural AI drone.
 * Features an aerodynamic ceramic-carbon chassis, glowing digital eye visor, twin articulating
 * ion hover thrusters, ground-scanning holographic laser reticle, and smooth human voice narration.
 */

import * as THREE from 'three';

export class Instructor {
  constructor(scene, narrationSystem) {
    this.scene = scene;
    this.narration = narrationSystem;
    this.name = 'AERO-1 Agricultural Flight Advisor';

    this.root = new THREE.Group();
    this.root.name = 'SciFiFlyingRobotAdvisor';
    this.scene.add(this.root);

    // Initial position floating in front-left of orientation plaza
    this.root.position.set(-2.2, 0.0, 3.2);
    this.root.rotation.y = Math.PI * 0.15;

    // Hover flight physics parameters
    this.baseAltitude = 1.95; // Floats at eye level (1.95m above ground)
    this.hoverTime = 0.0;
    this.isSpeaking = false;

    // Build the high-tech sci-fi flying robot
    this.buildSciFiFlyingRobot();
  }

  buildSciFiFlyingRobot() {
    this.robotBody = new THREE.Group();
    this.robotBody.position.y = this.baseAltitude;
    this.root.add(this.robotBody);

    // 1. Aerodynamic Oval Pod Fuselage (White Nano-Ceramic Armor)
    const bodyGeo = new THREE.SphereGeometry(0.38, 32, 24);
    bodyGeo.scale(1.08, 0.88, 1.0);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.15,
      metalness: 0.25
    });
    this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    this.bodyMesh.castShadow = true;
    this.robotBody.add(this.bodyMesh);

    // 2. Upper Dark Carbon-Fiber Canopy Carapace
    const canopyGeo = new THREE.SphereGeometry(0.39, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
    canopyGeo.scale(1.08, 0.88, 1.0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.8
    });
    const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
    this.robotBody.add(canopyMesh);

    // 3. Metallic Titanium Equatorial Belt Ring
    const beltGeo = new THREE.TorusGeometry(0.39, 0.022, 16, 48);
    beltGeo.rotateX(Math.PI / 2);
    const beltMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.15
    });
    const belt = new THREE.Mesh(beltGeo, beltMat);
    this.robotBody.add(belt);

    // 4. Curved Obsidian Optical Visor Face Plate
    const visorGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 32, 1, false, -Math.PI * 0.4, Math.PI * 0.8);
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x020617,
      roughness: 0.05,
      metalness: 0.95
    });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.02, 0.08);
    visor.rotation.y = Math.PI / 2;
    this.robotBody.add(visor);

    // 5. Digital Holographic Cyan Eye Iris
    const eyeRingGeo = new THREE.RingGeometry(0.045, 0.11, 32);
    const eyeMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide
    });
    this.eyeRing = new THREE.Mesh(eyeRingGeo, eyeMat);
    this.eyeRing.position.set(0, 0.02, 0.39);
    this.robotBody.add(this.eyeRing);

    // Center Glowing Pupil Core
    const pupilGeo = new THREE.CircleGeometry(0.035, 24);
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0.02, 0.392);
    this.robotBody.add(pupil);

    // Horizontal Scanning Reticle Line
    const scanLineGeo = new THREE.PlaneGeometry(0.32, 0.012);
    const scanLineMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.9
    });
    this.scanLine = new THREE.Mesh(scanLineGeo, scanLineMat);
    this.scanLine.position.set(0, 0.02, 0.393);
    this.robotBody.add(this.scanLine);

    // 6. Twin Articulating Ion Anti-Gravity Thruster Nacelles
    this.thrusterLeft = this.createThrusterNacelle(-0.54);
    this.thrusterRight = this.createThrusterNacelle(0.54);
    this.robotBody.add(this.thrusterLeft);
    this.robotBody.add(this.thrusterRight);

    // 7. Underbelly Holographic Agricultural Sensor Projector
    const gimbalGeo = new THREE.SphereGeometry(0.09, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const gimbalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 });
    const gimbal = new THREE.Mesh(gimbalGeo, gimbalMat);
    gimbal.position.set(0, -0.32, 0);
    this.robotBody.add(gimbal);

    // Downward Scanning Light Cone
    const coneGeo = new THREE.CylinderGeometry(0.04, 0.65, 1.9, 16, 1, true);
    coneGeo.translate(0, -0.95, 0);
    this.scanConeMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.scanCone = new THREE.Mesh(coneGeo, this.scanConeMat);
    this.scanCone.position.set(0, -0.32, 0);
    this.robotBody.add(this.scanCone);

    // Ground Rotating Holographic Reticle
    const reticleGeo = new THREE.RingGeometry(0.45, 0.55, 32);
    reticleGeo.rotateX(-Math.PI / 2);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    this.groundReticle = new THREE.Mesh(reticleGeo, reticleMat);
    this.groundReticle.position.set(0, 0.02, 0);
    this.root.add(this.groundReticle);

    // Ground Inner Pulse Disc
    const discGeo = new THREE.CircleGeometry(0.42, 32);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.set(0, 0.018, 0);
    this.root.add(disc);

    // 8. Aerodynamic Stability Dorsal Fins with LED Nav Lights
    this.createDorsalFins();

    console.log('Flying Sci-Fi Companion Robot Advisor ("AERO-1") assembled and flight-ready!');
  }

  createThrusterNacelle(offsetX) {
    const group = new THREE.Group();
    group.position.set(offsetX, -0.1, -0.05);

    // Carbon pylon strut
    const strutGeo = new THREE.CylinderGeometry(0.02, 0.025, 0.28);
    strutGeo.rotateZ(offsetX < 0 ? Math.PI * 0.35 : -Math.PI * 0.35);
    const strutMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const strut = new THREE.Mesh(strutGeo, strutMat);
    strut.position.set(offsetX < 0 ? 0.08 : -0.08, 0.06, 0);
    group.add(strut);

    // Cylindrical thruster pod housing
    const podGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.26, 24);
    const podMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.2
    });
    const pod = new THREE.Mesh(podGeo, podMat);
    group.add(pod);

    // Glowing Ion Plasma Exhaust Ring
    const ionRingGeo = new THREE.TorusGeometry(0.12, 0.02, 16, 32);
    ionRingGeo.rotateX(Math.PI / 2);
    const ionRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ionRing = new THREE.Mesh(ionRingGeo, ionRingMat);
    ionRing.position.y = -0.13;
    group.add(ionRing);

    // Downward ion exhaust glow cone
    const glowGeo = new THREE.ConeGeometry(0.22, 0.45, 16, 1, true);
    glowGeo.rotateX(Math.PI);
    glowGeo.translate(0, -0.22, 0);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const glowCone = new THREE.Mesh(glowGeo, glowMat);
    glowCone.position.y = -0.13;
    group.add(glowCone);
    group.glowCone = glowCone;

    return group;
  }

  createDorsalFins() {
    // Twin swept-back aerodynamic fins
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(-0.12, 0.22);
    finShape.lineTo(-0.18, 0.20);
    finShape.lineTo(-0.14, 0);
    finShape.closePath();

    const extrudeSettings = { depth: 0.015, bevelEnabled: false };
    const finGeo = new THREE.ExtrudeGeometry(finShape, extrudeSettings);
    const finMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });

    // Port Fin (Left)
    const finL = new THREE.Mesh(finGeo, finMat);
    finL.position.set(-0.22, 0.18, -0.12);
    finL.rotation.y = Math.PI * 0.05;
    this.robotBody.add(finL);

    // Starboard Fin (Right)
    const finR = new THREE.Mesh(finGeo, finMat);
    finR.position.set(0.22, 0.18, -0.12);
    finR.rotation.y = -Math.PI * 0.05;
    this.robotBody.add(finR);

    // Blinking Navigation LED Beacons
    const beaconGeo = new THREE.SphereGeometry(0.018, 12, 12);
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    const beaconL = new THREE.Mesh(beaconGeo, redMat);
    beaconL.position.set(-0.35, 0.39, -0.12);
    this.robotBody.add(beaconL);

    const beaconR = new THREE.Mesh(beaconGeo, greenMat);
    beaconR.position.set(0.35, 0.39, -0.12);
    this.robotBody.add(beaconR);
  }

  welcomePlayer() {
    this.narration.speak(
      "Hi there, little farmer! Welcome to the farm! Walk forward with W, A, S, and D to the yellow light circle, and let's go on a fun farming adventure!",
      true,
      'welcome'
    );
  }

  guideFindTractor() {
    this.narration.speak(
      "Look at that big green tractor in the shed! Follow the yellow glowing beacon to walk over to it.",
      true,
      'find_tractor'
    );
  }

  guideTractorTraining() {
    this.narration.speak(
      "Press F near the door to climb into the driver seat! Drive forward with W, back up with S, and steer with A and D.",
      true,
      'tractor_train'
    );
  }

  guideDriveToField3() {
    this.narration.speak(
      "Great driving! Now drive your tractor to the big brown empty field on the right. See that yellow beacon? Drive right over to it!",
      true,
      'drive_field3'
    );
  }

  guidePlowField3() {
    this.narration.speak(
      "Time to plow! Press E to lower the plow into the dirt. Now drive across the empty field to dig soft brown lines. We must plow first before planting any seeds!",
      true,
      'plow_field3'
    );
  }

  guidePlantSeedsField3() {
    this.narration.speak(
      "The soil is ready! Drive your tractor across the field or press E to plant seeds into the rows. Watch the green baby sprouts pop out!",
      true,
      'plant_seeds'
    );
  }

  guideIrrigation() {
    this.narration.speak(
      "Seeds need water to grow! Head over to the water pump by the yellow beacon and press E on the valve to turn on the sprinklers!",
      true,
      'irrigation'
    );
  }

  guideGrowCrops() {
    this.narration.speak(
      "Look, tiny green sprouts are popping out of the dirt! Click 5x or 10x on the top bar to speed up time and watch your plants grow tall and golden!",
      true,
      'grow_crops'
    );
  }

  guideInspectReadyCrops() {
    this.narration.speak(
      "Look at that! Your crops have grown tall and golden! They are ready to harvest!",
      true,
      'inspect_crops'
    );
  }

  guideEnterHarvester() {
    this.narration.speak(
      "Time for the giant machine! Follow the yellow beacon to the big Combine Harvester and press F by the ladder to climb in!",
      true,
      'enter_harvester'
    );
  }

  guideHarvesting() {
    this.narration.speak(
      "Drive the combine harvester right into the golden crops! When the harvester touches them, it cuts them section by section and collects the golden grain in your tank!",
      true,
      'harvesting'
    );
  }

  guideMarket() {
    this.narration.speak(
      "Yay, what a great harvest! Drive your grain over to the Market Pavilion to sell it for shiny gold coins!",
      true,
      'market'
    );
  }

  guideFarmerQuiz() {
    this.narration.speak(
      "You did an amazing job! Answer a couple of fun questions about plants and seeds to earn your Master Farmer trophy!",
      true,
      'quiz'
    );
  }

  guideDroneSurvey() {
    this.narration.speak(
      "Awesome! Walk over to the AG-Drone launch station and press E to launch your autonomous drone! Watch it fly across the green crops, scan canopy health, and stream live bio-matrices to the new telemetry screen!",
      true,
      'drone_survey'
    );
  }

  announceCompletion(scoreData) {
    this.narration.speak(
      "Hooray! Congratulations! You are now an official Master Farmer! Have fun exploring your farm, plowing, planting, and harvesting anytime you like!",
      true,
      'completion'
    );
  }

  update(delta, playerPos = null) {
    this.hoverTime += delta * 2.4;

    // 1. Organic Sinusoidal Hovering Bob
    if (this.robotBody) {
      this.robotBody.position.y = this.baseAltitude + Math.sin(this.hoverTime) * 0.08;
      // Aerodynamic banking
      this.robotBody.rotation.z = Math.sin(this.hoverTime * 0.65) * 0.035;
      this.robotBody.rotation.x = Math.sin(this.hoverTime * 0.75) * 0.025;
    }

    // 2. Articulate Thruster Nacelles
    if (this.thrusterLeft && this.thrusterRight) {
      const tilt = Math.sin(this.hoverTime * 1.2) * 0.06;
      this.thrusterLeft.rotation.x = tilt;
      this.thrusterRight.rotation.x = tilt;

      const glowOpacity = 0.25 + Math.sin(this.hoverTime * 3.5) * 0.12;
      if (this.thrusterLeft.glowCone) this.thrusterLeft.glowCone.material.opacity = glowOpacity;
      if (this.thrusterRight.glowCone) this.thrusterRight.glowCone.material.opacity = glowOpacity;
    }

    // 3. Digital Eye Scanning Modulation
    if (this.scanLine) {
      this.scanLine.position.y = 0.02 + Math.sin(this.hoverTime * 3.0) * 0.04;
    }
    if (this.eyeRing) {
      const pulse = 1.0 + Math.sin(this.hoverTime * 4.0) * 0.12;
      this.eyeRing.scale.set(pulse, pulse, pulse);
    }

    // 4. Ground Scanning Holographic Reticle Rotation
    if (this.groundReticle) {
      this.groundReticle.rotation.z += delta * 0.7;
    }

    // 5. Smooth Yaw Tracking to Face Player Head
    if (playerPos && this.root) {
      const dirToPlayer = playerPos.clone().sub(this.root.position);
      dirToPlayer.y = 0;
      if (dirToPlayer.length() < 25.0) {
        const targetAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
        this.root.rotation.y = THREE.MathUtils.lerp(this.root.rotation.y, targetAngle, delta * 3.2);
      }
    }
  }
}
