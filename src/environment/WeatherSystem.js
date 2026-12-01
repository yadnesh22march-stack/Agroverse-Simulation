/**
 * AgroVerse VR — Dynamic Weather & Atmospheric Particle System
 * Manages weather transitions (Sunny, Cloudy, Rainy, Windy), rain particle dynamics,
 * wind oscillation, and soil moisture interaction.
 */

import * as THREE from 'three';

export class WeatherSystem {
  constructor(scene, sceneManager, audioManager) {
    this.scene = scene;
    this.sceneManager = sceneManager;
    this.audio = audioManager;

    this.currentWeather = 'sunny';
    this.windSpeed = 3.5; // m/s
    this.windDirection = new THREE.Vector2(1, 0.5).normalize();
    this.rainIntensity = 0.0;

    this.setupRainParticles();
  }

  setupRainParticles() {
    const rainCount = 1200;
    const rainGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);

    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = Math.random() * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }

    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.15,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });

    this.rainSystem = new THREE.Points(rainGeo, rainMat);
    this.rainSystem.visible = false;
    this.scene.add(this.rainSystem);
  }

  setWeather(type) {
    // User requirement: Always sunny, single weather the whole time
    this.currentWeather = 'sunny';
    if (this.rainSystem) {
      this.rainSystem.visible = false;
    }
    this.rainIntensity = 0.0;

    if (this.sceneManager && this.sceneManager.sunLight) {
      this.sceneManager.sunLight.intensity = 2.9;
      if (this.sceneManager.scene && this.sceneManager.scene.fog) {
        this.sceneManager.scene.fog.color.setHex(0xb8dcfa);
        this.sceneManager.scene.fog.density = 0.0018;
      }
    }
  }

  update(delta, playerPos = new THREE.Vector3()) {
    // Weather is permanently sunny - keep rain particles completely inactive
    if (this.rainSystem && this.rainSystem.visible) {
      this.rainSystem.visible = false;
    }
  }

  getWeatherReport() {
    return {
      condition: 'Sunny & Clear',
      windSpeedKmh: '9',
      rainIntensity: 0.0,
      forecast: 'Clear blue skies & bright sunlight all day'
    };
  }
}
