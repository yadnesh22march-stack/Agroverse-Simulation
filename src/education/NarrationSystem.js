/**
 * AgroVerse VR — Smart Voice Narration & Speech Synthesis Engine
 * Prioritizes ultra-smooth, natural neural human voices (Microsoft Online Natural, Google Natural)
 * with comfortable conversational pacing, pitch modulation, companion chime cues, and subtitle broadcasts.
 */

export class NarrationSystem {
  constructor(audioManager = null) {
    this.audio = audioManager;
    this.synth = window.speechSynthesis || null;
    this.speechQueue = [];
    this.isSpeaking = false;
    this.lastSpokenKey = null;
    this.lastSpokenTime = 0;
    this.cooldownMs = 5000;

    // Subtitle callback for HUD & VR Tablet
    this.onSubtitle = null;

    this.voice = null;
    this.selectVoice();
    if (this.synth && this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.selectVoice();
    }
  }

  selectVoice() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices || voices.length === 0) return;

    // 1. Filter all English voices
    const enVoices = voices.filter(v => v.lang && v.lang.startsWith('en'));

    // 2. High-priority search for ultra-realistic modern neural/natural human voices
    this.voice = 
      // Tier 1: Microsoft Natural Online Neural Voices (Guy, Christopher, Aria, Jenny, Eric)
      enVoices.find(v => (v.name.includes('Natural') || v.name.includes('Neural')) && (v.name.includes('Guy') || v.name.includes('Christopher') || v.name.includes('Eric'))) ||
      enVoices.find(v => v.name.includes('Natural') || v.name.includes('Neural')) ||
      // Tier 2: Google Natural Voices
      enVoices.find(v => v.name === 'Google US English' || v.name === 'Google UK English Male') ||
      enVoices.find(v => v.name.includes('Google') && !v.name.includes('Desktop')) ||
      // Tier 3: High quality standard non-desktop voices
      enVoices.find(v => !v.name.includes('Desktop') && !v.name.includes('David') && !v.name.includes('Zira')) ||
      enVoices.find(v => v.lang === 'en-US' || v.lang === 'en-GB') ||
      enVoices[0] ||
      voices[0];

    if (this.voice) {
      console.log('Selected Smooth Natural Voice:', `${this.voice.name} (${this.voice.lang})`);
    }
  }

  speak(text, priority = false, key = null) {
    const now = performance.now();
    if (key && key === this.lastSpokenKey && (now - this.lastSpokenTime < this.cooldownMs)) {
      return; // Suppress duplicate
    }

    if (key) {
      this.lastSpokenKey = key;
      this.lastSpokenTime = now;
    }

    if (priority && this.synth) {
      this.synth.cancel();
      this.speechQueue = [];
      this.isSpeaking = false;
    }

    this.speechQueue.push(text);
    if (!this.isSpeaking) {
      this.processQueue();
    }
  }

  processQueue() {
    if (this.speechQueue.length === 0) {
      this.isSpeaking = false;
      return;
    }

    this.isSpeaking = true;
    const text = this.speechQueue.shift();

    // Broadcast subtitle to HUD toast & VR tablet
    if (this.onSubtitle) {
      this.onSubtitle(text);
    }

    // Play subtle companion robot audio chime
    if (this.audio && this.audio.playRobotChime) {
      this.audio.playRobotChime();
    }

    if (!this.synth) {
      setTimeout(() => this.processQueue(), 4000);
      return;
    }

    // Ensure best natural voice is bound
    if (!this.voice) {
      this.selectVoice();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) {
      utterance.voice = this.voice;
    }

    // Conversational, smooth human cadence
    utterance.rate = 0.94;  // relaxed natural tempo
    utterance.pitch = 0.98; // warm human resonance
    utterance.volume = 1.0;

    utterance.onend = () => {
      this.processQueue();
    };

    utterance.onerror = () => {
      this.processQueue();
    };

    try {
      this.synth.speak(utterance);
    } catch (e) {
      setTimeout(() => this.processQueue(), 3000);
    }
  }
}
