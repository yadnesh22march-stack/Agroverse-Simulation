/**
 * AgroVerse VR — Day/Night Cycle & Solar Simulation
 * Drives realistic solar arc progression, warm afternoon / golden hour lighting,
 * dynamic atmospheric sky scattering, and in-game time.
 */

import * as THREE from 'three';

export class DayNightCycle {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    // Default: 02:30 PM (Bright, clear, vibrant sunny afternoon)
    this.timeMinutes = 14 * 60 + 30; // 02:30 PM
    this.timeScale = 0.0; // Permanently locked to single sunny weather all the time
    this.currentPreset = 'afternoon';

    // Apply sunny weather state immediately
    this.applyTime(this.timeMinutes, true);
  }

  /**
   * Directly sets an atmospheric lighting preset (locked to sunny)
   */
  setPreset(name) {
    this.currentPreset = 'afternoon';
    this.timeMinutes = 14 * 60 + 30;

    if (this.sceneManager) {
      this.sceneManager.setLightingPreset('afternoon');
    }
    this.applyTime(this.timeMinutes, true);
  }

  setTime(hours, minutes = 0) {
    this.timeMinutes = 14 * 60 + 30;
    this.applyTime(this.timeMinutes, true);
  }

  update(delta) {
    // Single sunny weather the whole time - time does not advance into night
    if (this.timeScale > 0) {
      this.timeMinutes = (this.timeMinutes + delta * 0.5 * this.timeScale) % (24 * 60);
      this.applyTime(this.timeMinutes, false);
    }
  }

  applyTime(totalMinutes, force = false) {
    try {
      if (!this.sceneManager || !this.sceneManager.sunLight) return;
      if (!this.sceneManager.currentSunOffset) {
        this.sceneManager.currentSunOffset = new THREE.Vector3(65, 85, 45);
      }

      // Bright Sunny Afternoon Lighting (Single locked weather — warm sun, blue skies, visible sun)
      this.sceneManager.currentSunOffset.set(65, 85, 45);
      this.sceneManager.sunLight.position.copy(this.sceneManager.currentSunOffset);
      this.sceneManager.sunLight.color.setHex(0xfffcf2);
      this.sceneManager.sunLight.intensity = 2.9;

      this.sceneManager.hemiLight.color.setHex(0xbce2ff);
      this.sceneManager.hemiLight.groundColor.setHex(0x544026);
      this.sceneManager.hemiLight.intensity = 1.25;

      if (this.sceneManager.ambientLight) {
        this.sceneManager.ambientLight.color.setHex(0xfff3e3);
        this.sceneManager.ambientLight.intensity = 0.45;
      }

      if (this.sceneManager.scene && this.sceneManager.scene.fog) {
        this.sceneManager.scene.fog.color.setHex(0xb8dcfa);
        this.sceneManager.scene.fog.density = 0.0018;
      }

      if (this.sceneManager.renderer) {
        this.sceneManager.renderer.toneMappingExposure = 1.30;
      }

      this.updateSkyUniforms(0x1d78f2, 0xdcf0ff, 0xfff5d0);

      if (this.sceneManager.sunCorona) {
        this.sceneManager.sunCorona.material.color.setHex(0xffe890);
      }
      if (this.sceneManager.sunFlare) {
        this.sceneManager.sunFlare.material.color.setHex(0xffd060);
      }
      if (this.sceneManager.sunGroup) {
        const sunPos = this.sceneManager.currentSunOffset.clone().normalize().multiplyScalar(480);
        this.sceneManager.sunGroup.position.copy(sunPos);
        this.sceneManager.sunGroup.lookAt(0, 0, 0);
      }

      // Refresh sky shader uniform sun direction
      if (this.sceneManager.skyMat?.uniforms?.sunPosition?.value) {
        const sunDir = this.sceneManager.currentSunOffset.clone().normalize();
        this.sceneManager.skyMat.uniforms.sunPosition.value.copy(sunDir);
      }
    } catch (err) {
      console.warn('Atmospheric cycle update notice:', err);
    }
  }

  updateSkyUniforms(topHex, bottomHex, sunHex) {
    const uniforms = this.sceneManager.skyMat?.uniforms;
    if (!uniforms) return;
    if (uniforms.topColor?.value) uniforms.topColor.value.setHex(topHex);
    if (uniforms.bottomColor?.value) uniforms.bottomColor.value.setHex(bottomHex);
    if (uniforms.sunColor?.value) uniforms.sunColor.value.setHex(sunHex);
  }

  getFormattedTime() {
    return '02:30 PM';
  }

  getCurrentPhaseName() {
    return 'Sunny Daytime';
  }
}
