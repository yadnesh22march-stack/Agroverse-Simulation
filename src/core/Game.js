/**
 * AgroVerse VR — Master Simulation Orchestrator
 * Connects Three.js, Meta IWSDK WebXR, Rapier3D physics, farming machinery,
 * agricultural science simulation, narrative missions, and spatial audio.
 */

import * as THREE from 'three';
import { SceneManager } from './SceneManager.js';
import { AssetManager } from './AssetManager.js';
import { PhysicsManager } from './PhysicsManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { IWSDKManager } from '../player/IWSDKManager.js';
import { PlayerController } from '../player/PlayerController.js';
import { VRInteractionSystem } from '../player/VRInteractionSystem.js';
import { Teleportation } from '../player/Teleportation.js';
import { TractorSystem } from '../farming/TractorSystem.js';
import { PlowingSystem } from '../farming/PlowingSystem.js';
import { PlantingSystem } from '../farming/PlantingSystem.js';
import { CropGrowthSystem } from '../farming/CropGrowthSystem.js';
import { IrrigationSystem } from '../farming/IrrigationSystem.js';
import { HarvestingSystem } from '../farming/HarvestingSystem.js';
import { WeatherSystem } from '../environment/WeatherSystem.js';
import { DayNightCycle } from '../environment/DayNightCycle.js';
import { Instructor } from '../education/Instructor.js';
import { NarrationSystem } from '../education/NarrationSystem.js';
import { QuizSystem } from '../education/QuizSystem.js';
import { ProgressionSystem } from '../gameplay/ProgressionSystem.js';
import { EconomySystem } from '../gameplay/EconomySystem.js';
import { SaveSystem } from '../gameplay/SaveSystem.js';
import { MissionManager } from '../gameplay/MissionManager.js';
import { WorldSpaceUI } from '../ui/WorldSpaceUI.js';
import { FarmDashboard } from '../ui/FarmDashboard.js';
import { FarmhouseDoorSystem } from '../environment/FarmhouseDoorSystem.js';
import { AgriculturalDroneSystem } from '../farming/AgriculturalDroneSystem.js';
import { FarmDepotSupplies } from '../environment/FarmDepotSupplies.js';
import { VRHUDSystem } from '../ui/VRHUDSystem.js';

export class Game {
  constructor(canvasContainer) {
    this.container = canvasContainer;
    this.clock = new THREE.Clock();

    // 1. Core Foundations
    this.sceneManager = new SceneManager(this.container);
    this.audio = new AudioManager(this.sceneManager.camera);
    this.physics = new PhysicsManager();
    this.assets = new AssetManager();

    if (typeof window !== 'undefined') {
      window.game = this;
    }

    // 2. VR & Player Rig
    this.iwsdk = new IWSDKManager(
      this.sceneManager.renderer,
      this.sceneManager.scene,
      this.sceneManager.camera
    );
    this.player = new PlayerController(
      this.sceneManager.camera,
      this.sceneManager.renderer.domElement,
      this.sceneManager.scene,
      this.iwsdk,
      this.physics
    );
    this.vrInteraction = new VRInteractionSystem(
      this.sceneManager.scene,
      this.iwsdk,
      this.audio
    );
    this.teleportation = new Teleportation(
      this.sceneManager.scene,
      this.iwsdk.dolly,
      this.iwsdk.controllers[0]
    );

    // 3. Narrative & Education
    this.narration = new NarrationSystem(this.audio);
    this.instructor = new Instructor(this.sceneManager.scene, this.narration);
    this.progression = new ProgressionSystem(this.audio);
    this.economy = new EconomySystem(this.audio);
    this.saveSystem = new SaveSystem();
    this.quiz = new QuizSystem(this.audio, this.progression);
    this.quiz.game = this;
    this.quiz.initVR(this.sceneManager.scene, this.vrInteraction);
    this.missions = new MissionManager(
      this.instructor,
      this.progression,
      this.economy,
      this.quiz,
      this.audio
    );

    // 4. UI Systems
    this.worldUI = new WorldSpaceUI(this.sceneManager.scene, this.iwsdk, this.audio);
    this.dashboard = new FarmDashboard(this);
    this.vrHUD = new VRHUDSystem(this.sceneManager.camera, this.audio, this.iwsdk);
    this.vrHUD.root.visible = false; // Hidden until in VR session or preview

    // 5. Environmental Systems
    this.weather = new WeatherSystem(this.sceneManager.scene, this.sceneManager, this.audio);
    this.dayNight = new DayNightCycle(this.sceneManager);

    // Interaction bindings
    this.setupInteractions();
  }

  async init(onProgress) {
    // 1. Init Rapier Physics
    await this.physics.init();

    // 2. Load 3D Models (Untitled.glb & modular assets)
    this.registry = await this.assets.loadAll(onProgress);

    // Add environment & market scene to Three.js scene
    const envModel = this.assets.models.get('environment');
    if (envModel && envModel.scene) {
      this.sceneManager.scene.add(envModel.scene);
    }
    const marketModel = this.assets.models.get('market');
    if (marketModel && marketModel.scene) {
      this.sceneManager.scene.add(marketModel.scene);
    }

    // Add normalized vehicles and implements to Three.js scene
    if (this.registry.tractor.root) {
      this.sceneManager.scene.add(this.registry.tractor.root);
    }
    if (this.registry.harvester.root) {
      this.sceneManager.scene.add(this.registry.harvester.root);
    }
    if (this.registry.trolley.root) {
      this.sceneManager.scene.add(this.registry.trolley.root);
    }

    // 3. Initialize Farming Machinery & Agricultural Systems
    this.tractor = new TractorSystem(this.registry, this.audio, this.physics, this.sceneManager.scene);
    this.cultivator = new PlowingSystem(this.registry, this.audio, this.sceneManager.scene);
    this.crops = new CropGrowthSystem(this.registry, this.sceneManager.scene);
    this.planting = new PlantingSystem(this.sceneManager.scene, this.audio, this.cultivator, this.crops);
    this.irrigation = new IrrigationSystem(this.sceneManager.scene, this.audio);
    this.harvester = new HarvestingSystem(this.registry, this.audio);

    // Pre-attach the cultivator plow behind the tractor at start
    this.tractor.attachImplement(this.cultivator);

    // 3b. Initialize Trolley Trailer System
    this.trolley = {
      name: 'Grain Trolley Trailer',
      isTrolley: true,
      root: this.registry.trolley.root,
      isAttached: false,
      capacityKg: 12000,
      currentLoadKg: 0
    };

    // 4. Initialize Interactive Farmhouse Door System
    this.doorSystem = new FarmhouseDoorSystem(this.sceneManager.scene, this.audio, this.player);

    // 5. Initialize Precision Agricultural Survey Drone System
    this.droneSystem = new AgriculturalDroneSystem(this.sceneManager.scene, this.audio, envModel?.scene);
    this.droneSystem.player = this.player;
    this.droneSystem.onAnomalyDiscovered = () => {
      this.economy.addMoney(2000);
      this.progression.addXP(350);

      if (this.progression && this.progression.unlockAchievement) {
        this.progression.unlockAchievement('drone_surveyor');
        this.progression.unlockAchievement('geothermal_secret');
      }

      if (this.audio && this.audio.playLevelUp) {
        this.audio.playLevelUp();
      }

      const toast = document.getElementById('hud-instructor-toast');
      const toastText = document.getElementById('hud-instructor-text');
      if (toast && toastText) {
        toastText.innerHTML = '🌟 <strong>PRECISION AG DISCOVERY:</strong> AG-Drone multispectral sensors discovered an <em>Ancient Glacial Bio-Mineral Vein</em> in Sector 2! Crop vitality boosted to 125%! <strong>(+$2,000 Capital & +350 XP awarded)</strong>';
        toast.style.display = 'flex';
        setTimeout(() => {
          if (toast) toast.style.display = 'none';
        }, 10000);
      }
      if (this.vrHUD) {
        this.vrHUD.showInstructorToast('🌟 PRECISION AG DISCOVERY: Ancient Glacial Bio-Mineral Vein found! Crop vitality boosted to 125%! (+$2,000 & +350 XP)', 10.0);
      }
    };

    // 6. Initialize Farm Depot Logistics & Supplies (transformed from cow pen)
    this.depotSupplies = new FarmDepotSupplies(this.sceneManager.scene, this.player);

    // 7. Register 6DoF VR Interactables for Laser Raycasting and Direct Hand Gripping
    this.setupVRInteractables();

    // 4. Bind Subtitles to HUD toast
    this.narration.onSubtitle = (text) => {
      const toast = document.getElementById('hud-instructor-toast');
      const toastText = document.getElementById('hud-instructor-text');
      if (toast && toastText) {
        toastText.textContent = `"${text}"`;
        toast.style.display = 'flex';
      }
      if (this.vrHUD) {
        this.vrHUD.showInstructorToast(`"${text}"`, 7.5);
      }
    };

    // 5. Register All Rigid Obstacles (vehicles, buildings, fences, billboard, instructor)
    this.setupRigidObstacles();

    // 6. Setup 3D Pulsating Objective Waypoint Beacon
    this.setupWaypointBeacon();

    // 7. Start story progression
    this.missions.onMissionChange = (scene) => {
      this.updateHUDMission(scene);
      this.updateWaypointTarget(scene.index);
    };
    this.missions.startFirstMission();

    // Setup WebXR animation loop
    this.sceneManager.renderer.setAnimationLoop((time, frame) => this.animate(time, frame));
    console.log('AgroVerse VR Simulation fully initialized!');
  }

  getPlayerWorldPosition(target = new THREE.Vector3()) {
    if (this.player && typeof this.player.getWorldPosition === 'function') {
      return this.player.getWorldPosition(target);
    }
    if (this.sceneManager && this.sceneManager.camera) {
      return this.sceneManager.camera.getWorldPosition(target);
    }
    return target.set(0, 1.6, 5);
  }

  setupInteractions() {
    this.lastMountToggleTime = 0;
    // Handle F key toggle for mounting/unmounting machinery
    this.player.onMachineryToggle = () => {
      const now = performance.now();
      if (now - (this.lastMountToggleTime || 0) < 400) return;
      this.lastMountToggleTime = now;

      if (this.player.mountedVehicle) {
        this.player.unmountVehicle();
        const telem = document.getElementById('hud-vehicle-telemetry');
        if (telem) telem.style.display = 'none';
        if (this.vrHUD && (this.iwsdk?.isInVR || this.isVRPreview)) {
          this.vrHUD.root.visible = true;
        }
      } else {
        // Find nearest vehicle using true world coordinates (resolves VR dolly + head position)
        const playerPos = this.getPlayerWorldPosition();
        const tractorPos = new THREE.Vector3();
        if (this.tractor.root) this.tractor.root.getWorldPosition(tractorPos);
        const harvesterPos = new THREE.Vector3();
        if (this.harvester.root) this.harvester.root.getWorldPosition(harvesterPos);

        const distT = playerPos.distanceTo(tractorPos);
        const distH = playerPos.distanceTo(harvesterPos);

        if (distT < distH && distT < 9.0) {
          this.player.mountVehicle(this.tractor, this.tractor.seatOffset);
          const telem = document.getElementById('hud-vehicle-telemetry');
          if (telem) telem.style.display = 'none'; // Keep cabin UI clean
          if (this.vrHUD) this.vrHUD.root.visible = false; // Hide VR HUD when in tractor
          const nameEl = document.getElementById('hud-vehicle-name');
          if (nameEl) nameEl.textContent = 'JOHN DEERE 8530 // 330 HP';
          if (!this.tractor.isEngineRunning) {
            this.tractor.toggleEngine();
          }
          this.progression.unlockAchievement('first_drive');
          if (this.missions.currentIndex === 2) {
            this.missions.nextMission(); // Advances to Scene 3 (Drive to 3rd Field) and awards +150 XP!
          } else if (this.missions.currentIndex < 2) {
            if (this.missions.currentIndex === 0) {
              this.progression.addXP(100);
            }
            this.progression.addXP(100); // Scene 1 XP
            this.missions.setMission(2);
            this.missions.nextMission(); // Awards Scene 2 XP (+150) and advances to Scene 3
          }
        } else if (distH <= distT && distH < 9.0) {
          this.player.mountVehicle(this.harvester, this.harvester.seatOffset);
          const telem = document.getElementById('hud-vehicle-telemetry');
          if (telem) telem.style.display = 'none'; // Keep cabin UI clean
          if (this.vrHUD) this.vrHUD.root.visible = false; // Hide VR HUD when in harvester
          const nameEl = document.getElementById('hud-vehicle-name');
          if (nameEl) nameEl.textContent = 'COMBINE HARVESTER // 450 HP';
          if (!this.harvester.isEngineRunning) {
            this.harvester.toggleEngine();
          }
          if (!this.harvester.isHeaderLowered) {
            this.harvester.toggleHeaderHeight();
          }
          if (!this.harvester.isMechanismActive) {
            this.harvester.toggleMechanism();
          }
          if (this.missions.currentIndex === 9) {
            this.missions.nextMission(); // Proceed to Harvesting mission
          }
        }
      }
    };

    // Handle H key for implement attach / detach
    this.player.onHitchToggle = () => {
      this.toggleImplementHitch();
    };

    // Handle G key for implement / header height toggle
    this.player.onPlowToggle = () => {
      if (this.player.mountedVehicle === this.tractor && this.cultivator) {
        this.cultivator.togglePlowHeight();
      } else if (this.player.mountedVehicle === this.harvester && this.harvester) {
        this.harvester.toggleHeaderHeight();
        this.harvester.toggleMechanism();
      }
    };

    // Handle T key for Drone Multispectral NDVI Heatmap
    this.player.onNDVIToggle = () => {
      if (this.droneSystem) {
        this.droneSystem.toggleNDVIMode();
      }
    };

    // Wire up interactive clickable buttons in Vehicle Telemetry HUD
    const btnHitch = document.getElementById('btn-toggle-hitch');
    if (btnHitch) {
      btnHitch.addEventListener('click', () => this.toggleImplementHitch());
    }

    const btnCam = document.getElementById('btn-toggle-camera-view');
    if (btnCam) {
      btnCam.addEventListener('click', () => {
        if (this.player.mountedVehicle) {
          this.player.toggleCameraViewMode();
        }
      });
    }

    const btnPlow = document.getElementById('btn-toggle-plow-height');
    if (btnPlow) {
      btnPlow.addEventListener('click', () => {
        if (this.player.mountedVehicle === this.tractor && this.cultivator) {
          this.cultivator.togglePlowHeight();
        } else if (this.player.mountedVehicle === this.harvester && this.harvester) {
          this.harvester.toggleHeaderHeight();
          this.harvester.toggleMechanism();
        }
      });
    }

    const btnExit = document.getElementById('btn-exit-cabin');
    if (btnExit) {
      btnExit.addEventListener('click', () => {
        if (this.player.mountedVehicle) {
          this.player.onMachineryToggle();
        }
      });
    }

    // Quick Top-Bar Lighting & Atmosphere Preset Toggle
    const btnTime = document.getElementById('btn-toggle-time');
    if (btnTime) {
      const presets = ['afternoon', 'golden_hour', 'evening', 'midday'];
      let presetIdx = 0;
      btnTime.addEventListener('click', () => {
        presetIdx = (presetIdx + 1) % presets.length;
        this.setTimePreset(presets[presetIdx]);
      });
    }

    // Handle E key for tool interaction / plowing lever / planting / irrigation
    this.player.onInteractPressed = () => {
      if (this.player.mountedVehicle === this.tractor) {
        const tp = this.tractor.root.position;
        const pumpPos = (this.irrigation && this.irrigation.pumpPosition) || new THREE.Vector3(21.0, 0.12, 51.5);

        // Check if near water pump during irrigation mission
        if (tp.distanceTo(pumpPos) < 8.5) {
          if (this.irrigation) {
            const active = this.irrigation.toggleValve();
            if (active && this.missions.currentIndex === 6) {
              this.missions.nextMission();
            }
          }
          return;
        }

        if (this.missions.currentIndex === 5) {
          // Mission 5: Planting seeds into rows of 3rd field
          const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.tractor.root.quaternion);
          const seedPos = tp.clone().addScaledVector(forward, -2.5);
          this.planting.plantSeeds(seedPos);
          if (this.cultivator && !this.cultivator.isLowered) {
            this.cultivator.togglePlowHeight(true);
          }
          if (this.planting.field3PlantedCount >= 20) {
            this.missions.nextMission();
          }
        } else {
          // Toggle cultivator height
          if (this.cultivator) {
            this.cultivator.togglePlowHeight();
          }
        }
      } else if (this.player.mountedVehicle === this.harvester) {
        // Toggle header height / mechanism
        if (this.harvester) {
          this.harvester.toggleHeaderHeight();
          this.harvester.toggleMechanism();
        }
      } else {
        const playerPos = this.getPlayerWorldPosition();
        const pumpPos = (this.irrigation && this.irrigation.pumpPosition) || new THREE.Vector3(21.0, 0.12, 51.5);

        // Check if near irrigation pump
        if (playerPos.distanceTo(pumpPos) < 6.5) {
          if (this.irrigation) {
            const active = this.irrigation.toggleValve();
            if (active && this.missions.currentIndex === 6) {
              this.missions.nextMission();
            }
          }
          return;
        }

        // Check if in 3rd Field during planting mission
        if (this.missions.currentIndex === 5 && playerPos.x >= 0.0 && playerPos.x <= 44.0 && playerPos.z >= 47.0 && playerPos.z <= 80.0) {
          this.planting.plantSeeds(playerPos);
          if (this.planting.field3PlantedCount >= 20) {
            this.missions.nextMission();
          }
          return;
        }

        // Check if near Farmhouse Porch Door
        if (this.doorSystem && playerPos.distanceTo(this.doorSystem.doorCenter) < 3.2) {
          this.doorSystem.toggleDoor();
          return;
        }

        // Check if near Emergency Red Switch for Thermal Scanning
        if (this.droneSystem && this.droneSystem.redButtonPosition && playerPos.distanceTo(this.droneSystem.redButtonPosition) < 2.8) {
          this.droneSystem.pressThermalActivationButton();
          return;
        }

        // Check if near unsealed Geothermal Anomaly in Field 2
        if (this.droneSystem && this.droneSystem.isThermalScanningActive && !this.droneSystem.isSecretAnomalyDiscovered && playerPos.distanceTo(this.droneSystem.secretAnomalyPosition) < 4.5) {
          this.droneSystem.discoverAnomaly();
          return;
        }

        // Check if near Agricultural Drone Flight Console or Bio-Matrix Console
        const droneP1 = (this.droneSystem && this.droneSystem.consolePosition) || new THREE.Vector3(37.5, 1.4, 7.2);
        const droneP2 = (this.droneSystem && this.droneSystem.matrixConsolePosition) || new THREE.Vector3(38.45, 1.4, 8.15);
        if (this.droneSystem && (playerPos.distanceTo(droneP1) < 3.2 || playerPos.distanceTo(droneP2) < 3.2)) {
          this.droneSystem.toggleFlight();
          this.updateDroneHUDWidget();
          return;
        }
      }
    };

    // Wire HUD Drone Quick-Launch / Land button
    const btnDrone = document.getElementById('btn-hud-drone-toggle');
    if (btnDrone) {
      btnDrone.addEventListener('click', () => {
        if (this.droneSystem) {
          this.droneSystem.toggleFlight();
          this.updateDroneHUDWidget();
        }
      });
    }

    // Wire HUD Drone Multispectral NDVI Heatmap button
    const btnNDVI = document.getElementById('btn-hud-ndvi-toggle');
    if (btnNDVI) {
      btnNDVI.addEventListener('click', () => {
        if (this.droneSystem) {
          this.droneSystem.toggleNDVIMode();
        }
      });
    }


    // Hook Precision Ag Anomaly Discovery Callback
    if (this.droneSystem) {
      this.droneSystem.onAnomalyDiscovered = () => {
        this.economy.addMoney(2000);
        this.progression.addXP(350);

        if (this.progression && this.progression.unlockAchievement) {
          this.progression.unlockAchievement('drone_surveyor');
        }

        if (this.audio && this.audio.playLevelUp) {
          this.audio.playLevelUp();
        }

        const toast = document.getElementById('hud-instructor-toast');
        const toastText = document.getElementById('hud-instructor-text');
        if (toast && toastText) {
          toastText.innerHTML = '🌟 <strong>PRECISION AG DISCOVERY:</strong> AG-Drone multispectral sensors discovered an <em>Ancient Glacial Bio-Mineral Vein</em> in Sector 2! Crop vitality boosted to 125%! <strong>(+$2,000 Capital & +350 XP awarded)</strong>';
          toast.style.display = 'flex';
          setTimeout(() => {
            if (toast) toast.style.display = 'none';
          }, 10000);
        }
        if (this.vrHUD) {
          this.vrHUD.showInstructorToast('🌟 PRECISION AG DISCOVERY: Ancient Glacial Bio-Mineral Vein found! (+$2,000 Capital & +350 XP)', 10.0);
        }
      };
    }

    // Bind Meta Quest 3S VR Controller Buttons & Session Listeners
    this.setupVRBindings();
  }

  setupVRBindings() {
    this.isVRPreview = false;

    // 1. WebXR Session State Change Handler
    this.iwsdk.onSessionChange = (isInVR) => {
      this.isInVR = isInVR;
      console.log('WebXR Session State Changed — isInVR:', isInVR);
      this.updateControlsDisplay(isInVR);
      if (this.vrHUD) {
        this.vrHUD.root.visible = Boolean(isInVR || this.isVRPreview);
      }
      if (this.worldUI) {
        this.worldUI.renderBillboardCanvas(isInVR);
      }
      if (this.doorSystem) {
        this.doorSystem.renderPromptCanvas(isInVR);
      }
      const textEl = document.getElementById('btn-hud-vr-text');
      if (textEl) {
        textEl.textContent = isInVR ? 'VR Active' : 'VR Mode';
      }
    };

    // 2. Controller Gamepad Button Action Dispatcher (Meta Quest 3S)
    this.iwsdk.onButtonPress = (hand, buttonName) => {
      // 0. Quiz Controller Interception (Meta Quest 3S)
      if (this.quiz && this.quiz.isOpen) {
        if (this.quiz.isAnswered) {
          if (buttonName === 'primary' || buttonName === 'secondary' || buttonName === 'trigger' || buttonName === 'grip') {
            this.quiz.closeQuiz();
            this.iwsdk.triggerHaptic(hand, 0.7, 30);
            return;
          }
        } else {
          if (hand === 'right' && buttonName === 'primary') { // A -> Option A
            this.quiz.selectAnswerIndex(0);
            this.iwsdk.triggerHaptic(hand, 0.8, 35);
            return;
          } else if (hand === 'right' && buttonName === 'secondary') { // B -> Option B
            this.quiz.selectAnswerIndex(1);
            this.iwsdk.triggerHaptic(hand, 0.8, 35);
            return;
          } else if (hand === 'left' && buttonName === 'primary') { // X -> Option C
            this.quiz.selectAnswerIndex(2);
            this.iwsdk.triggerHaptic(hand, 0.8, 35);
            return;
          } else if (hand === 'left' && buttonName === 'secondary') { // Y -> Option D
            this.quiz.selectAnswerIndex(3);
            this.iwsdk.triggerHaptic(hand, 0.8, 35);
            return;
          }
        }
      }

      // 0b. If mounted in any vehicle and quiz is NOT open, A button or Grip immediately exits the cabin!
      if (this.player.mountedVehicle && !(this.quiz && this.quiz.isOpen)) {
        if ((hand === 'right' && buttonName === 'primary') || buttonName === 'grip') {
          this.player.onMachineryToggle(); // Exit cabin
          this.iwsdk.triggerHaptic(hand, 0.8, 35);
          return;
        }
      }

      const playerPos = this.getPlayerWorldPosition();

      // Proximity positions for vehicles and implements
      const tp = new THREE.Vector3();
      if (this.tractor && this.tractor.root) this.tractor.root.getWorldPosition(tp);
      const hp = new THREE.Vector3();
      if (this.harvester && this.harvester.root) this.harvester.root.getWorldPosition(hp);
      const cp = new THREE.Vector3();
      if (this.cultivator && this.cultivator.root) this.cultivator.root.getWorldPosition(cp);
      const trp = new THREE.Vector3();
      if (this.trolley && this.trolley.root) this.trolley.root.getWorldPosition(trp);

      const distT = playerPos.distanceTo(tp);
      const distH = playerPos.distanceTo(hp);

      // Grip button also allows boarding/unmounting vehicles
      if (buttonName === 'grip') {
        if (distT < distH && distT < 9.0) {
          this.player.onMachineryToggle();
          this.iwsdk.triggerHaptic(hand, 0.85, 40);
          return;
        } else if (distH <= distT && distH < 9.0) {
          this.player.onMachineryToggle();
          this.iwsdk.triggerHaptic(hand, 0.85, 40);
          return;
        }
      }

      // 1. Right Primary: 'A' Button (Cabin Mount/Unmount, Door, Drone, Hitching)
      if (hand === 'right' && buttonName === 'primary') {
        // Farmhouse Door
        if (this.doorSystem && playerPos.distanceTo(this.doorSystem.doorCenter) < 3.2) {
          this.doorSystem.toggleDoor();
          this.doorSystem.renderPromptCanvas(true);
          this.iwsdk.triggerHaptic(hand, 0.7, 30);
          return;
        }

        // Drone consoles
        const droneP1 = (this.droneSystem && this.droneSystem.consolePosition) || new THREE.Vector3(37.5, 1.4, 7.2);
        const droneP2 = (this.droneSystem && this.droneSystem.matrixConsolePosition) || new THREE.Vector3(38.45, 1.4, 8.15);
        if (this.droneSystem && (playerPos.distanceTo(droneP1) < 3.2 || playerPos.distanceTo(droneP2) < 3.2)) {
          this.droneSystem.toggleFlight();
          this.updateDroneHUDWidget();
          this.iwsdk.triggerHaptic(hand, 0.7, 30);
          return;
        }

        // Cabin boarding priority: If near tractor or harvester, board directly into cabin!
        if (distT < distH && distT < 9.0) {
          this.player.onMachineryToggle();
          this.iwsdk.triggerHaptic(hand, 0.85, 40);
          return;
        } else if (distH <= distT && distH < 9.0) {
          this.player.onMachineryToggle();
          this.iwsdk.triggerHaptic(hand, 0.85, 40);
          return;
        }

        // Implement / Trailer Hitching check (when not boarding cabin)
        if (playerPos.distanceTo(cp) < 4.5 || (distT < 5.0 && this.tractor && this.tractor.attachedImplement)) {
          this.toggleImplementHitch();
          this.iwsdk.triggerHaptic(hand, 0.9, 45);
          return;
        }
        if (playerPos.distanceTo(trp) < 5.0) {
          this.toggleImplementHitch();
          this.iwsdk.triggerHaptic(hand, 0.9, 45);
          return;
        }

        this.player.onInteractPressed();
        this.iwsdk.triggerHaptic(hand, 0.6, 25);
        return;
      }

      // 2. Right Secondary: 'B' Button (Lower/Raise Plow, Pump Valve, Plant Seeds)
      if (hand === 'right' && buttonName === 'secondary') {
        if (this.player.mountedVehicle) {
          this.player.onPlowToggle();
          this.iwsdk.triggerHaptic(hand, 0.8, 35);
          return;
        }

        // Water pump valve
        const pumpPos = (this.irrigation && this.irrigation.pumpPosition) || new THREE.Vector3(21.0, 0.12, 51.5);
        if (playerPos.distanceTo(pumpPos) < 6.5) {
          if (this.irrigation) {
            const active = this.irrigation.toggleValve();
            if (active && this.missions.currentIndex === 6) {
              this.missions.nextMission();
            }
          }
          this.iwsdk.triggerHaptic(hand, 0.8, 35);
          return;
        }

        // Field 3 seed planting
        if (this.missions.currentIndex === 5) {
          this.planting.plantSeeds(playerPos);
          if (this.planting.field3PlantedCount >= 20) {
            this.missions.nextMission();
          }
          this.iwsdk.triggerHaptic(hand, 0.6, 25);
          return;
        }

        this.player.onInteractPressed();
        this.iwsdk.triggerHaptic(hand, 0.6, 25);
        return;
      }

      // 3. Left Primary: 'X' Button (Camera POV toggle)
      if (hand === 'left' && buttonName === 'primary') {
        this.player.toggleCameraViewMode();
        this.iwsdk.triggerHaptic(hand, 0.5, 20);
        if (this.audio) this.audio.playUIClick();
        return;
      }

      // 4. Left Secondary: 'Y' Button (Dashboard OS & Wrist Tablet)
      if (hand === 'left' && buttonName === 'secondary') {
        this.dashboard.toggle();
        this.iwsdk.triggerHaptic(hand, 0.6, 25);
        if (this.audio) this.audio.playUIClick();
        return;
      }

      // 5. Thumbstick Click
      if (buttonName === 'thumbstickPress') {
        if (hand === 'left') {
          // Left stick click: sprint toggle
          this.player.keys.sprint = !this.player.keys.sprint;
          this.iwsdk.triggerHaptic(hand, 0.4, 20);
        } else if (hand === 'right') {
          // Right stick click: cycle POV
          this.player.toggleCameraViewMode();
          this.iwsdk.triggerHaptic(hand, 0.4, 20);
        }
        return;
      }
    };

    // Header VR Toggle Button
    const btnHudVR = document.getElementById('btn-hud-vr-toggle');
    if (btnHudVR) {
      btnHudVR.addEventListener('click', async () => {
        if (navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr').catch(() => false))) {
          await this.iwsdk.enterVR();
        } else {
          // Toggle preview mode on HUD & 3D Billboard
          this.isVRPreview = !this.isVRPreview;
          this.updateControlsDisplay(this.isVRPreview);
          if (this.vrHUD) {
            this.vrHUD.root.visible = this.isVRPreview;
          }
          if (this.worldUI) {
            this.worldUI.renderBillboardCanvas(this.isVRPreview);
          }
          if (this.doorSystem) {
            this.doorSystem.renderPromptCanvas(this.isVRPreview);
          }
          const textEl = document.getElementById('btn-hud-vr-text');
          if (textEl) textEl.textContent = this.isVRPreview ? 'VR (Active)' : 'VR Mode';
        }
      });
    }
  }

  setupVRInteractables() {
    if (!this.vrInteraction) return;

    // 1. John Deere 8530 Tractor
    if (this.tractor && this.tractor.root) {
      this.vrInteraction.registerInteractable(this.tractor.root, {
        type: 'tractor_cabin',
        radius: 8.5,
        hoverLabel: 'Board John Deere 8530 Cabin (A / Grip)',
        onInteract: () => this.player.onMachineryToggle()
      });
    }

    // 2. Combine Harvester
    if (this.harvester && this.harvester.root) {
      this.vrInteraction.registerInteractable(this.harvester.root, {
        type: 'harvester_cabin',
        radius: 9.0,
        hoverLabel: 'Board Combine Harvester (A / Grip)',
        onInteract: () => this.player.onMachineryToggle()
      });
    }

    // 3. Heavy Field Cultivator Plow
    if (this.cultivator && this.cultivator.root) {
      this.vrInteraction.registerInteractable(this.cultivator.root, {
        type: 'cultivator_plow',
        radius: 3.5,
        hoverLabel: 'Lower / Lift Cultivator Plow (B)',
        onInteract: () => this.player.onPlowToggle()
      });
    }

    // 4. Farmhouse Porch Door
    if (this.doorSystem && this.doorSystem.root) {
      this.vrInteraction.registerInteractable(this.doorSystem.root, {
        type: 'farmhouse_door',
        radius: 3.2,
        hoverLabel: 'Open / Close Farmhouse Door (A / Grip)',
        onInteract: () => {
          this.doorSystem.toggleDoor();
          this.doorSystem.renderPromptCanvas(Boolean(this.iwsdk?.isInVR || this.isVRPreview));
        }
      });
    }

    // 5. Agricultural Drone Console & Pad
    if (this.droneSystem && this.droneSystem.droneRoot) {
      this.vrInteraction.registerInteractable(this.droneSystem.droneRoot, {
        type: 'drone_system',
        radius: 3.5,
        hoverLabel: 'Launch / Recall Survey Drone (A)',
        onInteract: () => {
          this.droneSystem.toggleFlight();
          this.updateDroneHUDWidget();
        }
      });
      if (this.droneSystem.matrixConsoleGroup) {
        this.vrInteraction.registerInteractable(this.droneSystem.matrixConsoleGroup, {
          type: 'drone_biomatrix',
          radius: 2.5,
          hoverLabel: 'View Bio-Matrix Telemetry (A)',
          onInteract: () => {
            this.droneSystem.toggleFlight();
            this.updateDroneHUDWidget();
          }
        });
      }
    }

    // 6. Master Briefing Station Billboard in Yard
    if (this.worldUI && this.worldUI.billboardStation) {
      this.vrInteraction.registerInteractable(this.worldUI.billboardStation, {
        type: 'billboard_station',
        radius: 4.5,
        hoverLabel: 'Briefing Station Terminal',
        onInteract: () => {
          if (this.audio) this.audio.playUIClick();
          this.worldUI.renderBillboardCanvas(Boolean(this.iwsdk?.isInVR || this.isVRPreview));
        }
      });
    }



    // 8. Emergency Red Switch for Thermal Scanning
    if (this.droneSystem && this.droneSystem.redButtonGroup) {
      this.vrInteraction.registerInteractable(this.droneSystem.redButtonGroup, {
        type: 'thermal_switch',
        radius: 2.2,
        hoverLabel: 'Press Emergency Red Switch (Thermal Scanning)',
        onInteract: () => {
          this.droneSystem.pressThermalActivationButton();
        }
      });
    }
  }

  updateControlsDisplay(isInVR) {
    const matrixEl = document.getElementById('hud-step-key-matrix');
    const guideTextEl = document.getElementById('hud-step-guide-text');
    const hitchBtn = document.getElementById('btn-toggle-hitch');
    const camBtn = document.getElementById('btn-toggle-camera-view');
    const plowBtn = document.getElementById('btn-toggle-plow-height');
    const exitBtn = document.getElementById('btn-exit-cabin');
    const dashBtn = document.getElementById('btn-toggle-dashboard');

    if (isInVR) {
      // 1. Update Key Matrix (Image 2) to VR Controls
      if (matrixEl) {
        matrixEl.innerHTML = `
          <span class="key-chip"><kbd class="vr-badge">🕹️ L-Stick</kbd> Drive / Walk</span>
          <span class="key-chip"><kbd class="vr-badge">🔘 A</kbd> Cabin</span>
          <span class="key-chip"><kbd class="vr-badge">🔘 X</kbd> Camera POV</span>
          <span class="key-chip"><kbd class="vr-badge">🔘 A</kbd> Hitch Plow</span>
          <span class="key-chip"><kbd class="vr-badge">🔘 B</kbd> Lower Plow</span>
          <span class="key-chip"><kbd class="vr-badge">🔘 Y</kbd> Wrist Tablet</span>
          <span class="key-chip"><kbd class="vr-badge">🕹️ R-Stick</kbd> Turn / Teleport</span>
          <span class="key-chip"><kbd class="vr-badge">✊ Grip</kbd> Grab & Board</span>
        `;
      }

      // 2. Telemetry and action buttons to VR badges
      if (dashBtn) dashBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg> Tablet <kbd class="kbd-hint vr-badge">Y</kbd>`;
      if (camBtn) camBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Camera POV <kbd class="vr-badge">X</kbd>`;
      if (hitchBtn) {
        const isAtt = this.tractor && this.tractor.attachedImplement;
        const isTrolley = isAtt && this.tractor.attachedImplement.isTrolley;
        hitchBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> ${isAtt ? 'Detach' : 'Attach'} ${isTrolley ? 'Trolley' : 'Implement'} <kbd class="vr-badge">A</kbd>`;
      }
      if (plowBtn) {
        plowBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Lower/Raise <kbd class="vr-badge">B</kbd>`;
      }
      if (exitBtn) {
        exitBtn.innerHTML = `Exit Cabin <kbd class="vr-badge">A</kbd>`;
      }

      // Update active guide text to VR wording
      if (guideTextEl && this.missions && this.missions.currentScene) {
        const idx = this.missions.currentIndex;
        if (idx === 1) {
          guideTextEl.textContent = 'STEP 2: Follow the yellow light to your green tractor. Press [A] button or Grip door handle to board!';
        } else if (idx === 2) {
          guideTextEl.textContent = 'STEP 3: Push Left Stick forward to drive. Press [A] button to hitch plow / exit.';
        } else if (idx === 4) {
          guideTextEl.textContent = 'STEP 5: Drive through Field 3 with Left Stick. Press [B] button to lower cultivator plow.';
        } else if (idx === 6) {
          guideTextEl.textContent = 'STEP 7: Walk to water pump in Field 3 and press [B] or Grip valve to start irrigation.';
        }
      }
    } else {
      // Revert to PC Controls (Desktop)
      if (matrixEl) {
        matrixEl.innerHTML = `
          <span class="key-chip"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Drive</span>
          <span class="key-chip"><kbd>F</kbd> Cabin</span>
          <span class="key-chip"><kbd>C</kbd> / <kbd>V</kbd> Camera POV</span>
          <span class="key-chip"><kbd>H</kbd> Hitch Plow</span>
          <span class="key-chip"><kbd>E</kbd> Lower Plow</span>
          <span class="key-chip"><kbd>Tab</kbd> Telemetry</span>
        `;
      }
      if (dashBtn) dashBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg> Dashboard <kbd class="kbd-hint">Tab</kbd>`;
      if (camBtn) camBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Camera POV <kbd>C / V</kbd>`;
      if (hitchBtn) {
        const isAtt = this.tractor && this.tractor.attachedImplement;
        const isTrolley = isAtt && this.tractor.attachedImplement.isTrolley;
        hitchBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> ${isAtt ? 'Detach' : 'Attach'} ${isTrolley ? 'Trolley' : 'Implement'} <kbd>H</kbd>`;
      }
      if (plowBtn) {
        plowBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Lower/Raise <kbd>E</kbd>`;
      }
      if (exitBtn) {
        exitBtn.innerHTML = `Exit Cabin <kbd>F</kbd>`;
      }
      if (guideTextEl && this.missions && this.missions.currentScene) {
        guideTextEl.textContent = this.missions.currentScene.step || this.missions.currentScene.hint;
      }
    }
  }

  updateDroneHUDWidget() {
    const statusEl = document.getElementById('hud-drone-status');
    const textEl = document.getElementById('btn-hud-drone-text');
    if (!this.droneSystem) return;
    const isFlying = this.droneSystem.state !== 'LANDED';
    if (statusEl) {
      statusEl.textContent = isFlying ? '● MISSION ACTIVE' : '○ STANDBY ON PAD';
      statusEl.className = isFlying ? 'drone-status-tag status-active' : 'drone-status-tag';
    }
    if (textEl) {
      textEl.textContent = isFlying ? 'Recall & Land Drone' : 'Launch Crop Survey';
    }
  }

  toggleImplementHitch() {
    if (!this.tractor) return;
    if (this.tractor.attachedImplement) {
      this.tractor.detachImplement();
    } else {
      // Find closest candidate implement nearby (cultivator or grain trolley)
      const tp = new THREE.Vector3();
      this.tractor.root.getWorldPosition(tp);

      let closestCandidate = null;
      let closestDist = 14.0;

      // Check cultivator
      if (this.cultivator && this.cultivator.root && !this.cultivator.isAttached) {
        const cp = new THREE.Vector3();
        this.cultivator.root.getWorldPosition(cp);
        const dist = tp.distanceTo(cp);
        if (dist < closestDist) {
          closestDist = dist;
          closestCandidate = this.cultivator;
        }
      }

      // Check trolley trailer
      if (this.trolley && this.trolley.root && !this.trolley.isAttached) {
        const trp = new THREE.Vector3();
        this.trolley.root.getWorldPosition(trp);
        const dist = tp.distanceTo(trp);
        if (dist < closestDist) {
          closestDist = dist;
          closestCandidate = this.trolley;
        }
      }

      if (closestCandidate) {
        this.tractor.attachImplement(closestCandidate);
      }
    }
  }

  setupRigidObstacles() {
    // Rigid obstacle pushback collisions for the player removed per user request so player is never stuck anywhere

    // 4. House and pavilion player collision barriers removed per user request so player can walk freely everywhere
    // (Tractor collision barriers remain intact below so machinery cannot breach the house)

    // 6. Tractor Obstacles (Physics barriers preventing tractor from driving into farmhouse interior)
    const tractorObstacles = [
      // Envelopes farmhouse interior only, leaving pavilions, yard, driveway and market pavilion completely unobstructed
      { name: 'TractorBlock_Farmhouse', minX: -6.0, maxX: 8.5, minZ: -20.0, maxZ: 3.5 }
    ];

    if (this.tractor) {
      this.tractor.setObstacles(tractorObstacles);
    }

    console.log('Rigid collision barriers active for tractor protecting farmhouse.');
  }

  setupWaypointBeacon() {
    this.waypointGroup = new THREE.Group();
    this.waypointGroup.name = 'ObjectiveWaypointBeacon';

    // 1. Concentric pulsing ground rings
    const ringGeo = new THREE.RingGeometry(0.8, 1.1, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    this.waypointRing = new THREE.Mesh(ringGeo, ringMat);
    this.waypointRing.position.y = 0.05;
    this.waypointGroup.add(this.waypointRing);

    // Inner glowing disc
    const innerGeo = new THREE.CircleGeometry(0.78, 32);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });
    this.waypointInnerDisc = new THREE.Mesh(innerGeo, innerMat);
    this.waypointInnerDisc.position.y = 0.04;
    this.waypointGroup.add(this.waypointInnerDisc);

    // 2. Vertical radiant light beam pillar
    const beamGeo = new THREE.CylinderGeometry(0.18, 0.35, 14.0, 16, 1, true);
    beamGeo.translate(0, 7.0, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.waypointBeam = new THREE.Mesh(beamGeo, beamMat);
    this.waypointGroup.add(this.waypointBeam);

    // 3. Hovering downward 3D chevron arrow
    const chevronGeo = new THREE.ConeGeometry(0.35, 0.7, 4);
    chevronGeo.rotateX(Math.PI);
    const chevronMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.8
    });
    this.waypointChevron = new THREE.Mesh(chevronGeo, chevronMat);
    this.waypointChevron.position.y = 2.2;
    this.waypointGroup.add(this.waypointChevron);

    // 4. Floating 3D objective label canvas
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    this.waypointLabelCanvas = canvas;
    this.waypointLabelCtx = ctx;

    const texture = new THREE.CanvasTexture(canvas);
    this.waypointLabelTexture = texture;

    const labelGeo = new THREE.PlaneGeometry(1.8, 0.45);
    const labelMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.waypointLabelMesh = new THREE.Mesh(labelGeo, labelMat);
    this.waypointLabelMesh.position.y = 2.9;
    this.waypointGroup.add(this.waypointLabelMesh);

    this.sceneManager.scene.add(this.waypointGroup);
    this.updateWaypointTarget(0);
  }

  updateWaypointLabel(text) {
    const ctx = this.waypointLabelCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 128);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 96, 20);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 30px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 72);

    this.waypointLabelTexture.needsUpdate = true;
  }

  updateWaypointTarget(missionIndex) {
    if (!this.waypointGroup) return;

    let targetPos = new THREE.Vector3(0, 0, 2.5);
    let label = 'BRIEFING BOARD';

    switch (missionIndex) {
      case 0:
        targetPos.set(1.6, 0.0, 2.2);
        label = 'BRIEFING BOARD';
        break;
      case 1:
      case 2:
        if (this.tractor && this.tractor.root) {
          const tp = new THREE.Vector3();
          this.tractor.root.getWorldPosition(tp);
          const doorOffset = new THREE.Vector3(2.2, 0, 0.2).applyQuaternion(this.tractor.root.quaternion);
          targetPos.copy(tp).add(doorOffset);
        } else {
          targetPos.set(-34.5, 0.0, 6.2);
        }
        label = 'TRACTOR CABIN [F]';
        break;
      case 3:
        targetPos.set(21.0, 0.0, 52.0);
        label = '3RD FIELD ENTRANCE';
        break;
      case 4:
        targetPos.set(21.0, 0.0, 63.0);
        label = 'PLOW EMPTY FIELD [E]';
        break;
      case 5:
        targetPos.set(21.0, 0.0, 63.0);
        label = 'PLANT SEEDS [E]';
        break;
      case 6:
        targetPos.set(21.0, 0.0, 51.5);
        label = 'FIELD 3 WATER PUMP [E]';
        break;
      case 7:
        targetPos.set(21.0, 0.0, 63.0);
        label = 'WATCH CROPS GROW (5x/10x)';
        break;
      case 8:
        targetPos.set(21.0, 0.0, 63.0);
        label = 'GOLDEN CROPS READY';
        break;
      case 9:
        if (this.harvester && this.harvester.root) {
          const hp = new THREE.Vector3();
          this.harvester.root.getWorldPosition(hp);
          const doorOffset = new THREE.Vector3(3.4, 0, 0.5).applyQuaternion(this.harvester.root.quaternion);
          targetPos.copy(hp).add(doorOffset);
        } else {
          targetPos.set(-32.5, 0.0, -4.55);
        }
        label = 'HARVESTER CABIN [F]';
        break;
      case 10:
        targetPos.set(21.0, 0.0, 63.0);
        label = 'CUT CROPS WITH HARVESTER';
        break;
      case 11:
        targetPos.set(16.0, 0.0, 14.0);
        label = 'GRAIN MARKET DROP-OFF';
        break;
      case 12:
        targetPos.set(1.6, 0.0, 3.5);
        label = 'FARMER QUIZ STATION';
        break;
      case 13:
        targetPos.set(37.5, 0.0, 7.2);
        label = 'DRONE FLIGHT STATION [E]';
        break;
      default:
        targetPos.set(0.0, 0.0, 5.0);
        label = 'MASTER FARMER!';
        break;
    }

    this.waypointGroup.position.copy(targetPos);
    this.updateWaypointLabel(label);
  }

  setTimeScale(scale) {
    if (this.crops) this.crops.setTimeScale(scale);
    if (this.dayNight) this.dayNight.timeScale = scale;
    const el = document.getElementById('hud-timescale');
    if (el) el.textContent = `${scale}x`;
    if (this.audio) this.audio.playUIClick();
  }

  setTimePreset(preset) {
    if (this.dayNight) {
      this.dayNight.setPreset(preset);
      const timeEl = document.getElementById('hud-time');
      if (timeEl) timeEl.textContent = this.dayNight.getFormattedTime();
    } else if (this.sceneManager) {
      this.sceneManager.setLightingPreset(preset);
    }
    const labelEl = document.getElementById('btn-hud-time-label');
    if (labelEl) {
      const names = {
        afternoon: 'Sunset Evening',
        golden_hour: 'Golden Hour',
        evening: 'Evening',
        midday: 'Midday'
      };
      labelEl.textContent = names[preset] || 'Sunset Evening';
    }
    if (this.audio) this.audio.playUIClick();
  }

  updateHUDMission(scene) {
    const totalScenes = (this.missions && this.missions.scenes) ? this.missions.scenes.length : 15;
    const numEl = document.getElementById('hud-mission-number');
    const titleEl = document.getElementById('hud-mission-title');
    const objEl = document.getElementById('hud-mission-objective');
    const fillEl = document.getElementById('hud-mission-progress-fill');
    const stepEl = document.getElementById('hud-mission-step-text');
    const xpEl = document.getElementById('hud-mission-xp-reward');
    const bannerEl = document.getElementById('hud-step-guide-text');

    if (numEl) numEl.textContent = `SCENE ${String(scene.index + 1).padStart(2, '0')} / ${totalScenes}`;
    if (titleEl) titleEl.textContent = scene.title;
    if (objEl) objEl.textContent = scene.objective;
    if (fillEl) fillEl.style.width = `${((scene.index + 1) / totalScenes) * 100}%`;
    if (stepEl) stepEl.textContent = scene.step || scene.hint;
    if (xpEl) xpEl.textContent = `+${scene.xpReward} XP`;
    if (bannerEl) bannerEl.textContent = scene.step || scene.hint;

    const isVR = Boolean(this.iwsdk?.isInVR || this.isVRPreview);
    this.updateControlsDisplay(isVR);

    // Update In-Headset VR HUD Mission Directive Card
    if (this.vrHUD) {
      this.vrHUD.updateMission(scene, totalScenes);
    }


  }

  animate(time, frame) {
    const delta = Math.min(this.clock.getDelta(), 0.1);

    try {
      // 0. Scene 0 auto-advancement when player approaches Briefing Station
      if (this.missions && this.missions.currentIndex === 0) {
        const playerPos = this.getPlayerWorldPosition();
        if (playerPos.distanceTo(new THREE.Vector3(1.6, 1.6, 2.2)) < 3.5) {
          this.missions.nextMission();
        }
      }

      // 1. Scene 1 auto-advancement when player approaches Green Tractor
      if (this.missions && this.missions.currentIndex === 1) {
        const playerPos = this.getPlayerWorldPosition();
        const tractorPos = new THREE.Vector3();
        if (this.tractor && this.tractor.root) this.tractor.root.getWorldPosition(tractorPos);
        else tractorPos.set(-34.5, 0.0, 6.2);
        if (playerPos.distanceTo(tractorPos) < 5.0) {
          this.missions.nextMission(); // Awards +100 XP, advances to Scene 2 (Press F to drive)
        }
      }

      // 3. Scene 3 auto-advancement: Driving tractor and plow to yellow beacon at 3rd Field entrance
      if (this.missions && this.missions.currentIndex === 3) {
        const tractorPos = new THREE.Vector3();
        if (this.tractor && this.tractor.root) {
          this.tractor.root.getWorldPosition(tractorPos);
        } else {
          tractorPos.copy(this.getPlayerWorldPosition());
        }
        const beaconPos = new THREE.Vector3(21.0, 0.0, 52.0);
        const distToBeacon = tractorPos.distanceTo(beaconPos);
        const inField3 = (tractorPos.x >= 0.0 && tractorPos.x <= 44.0 && tractorPos.z >= 48.0 && tractorPos.z <= 78.0);
        if (distToBeacon < 8.5 || inField3) {
          this.missions.nextMission(); // Completes task! Awards +125 XP! Fanfare plays! Advances to Scene 4!
        }
      }

      // 6. Scene 6 auto-advancement: Water crops at Field 3 pump
      if (this.missions && this.missions.currentIndex === 6 && !this.missions.isWaitingForQuiz && !(this.quiz && this.quiz.isOpen)) {
        const playerPos = this.getPlayerWorldPosition();
        const pumpPos = (this.irrigation && this.irrigation.pumpPosition) || new THREE.Vector3(21.0, 0.12, 51.5);
        if (this.irrigation && (this.irrigation.isActive || playerPos.distanceTo(pumpPos) < 4.0)) {
          if (!this.irrigation.isActive) {
            this.irrigation.toggleValve();
          }
          this.missions.nextMission(); // Awards +125 XP, triggers irrigation quiz, advances to Scene 7!
        }
      }

      // 7. Scene 7 auto-advancement: Crops growing progression check
      if (this.missions && this.missions.currentIndex === 7 && this.crops) {
        if (this.crops.field3Growth >= 65 || (this.crops.field3Crops.length > 0 && this.crops.field3Crops.every(c => c.growth >= 65))) {
          this.missions.nextMission(); // Awards +125 XP, advances to Scene 8 (Inspect ready golden crops)
        }
      }

      // 8. Scene 8 auto-advancement: Inspect ready crops check
      if (this.missions && this.missions.currentIndex === 8) {
        const playerPos = this.getPlayerWorldPosition();
        const field3Center = new THREE.Vector3(21.0, 0.0, 63.0);
        if (playerPos.distanceTo(field3Center) < 18.0) {
          this.missions.nextMission(); // Awards +125 XP, advances to Scene 9 (Climb into harvester)
        }
      }

      // 10. Scene 10 auto-advancement: Harvest golden crops / Touch waypoint beacon
      if (this.missions && this.missions.currentIndex === 10) {
        const hPos = new THREE.Vector3();
        if (this.harvester && this.harvester.root) this.harvester.root.getWorldPosition(hPos);
        else hPos.copy(this.getPlayerWorldPosition());
        const pPos = this.getPlayerWorldPosition();

        const beaconPos1 = new THREE.Vector3(-20.0, 0.0, 45.0);
        const beaconPos2 = new THREE.Vector3(21.0, 0.0, 63.0);

        const distWest = Math.min(hPos.distanceTo(beaconPos1), pPos.distanceTo(beaconPos1));
        const distField3 = Math.min(hPos.distanceTo(beaconPos2), pPos.distanceTo(beaconPos2));
        const nearBeacon = distWest < 9.5 || distField3 < 9.5;
        const hasCollectedGrain = this.harvester && (this.harvester.collectedGrainKg >= 35 || this.harvester.harvestedAreaM2 >= 10);

        if (nearBeacon || hasCollectedGrain) {
          if (this.harvester) {
            this.harvester.collectedGrainKg = Math.max(300, this.harvester.collectedGrainKg);
            this.harvester.harvestedAreaM2 = Math.max(120, this.harvester.harvestedAreaM2);
          }
          const covEl = document.getElementById('hud-coverage-val');
          if (covEl) {
            covEl.innerHTML = `<span style="color:#22c55e; font-weight:700;">${Math.round(this.harvester ? this.harvester.collectedGrainKg : 300)} kg</span>`;
          }
          this.missions.nextMission(); // Completes task! Awards +200 XP! Plays fanfare! Advances to Scene 11 (Sell at Market)!
        }
      }

      // 11. Scene 11 auto-advancement: Sell grain at market pavilion check
      if (this.missions && this.missions.currentIndex === 11) {
        const hPos = (this.harvester && this.harvester.root) ? this.harvester.root.position : null;
        const tPos = (this.tractor && this.tractor.root) ? this.tractor.root.position : null;
        const pPos = this.getPlayerWorldPosition();
        const camPos = pPos;

        // Open drop-off delivery locations (Yard Driveway, Porch drop, and Farm Export Depot)
        const marketPos1 = new THREE.Vector3(16.0, 0.0, 14.0);  // Open yard delivery driveway
        const marketPos2 = new THREE.Vector3(13.5, 0.0, 3.0);   // Dining room / patio (legacy beacon position)
        const marketPos3 = new THREE.Vector3(30.0, 0.0, -3.0);  // Farm Export Depot
        const marketPos4 = new THREE.Vector3(11.8, 0.0, 6.12);  // Farmhouse Porch Door

        const dist = Math.min(
          pPos.distanceTo(marketPos1),
          pPos.distanceTo(marketPos2),
          pPos.distanceTo(marketPos3),
          pPos.distanceTo(marketPos4),
          camPos.distanceTo(marketPos1),
          camPos.distanceTo(marketPos2),
          camPos.distanceTo(marketPos3),
          camPos.distanceTo(marketPos4),
          hPos ? hPos.distanceTo(marketPos1) : 999,
          hPos ? hPos.distanceTo(marketPos2) : 999,
          hPos ? hPos.distanceTo(marketPos3) : 999,
          tPos ? tPos.distanceTo(marketPos1) : 999,
          tPos ? tPos.distanceTo(marketPos2) : 999,
          tPos ? tPos.distanceTo(marketPos3) : 999
        );

        if (dist < 20.0) {
          const soldKg = (this.harvester && this.harvester.collectedGrainKg > 0) ? this.harvester.collectedGrainKg : 300;
          const earnings = Math.max(750, Math.round(soldKg * 2.5));
          if (this.economy && typeof this.economy.earn === 'function') {
            this.economy.earn(earnings);
          } else if (this.economy && typeof this.economy.addMoney === 'function') {
            this.economy.addMoney(earnings);
          }
          if (this.harvester) {
            this.harvester.collectedGrainKg = 0;
            const covEl = document.getElementById('hud-coverage-val');
            if (covEl) covEl.textContent = 'Tank: 0%';
          }
          this.missions.nextMission(); // Awards +150 XP, advances to Scene 12 (Quiz)
        }
      }

      // 12. Scene 12 auto-advancement: Approach Briefing Station for Farmer Quiz
      if (this.missions && this.missions.currentIndex === 12 && !this.missions.isWaitingForQuiz && !(this.quiz && this.quiz.isOpen)) {
        const playerPos = this.getPlayerWorldPosition();
        const stationPos = new THREE.Vector3(1.6, 0.0, 3.5);
        if (playerPos.distanceTo(stationPos) < 6.0) {
          this.missions.nextMission(); // Triggers final quiz 'crop_rotation'!
        }
      }

      // 13. Scene 13 auto-advancement: Autonomous AG-Drone Crop Health Survey check
      if (this.missions && this.missions.currentIndex === 13) {
        if (this.droneSystem && (this.droneSystem.state === 'SURVEYING' || this.droneSystem.hasCompletedSurvey) && this.droneSystem.scanProgress >= 20) {
          this.progression.unlockAchievement('drone_surveyor');
          this.missions.nextMission(); // Completes task! Awards +250 XP! Fanfare plays! Advances to Master Farmer!
        }
      }

      // 1. Update Physics
      if (this.physics) {
        this.physics.update(delta);
      }

    // 2. Update Vehicle Mechanics
    if (this.player.mountedVehicle === this.tractor) {
      let throttle = 0;
      let steer = 0;

      if (this.iwsdk.isInVR) {
        const leftStick = this.iwsdk.inputStates.left.thumbstick;
        const rightStick = this.iwsdk.inputStates.right.thumbstick;
        const stickY = Math.abs(leftStick.y) > 0.08 ? leftStick.y : (Math.abs(rightStick.y) > 0.08 ? rightStick.y : 0);
        const stickX = Math.abs(leftStick.x) > 0.08 ? leftStick.x : (Math.abs(rightStick.x) > 0.08 ? rightStick.x : 0);
        throttle = -stickY;
        steer = stickX;
      } else {
        if (this.player.keys.forward) throttle = 1;
        if (this.player.keys.backward) throttle = -1;
        if (this.player.keys.left) steer = -1;
        if (this.player.keys.right) steer = 1;
      }

      this.tractor.update(delta, { throttle, steer, brake: false });

      // Update vehicle telemetry on HUD
      const tel = this.tractor.getTelemetry();
      const speedEl = document.getElementById('hud-speed-val');
      const rpmEl = document.getElementById('hud-rpm-val');
      const gearEl = document.getElementById('hud-gear-val');
      const covEl = document.getElementById('hud-coverage-val');
      if (speedEl) speedEl.innerHTML = `${tel.speed} <small>km/h</small>`;
      if (rpmEl) rpmEl.innerHTML = `${tel.rpm} <small>RPM</small>`;
      if (gearEl) gearEl.textContent = tel.gear;
      if (covEl) covEl.textContent = `${tel.coverage}%`;

      // Update Hitch Subsystem status and interactive button
      const hitchInd = document.getElementById('hud-hitch-indicator');
      const hitchBtn = document.getElementById('btn-toggle-hitch');
      if (hitchInd) {
        if (this.tractor.attachedImplement) {
          const isTrolley = this.tractor.attachedImplement.isTrolley;
          if (isTrolley) {
            const load = Math.round(this.trolley.currentLoadKg || 0);
            hitchInd.textContent = `ATTACHED · TROLLEY (${load} kg)`;
          } else {
            const isLow = this.cultivator && this.cultivator.isLowered;
            hitchInd.textContent = isLow ? 'ATTACHED · LOWERED' : 'ATTACHED · LIFTED';
          }
          hitchInd.className = 'subsystem-val status-connected';
          if (hitchBtn) hitchBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> Detach ${isTrolley ? 'Trolley' : 'Implement'} <kbd>H</kbd>`;
        } else {
          hitchInd.textContent = 'DISCONNECTED';
          hitchInd.className = 'subsystem-val status-disconnected';
          if (hitchBtn) hitchBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> Attach Implement / Trolley <kbd>H</kbd>`;
        }
      }

      const tp = this.tractor.root.position;
      const speedMs = this.tractor.speed / 3.6;
      const inField3 = (tp.x >= 0.0 && tp.x <= 44.0 && tp.z >= 47.0 && tp.z <= 80.0);

      // In Mission 4 & 5: If in Field 3 driving forward, auto-lower plow if attached and lifted
      if (inField3 && (this.missions.currentIndex === 4 || this.missions.currentIndex === 5)) {
        if (this.cultivator && this.tractor.attachedImplement === this.cultivator && !this.cultivator.isLowered && Math.abs(speedMs) > 0.05) {
          this.cultivator.togglePlowHeight(true);
        }
      }

      // In Mission 5: Auto-plant seeds while driving forward over Field 3!
      if (this.missions.currentIndex === 5 && this.planting && Math.abs(speedMs) > 0.1 && inField3) {
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.tractor.root.quaternion);
        const seedPos = tp.clone().addScaledVector(forward, -2.5);

        this.seedDropDist = (this.seedDropDist || 0) + Math.abs(speedMs) * delta;
        if (this.seedDropDist >= 1.2) {
          this.seedDropDist = 0;
          this.planting.plantSeeds(seedPos);
          if (this.planting.field3PlantedCount >= 20) {
            this.missions.nextMission(); // Advances to watering!
          }
        }
      }

      // Check 3rd field plowing & planting progression inside tractor
      if (this.missions.currentIndex === 4 && this.cultivator) {
        const prog = this.cultivator.getField3PlowingProgress();
        const covEl = document.getElementById('hud-coverage-val');
        if (covEl) {
          covEl.innerHTML = `<span style="color:#f59e0b; font-weight:700;">Plowed: ${prog.percent}%</span>`;
        }
        if (prog.isCompleted && !this.missions.isWaitingForQuiz && !(this.quiz && this.quiz.isOpen)) {
          this.missions.nextMission(); // Advances to planting seeds in 3rd field!
        }
      } else if (this.missions.currentIndex === 5 && this.planting) {
        const covEl = document.getElementById('hud-coverage-val');
        if (covEl) {
          covEl.innerHTML = `<span style="color:#22c55e; font-weight:700;">Seeds: ${this.planting.field3PlantedCount}/20</span>`;
        }
        if (this.planting.field3PlantedCount >= 20 && !this.missions.isWaitingForQuiz && !(this.quiz && this.quiz.isOpen)) {
          this.missions.nextMission(); // Advances to watering!
        }
      }

      // Update Camera POV Badge
      const povBadge = document.getElementById('hud-camera-pov-badge');
      if (povBadge) {
        const mode = this.player.cameraViewMode || 'THIRD_PERSON_GTA';
        if (mode === 'THIRD_PERSON_GTA') povBadge.textContent = '3RD PERSON (GTA CHASE)';
        else if (mode === 'THIRD_PERSON_HIGH') povBadge.textContent = '3RD PERSON (HIGH VIEW)';
        else povBadge.textContent = '1ST PERSON (CABIN)';
      }

      // Update In-Headset VR CommandCenter Gen 4 Telemetry
      if (this.vrHUD) {
        let cov = tel.coverage;
        if (this.missions.currentIndex === 4 && this.cultivator) {
          cov = this.cultivator.getField3PlowingProgress().percent;
        } else if (this.missions.currentIndex === 5 && this.planting) {
          cov = Math.round((this.planting.field3PlantedCount / 20) * 100);
        }
        let hitchStr = 'DISCONNECTED';
        if (this.tractor.attachedImplement) {
          hitchStr = this.tractor.attachedImplement.isTrolley ? 'ATTACHED (TROLLEY)' : 'ATTACHED (CULTIVATOR)';
        }
        const povStr = (this.player.cameraViewMode === 'FIRST_PERSON') ? '1ST PERSON (CABIN)' : '3RD PERSON';
        this.vrHUD.updateVehicleTelemetry({
          speed: tel.speed,
          rpm: tel.rpm,
          gear: tel.gear,
          coverage: cov,
          hitch: hitchStr,
          pov: povStr,
          hasImplement: Boolean(this.tractor.attachedImplement)
        }, true, 'JOHN DEERE 8530 // 330 HP');
      }
    } else if (this.player.mountedVehicle === this.harvester) {
      let throttle = 0;
      let steer = 0;

      if (this.iwsdk.isInVR) {
        const leftStick = this.iwsdk.inputStates.left.thumbstick;
        const rightStick = this.iwsdk.inputStates.right.thumbstick;
        const stickY = Math.abs(leftStick.y) > 0.08 ? leftStick.y : (Math.abs(rightStick.y) > 0.08 ? rightStick.y : 0);
        const stickX = Math.abs(leftStick.x) > 0.08 ? leftStick.x : (Math.abs(rightStick.x) > 0.08 ? rightStick.x : 0);
        throttle = -stickY;
        steer = stickX;
      } else {
        if (this.player.keys.forward) throttle = 1;
        if (this.player.keys.backward) throttle = -1;
        if (this.player.keys.left) steer = -1;
        if (this.player.keys.right) steer = 1;
      }

      this.harvester.update(delta, { throttle, steer });

      const tel = this.harvester.getTelemetry();
      const speedEl = document.getElementById('hud-speed-val');
      const covEl = document.getElementById('hud-coverage-val');
      if (speedEl) speedEl.innerHTML = `${tel.speed} <small>km/h</small>`;
      if (covEl) covEl.textContent = `Tank: ${tel.tankPercent}%`;

      // Crop harvesting section by section when combine harvester touches crops
      if (this.crops && (Math.abs(tel.speed) > 0.1 || this.harvester.isMechanismActive)) {
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.harvester.root.quaternion);
        const headerPos = this.harvester.root.position.clone().addScaledVector(forward, 3.8);
        headerPos.y = 0.5;

        const harvest = this.crops.harvestAtPosition(headerPos, 4.4, delta);
        if (harvest) {
          this.harvester.collectedGrainKg = Math.min(this.harvester.grainTankCapacityKg, this.harvester.collectedGrainKg + harvest.yieldKg);
          this.harvester.harvestedAreaM2 += harvest.yieldKg * 1.5;
          this.economy.earn(harvest.yieldKg * 0.5);
          this.progression.addXP(Math.round(harvest.yieldKg * 0.2));

          if (this.audio && this.audio.playWheatRustle) {
            this.audio.playWheatRustle();
          }

          if (covEl) {
            covEl.innerHTML = `<span style="color:#22c55e; font-weight:700;">${Math.round(this.harvester.collectedGrainKg)} kg</span>`;
          }

          if (this.missions.currentIndex === 10 && this.harvester.collectedGrainKg >= 35) {
            this.harvester.collectedGrainKg = Math.max(300, this.harvester.collectedGrainKg);
            this.missions.nextMission(); // Proceeds to Market!
          }
        }
      }

      const povBadge = document.getElementById('hud-camera-pov-badge');
      if (povBadge) {
        const mode = this.player.cameraViewMode || 'THIRD_PERSON_GTA';
        if (mode === 'THIRD_PERSON_GTA') povBadge.textContent = '3RD PERSON (GTA CHASE)';
        else if (mode === 'THIRD_PERSON_HIGH') povBadge.textContent = '3RD PERSON (HIGH VIEW)';
        else povBadge.textContent = '1ST PERSON (CABIN)';
      }

      // Update In-Headset VR CommandCenter Gen 4 Telemetry
      if (this.vrHUD) {
        const povStr = (this.player.cameraViewMode === 'FIRST_PERSON') ? '1ST PERSON (CABIN)' : '3RD PERSON';
        this.vrHUD.updateVehicleTelemetry({
          speed: tel.speed,
          rpm: 1850,
          gear: 'D',
          tankPercent: tel.tankPercent,
          hitch: 'COMBINE HEADER',
          pov: povStr,
          hasImplement: true
        }, true, 'COMBINE HARVESTER // 450 HP');
      }
    } else {
      // When player is on foot, tractor stays parked and stationary
      if (this.tractor) {
        this.tractor.update(delta, { throttle: 0, steer: 0, brake: true });
      }
      if (this.vrHUD) {
        this.vrHUD.updateVehicleTelemetry(null, false);
      }
    }

    // 3. Update Player Locomotion & Camera
    this.player.update(delta);

    const playerPos = this.getPlayerWorldPosition();

    // Update Farmhouse Door System
    if (this.doorSystem) {
      this.doorSystem.update(delta, playerPos);
    }

    // Update Agricultural Survey Drone System
    if (this.droneSystem) {
      this.droneSystem.update(delta, playerPos);
    }

    // 3b. Update Contextual Proximity Action Prompt
    const actionPrompt = document.getElementById('hud-action-prompt');
    const actionPromptText = document.getElementById('hud-action-prompt-text');
    if (actionPrompt) {
      if (!this.player.mountedVehicle) {
        const tp = new THREE.Vector3();
        if (this.tractor && this.tractor.root) this.tractor.root.getWorldPosition(tp);
        const hp = new THREE.Vector3();
        if (this.harvester && this.harvester.root) this.harvester.root.getWorldPosition(hp);
        const cp = new THREE.Vector3();
        if (this.cultivator && this.cultivator.root) this.cultivator.root.getWorldPosition(cp);
        const trp = new THREE.Vector3();
        if (this.trolley && this.trolley.root) this.trolley.root.getWorldPosition(trp);

        const distT = playerPos.distanceTo(tp);
        const distH = playerPos.distanceTo(hp);

        // Check if player is on foot near water pump
        const pumpPos = (this.irrigation && this.irrigation.pumpPosition) || new THREE.Vector3(21.0, 0.12, 51.5);
        if (playerPos.distanceTo(pumpPos) < 6.5) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) actionPromptText.innerHTML = 'Press <kbd>E</kbd> to Turn On Irrigation Pump Valve';
        } else if (this.missions.currentIndex === 5 && inField3) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) actionPromptText.innerHTML = 'Press <kbd>E</kbd> to Plant Crop Seeds in Soil';
        } else if (this.doorSystem && playerPos.distanceTo(this.doorSystem.doorCenter) < 3.2) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) {
            actionPromptText.innerHTML = this.doorSystem.isOpen
              ? 'Press <kbd>E</kbd> to Close Farmhouse Door'
              : 'Press <kbd>E</kbd> to Open Farmhouse Door (Only way inside)';
          }
        } else if (this.droneSystem && this.droneSystem.redButtonPosition && playerPos.distanceTo(this.droneSystem.redButtonPosition) < 2.8) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) {
            actionPromptText.innerHTML = this.droneSystem.isThermalScanningActive
              ? '🔴 Thermal Scanning Online &bull; Geothermal Core Unsealed'
              : 'Press <kbd>E</kbd> to Engage Red Emergency Switch &bull; Start Thermal Scanning';
          }
        } else if (this.droneSystem && this.droneSystem.isThermalScanningActive && !this.droneSystem.isSecretAnomalyDiscovered && playerPos.distanceTo(this.droneSystem.secretAnomalyPosition) < 4.2) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) {
            actionPromptText.innerHTML = 'Press <kbd>E</kbd> to Harvest Ancient Geothermal Core (+350 XP)';
          }
        } else if (this.droneSystem && (
            playerPos.distanceTo(this.droneSystem.consolePosition || new THREE.Vector3(37.5, 1.4, 7.2)) < 3.2 ||
            playerPos.distanceTo(this.droneSystem.matrixConsolePosition || new THREE.Vector3(38.45, 1.4, 8.15)) < 3.2
          )) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) {
            actionPromptText.innerHTML = this.droneSystem.state !== 'LANDED'
              ? 'Press <kbd>E</kbd> to Recall & Land AG-Drone'
              : 'Press <kbd>E</kbd> to Launch Crop Survey Mission';
          }
        } else if (playerPos.distanceTo(trp) < 5.0 && (!this.tractor || !this.tractor.attachedImplement)) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) actionPromptText.innerHTML = 'Press <kbd>H</kbd> to Hitch Grain Trolley Trailer';
        } else if (distT < distH && (playerPos.distanceTo(cp) < 4.5 || (distT < 5.0 && this.tractor && this.tractor.attachedImplement))) {
          actionPrompt.style.display = 'flex';
          const isAtt = this.tractor && this.tractor.attachedImplement;
          if (actionPromptText) {
            const isTrolley = isAtt && this.tractor.attachedImplement.isTrolley;
            actionPromptText.innerHTML = isAtt
              ? `Press <kbd>H</kbd> to Detach ${isTrolley ? 'Grain Trolley' : 'Cultivator Plow'}`
              : 'Press <kbd>H</kbd> to Hitch Implement / Trolley &bull; <kbd>F</kbd> for Cabin';
          }
        } else if (distT < distH && distT < 9.0) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) actionPromptText.innerHTML = (this.iwsdk?.isInVR || this.isVRPreview)
            ? 'Press <kbd>A</kbd> or Grip to enter John Deere 8530 Cabin'
            : 'Press <kbd>F</kbd> to enter John Deere 8530 Cabin';
        } else if (distH <= distT && distH < 9.0) {
          actionPrompt.style.display = 'flex';
          if (actionPromptText) actionPromptText.innerHTML = (this.iwsdk?.isInVR || this.isVRPreview)
            ? 'Press <kbd>A</kbd> or Grip to enter Combine Harvester Cabin'
            : 'Press <kbd>F</kbd> to enter Combine Harvester Cabin';
        } else {
          actionPrompt.style.display = 'none';
        }
      } else {
        // When mounted in vehicle, hide action prompt so cabin view is clean
        actionPrompt.style.display = 'none';
      }

      // Update In-Headset VR Contextual Action Prompt
      if (this.vrHUD) {
        const isMounted = Boolean(this.player && this.player.mountedVehicle);
        const promptText = actionPromptText ? actionPromptText.innerHTML : '';
        const isPromptVisible = !isMounted && actionPrompt && actionPrompt.style.display !== 'none';
        this.vrHUD.updateActionPrompt(promptText, isPromptVisible);
      }
    }

    // 4. Update VR Interactions & Teleportation (Teleport disabled while seated/driving in vehicle)
    if (this.iwsdk.isInVR) {
      this.vrInteraction.update();
      if (!this.player.mountedVehicle) {
        const rightStick = this.iwsdk.inputStates.right.thumbstick;
        const isTeleportPushed = rightStick.y < -0.7; // pushing forward
        this.teleportation.update(isTeleportPushed);
      }
    }

    // 5. Update Agricultural Systems
    if (this.crops) this.crops.update(delta);
    if (this.irrigation) this.irrigation.update(delta);
    if (this.weather) this.weather.update(delta, playerPos);
    if (this.dayNight) {
      this.dayNight.update(delta);
      const timeEl = document.getElementById('hud-time');
      if (timeEl) timeEl.textContent = this.dayNight.getFormattedTime();
    }

    // Update Celestial Sun Visuals & Align 4K Shadow Frustum with Player / Vehicle
    if (this.sceneManager && typeof this.sceneManager.updateSunAndShadows === 'function') {
      this.sceneManager.updateSunAndShadows(playerPos);
    }

    // 6. Update High-Poly Virtual Instructor (tracks player head)
    if (this.instructor) {
      this.instructor.update(delta, playerPos);
    }

    // 7. Animate 3D Waypoint Beacon
    if (this.waypointGroup) {
      const t = performance.now() * 0.003;
      const scale = 1.0 + Math.sin(t * 2) * 0.18;
      this.waypointRing.scale.set(scale, scale, scale);
      this.waypointRing.material.opacity = 0.6 + Math.sin(t * 2) * 0.3;

      this.waypointChevron.position.y = 2.2 + Math.sin(t * 3) * 0.25;
      this.waypointChevron.rotation.y += 0.02;

      this.waypointLabelMesh.lookAt(playerPos);
      this.waypointBeam.rotation.y += 0.01;
    }

    // 8. Update HUD Stats & In-Headset VR HUD System
    const xpEl = document.getElementById('hud-xp');
    const moneyEl = document.getElementById('hud-money');
    const lvlEl = document.getElementById('hud-farmer-level');
    if (xpEl) xpEl.textContent = `${this.progression.xp} XP`;
    if (moneyEl) moneyEl.textContent = `$${Math.round(this.economy.money).toLocaleString()}`;

    if (this.vrHUD) {
      const isMounted = Boolean(this.player && this.player.mountedVehicle);
      // In VR, remove HUD completely when sitting in the tractor/machinery
      const showVRHUD = (Boolean(this.iwsdk && this.iwsdk.isInVR) || Boolean(this.isVRPreview)) && !isMounted;
      if (this.vrHUD.root.visible !== showVRHUD) {
        this.vrHUD.root.visible = showVRHUD;
      }
      if (showVRHUD) {
        this.vrHUD.update(delta);
        this.vrHUD.updateStats(
          (this.progression && this.progression.currentLevel) ? this.progression.currentLevel.name : 'LEVEL 1 · PRECISION AG APPRENTICE',
          `$${Math.round(this.economy ? this.economy.money : 2500).toLocaleString()}`,
          `${this.progression ? this.progression.xp : 100} XP`,
          this.dayNight ? this.dayNight.getFormattedTime() : '02:30 PM',
          '1.0x'
        );
      }
    }


    } catch (err) {
      console.error('Error during simulation frame:', err);
    }

    // 9. Render 3D Frame (Guaranteed to execute every frame)
    if (this.sceneManager) {
      this.sceneManager.render();
    }
  }
}

