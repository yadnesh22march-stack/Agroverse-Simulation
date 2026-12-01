/**
 * AgroVerse VR — Interactive Agricultural Knowledge Quiz System
 * Presents multiple-choice challenges after farming operations with instant feedback,
 * scientific rationales, and gamified XP rewards.
 */

export const QUIZ_QUESTIONS = [
  {
    id: 'seed_depth',
    question: "Why do seeds need to be planted in soft, cozy soil?",
    options: [
      "So they don't get lost in the tractor engine",
      "So they get warm soil and water to sprout into healthy green plants",
      "To make the tractor drive faster",
      "So the birds can find and eat them easily"
    ],
    correctIndex: 1,
    explanation: "Great job! Seeds need soft, cozy soil with just enough water to sprout into baby green plants!",
    xpReward: 50
  },
  {
    id: 'drip_irrigation',
    question: "Why do we give water to our planted seeds and crops?",
    options: [
      "To wash the tractor wheels",
      "Because plants get thirsty and need water to drink and grow big and strong",
      "To turn the dirt into deep mud puddles",
      "To make it rain inside the house"
    ],
    correctIndex: 1,
    explanation: "Correct! Just like you and me, plants need water to drink so they can grow big, green, and strong!",
    xpReward: 50
  },
  {
    id: 'tillage_aeration',
    question: "Why do we plow the soil with our tractor before planting seeds?",
    options: [
      "To paint the field white",
      "To loosen the hard dirt so baby roots can easily spread and grow",
      "To make the tractor engine louder",
      "To hide farm toys in the ground"
    ],
    correctIndex: 1,
    explanation: "That's right! Plowing makes hard soil soft, fluffy, and full of fresh air so baby seeds can easily push their roots down!",
    xpReward: 50
  },
  {
    id: 'crop_rotation',
    question: "What does the big Combine Harvester do in the golden fields?",
    options: [
      "It gently cuts the tall golden crops and collects the clean grain in its tank",
      "It digs swimming pools for ducks",
      "It blows rainbow bubbles into the sky",
      "It paints the red barn blue"
    ],
    correctIndex: 0,
    explanation: "Spot on! The combine harvester gently cuts the golden wheat and collects the clean grain so we can make yummy bread!",
    xpReward: 50
  }
];

import * as THREE from 'three';
import { VRQuizBoard } from './VRQuizBoard.js';

export class QuizSystem {
  constructor(audioManager, progressionSystem) {
    this.audio = audioManager;
    this.progression = progressionSystem;
    this.currentQuiz = null;
    this.onQuizComplete = null;
    this.selectedIndex = 0;
    this.isOpen = false;
    this.isAnswered = false;
    this.game = null;
    this.vrQuizBoard = null;

    this.bindDOM();
  }

  initVR(scene, vrInteraction) {
    this.vrQuizBoard = new VRQuizBoard(scene, vrInteraction, this.audio, this.progression);
  }

  bindDOM() {
    this.modal = document.getElementById('quiz-modal');
    this.questionTitle = document.getElementById('quiz-question-title');
    this.optionsContainer = document.getElementById('quiz-options-container');
    this.feedback = document.getElementById('quiz-feedback');
    this.continueBtn = document.getElementById('quiz-continue-btn');

    if (this.modal) {
      // Prevent clicks inside the quiz dialog from passing through to 3D canvas or locking pointer
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          // Clicked overlay outside card - don't close, keep focus
          e.stopPropagation();
        }
      });
      this.modal.addEventListener('mousedown', (e) => e.stopPropagation());
    }

    if (this.continueBtn) {
      const advance = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.closeQuiz();
      };
      this.continueBtn.addEventListener('click', advance);
      this.continueBtn.addEventListener('pointerup', advance);
    }
  }

  showQuiz(questionId) {
    // Crucial Guard: If the quiz is already open, do NOT wipe or recreate DOM on each render frame!
    if (this.isOpen) return;

    const q = QUIZ_QUESTIONS.find(item => item.id === questionId) || QUIZ_QUESTIONS[0];
    this.currentQuiz = q;
    this.isOpen = true;
    this.isAnswered = false;
    this.selectedIndex = 0;

    // Show 3D in-VR Floating Holographic Quiz Board
    if (this.vrQuizBoard && this.game) {
      const headPos = new THREE.Vector3();
      const forward = new THREE.Vector3();
      if (this.game.sceneManager && this.game.sceneManager.camera) {
        this.game.sceneManager.camera.getWorldPosition(headPos);
        this.game.sceneManager.camera.getWorldDirection(forward);
      } else {
        headPos.copy(this.game.getPlayerWorldPosition());
        forward.set(0, 0, -1);
      }
      forward.y = 0;
      if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
      forward.normalize();

      this.vrQuizBoard.show(
        q,
        headPos,
        forward,
        (selectedIndex) => {
          this.selectAnswerIndex(selectedIndex);
        },
        () => {
          this.closeQuiz();
        }
      );
    }

    if (!this.modal) return;

    document.body.style.cursor = 'default';

    // Release mouse pointer lock immediately so player has a free, visible cursor to click answers
    if (document.exitPointerLock) {
      document.exitPointerLock();
    }
    if (this.game && this.game.player && this.game.player.pcControls) {
      this.game.player.pcControls.unlock();
    }

    this.questionTitle.textContent = q.question;
    this.optionsContainer.innerHTML = '';
    this.feedback.style.display = 'none';
    this.feedback.className = 'quiz-feedback';
    this.continueBtn.style.display = 'none';

    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((optText, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt-btn';
      btn.dataset.index = index;
      btn.setAttribute('tabindex', '0');

      const letter = letters[index] || String.fromCharCode(65 + index);
      btn.innerHTML = `
        <span class="quiz-opt-prefix">${letter}</span>
        <span class="quiz-opt-text">${optText}</span>
        <span class="quiz-opt-check"></span>
      `;

      // Hover synchronizes keyboard selection
      btn.addEventListener('mouseenter', () => {
        if (this.isAnswered) return;
        this.selectedIndex = index;
        this.updateOptionHighlight();
      });

      // Mouse click and pointer events with guard
      const chooseThisAnswer = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this.isAnswered) return;
        this.selectedIndex = index;
        this.updateOptionHighlight();
        this.handleAnswer(index, btn);
      };

      btn.addEventListener('click', chooseThisAnswer);
      btn.addEventListener('pointerup', chooseThisAnswer);
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('mousedown', (e) => e.stopPropagation());

      this.optionsContainer.appendChild(btn);
    });

    // Keyboard support: ArrowUp, ArrowDown, Enter, Space, and 1-4 / A-D
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
    }

    this.keyHandler = (e) => {
      if (!this.isOpen) return;

      // If answered already, Enter, Space or Escape advances
      if (this.isAnswered) {
        if (e.key === 'Enter' || e.code === 'Enter' || e.key === ' ' || e.code === 'Space' || e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          this.closeQuiz();
        }
        return;
      }

      // Arrow Down or Key S: Navigate to next option
      const isDown = e.key === 'ArrowDown' || e.key === 'Down' || e.code === 'ArrowDown' || e.code === 'KeyS' || e.keyCode === 40;
      if (isDown) {
        e.preventDefault();
        this.selectedIndex = (this.selectedIndex + 1) % q.options.length;
        this.updateOptionHighlight();
        if (this.audio && this.audio.playUIHover) this.audio.playUIHover();
        return;
      }

      // Arrow Up or Key W: Navigate to previous option
      const isUp = e.key === 'ArrowUp' || e.key === 'Up' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.keyCode === 38;
      if (isUp) {
        e.preventDefault();
        this.selectedIndex = (this.selectedIndex - 1 + q.options.length) % q.options.length;
        this.updateOptionHighlight();
        if (this.audio && this.audio.playUIHover) this.audio.playUIHover();
        return;
      }

      // Enter or Space: Confirm currently highlighted selection
      const isConfirm = e.key === 'Enter' || e.code === 'Enter' || e.keyCode === 13 || e.key === ' ' || e.code === 'Space' || e.keyCode === 32;
      if (isConfirm) {
        e.preventDefault();
        const btns = this.optionsContainer.querySelectorAll('.quiz-opt-btn');
        const activeBtn = btns[this.selectedIndex];
        if (activeBtn && !activeBtn.disabled) {
          this.handleAnswer(this.selectedIndex, activeBtn);
        }
        return;
      }

      // Direct shortcuts: 1/2/3/4 or A/B/C/D
      let chosenIndex = -1;
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';
      if (key === '1' || key === 'a' || code === 'Digit1' || code === 'KeyA') chosenIndex = 0;
      else if (key === '2' || key === 'b' || code === 'Digit2' || code === 'KeyB') chosenIndex = 1;
      else if (key === '3' || key === 'c' || code === 'Digit3' || code === 'KeyC') chosenIndex = 2;
      else if (key === '4' || key === 'd' || code === 'Digit4' || code === 'KeyD') chosenIndex = 3;

      if (chosenIndex >= 0 && chosenIndex < q.options.length) {
        e.preventDefault();
        this.selectedIndex = chosenIndex;
        this.updateOptionHighlight();
        const btns = this.optionsContainer.querySelectorAll('.quiz-opt-btn');
        if (btns[chosenIndex] && !btns[chosenIndex].disabled) {
          this.handleAnswer(chosenIndex, btns[chosenIndex]);
        }
      }
    };

    window.addEventListener('keydown', this.keyHandler);

    this.modal.style.display = 'flex';
    this.updateOptionHighlight();
  }

  updateOptionHighlight() {
    const btns = this.optionsContainer.querySelectorAll('.quiz-opt-btn');
    btns.forEach((btn, idx) => {
      if (idx === this.selectedIndex) {
        btn.classList.add('selected-option');
        if (document.activeElement !== btn && !this.isAnswered) {
          btn.focus();
        }
      } else {
        btn.classList.remove('selected-option');
      }
    });
  }

  selectAnswerIndex(index) {
    if (this.isAnswered || !this.currentQuiz) return;
    this.selectedIndex = index;
    const btns = this.optionsContainer ? this.optionsContainer.querySelectorAll('.quiz-opt-btn') : [];
    const activeBtn = btns[index] || null;
    this.handleAnswer(index, activeBtn);
  }

  handleAnswer(selectedIndex, clickedBtn) {
    if (this.isAnswered) return;
    this.isAnswered = true;

    const isCorrect = selectedIndex === this.currentQuiz.correctIndex;
    const allButtons = this.optionsContainer ? this.optionsContainer.querySelectorAll('.quiz-opt-btn') : [];
    allButtons.forEach(b => {
      b.disabled = true;
      b.classList.remove('selected-option');
    });

    if (clickedBtn) {
      if (isCorrect) {
        clickedBtn.classList.add('correct');
      } else {
        clickedBtn.classList.add('wrong');
      }
    }

    if (allButtons[this.currentQuiz.correctIndex]) {
      allButtons[this.currentQuiz.correctIndex].classList.add('correct');
    }

    if (this.feedback) {
      if (isCorrect) {
        this.feedback.className = 'quiz-feedback feedback-correct';
        this.feedback.innerHTML = `<strong>✨ Correct! (+${this.currentQuiz.xpReward} XP)</strong><br>${this.currentQuiz.explanation}`;
      } else {
        this.feedback.className = 'quiz-feedback feedback-wrong';
        this.feedback.innerHTML = `<strong>❌ Not quite!</strong><br>${this.currentQuiz.explanation}`;
      }
      this.feedback.style.display = 'block';
    }

    if (this.continueBtn) {
      this.continueBtn.style.display = 'inline-flex';
      this.continueBtn.textContent = 'Continue Journey (Press Enter ↵)';
      setTimeout(() => {
        if (this.continueBtn) this.continueBtn.focus();
      }, 50);
    }

    if (isCorrect) {
      if (this.audio && this.audio.playSuccessFanfare) this.audio.playSuccessFanfare();
      else if (this.audio && this.audio.playUIClick) this.audio.playUIClick();
      if (this.progression) this.progression.addXP(this.currentQuiz.xpReward);
    } else {
      if (this.audio && this.audio.playUIClick) this.audio.playUIClick();
    }

    // Synchronize 3D in-VR Quiz Board
    if (this.vrQuizBoard) {
      this.vrQuizBoard.renderAnswerState(selectedIndex);
    }
  }

  closeQuiz() {
    this.isOpen = false;
    this.isAnswered = false;
    if (this.vrQuizBoard) {
      this.vrQuizBoard.hide();
    }
    document.body.style.cursor = '';
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    if (this.modal) {
      this.modal.style.display = 'none';
    }
    if (this.onQuizComplete) {
      const cb = this.onQuizComplete;
      this.onQuizComplete = null;
      cb();
    }
  }
}
