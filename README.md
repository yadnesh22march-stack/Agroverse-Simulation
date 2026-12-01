# AgroVerse VR — The Farmer's Journey

**An immersive 3D & WebXR precision farming simulation built with Three.js, Meta Immersive Web SDK (`@iwsdk/core`), and Rapier3D physics.**

> **60-Second Simulation Walkthrough Trailer:** [`AgroVerse_VR_Trailer_60s.mp4`](./AgroVerse_VR_Trailer_60s.mp4)

AgroVerse VR delivers a complete interactive agricultural workflow across **Desktop PC** and **Meta Quest 3S (6DoF WebXR)**—from farm orientation with a 3D AI Instructor and operating a John Deere 8530 tractor with a hydraulic cultivator, to harvesting winter wheat with a combine harvester and launching an autonomous **AG-Drone X4** equipped with a hidden **FLIR LWIR Thermal Scanning** easter egg.

---

## Key Features

### 1. Realistic Machinery & Interactive Physics (`Rapier3D` + `Three.js`)
- **John Deere 8530 Tractor (`tractor.glb`):** Enter the 6DoF cockpit cabin, fire up procedural diesel audio, steer all 4 wheels, and hitch/tow implements.
- **Hydraulic Field Cultivator (`cultivator.glb`):** Lower/raise triple shank rows (`Shank_Row_1`–`3`) to carve real-time 3D soil furrows with soil dust particle emitters and field coverage tracking.
- **Combine Harvester (`combine_harvester.glb`):** Operate the spinning header reel, cutting auger, and unloading auger to cut mature winter wheat row by row.
- **Grain Trolley Trailer (`trolley.glb`):** High-capacity cargo trailer for hauling harvested grain to the market.
- **Farm Architecture & Environment (`farm_environment.glb`, `market.glb`, `pavilions.glb`):** Interactive farmhouse doors, farm office & commodity market, training pavilions, crop plots, wheel ruts, and perimeter fencing.

### 2. Autonomous AG-Drone X4 & Thermal Easter Egg (`AgriculturalDroneSystem.js`)
- **Flight Operations Terminal:** Launch the autonomous hexacopter (`AG-Drone X4`) from its pad to fly grid transects over crop canopies with real-time altitude, airspeed, battery, and NDVI telemetry.
- **Hidden Easter Egg — FLIR Thermal Radiometric Scanner:** Locate and trigger the **Red Emergency Override Button** behind the drone pad fence to unlock the `FLIR LWIR` thermal scanner terminal, reveal a soaring cyan anomaly beam, and discover the **Ancient Bio-Mineral Vein** (`+$2,000` capital, `+350 XP`, and `125%` Sector 2 crop vitality boost).

### 3. Complete Educational Farming Loop & Progression
- **3D AI Instructor & Master Briefing Station:** Guided narrative walkthrough with Web Speech narration and subtitles (`Instructor.js`, `NarrationSystem.js`).
- **Crop Lifecycle & Precision Ag:** Soil inspection, seed planting depth calibration, smart irrigation pump control, time-accelerated crop growth stages, dynamic weather, and day/night cycle.
- **VR Wrist Tablet & Quiz Board:** 3D world-space quiz boards (`VRQuizBoard.js`), wrist HUD tablet (`VRHUDSystem.js`), progression levels/XP, and farm economy/market dashboard (`FarmDashboard.js`).

### 4. Dual Platform Controls (Desktop PC & Meta Quest 3S)
- **Desktop PC:**
  - `W / A / S / D` — Walk / Drive tractor or combine harvester
  - `Mouse` — First-person camera look (Pointer Lock)
  - `Shift` — Sprint
  - `F` — Enter / Exit machinery cabin
  - `E` — Operate cultivator shanks, harvester mechanism, irrigation valve, or drone terminals
  - `Tab` — Toggle Farm Management Dashboard
  - `Space` — Handbrake / Jump
- **Meta Quest 3S (WebXR / IWSDK):**
  - **6DoF Head Tracking** inside world and vehicle cabins
  - **Left Thumbstick** — Smooth locomotion / vehicle throttle & steering
  - **Right Thumbstick** — Snap turning & parabolic Bezier teleportation arc
  - **Grip / Trigger** — 6DoF physical grabbing, cockpit controls, and 3D laser raycast UI interaction with contextual haptics

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- Modern browser (Chrome / Edge) or **Meta Quest Browser** on Meta Quest 3S

### Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Start HTTPS development server (WebXR requires HTTPS)
npm run dev
```

Vite serves the app with automatic self-signed SSL (`@vitejs/plugin-basic-ssl`):
- **Local PC:** `https://localhost:5173/`
- **Meta Quest 3S (LAN):** `https://<YOUR-LOCAL-IP>:5173/`

### Production Build
```bash
npm run build
npm run preview
```

---

## Project Structure

```text
Agroverse-Simulation/
├── index.html                        # Entry HTML, desktop HUD & overlays
├── package.json                      # Dependencies (three, @iwsdk/core, rapier3d-compat, vite)
├── vite.config.js                    # Vite + basicSsl HTTPS configuration
├── AgroVerse_VR_Trailer_60s.mp4      # 60-second upscaled 1080p walkthrough trailer
│
├── public/models/                    # Modular runtime GLB assets loaded by AssetManager
│   ├── farm_environment.glb
│   ├── tractor.glb
│   ├── combine_harvester.glb
│   ├── cultivator.glb
│   ├── trolley.glb
│   ├── market.glb
│   ├── pavilions.glb
│   └── instructor.glb
│
├── src/
│   ├── main.js                       # Application bootstrap
│   ├── style.css                     # HUD & modal glassmorphism styling
│   ├── audio/
│   │   └── AudioManager.js           # Procedural spatial vehicle, drone, ambient & UI audio
│   ├── core/
│   │   ├── Game.js                   # Main simulation orchestrator
│   │   ├── AssetManager.js           # GLTF loader & scene object registry
│   │   ├── SceneManager.js           # Three.js WebXR renderer, lighting & sky
│   │   └── PhysicsManager.js         # Rapier3D physics world
│   ├── farming/
│   │   ├── TractorSystem.js
│   │   ├── PlowingSystem.js
│   │   ├── PlantingSystem.js
│   │   ├── CropGrowthSystem.js
│   │   ├── IrrigationSystem.js
│   │   ├── HarvestingSystem.js
│   │   └── AgriculturalDroneSystem.js
│   ├── environment/
│   │   ├── WeatherSystem.js
│   │   ├── DayNightCycle.js
│   │   ├── FarmhouseDoorSystem.js
│   │   └── FarmDepotSupplies.js
│   ├── education/
│   │   ├── Instructor.js
│   │   ├── NarrationSystem.js
│   │   ├── QuizSystem.js
│   │   └── VRQuizBoard.js
│   ├── gameplay/
│   │   ├── MissionManager.js
│   │   ├── ProgressionSystem.js
│   │   ├── EconomySystem.js
│   │   └── SaveSystem.js
│   ├── player/
│   │   ├── PlayerController.js
│   │   ├── IWSDKManager.js
│   │   ├── VRInteractionSystem.js
│   │   └── Teleportation.js
│   └── ui/
│       ├── WorldSpaceUI.js
│       ├── VRHUDSystem.js
│       └── FarmDashboard.js
│
└── tools/                            # Blender export & mesh inspection scripts
    ├── export_farmverse.py
    ├── export_farm_environment.py
    └── export_modular_assets.py
```

> **Note:** Monolithic source files exceeding GitHub's 100 MB limit (`3D Models/*.blend*` and the unsplit `public/models/Untitled.glb`) are excluded via `.gitignore`; the simulation runs directly from the modular `.glb` models in `public/models/`.
