/**
 * AgroVerse VR — 3D In-VR Interactive Holographic Quiz Board
 * Renders agricultural quizzes in front of the VR player with full 6DoF laser raycasting,
 * direct controller button shortcuts (A, B, X, Y), haptic feedback, and instant XP rewards.
 */

import * as THREE from 'three';

export class VRQuizBoard {
  constructor(scene, vrInteraction, audio, progression) {
    this.scene = scene;
    this.vrInteraction = vrInteraction;
    this.audio = audio;
    this.progression = progression;

    this.group = new THREE.Group();
    this.group.name = 'VRQuizBoard';
    this.group.visible = false;
    this.scene.add(this.group);

    this.quizData = null;
    this.selectedIndex = 0;
    this.isAnswered = false;
    this.onAnswerCallback = null;
    this.onContinueCallback = null;

    // Option interaction meshes
    this.optionHitMeshes = [];
    this.continueHitMesh = null;

    this.createBoardMesh();
  }

  createBoardMesh() {
    // 1. Board Back Chassis
    const chassisGeo = new THREE.BoxGeometry(1.82, 1.42, 0.04);
    const chassisMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      depthTest: false,
      depthWrite: false
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.z = -0.02;
    chassis.renderOrder = 9990;
    this.group.add(chassis);

    // 2. Glowing Frame Border
    const frameGeo = new THREE.BoxGeometry(1.86, 1.46, 0.02);
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      depthTest: false,
      depthWrite: false
    });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.z = -0.025;
    frame.renderOrder = 9991;
    this.group.add(frame);

    // 3. High-DPI Display Canvas
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1536;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.anisotropy = 8;

    const screenGeo = new THREE.PlaneGeometry(1.80, 1.40);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
    this.screenMesh = new THREE.Mesh(screenGeo, screenMat);
    this.screenMesh.renderOrder = 9992;
    this.group.add(this.screenMesh);

    // 4. Laser Raycast Interactive Hit Boxes for the 4 Options
    // Canvas options Y layout:
    // Option A: canvas Y ~510 -> 3D local Y ~0.14
    // Option B: canvas Y ~700 -> 3D local Y ~-0.05
    // Option C: canvas Y ~890 -> 3D local Y ~-0.24
    // Option D: canvas Y ~1080 -> 3D local Y ~-0.43
    const optionYPositions = [0.14, -0.05, -0.24, -0.43];
    const letters = ['A', 'B', 'C', 'D'];

    for (let i = 0; i < 4; i++) {
      const hitGeo = new THREE.PlaneGeometry(1.68, 0.16);
      const hitMat = new THREE.MeshBasicMaterial({
        visible: false,
        transparent: true,
        opacity: 0
      });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(0, optionYPositions[i], 0.02);
      hitMesh.userData.optionIndex = i;
      this.group.add(hitMesh);
      this.optionHitMeshes.push(hitMesh);

      if (this.vrInteraction) {
        this.vrInteraction.registerInteractable(hitMesh, {
          type: `quiz_option_${i}`,
          radius: 12.0,
          hoverLabel: `Select Option (${letters[i]})`,
          onInteract: () => this.handleOptionClick(i)
        });
      }
    }

    // 5. Laser Raycast Hit Box for Continue Button
    const contGeo = new THREE.PlaneGeometry(1.1, 0.16);
    const contMat = new THREE.MeshBasicMaterial({
      visible: false,
      transparent: true,
      opacity: 0
    });
    this.continueHitMesh = new THREE.Mesh(contGeo, contMat);
    this.continueHitMesh.position.set(0, -0.55, 0.02);
    this.group.add(this.continueHitMesh);

    if (this.vrInteraction) {
      this.vrInteraction.registerInteractable(this.continueHitMesh, {
        type: 'quiz_continue',
        radius: 12.0,
        hoverLabel: 'Continue Journey (A / Trigger)',
        onInteract: () => this.handleContinueClick()
      });
    }
  }

  show(quizData, playerPos, playerForward, onAnswer, onContinue) {
    this.quizData = quizData;
    this.selectedIndex = 0;
    this.isAnswered = false;
    this.onAnswerCallback = onAnswer;
    this.onContinueCallback = onContinue;

    // Position board directly in front of the player at eye height (ergonomic 1.4m distance for cabin and foot)
    const targetPos = playerPos.clone().addScaledVector(playerForward, 1.4);
    targetPos.y = Math.max(1.3, playerPos.y); // comfortable eye level
    this.group.position.copy(targetPos);

    // Look at player head
    this.group.lookAt(playerPos.x, targetPos.y, playerPos.z);

    this.group.visible = true;

    // Enable option raycast hit boxes
    this.optionHitMeshes.forEach(mesh => { mesh.visible = true; });
    if (this.continueHitMesh) this.continueHitMesh.visible = false;

    this.renderQuestionState();
  }

  renderQuestionState() {
    const ctx = this.ctx;
    if (!ctx || !this.quizData) return;
    const q = this.quizData;

    ctx.clearRect(0, 0, 2048, 1536);

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 1536);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 2048, 1536);

    // Subtle sci-fi grid
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 2048; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1536);
      ctx.stroke();
    }
    for (let y = 0; y < 1536; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(2048, y);
      ctx.stroke();
    }

    // Top Header Banner
    const headGrad = ctx.createLinearGradient(0, 0, 2048, 0);
    headGrad.addColorStop(0, 'rgba(34, 197, 94, 0.25)');
    headGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.20)');
    headGrad.addColorStop(1, 'rgba(34, 197, 94, 0.25)');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(40, 40, 1968, 120, 20);
    ctx.fill();

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 44px Outfit, sans-serif';
    ctx.fillText('🌟 AGRICULTURAL KNOWLEDGE CHALLENGE', 80, 115);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 36px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${q.xpReward || 50} XP REWARD`, 1968, 115);
    ctx.textAlign = 'left';

    // Big Question Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Outfit, sans-serif';
    this.wrapText(ctx, q.question, 80, 240, 1888, 68);

    // Render 4 Option Buttons
    const optionY = [510, 700, 890, 1080];
    const letters = ['A', 'B', 'C', 'D'];
    const controllerShortcuts = ['Press (A)', 'Press (B)', 'Press (X)', 'Press (Y)'];

    for (let i = 0; i < q.options.length; i++) {
      const y = optionY[i];
      const isSelected = (i === this.selectedIndex);

      // Card Box
      ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(80, y, 1888, 150, 18);
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = isSelected ? 4 : 2;
      ctx.stroke();

      // Letter Badge Pill
      ctx.fillStyle = isSelected ? '#0284c7' : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(110, y + 25, 90, 100, 14);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(letters[i], 155, y + 92);
      ctx.textAlign = 'left';

      // Option Text
      ctx.fillStyle = isSelected ? '#ffffff' : '#e2e8f0';
      ctx.font = 'bold 38px Outfit, sans-serif';
      this.wrapText(ctx, q.options[i], 230, y + 68, 1400, 46);

      // Controller shortcut tag
      ctx.fillStyle = isSelected ? '#38bdf8' : '#64748b';
      ctx.font = 'bold 26px Outfit, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(controllerShortcuts[i], 1920, y + 88);
      ctx.textAlign = 'left';
    }

    // Bottom Navigation Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(80, 1310, 1888, 160, 20);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 32px Outfit, sans-serif';
    ctx.fillText('🎮 VR CONTROLLER SHORTCUTS:', 120, 1375);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '28px Outfit, sans-serif';
    ctx.fillText('• Aim Green Controller Laser at option and Pull Trigger to pick answer.', 120, 1420);
    ctx.fillText('• Or directly click (A) for A, (B) for B, (X) for C, (Y) for D!', 120, 1455);

    this.texture.needsUpdate = true;
  }

  renderAnswerState(selectedIndex) {
    const ctx = this.ctx;
    if (!ctx || !this.quizData) return;
    const q = this.quizData;
    const isCorrect = (selectedIndex === q.correctIndex);

    ctx.clearRect(0, 0, 2048, 1536);

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 1536);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 2048, 1536);

    // Top Header Banner
    ctx.fillStyle = isCorrect ? 'rgba(34, 197, 94, 0.28)' : 'rgba(239, 68, 68, 0.25)';
    ctx.beginPath();
    ctx.roundRect(40, 40, 1968, 120, 20);
    ctx.fill();

    ctx.strokeStyle = isCorrect ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = isCorrect ? '#22c55e' : '#ef4444';
    ctx.font = 'bold 44px Outfit, sans-serif';
    ctx.fillText(isCorrect ? '✨ CORRECT ANSWER! CHALLENGE COMPLETED' : '❌ NOT QUITE! REVIEW THE SCIENCE', 80, 115);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 36px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${q.xpReward || 50} XP EARNED`, 1968, 115);
    ctx.textAlign = 'left';

    // Question Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 38px Outfit, sans-serif';
    this.wrapText(ctx, q.question, 80, 220, 1888, 48);

    // Render Options with Green/Red Color Coding
    const optionY = [360, 520, 680, 840];
    const letters = ['A', 'B', 'C', 'D'];

    for (let i = 0; i < q.options.length; i++) {
      const y = optionY[i];
      const isChosen = (i === selectedIndex);
      const isRightAnswer = (i === q.correctIndex);

      let boxBg = 'rgba(15, 23, 42, 0.6)';
      let boxBorder = 'rgba(255, 255, 255, 0.1)';
      let letterBg = '#1e293b';

      if (isRightAnswer) {
        boxBg = 'rgba(34, 197, 94, 0.25)';
        boxBorder = '#22c55e';
        letterBg = '#15803d';
      } else if (isChosen && !isCorrect) {
        boxBg = 'rgba(239, 68, 68, 0.25)';
        boxBorder = '#ef4444';
        letterBg = '#b91c1c';
      }

      ctx.fillStyle = boxBg;
      ctx.beginPath();
      ctx.roundRect(80, y, 1888, 130, 16);
      ctx.fill();

      ctx.strokeStyle = boxBorder;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Letter Badge
      ctx.fillStyle = letterBg;
      ctx.beginPath();
      ctx.roundRect(110, y + 20, 75, 90, 12);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(letters[i], 147, y + 80);
      ctx.textAlign = 'left';

      // Text
      ctx.fillStyle = isRightAnswer ? '#4ade80' : (isChosen ? '#fca5a5' : '#64748b');
      ctx.font = 'bold 34px Outfit, sans-serif';
      this.wrapText(ctx, q.options[i], 215, y + 60, 1500, 40);

      // Status mark
      if (isRightAnswer) {
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 42px Outfit, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('✓ CORRECT', 1920, y + 78);
        ctx.textAlign = 'left';
      } else if (isChosen && !isCorrect) {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 42px Outfit, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('✗ SELECTED', 1920, y + 78);
        ctx.textAlign = 'left';
      }
    }

    // Scientific Explanation Card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(80, 1010, 1888, 240, 20);
    ctx.fill();

    ctx.strokeStyle = isCorrect ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = isCorrect ? '#22c55e' : '#38bdf8';
    ctx.font = 'bold 32px Outfit, sans-serif';
    ctx.fillText(isCorrect ? '📖 SCIENTIFIC RATIONALE:' : '💡 AGRONOMY LESSON:', 120, 1065);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '32px Outfit, sans-serif';
    this.wrapText(ctx, q.explanation, 120, 1125, 1800, 44);

    // Big Glowing Continue Button
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(420, 1310, 1208, 140, 28);
    ctx.fill();

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 46px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶ CONTINUE JOURNEY (Press [A] or Pull Trigger)', 1024, 1395);
    ctx.textAlign = 'left';

    this.texture.needsUpdate = true;

    // Enable continue hit mesh and disable options
    this.optionHitMeshes.forEach(mesh => { mesh.visible = false; });
    if (this.continueHitMesh) this.continueHitMesh.visible = true;
  }

  handleOptionClick(index) {
    if (this.isAnswered) return;
    this.isAnswered = true;
    this.selectedIndex = index;

    if (this.onAnswerCallback) {
      this.onAnswerCallback(index);
    }

    this.renderAnswerState(index);
  }

  handleContinueClick() {
    this.hide();
    if (this.onContinueCallback) {
      const cb = this.onContinueCallback;
      this.onContinueCallback = null;
      cb();
    }
  }

  hide() {
    this.group.visible = false;
    this.isAnswered = false;
    this.optionHitMeshes.forEach(mesh => { mesh.visible = false; });
    if (this.continueHitMesh) this.continueHitMesh.visible = false;
  }

  wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    if (!text) return;
    const words = text.split(' ');
    let line = '';
    let currY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currY);
        line = words[n] + ' ';
        currY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currY);
  }
}
