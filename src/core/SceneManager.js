/**
 * AgroVerse VR — 3D Scene, Lighting & WebGL2 WebXR Renderer Manager
 * Configures WebXR rendering, ACESFilmic tone mapping, agricultural sunlight shadows,
 * sky atmosphere, and horizon fog. Fully optimized for Meta Quest 3S & PC.
 */

import * as THREE from 'three';

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Daytime sky blue

    // Camera setup (Player eye height: 1.6m)
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1200
    );
    this.camera.position.set(0, 1.6, 5);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Enable WebXR Device API
    this.renderer.xr.enabled = true;

    this.container.appendChild(this.renderer.domElement);

    // Sun offset vector for solar arc and shadow tracking
    this.currentSunOffset = new THREE.Vector3(60, 45, 40);

    // Lighting setup
    this.setupLighting();

    // Atmosphere & Fog
    this.setupAtmosphere();

    // Window resize listener
    window.addEventListener('resize', () => this.onWindowResize());
  }

  setupLighting() {
    // 1. Ambient Hemisphere Fill (Crisp blue sky down to warm soil)
    this.hemiLight = new THREE.HemisphereLight(0xbce2ff, 0x544026, 1.25);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    // 2. Soft Ambient Light for natural shadow fills
    this.ambientLight = new THREE.AmbientLight(0xfff3e3, 0.45);
    this.scene.add(this.ambientLight);

    // 3. Sunlight (Directional shadow caster — Bright Sunny Afternoon)
    this.currentSunOffset.set(65, 85, 45);
    this.sunLight = new THREE.DirectionalLight(0xfffcf2, 2.9);
    this.sunLight.position.copy(this.currentSunOffset);
    this.sunLight.castShadow = true;

    // Shadow camera parameters for farm scale (2048x2048 - high precision & smooth 72+ FPS in VR)
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 320;
    const d = 100;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;

    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  setupAtmosphere() {
    // Soft, crisp light-blue horizon fog for clean farm vistas
    this.scene.fog = new THREE.FogExp2(0xb8dcfa, 0.0018);

    // Sky Dome Mesh with smooth gradient and radiant visible Sun disc & corona
    const skyGeo = new THREE.SphereGeometry(600, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x1d78f2) },
        bottomColor: { value: new THREE.Color(0xdcf0ff) },
        sunColor: { value: new THREE.Color(0xfff5d0) },
        sunPosition: { value: new THREE.Vector3(65, 85, 45).normalize() },
        offset: { value: 20.0 },
        exponent: { value: 0.65 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunColor;
        uniform vec3 sunPosition;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = normalize(vWorldPosition + offset).y;
          vec3 sky = mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0));

          // Angle to sun direction
          float sunDot = max(dot(dir, normalize(sunPosition)), 0.0);

          // 1. Crisp, radiant visible Sun Disk
          float sunDisk = smoothstep(0.9980, 0.9996, sunDot);

          // 2. Solar Corona Flare (Warm surrounding halo)
          float corona = pow(sunDot, 100.0) * 1.35 + pow(sunDot, 20.0) * 0.45;

          // 3. Forward atmospheric scattering
          float mie = pow(sunDot, 4.0) * 0.15;

          vec3 finalColor = sky + (sunColor * corona) + (bottomColor * mie) + (vec3(1.0, 1.0, 0.98) * sunDisk * 4.0);
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false
    });

    this.skyMat = skyMat;
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Radiant visible 3D Sun billboard in sky
    const sunGroup = new THREE.Group();
    sunGroup.name = 'VisibleSunInSky';

    // Glowing core disc
    const sunCoreGeo = new THREE.CircleGeometry(18, 32);
    const sunCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    sunGroup.add(sunCore);

    // Outer solar corona halo
    const coronaGeo = new THREE.RingGeometry(16, 52, 32);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xffe890,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.sunCorona = new THREE.Mesh(coronaGeo, coronaMat);
    sunGroup.add(this.sunCorona);

    // Large radiant flare ring
    const flareGeo = new THREE.RingGeometry(48, 90, 32);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xffd060,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.sunFlare = new THREE.Mesh(flareGeo, flareMat);
    sunGroup.add(this.sunFlare);

    const sunPos = new THREE.Vector3(65, 85, 45).normalize().multiplyScalar(480);
    sunGroup.position.copy(sunPos);
    sunGroup.lookAt(0, 0, 0);

    this.sunGroup = sunGroup;
    this.scene.add(sunGroup);

    // Continuous smooth agricultural soil bed underneath all plots & yard
    const baseGroundGeo = new THREE.PlaneGeometry(350, 350, 64, 64);
    baseGroundGeo.rotateX(-Math.PI / 2);
    const baseGroundMat = new THREE.MeshStandardMaterial({
      color: 0x271e16, // Rich dark loam soil
      roughness: 0.98,
      metalness: 0.0,
      depthWrite: true
    });
    this.baseGround = new THREE.Mesh(baseGroundGeo, baseGroundMat);
    this.baseGround.position.set(0, -0.04, -30);
    this.baseGround.receiveShadow = true;
    this.scene.add(this.baseGround);
  }

  updateSunAndShadows(playerPos) {
    // Keep shadow box centered over player for maximum shadow clarity
    if (this.sunLight && playerPos) {
      this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);
    }
  }

  setLightingPreset(timeOfDay = 'afternoon') {
    // Single locked weather: Bright Sunny Afternoon
    this.currentSunOffset.set(65, 85, 45);
    this.sunLight.position.copy(this.currentSunOffset);
    this.sunLight.color.setHex(0xfffcf2);
    this.sunLight.intensity = 2.9;
    this.hemiLight.color.setHex(0xbce2ff);
    this.hemiLight.groundColor.setHex(0x544026);
    this.hemiLight.intensity = 1.25;
    if (this.ambientLight) this.ambientLight.intensity = 0.45;
    if (this.scene.fog) {
      this.scene.fog.color.setHex(0xb8dcfa);
      this.scene.fog.density = 0.0018;
    }
    if (this.renderer) this.renderer.toneMappingExposure = 1.30;

    if (this.skyMat?.uniforms) {
      if (this.skyMat.uniforms.topColor) this.skyMat.uniforms.topColor.value.setHex(0x1d78f2);
      if (this.skyMat.uniforms.bottomColor) this.skyMat.uniforms.bottomColor.value.setHex(0xdcf0ff);
      if (this.skyMat.uniforms.sunColor) this.skyMat.uniforms.sunColor.value.setHex(0xfff5d0);
      if (this.skyMat.uniforms.sunPosition) {
        this.skyMat.uniforms.sunPosition.value.copy(this.currentSunOffset).normalize();
      }
    }
    if (this.sunGroup) {
      const sunPos = this.currentSunOffset.clone().normalize().multiplyScalar(480);
      this.sunGroup.position.copy(sunPos);
      this.sunGroup.lookAt(0, 0, 0);
    }
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render(overrideCamera = null) {
    this.renderer.render(this.scene, overrideCamera || this.camera);
  }
}
