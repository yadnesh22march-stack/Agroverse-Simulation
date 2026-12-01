/**
 * AgroVerse VR — Application Entry Point
 * Mounts canvas, manages asset loading UI, and handles Desktop vs Meta Quest 3S VR initialization.
 */

import { Game } from './core/Game.js';

window.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('canvas-container');
  const loadingScreen = document.getElementById('loading-screen');
  const progressFill = document.getElementById('loading-progress-fill');
  const percentageText = document.getElementById('loading-percentage');
  const statusText = document.getElementById('loading-status-text');
  const enterActions = document.getElementById('enter-experience-actions');
  const btnDesktop = document.getElementById('btn-start-desktop');
  const btnVR = document.getElementById('btn-enter-vr');
  const gameHUD = document.getElementById('game-hud');

  // Asset loading progress callback
  const onProgress = (percent, status) => {
    const clamped = Math.min(100, Math.round(percent));
    if (progressFill) progressFill.style.width = `${clamped}%`;
    if (percentageText) percentageText.textContent = `${clamped}%`;
    if (statusText) statusText.textContent = status || 'Loading farmverse assets...';
  };

  try {
    // Initialize Game
    const game = new Game(container);
    await game.init(onProgress);

    // Assets loaded, show start options
    onProgress(100, 'All farm assets, machinery & physics ready!');
    if (enterActions) enterActions.style.display = 'flex';

    // 1. Desktop Start
    if (btnDesktop) {
      btnDesktop.addEventListener('click', () => {
        loadingScreen.style.display = 'none';
        gameHUD.style.display = 'flex';
        // Unlock audio context
        if (game.audio && game.audio.ctx && game.audio.ctx.state === 'suspended') {
          game.audio.ctx.resume();
        }
        // Voice welcome instruction upon user click gesture
        if (game.instructor) {
          game.instructor.welcomePlayer();
        }
        // In PC Desktop mode, ensure camera is in world scene and properly positioned
        if (game.sceneManager && game.sceneManager.camera) {
          if (game.sceneManager.camera.parent !== game.sceneManager.scene) {
            game.sceneManager.scene.add(game.sceneManager.camera);
          }
          game.sceneManager.camera.position.set(0, 1.6, 5);
          game.sceneManager.camera.rotation.set(0, 0, 0);
        }
        if (game.player && game.player.pcControls && !game.player.pcControls.isLocked) {
          game.player.pcControls.lock();
        }
      });
    }

    // 2. Meta Quest 3S VR Start
    if (btnVR) {
      btnVR.addEventListener('click', async () => {
        // Unlock audio context without blocking transient user activation
        if (game.audio && game.audio.ctx && game.audio.ctx.state === 'suspended') {
          game.audio.ctx.resume().catch(() => {});
        }

        loadingScreen.style.display = 'none';

        const success = await game.iwsdk.enterVR();
        if (success) {
          gameHUD.style.display = 'none'; // Diegetic 3D UI & Wrist Panels active in VR
          if (game.instructor) {
            game.instructor.welcomePlayer();
          }
        } else {
          // If VR session failed (e.g. desktop browser), fall back to desktop mode so simulation starts immediately
          console.warn('VR session not available, starting desktop simulation...');
          gameHUD.style.display = 'flex';
          if (game.instructor) {
            game.instructor.welcomePlayer();
          }
          if (game.sceneManager && game.sceneManager.camera) {
            if (game.sceneManager.camera.parent !== game.sceneManager.scene) {
              game.sceneManager.scene.add(game.sceneManager.camera);
            }
            game.sceneManager.camera.position.set(0, 1.6, 5);
            game.sceneManager.camera.rotation.set(0, 0, 0);
          }
          if (game.player && game.player.pcControls && !game.player.pcControls.isLocked) {
            game.player.pcControls.lock();
          }
        }
      });
    }

    // Audio mute toggle button on HUD
    const btnAudio = document.getElementById('btn-toggle-audio');
    if (btnAudio) {
      btnAudio.addEventListener('click', () => {
        const isMuted = game.audio.toggleMute();
        btnAudio.textContent = isMuted ? '🔇' : '🔊';
      });
    }

    // Restart mission view button
    const btnReset = document.getElementById('btn-restart-mission');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        game.sceneManager.camera.position.set(0, 1.6, 5);
        game.sceneManager.camera.rotation.set(0, 0, 0);
        game.iwsdk.dolly.position.set(0, 0, 5);
      });
    }
  } catch (err) {
    console.error('Fatal initialization error:', err);
    if (statusText) {
      statusText.textContent = `Initialization notice: ${err.message}. Starting fallback scene...`;
    }
    if (enterActions) enterActions.style.display = 'flex';
  }
});
