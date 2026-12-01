/**
 * AgroVerse VR — Farm Logistics, Supplies & Export Depot
 * Transforms the enclosed fenced pen (formerly cow corral) into a bustling agricultural supply depot:
 * 1. Farm Materials: Lumber timber stacks, treated posts, irrigation pipe coils, corrugated metal.
 * 2. Fertilizers: Pallets of NPK 20-20-20 sacks, 1000L IBC tote chemical tanks, fertilizer drums.
 * 3. Farming Equipments: Industrial diesel generator, rolling mechanics tool chest, pressure sprayer, wheelbarrows.
 * 4. Export Crops Stock: Wooden export harvest crates stamped for export, shrink-wrapped burlap grain pallets.
 */

import * as THREE from 'three';

export class FarmDepotSupplies {
  constructor(scene, playerController = null) {
    this.scene = scene;
    this.player = playerController;

    this.root = new THREE.Group();
    this.root.name = 'FarmDepot_SuppliesAndExport';
    this.scene.add(this.root);

    this.obstacles = [];

    this.createFertilizersSection();
    this.createFarmingEquipmentSection();
    this.createFarmMaterialsSection();
    this.createExportCropsStockSection();
    this.registerCollisions();
  }

  // Helper to build realistic wooden Euro-pallet (1.2m x 0.8m x 0.14m)
  createEuroPallet(x, y, z, rotY = 0) {
    const palletGroup = new THREE.Group();
    palletGroup.position.set(x, y, z);
    palletGroup.rotation.y = rotY;

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xb58e5e,
      roughness: 0.9,
      metalness: 0.05
    });

    // 5 top deck boards
    for (let i = 0; i < 5; i++) {
      const boardGeo = new THREE.BoxGeometry(1.2, 0.022, 0.12);
      const board = new THREE.Mesh(boardGeo, woodMat);
      board.position.set(0, 0.13, -0.32 + i * 0.16);
      board.castShadow = true;
      board.receiveShadow = true;
      palletGroup.add(board);
    }

    // 3 stringer blocks
    for (let i = 0; i < 3; i++) {
      const blockGeo = new THREE.BoxGeometry(1.2, 0.09, 0.09);
      const block = new THREE.Mesh(blockGeo, woodMat);
      block.position.set(0, 0.07, -0.3 + i * 0.3);
      palletGroup.add(block);
    }

    // 3 bottom deck boards
    for (let i = 0; i < 3; i++) {
      const botGeo = new THREE.BoxGeometry(1.2, 0.02, 0.1);
      const bot = new THREE.Mesh(botGeo, woodMat);
      bot.position.set(0, 0.01, -0.3 + i * 0.3);
      palletGroup.add(bot);
    }

    this.root.add(palletGroup);
    return palletGroup;
  }

  // 1. FERTILIZERS SECTION (North-West Pen Quadrant)
  createFertilizersSection() {
    // A. Pallet of NPK 20-20-20 Nitrogen-Phosphate Fertilizer Sacks
    const pallet1 = this.createEuroPallet(28.5, 0.0, -15.5, 0.15);
    const bagMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.8,
      metalness: 0.05
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.6
    });

    // 4 layers of 4 interlocked sacks
    for (let layer = 0; layer < 4; layer++) {
      for (let s = 0; s < 4; s++) {
        const bagGeo = new THREE.BoxGeometry(0.52, 0.16, 0.34);
        const bag = new THREE.Mesh(bagGeo, bagMat);
        const ox = (s % 2 === 0 ? -0.26 : 0.26);
        const oz = (s < 2 ? -0.16 : 0.16);
        bag.position.set(28.5 + ox, 0.22 + layer * 0.16, -15.5 + oz);
        bag.rotation.y = 0.15;
        bag.castShadow = true;
        this.root.add(bag);

        // White brand stripe across sack
        const stripeGeo = new THREE.BoxGeometry(0.53, 0.06, 0.35);
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.copy(bag.position);
        stripe.rotation.y = 0.15;
        this.root.add(stripe);
      }
    }

    // B. Pallet of Potassium Nitrate Fertilizer Sacks (White & Blue)
    const pallet2 = this.createEuroPallet(30.8, 0.0, -15.2, -0.1);
    const blueBagMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 });
    for (let layer = 0; layer < 4; layer++) {
      for (let s = 0; s < 4; s++) {
        const bagGeo = new THREE.BoxGeometry(0.52, 0.16, 0.34);
        const bag = new THREE.Mesh(bagGeo, blueBagMat);
        const ox = (s % 2 === 0 ? -0.26 : 0.26);
        const oz = (s < 2 ? -0.16 : 0.16);
        bag.position.set(30.8 + ox, 0.22 + layer * 0.16, -15.2 + oz);
        bag.rotation.y = -0.1;
        bag.castShadow = true;
        this.root.add(bag);
      }
    }

    // C. 1000-Liter IBC Tote Chemical Fertilizer Tank (Galvanized steel cage + translucent plastic cube)
    const createIBCTank = (x, z) => {
      const tankGroup = new THREE.Group();
      tankGroup.position.set(x, 0.0, z);

      // Pallet base
      const tankBaseGeo = new THREE.BoxGeometry(1.2, 0.12, 1.0);
      const tankBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const tankBase = new THREE.Mesh(tankBaseGeo, tankBaseMat);
      tankBase.position.y = 0.06;
      tankGroup.add(tankBase);

      // Inner liquid container (semi-translucent milky white polyethylene)
      const bottleGeo = new THREE.BoxGeometry(1.08, 0.96, 0.88);
      const bottleMat = new THREE.MeshPhysicalMaterial({
        color: 0xecfdf5,
        transmission: 0.65,
        transparent: true,
        opacity: 0.75,
        roughness: 0.2,
        metalness: 0.1
      });
      const bottle = new THREE.Mesh(bottleGeo, bottleMat);
      bottle.position.y = 0.62;
      bottle.castShadow = true;
      tankGroup.add(bottle);

      // Liquid level inside (Golden liquid bio-fertilizer)
      const liquidGeo = new THREE.BoxGeometry(1.02, 0.65, 0.82);
      const liquidMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.1 });
      const liquid = new THREE.Mesh(liquidGeo, liquidMat);
      liquid.position.y = 0.46;
      tankGroup.add(liquid);

      // Outer Galvanized Tubular Steel Cage Frame
      const cageMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
      // Vertical corner posts
      [[-0.56, -0.46], [0.56, -0.46], [-0.56, 0.46], [0.56, 0.46]].forEach(([cx, cz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.02, 8), cageMat);
        post.position.set(cx, 0.62, cz);
        tankGroup.add(post);
      });
      // Horizontal cage loops
      for (let h = 0; h < 4; h++) {
        const hoop = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.02, 0.94), cageMat);
        hoop.position.set(0, 0.25 + h * 0.26, 0);
        tankGroup.add(hoop);
      }

      // Black threaded top filler cap & red discharge valve
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x090d16 }));
      cap.position.set(0, 1.13, 0);
      tankGroup.add(cap);

      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      valve.rotation.x = Math.PI / 2;
      valve.position.set(0, 0.18, 0.48);
      tankGroup.add(valve);

      this.root.add(tankGroup);
    };

    createIBCTank(28.2, -12.5);
    createIBCTank(29.8, -12.5);

    // D. Heavy Blue Industrial Micro-Nutrient Chemical Drums
    const drumMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.7, roughness: 0.3 });
    [
      [27.4, -10.5],
      [28.1, -10.5],
      [27.4, -9.7],
      [28.1, -9.7]
    ].forEach(([dx, dz]) => {
      const drumGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.92, 24);
      const drum = new THREE.Mesh(drumGeo, drumMat);
      drum.position.set(dx, 0.46, dz);
      drum.castShadow = true;
      this.root.add(drum);

      // Drum reinforcement ribs
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.012, 8, 24), drumMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(dx, 0.46, dz);
      this.root.add(rib);
    });

    this.obstacles.push({
      minX: 26.5, maxX: 32.5,
      minZ: -16.8, maxZ: -9.0
    });
  }

  // 2. FARMING EQUIPMENT & WORKSHOP SECTION (West Pen Quadrant)
  createFarmingEquipmentSection() {
    // A. Industrial Diesel Generator Unit (Yellow steel frame, vents & exhaust)
    const genGroup = new THREE.Group();
    genGroup.position.set(28.0, 0.0, -5.5);
    genGroup.rotation.y = 0.2;

    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.6 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 });

    // Chassis body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.9), yellowMat);
    body.position.y = 0.55;
    body.castShadow = true;
    genGroup.add(body);

    // Skid base frame
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.96), darkMat);
    skid.position.y = 0.05;
    genGroup.add(skid);

    // Front cooling louvers / radiator grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.7), darkMat);
    grille.position.set(-0.81, 0.55, 0);
    genGroup.add(grille);

    // Exhaust muffler stack
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.35, 12), darkMat);
    exhaust.position.set(0.5, 1.15, 0.25);
    genGroup.add(exhaust);

    // Control panel with meter dials
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.02), darkMat);
    panel.position.set(0.1, 0.65, 0.46);
    genGroup.add(panel);

    this.root.add(genGroup);

    // B. Rolling Workshop Tool Chest & Heavy Mechanics Workbench
    const benchGroup = new THREE.Group();
    benchGroup.position.set(27.8, 0.0, -2.5);

    // Red Rolling Tool Cart
    const toolCartMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.7 });
    const toolBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.55), toolCartMat);
    toolBox.position.set(0, 0.58, 0);
    toolBox.castShadow = true;
    benchGroup.add(toolBox);

    // Stainless steel top work surface
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 }));
    benchTop.position.set(0, 1.13, 0);
    benchGroup.add(benchTop);

    // Bench vice attached to corner
    const vice = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), darkMat);
    vice.position.set(0.38, 1.22, 0.18);
    benchGroup.add(vice);

    this.root.add(benchGroup);

    // C. Farm Wheelbarrows (Red painted steel bucket + rubber tire)
    const wbGroup = new THREE.Group();
    wbGroup.position.set(30.2, 0.0, -3.2);
    wbGroup.rotation.y = -0.4;

    const tubGeo = new THREE.CylinderGeometry(0.42, 0.28, 0.35, 4);
    tubGeo.rotateY(Math.PI / 4);
    const tub = new THREE.Mesh(tubGeo, toolCartMat);
    tub.position.set(0, 0.42, 0);
    wbGroup.add(tub);

    // Wheel
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.18, -0.45);
    wbGroup.add(wheel);

    // Tubular steel handles
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.8, 8), darkMat);
    legL.position.set(-0.24, 0.38, 0.45);
    legL.rotation.x = -Math.PI * 0.15;
    wbGroup.add(legL);

    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.8, 8), darkMat);
    legR.position.set(0.24, 0.38, 0.45);
    legR.rotation.x = -Math.PI * 0.15;
    wbGroup.add(legR);

    this.root.add(wbGroup);

    this.obstacles.push({
      minX: 26.5, maxX: 31.5,
      minZ: -6.5, maxZ: -1.5
    });
  }

  // 3. FARM MATERIALS SECTION (East Pen Quadrant)
  createFarmMaterialsSection() {
    // A. Stacked Timber Lumber Planks & Treated Fence Posts with steel bands
    const timberGroup = new THREE.Group();
    timberGroup.position.set(41.0, 0.0, -15.0);
    timberGroup.rotation.y = -0.05;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0xc89d6c, roughness: 0.85 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.8 });

    // 5 layers of lumber boards
    for (let l = 0; l < 5; l++) {
      for (let w = 0; w < 4; w++) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.22), woodMat);
        board.position.set(0, 0.06 + l * 0.09, -0.35 + w * 0.24);
        board.castShadow = true;
        timberGroup.add(board);
      }
    }

    // Steel strapping bands
    [-0.7, 0.7].forEach(bx => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 1.02), strapMat);
      strap.position.set(bx, 0.26, 0);
      timberGroup.add(strap);
    });
    this.root.add(timberGroup);

    // B. Pyramid Stack of Round Timber Fence Posts
    const postGroup = new THREE.Group();
    postGroup.position.set(38.0, 0.0, -16.0);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x85542b, roughness: 0.95 });
    for (let row = 0; row < 3; row++) {
      const count = 4 - row;
      for (let i = 0; i < count; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 12), postMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(-0.35 + row * 0.09 + i * 0.2, 0.1 + row * 0.17, 0);
        log.castShadow = true;
        postGroup.add(log);
      }
    }
    this.root.add(postGroup);

    // C. Coils of Agricultural Drip Irrigation Tubing
    const coilMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.6 });
    [[41.5, -11.0], [41.5, -9.6], [40.2, -10.3]].forEach(([cx, cz], idx) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.14, 16, 32), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(cx, 0.14 + idx * 0.02, cz);
      coil.castShadow = true;
      this.root.add(coil);
    });

    // D. Stack of Corrugated Galvanized Metal Roofing Sheets
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
    const sheetGroup = new THREE.Group();
    sheetGroup.position.set(38.5, 0.0, -11.5);
    sheetGroup.rotation.y = 0.3;
    for (let i = 0; i < 6; i++) {
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.012, 1.1), metalMat);
      sheet.position.y = 0.04 + i * 0.016;
      sheetGroup.add(sheet);
    }
    this.root.add(sheetGroup);

    this.obstacles.push({
      minX: 37.0, maxX: 43.0,
      minZ: -17.5, maxZ: -9.0
    });
  }

  // 4. FARM CROPS STOCK PACKED FOR EXPORT (Central Pen Quadrant)
  createExportCropsStockSection() {
    // A. Stacked Heavy Wooden Export Shipping Crates (Stamped for international export)
    const crateGroup = new THREE.Group();
    crateGroup.position.set(37.5, 0.0, -4.5);

    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x9c7349,
      roughness: 0.85,
      metalness: 0.05
    });

    const createCrate = (cx, cy, cz, rotY = 0) => {
      const crate = new THREE.Group();
      crate.position.set(cx, cy, cz);
      crate.rotation.y = rotY;

      // Outer solid box
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.0), crateMat);
      box.castShadow = true;
      crate.add(box);

      // Stenciled Export Label Canvas
      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 512;
      labelCanvas.height = 256;
      const lctx = labelCanvas.getContext('2d');
      lctx.fillStyle = '#9c7349';
      lctx.fillRect(0, 0, 512, 256);

      lctx.strokeStyle = '#090d16';
      lctx.lineWidth = 8;
      lctx.strokeRect(16, 16, 480, 224);

      lctx.fillStyle = '#090d16';
      lctx.font = 'bold 36px monospace';
      lctx.fillText('AGROVERSE EXPORT', 40, 70);
      lctx.font = 'bold 28px monospace';
      lctx.fillText('CROP: WINTER WHEAT #1', 40, 115);
      lctx.fillText('GRADE: PREMIUM EXPORT', 40, 155);
      lctx.fillText('NET WT: 1,000 KG ☂', 40, 195);

      const labelTex = new THREE.CanvasTexture(labelCanvas);
      const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: labelTex }));
      labelPlane.position.set(0, 0, 0.505);
      crate.add(labelPlane);

      crateGroup.add(crate);
    };

    // Staggered crate stack
    createCrate(0, 0.5, 0, 0.05);
    createCrate(1.3, 0.5, 0.1, -0.08);
    createCrate(0.65, 1.5, 0.05, 0.02); // 2nd tier crate
    createCrate(0.1, 0.5, 1.15, 0.1);
    createCrate(1.35, 0.5, 1.25, -0.05);

    this.root.add(crateGroup);

    // B. Pallets of Burlap Grain Sacks wrapped in Export Weatherproof Film
    const palletSacks = this.createEuroPallet(33.5, 0.0, -4.8, 0.12);
    const burlapMat = new THREE.MeshStandardMaterial({
      color: 0xca8a04, // Golden jute fiber
      roughness: 0.95
    });

    for (let l = 0; l < 4; l++) {
      for (let s = 0; s < 4; s++) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.36), burlapMat);
        const ox = (s % 2 === 0 ? -0.27 : 0.27);
        const oz = (s < 2 ? -0.18 : 0.18);
        sack.position.set(33.5 + ox, 0.23 + l * 0.18, -4.8 + oz);
        sack.rotation.y = 0.12;
        sack.castShadow = true;
        this.root.add(sack);
      }
    }

    // Protective translucent export wrap around pallet
    const wrapGeo = new THREE.BoxGeometry(1.22, 0.78, 0.86);
    const wrapMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.85,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1
    });
    const wrap = new THREE.Mesh(wrapGeo, wrapMat);
    wrap.position.set(33.5, 0.56, -4.8);
    this.root.add(wrap);

    this.obstacles.push({
      minX: 32.5, maxX: 40.0,
      minZ: -6.5, maxZ: -1.5
    });
  }

  registerCollisions() {
    // Player physical colliders removed per user request so player is never stuck anywhere
  }

  getObstacles() {
    return this.obstacles;
  }
}
