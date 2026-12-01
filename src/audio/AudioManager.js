/**
 * AgroVerse VR — Spatial & Procedural Audio Engine
 * Provides spatial 3D audio, procedural vehicle sound synthesis (engine idle, throttle RPM, harvester thresher),
 * environmental ambiances (wind, birds, rain, soil furrowing), and UI sound effects.
 * Fully compatible with Meta Quest 3S and desktop browsers with user-gesture unlocking.
 */

import * as THREE from 'three';

export class AudioManager {
  constructor(camera) {
    this.camera = camera;
    this.listener = new THREE.AudioListener();
    if (this.camera) {
      this.camera.add(this.listener);
    }

    this.ctx = null;
    this.isMuted = false;
    this.unlocked = false;

    // Synthetic audio nodes
    this.tractorEngineNode = null;
    this.tractorGain = null;
    this.harvesterNode = null;
    this.harvesterGain = null;
    this.windGain = null;
    this.rainGain = null;

    // Positional audio instances
    this.positionalEmitters = new Map();

    // Init context safely on first user gesture
    this.setupAudioContext();
  }

  setupAudioContext() {
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (AudioCtxClass) {
      this.ctx = this.listener.context || new AudioCtxClass();
    }

    const unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          this.unlocked = true;
          this.initSynthesizers();
        });
      } else {
        this.unlocked = true;
        this.initSynthesizers();
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
  }

  initSynthesizers() {
    if (!this.ctx) return;

    // 1. Tractor Diesel Engine Rumble (Modulated low-frequency oscillator + bandpass noise)
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 160;

      // Pulse oscillator for diesel piston strokes
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 28; // ~850 RPM idle

      const engineGain = this.ctx.createGain();
      engineGain.gain.value = 0.0;

      osc.connect(engineFilter);
      whiteNoise.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(this.ctx.destination);

      osc.start();
      whiteNoise.start();

      this.tractorOsc = osc;
      this.tractorFilter = engineFilter;
      this.tractorGain = engineGain;

      // 2. Harvester Threshing Mechanism
      const harvesterOsc = this.ctx.createOscillator();
      harvesterOsc.type = 'triangle';
      harvesterOsc.frequency.value = 110;

      const harvesterFilter = this.ctx.createBiquadFilter();
      harvesterFilter.type = 'bandpass';
      harvesterFilter.frequency.value = 350;

      const harvesterGain = this.ctx.createGain();
      harvesterGain.gain.value = 0.0;

      harvesterOsc.connect(harvesterFilter);
      harvesterFilter.connect(harvesterGain);
      harvesterGain.connect(this.ctx.destination);
      harvesterOsc.start();

      this.harvesterOsc = harvesterOsc;
      this.harvesterGain = harvesterGain;

      // 3. Ambient Wind
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 400;

      const windGain = this.ctx.createGain();
      windGain.gain.value = 0.08;

      whiteNoise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.ctx.destination);

      this.windFilter = windFilter;
      this.windGain = windGain;

      // Start subtle ambient birds
      this.scheduleBirdChirps();
    } catch (e) {
      console.warn('Procedural audio init warning:', e);
    }
  }

  scheduleBirdChirps() {
    if (!this.ctx || this.isMuted) return;
    const nextInterval = 4000 + Math.random() * 8000;
    setTimeout(() => {
      this.playBirdChirp();
      this.scheduleBirdChirps();
    }, nextInterval);
  }

  playBirdChirp() {
    if (!this.ctx || this.isMuted || !this.unlocked) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400 + Math.random() * 800, now);
      osc.frequency.exponentialRampToValueAtTime(3200 + Math.random() * 600, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(2200, now + 0.16);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.2);
    } catch (e) {}
  }

  setTractorEngine(running, rpmRatio = 0.0) {
    if (!this.tractorGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (running && !this.isMuted) {
      const targetGain = 0.25 + rpmRatio * 0.25;
      const targetFreq = 26 + rpmRatio * 55; // 800 to 2400 RPM equivalent
      const targetFilter = 150 + rpmRatio * 350;

      this.tractorGain.gain.setTargetAtTime(targetGain, now, 0.1);
      this.tractorOsc.frequency.setTargetAtTime(targetFreq, now, 0.1);
      this.tractorFilter.frequency.setTargetAtTime(targetFilter, now, 0.1);
    } else {
      this.tractorGain.gain.setTargetAtTime(0.0, now, 0.15);
    }
  }

  setHarvesterMechanism(running, intensity = 1.0) {
    if (!this.harvesterGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (running && !this.isMuted) {
      this.harvesterGain.gain.setTargetAtTime(0.22 * intensity, now, 0.1);
    } else {
      this.harvesterGain.gain.setTargetAtTime(0.0, now, 0.15);
    }
  }

  playPlowSoilContact() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(65, now);
      osc.frequency.linearRampToValueAtTime(45, now + 0.3);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch (e) {}
  }

  playHitchSnap() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  playEmergencySwitchClick() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;

      // 1. Heavy industrial mechanical relay clunk
      const oscClunk = this.ctx.createOscillator();
      const gainClunk = this.ctx.createGain();
      oscClunk.type = 'square';
      oscClunk.frequency.setValueAtTime(110, now);
      oscClunk.frequency.exponentialRampToValueAtTime(28, now + 0.18);
      gainClunk.gain.setValueAtTime(0.35, now);
      gainClunk.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      oscClunk.connect(gainClunk);
      gainClunk.connect(this.ctx.destination);
      oscClunk.start(now);
      oscClunk.stop(now + 0.22);

      // 2. High-frequency metallic snap transient
      const oscSnap = this.ctx.createOscillator();
      const gainSnap = this.ctx.createGain();
      oscSnap.type = 'triangle';
      oscSnap.frequency.setValueAtTime(2200, now);
      oscSnap.frequency.exponentialRampToValueAtTime(440, now + 0.06);
      gainSnap.gain.setValueAtTime(0.25, now);
      gainSnap.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      oscSnap.connect(gainSnap);
      gainSnap.connect(this.ctx.destination);
      oscSnap.start(now);
      oscSnap.stop(now + 0.09);

      // 3. Sci-Fi sensor reactor power-up sweep
      const oscHum = this.ctx.createOscillator();
      const gainHum = this.ctx.createGain();
      oscHum.type = 'sawtooth';
      oscHum.frequency.setValueAtTime(130, now + 0.05);
      oscHum.frequency.exponentialRampToValueAtTime(520, now + 0.75);
      gainHum.gain.setValueAtTime(0.001, now);
      gainHum.gain.linearRampToValueAtTime(0.18, now + 0.25);
      gainHum.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(1800, now + 0.75);

      oscHum.connect(filter);
      filter.connect(gainHum);
      gainHum.connect(this.ctx.destination);
      oscHum.start(now + 0.05);
      oscHum.stop(now + 0.90);
    } catch (e) {}
  }

  playNDVIPing(isSecretUnlock = false) {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      if (isSecretUnlock) {
        // High-tech holographic discovery chime: D5, A5, D6, A6 arpeggio
        const freqs = [587.33, 880.0, 1174.66, 1760.0];
        freqs.forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + i * 0.08);
          gain.gain.setValueAtTime(0.12, now + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + i * 0.08);
          osc.stop(now + i * 0.08 + 0.38);
        });
      } else {
        // Crisp multispectral mode switch sonar pulse
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(950, now);
        osc.frequency.exponentialRampToValueAtTime(1900, now + 0.08);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (e) {}
  }

  playUIClick() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + 0.04);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (e) {}
  }

  playUIHover() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.03);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch (e) {}
  }

  playSuccessFanfare() {
    if (!this.ctx || this.isMuted) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const now = this.ctx.currentTime + idx * 0.1;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } catch (e) {}
  }

  playRobotChime() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now); // E5
      osc1.frequency.exponentialRampToValueAtTime(880.0, now + 0.1); // A5

      osc2.frequency.setValueAtTime(987.77, now); // B5
      osc2.frequency.exponentialRampToValueAtTime(1318.51, now + 0.12); // E6

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.4);
      osc2.stop(now + 0.4);
    } catch (e) {}
  }

  playDoorSlide(open = true) {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(open ? 450 : 380, now);
      filter.Q.value = 3.0;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(open ? 120 : 180, now);
      osc.frequency.linearRampToValueAtTime(open ? 180 : 110, now + 0.65);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.68);
    } catch (e) {}
  }

  playVehicleBump() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.25);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {}
  }

  setDroneMotors(running, speedRatio = 0.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (running && !this.isMuted) {
      if (!this.droneOsc) {
        try {
          this.droneOsc = this.ctx.createOscillator();
          this.droneOsc.type = 'triangle';
          this.droneGain = this.ctx.createGain();
          this.droneGain.gain.setValueAtTime(0.0, now);
          this.droneOsc.connect(this.droneGain);
          this.droneGain.connect(this.ctx.destination);
          this.droneOsc.start();
        } catch (e) {}
      }
      if (this.droneGain && this.droneOsc) {
        const targetGain = 0.08 + speedRatio * 0.08;
        const targetFreq = 160 + speedRatio * 180;
        this.droneGain.gain.setTargetAtTime(targetGain, now, 0.15);
        this.droneOsc.frequency.setTargetAtTime(targetFreq, now, 0.15);
      }
    } else {
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.0, now, 0.2);
      }
    }
  }

  playNDVIPing(isSecretUnlock = false) {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      if (isSecretUnlock) {
        // Celestial discovery chime for the Ancient Bio-Mineral Anomaly
        const notes = [587.33, 880.0, 1174.66, 1479.98]; // D5, A5, D6, F#6
        notes.forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.18, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.6);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.65);
        });

        // Warm sub-bass swell
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(146.83, now);
        subGain.gain.setValueAtTime(0.22, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        subOsc.connect(subGain);
        subGain.connect(this.ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + 1.25);
      } else {
        // High-tech precision ag multispectral sonar chirp
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.18);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1200, now);
        filter.Q.value = 4.0;

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.24);
      }
    } catch (e) {}
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.ctx) {
      if (this.isMuted) {
        if (this.tractorGain) this.tractorGain.gain.value = 0;
        if (this.harvesterGain) this.harvesterGain.gain.value = 0;
        if (this.windGain) this.windGain.gain.value = 0;
      } else {
        if (this.windGain) this.windGain.gain.value = 0.08;
      }
    }
    return this.isMuted;
  }
}
