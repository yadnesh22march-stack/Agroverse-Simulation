/**
 * AgroVerse VR — Gamification & Progression System
 * Manages player XP, levels (Beginner Farmer to Master Farmer), and achievement unlocks.
 */

export const FARMER_LEVELS = [
  { level: 1, name: 'Level 1 — Beginner Farmer', minXP: 0 },
  { level: 2, name: 'Level 2 — Field Worker', minXP: 200 },
  { level: 3, name: 'Level 3 — Skilled Cultivator', minXP: 500 },
  { level: 4, name: 'Level 4 — Farm Operator', minXP: 900 },
  { level: 5, name: 'Level 5 — Agricultural Expert', minXP: 1400 },
  { level: 6, name: 'Level 6 — Master Farmer', minXP: 2000 }
];

export const ACHIEVEMENTS = [
  { id: 'first_drive', title: 'First Tractor Drive', desc: 'Board the John Deere tractor and start the diesel engine', unlocked: false, icon: '🚜' },
  { id: 'perfect_plowing', title: 'Perfect Plowing', desc: 'Aerate the soil and complete 80% field tillage coverage', unlocked: false, icon: '🌱' },
  { id: 'seed_master', title: 'Seed Master', desc: 'Calibrate precision planting depth (3.5 cm) and plant wheat', unlocked: false, icon: '🌾' },
  { id: 'water_saver', title: 'Water Saver', desc: 'Achieve optimal soil moisture without overwatering', unlocked: false, icon: '💧' },
  { id: 'harvest_expert', title: 'Harvest Expert', desc: 'Operate the combine harvester and fill the grain tank', unlocked: false, icon: '🌾' },
  { id: 'market_trader', title: 'Agri-Business Trader', desc: 'Transport and sell harvested wheat at the farm exchange', unlocked: false, icon: '💰' },
  { id: 'drone_surveyor', title: 'Multispectral Aerial Surveyor', desc: 'Survey green crop canopy with AG-Drone X4 and analyze bio-matrices', unlocked: false, icon: '🛰️' },
  { id: 'geothermal_secret', title: 'Geothermal Core Unsealed', desc: 'Engage emergency red switch and unseal ancient bio-mineral core in Field 2', unlocked: false, icon: '💎' },
  { id: 'master_farmer', title: 'Master Farmer Certification', desc: 'Complete all story scenes and precision farming challenges', unlocked: false, icon: '🏆' }
];

export class ProgressionSystem {
  constructor(audioManager) {
    this.audio = audioManager;
    this.xp = 0;
    this.currentLevel = FARMER_LEVELS[0];
    this.achievements = ACHIEVEMENTS.map(a => ({ ...a }));
    this.onLevelUp = null;
    this.onAchievementUnlock = null;
  }

  addXP(amount) {
    this.xp += amount;
    console.log(`+${amount} XP earned! Total XP: ${this.xp}`);

    // Check level up
    for (let i = FARMER_LEVELS.length - 1; i >= 0; i--) {
      if (this.xp >= FARMER_LEVELS[i].minXP) {
        if (this.currentLevel.level !== FARMER_LEVELS[i].level) {
          this.currentLevel = FARMER_LEVELS[i];
          if (this.audio) this.audio.playSuccessFanfare();
          if (this.onLevelUp) this.onLevelUp(this.currentLevel);
          console.log(`LEVEL UP! Now ${this.currentLevel.name}`);
        }
        break;
      }
    }
  }

  unlockAchievement(id) {
    const ach = this.achievements.find(a => a.id === id);
    if (ach && !ach.unlocked) {
      ach.unlocked = true;
      if (this.audio) this.audio.playSuccessFanfare();
      if (this.onAchievementUnlock) this.onAchievementUnlock(ach);
      console.log(`🏆 ACHIEVEMENT UNLOCKED: ${ach.title}`);
    }
  }

  getStatus() {
    return {
      xp: this.xp,
      levelNumber: this.currentLevel.level,
      levelName: this.currentLevel.name,
      unlockedAchievements: this.achievements.filter(a => a.unlocked).length,
      totalAchievements: this.achievements.length
    };
  }
}
