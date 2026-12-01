/**
 * AgroVerse VR — 2D Desktop Farm Dashboard & Modal Manager
 * Synchronizes simulation controls, market sales, scientific learning modules, and achievements.
 */

export class FarmDashboard {
  constructor(game) {
    this.game = game;
    this.isOpen = false;

    this.bindDOM();
  }

  bindDOM() {
    this.modal = document.getElementById('farm-dashboard-modal');
    this.closeBtn = document.getElementById('btn-close-dashboard');
    this.toggleBtn = document.getElementById('btn-toggle-dashboard');

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }

    // Tab buttons
    const tabBtns = document.querySelectorAll('.dash-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const tabId = 'tab-' + btn.getAttribute('data-tab');
        document.querySelectorAll('.dash-tab-content').forEach(c => c.classList.remove('active'));
        const target = document.getElementById(tabId);
        if (target) target.classList.add('active');
        if (this.game.audio) this.game.audio.playUIClick();
      });
    });

    // Time acceleration buttons
    document.querySelectorAll('.timescale-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const speed = parseFloat(btn.getAttribute('data-speed'));
        this.game.setTimeScale(speed);
      });
    });

    // Weather buttons
    document.querySelectorAll('.weather-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const weather = btn.getAttribute('data-weather');
        if (this.game.weather) {
          this.game.weather.setWeather(weather);
        }
      });
    });

    // Time of day preset buttons (Afternoon, Golden Hour, Evening, Midday)
    document.querySelectorAll('.time-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const preset = btn.getAttribute('data-time');
        if (this.game && typeof this.game.setTimePreset === 'function') {
          this.game.setTimePreset(preset);
        }
      });
    });

    // Market sell button
    const sellBtn = document.getElementById('btn-sell-wheat');
    if (sellBtn) {
      sellBtn.addEventListener('click', () => {
        let result = this.game.economy.sellGrain('wheat', 245);
        if (!result && this.game.harvester && this.game.harvester.collectedGrainKg > 0) {
          this.game.economy.addHarvestedGrain('wheat', this.game.harvester.collectedGrainKg);
          this.game.harvester.collectedGrainKg = 0;
          result = this.game.economy.sellGrain('wheat', 245);
        }
        if (result) {
          alert(`Successfully sold ${result.tons} tons of Winter Wheat for $${result.earnings}!`);
          this.updateMarketTab();
          if (this.game.missions && this.game.missions.currentIndex === 11) {
            this.game.missions.nextMission();
          }
        } else {
          alert('Grain storage is currently empty! Harvest wheat with the combine harvester first.');
        }
      });
    }

    // Listen for Tab key toggle
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        this.toggle();
      } else if (e.code === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.modal) {
      this.modal.style.display = this.isOpen ? 'flex' : 'none';
      if (this.isOpen) {
        this.updateData();
        // Release pointer lock if locked
        if (document.pointerLockElement) {
          document.exitPointerLock();
        }
      }
    }
  }

  open() {
    this.isOpen = true;
    if (this.modal) {
      this.modal.style.display = 'flex';
      this.updateData();
    }
  }

  close() {
    this.isOpen = false;
    if (this.modal) {
      this.modal.style.display = 'none';
    }
  }

  updateData() {
    this.updateMarketTab();
    this.updateAchievementsTab();
  }

  updateMarketTab() {
    const wheatKg = this.game.economy.grainStorage.wheatKg || 0;
    const invEl = document.getElementById('market-inv-wheat');
    if (invEl) {
      invEl.textContent = (wheatKg / 1000).toFixed(2) + ' t';
    }
  }

  updateAchievementsTab() {
    const grid = document.getElementById('achievements-grid');
    if (!grid) return;
    grid.innerHTML = '';

    this.game.progression.achievements.forEach(ach => {
      const card = document.createElement('div');
      card.className = 'dash-card';
      card.style.opacity = ach.unlocked ? '1' : '0.5';
      card.innerHTML = `
        <h4>${ach.icon} ${ach.title} ${ach.unlocked ? '✅' : '🔒'}</h4>
        <p>${ach.desc}</p>
      `;
      grid.appendChild(card);
    });
  }
}
