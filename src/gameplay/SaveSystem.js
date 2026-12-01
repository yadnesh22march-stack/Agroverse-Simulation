/**
 * AgroVerse VR — Local Save/Load System
 * Stores player progress, completed missions, farm funds, achievements, and settings
 * in browser localStorage with schema versioning.
 */

export class SaveSystem {
  constructor(key = 'agroverse_vr_save_v1') {
    this.storageKey = key;
    this.version = '1.0.0';
  }

  saveGame(data) {
    try {
      const payload = {
        version: this.version,
        timestamp: Date.now(),
        data: {
          currentMissionIndex: data.currentMissionIndex || 0,
          xp: data.xp || 0,
          money: data.money || 2500,
          achievements: data.achievements || [],
          cropGrowthPercent: data.cropGrowthPercent || 45.0,
          soilMoisture: data.soilMoisture || 68.0,
          settings: data.settings || { timeScale: 1.0, sound: true }
        }
      };
      localStorage.setItem(this.storageKey, JSON.stringify(payload));
      console.log('Game state saved successfully to localStorage');
      return true;
    } catch (err) {
      console.warn('Failed to save game:', err);
      return false;
    }
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      console.log(`Loaded game progress from ${new Date(parsed.timestamp).toLocaleString()}`);
      return parsed.data;
    } catch (err) {
      console.warn('Failed to load game progress:', err);
      return null;
    }
  }

  resetProgress() {
    try {
      localStorage.removeItem(this.storageKey);
      console.log('Game save data reset to default new game');
      return true;
    } catch (e) {
      return false;
    }
  }
}
