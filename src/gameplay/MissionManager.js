/**
 * AgroVerse VR — 14-Scene Narrative & Mission Progression Manager
 * Kid-friendly, easy-to-understand language guiding players through
 * tractor driving, plowing the empty 3rd field, planting seeds, watching crops grow,
 * and harvesting with the combine harvester.
 */

export const STORY_SCENES = [
  {
    index: 0,
    id: 'welcome',
    title: 'Welcome to the Farm!',
    objective: 'Meet your cute flying helper robot!',
    step: 'STEP 1: Walk with [W, A, S, D] to the yellow glowing circle.',
    hint: 'Follow the yellow light circle to learn how to play!',
    xpReward: 100
  },
  {
    index: 1,
    id: 'find_tractor',
    title: 'Meet Your Green Tractor',
    objective: 'Walk over to the big green tractor in the barn.',
    step: 'STEP 2: Follow the yellow light to your green tractor.',
    hint: 'Walk into the open shed where your tractor is parked.',
    xpReward: 100
  },
  {
    index: 2,
    id: 'tractor_cabin',
    title: 'Drive Your Tractor!',
    objective: 'Hop inside the tractor driver seat!',
    step: 'STEP 3: Press [F] to climb in! Steer with [A and D], drive forward with [W], reverse with [S].',
    hint: 'Press [F] near the tractor door to start driving!',
    xpReward: 150
  },
  {
    index: 3,
    id: 'drive_to_field_3',
    title: 'Drive to the Empty 3rd Field',
    objective: 'Drive your tractor to the big brown empty field on the right.',
    step: 'STEP 4: Drive your tractor following the yellow beacon to the 3rd field!',
    hint: 'Drive out of the yard and turn right into the empty brown field.',
    xpReward: 125
  },
  {
    index: 4,
    id: 'plow_field_3',
    title: 'Plow the Empty Field!',
    objective: 'Lower your plow and drive to dig soft plowed lines in the soil.',
    step: 'STEP 5: Press [E] or [G] to lower plow, then drive to create plowed rows!',
    hint: 'Drive forward with the plow down to create rich dark soil furrows.',
    xpReward: 175
  },
  {
    index: 5,
    id: 'plant_seeds_field_3',
    title: 'Plant Seeds in the Field!',
    objective: 'Drive or press [E] to plant seeds into the soil rows!',
    step: 'STEP 6: Drive across the field or press [E] to drop seeds! ([G] toggles plow)',
    hint: 'Drive your tractor across the field to automatically plant seeds in rows!',
    xpReward: 175
  },
  {
    index: 6,
    id: 'water_crops',
    title: 'Water Your New Crops!',
    objective: 'Turn on the water sprinklers so your baby seeds can drink!',
    step: 'STEP 7: Drive or walk to the water pump at the yellow light and press [E] to turn on water!',
    hint: 'Press [E] by the water pump valve to sprinkle fresh water on your crops.',
    xpReward: 125
  },
  {
    index: 7,
    id: 'grow_crops',
    title: 'Watch the Crops Grow!',
    objective: 'Watch tiny green sprouts pop up and grow into tall golden crops!',
    step: 'STEP 8: Click the 5x or 10x button on the top bar to make time fly fast!',
    hint: 'Use 5x or 10x at the top to watch your plants grow up super fast!',
    xpReward: 125
  },
  {
    index: 8,
    id: 'inspect_ready_crops',
    title: 'Crops are Golden and Ready!',
    objective: 'See how tall and golden your plants have grown!',
    step: 'STEP 9: Drive or walk to your golden crops. They are ready to harvest!',
    hint: 'The wheat has turned rich gold and is ready for the giant combine harvester!',
    xpReward: 125
  },
  {
    index: 9,
    id: 'enter_harvester',
    title: 'Climb into the Combine Harvester!',
    objective: 'Hop inside the giant combine harvesting machine!',
    step: 'STEP 10: Follow the glowing light to the big Combine Harvester and press [F] to climb in!',
    hint: 'Press [F] by the harvester cabin ladder to take the controls.',
    xpReward: 150
  },
  {
    index: 10,
    id: 'harvest_crops',
    title: 'Harvest the Golden Crops!',
    objective: 'Drive the harvester into the golden crops to cut them section by section!',
    step: 'STEP 11: Drive the harvester into the crops! When it touches the crops, they get cut and fill your grain tank!',
    hint: 'Drive through the crops to cut sections and collect golden grain in your tank.',
    xpReward: 200
  },
  {
    index: 11,
    id: 'sell_at_market',
    title: 'Sell Grain at the Market!',
    objective: 'Take your harvest to the Market Stand to earn shiny gold coins!',
    step: 'STEP 12: Drive over to the Market Pavilion to sell your harvest!',
    hint: 'Sell your harvested grain to get rich and earn farm coins.',
    xpReward: 150
  },
  {
    index: 12,
    id: 'farmer_quiz',
    title: 'Fun Farmer Quiz!',
    objective: 'Answer a couple of fun questions about how plants grow!',
    step: 'STEP 13: Answer the fun questions to earn your Master Farmer badge!',
    hint: 'Answer simple questions about seeds, plowing, and water.',
    xpReward: 150
  },
  {
    index: 13,
    id: 'drone_crop_survey',
    title: 'Precision Drone Crop Health Survey',
    objective: 'Launch the AG-Drone X4 to fly over the green crops and inspect vital plant growth matrices!',
    step: 'STEP 14: Head to the Drone Launch Station and press [E] (or click the HUD Launch button) to survey the green crops!',
    hint: 'Watch your drone scan the green crop canopy and stream live NDVI, hydration, and chlorophyll metrics to the dual displays!',
    xpReward: 250
  },
  {
    index: 14,
    id: 'master_farmer_congrats',
    title: 'Master Farmer Trophy!',
    objective: 'You are an official Master Precision Farmer! Have fun exploring your farm!',
    step: 'HOORAY! You completed all precision farming directives! Drive any machine and have fun!',
    hint: 'Enjoy your farm, drive all vehicles, and launch the drone anytime you like!',
    xpReward: 350
  }
];

export class MissionManager {
  constructor(instructor, progression, economy, quiz, audio) {
    this.instructor = instructor;
    this.progression = progression;
    this.economy = economy;
    this.quiz = quiz;
    this.audio = audio;

    this.currentIndex = 0;
    this.currentScene = STORY_SCENES[0];
    this.onMissionChange = null;
  }

  startFirstMission() {
    this.setMission(0);
  }

  setMission(index) {
    if (index >= 0 && index < STORY_SCENES.length) {
      this.currentIndex = index;
      this.currentScene = STORY_SCENES[index];
      console.log(`Mission Active: [${this.currentIndex + 1}/${STORY_SCENES.length}] ${this.currentScene.title}`);

      // Instruct player with kid-friendly guidance
      this.triggerInstructorGuidance();

      if (this.onMissionChange) {
        this.onMissionChange(this.currentScene);
      }
    }
  }

  nextMission() {
    // If already waiting for or showing a quiz, do not re-trigger
    if (this.isWaitingForQuiz || (this.quiz && this.quiz.isOpen)) {
      return;
    }

    // Reward XP for completing current mission
    if (this.currentScene && this.currentScene.xpReward) {
      this.progression.addXP(this.currentScene.xpReward);
    }

    // Trigger kid-friendly quizzes after major farming steps
    if (this.currentIndex === 4) {
      // Just plowed the 3rd field
      this.isWaitingForQuiz = true;
      this.quiz.showQuiz('tillage_aeration');
      this.quiz.onQuizComplete = () => {
        this.isWaitingForQuiz = false;
        this.setMission(5);
      };
      return;
    } else if (this.currentIndex === 5) {
      // Just planted seeds in the 3rd field
      this.isWaitingForQuiz = true;
      this.quiz.showQuiz('seed_depth');
      this.quiz.onQuizComplete = () => {
        this.isWaitingForQuiz = false;
        this.setMission(6);
      };
      return;
    } else if (this.currentIndex === 6) {
      // Just watered seeds
      this.isWaitingForQuiz = true;
      this.quiz.showQuiz('drip_irrigation');
      this.quiz.onQuizComplete = () => {
        this.isWaitingForQuiz = false;
        this.setMission(7);
      };
      return;
    } else if (this.currentIndex === 12) {
      // Final quiz
      this.isWaitingForQuiz = true;
      this.quiz.showQuiz('crop_rotation');
      this.quiz.onQuizComplete = () => {
        this.isWaitingForQuiz = false;
        this.setMission(13);
      };
      return;
    }

    if (this.audio) {
      this.audio.playSuccessFanfare();
    }

    if (this.currentIndex < STORY_SCENES.length - 1) {
      this.setMission(this.currentIndex + 1);
    } else {
      this.progression.unlockAchievement('master_farmer');
      if (this.instructor && this.instructor.announceCompletion) {
        this.instructor.announceCompletion({ accuracy: 100 });
      }
    }
  }

  triggerInstructorGuidance() {
    if (!this.instructor) return;
    switch (this.currentIndex) {
      case 0: if (this.instructor.welcomePlayer) this.instructor.welcomePlayer(); break;
      case 1: if (this.instructor.guideFindTractor) this.instructor.guideFindTractor(); break;
      case 2: if (this.instructor.guideTractorTraining) this.instructor.guideTractorTraining(); break;
      case 3: if (this.instructor.guideDriveToField3) this.instructor.guideDriveToField3(); break;
      case 4: if (this.instructor.guidePlowField3) this.instructor.guidePlowField3(); break;
      case 5: if (this.instructor.guidePlantSeedsField3) this.instructor.guidePlantSeedsField3(); break;
      case 6: if (this.instructor.guideIrrigation) this.instructor.guideIrrigation(); break;
      case 7: if (this.instructor.guideGrowCrops) this.instructor.guideGrowCrops(); break;
      case 8: if (this.instructor.guideInspectReadyCrops) this.instructor.guideInspectReadyCrops(); break;
      case 9: if (this.instructor.guideEnterHarvester) this.instructor.guideEnterHarvester(); break;
      case 10: if (this.instructor.guideHarvesting) this.instructor.guideHarvesting(); break;
      case 11: if (this.instructor.guideMarket) this.instructor.guideMarket(); break;
      case 12: if (this.instructor.guideFarmerQuiz) this.instructor.guideFarmerQuiz(); break;
      case 13: if (this.instructor.guideDroneSurvey) this.instructor.guideDroneSurvey(); break;
      case 14: if (this.instructor.announceCompletion) this.instructor.announceCompletion({ accuracy: 100 }); break;
    }
  }

  getCurrentMissionInfo() {
    return {
      index: this.currentIndex,
      total: STORY_SCENES.length,
      title: this.currentScene.title,
      objective: this.currentScene.objective,
      hint: this.currentScene.hint,
      xpReward: this.currentScene.xpReward
    };
  }
}
