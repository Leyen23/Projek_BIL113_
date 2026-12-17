/* =========================================================
   FLAPPY BIRD: Física, controles y dibujo del juego.
   ========================================================= */
(() => {
  "use strict";

  const GAME_STATUS = Object.freeze({
    READY: "ready",
    PLAYING: "playing",
    GAME_OVER: "gameOver"
  });

  const GAME_CONFIG = Object.freeze({
    pipeWidth: 56,
    pipeGap: 145,
    pipeSpeed: 144,
    groundHeight: 48,
    pipeIntervalSeconds: 1.75,
    collisionPadding: 4,
    gravity: 1200,
    jumpVelocity: -420,
    difficultyScore: 20,
    movingPipeAmplitude: 26,
    movingPipeFrequency: 2.1
  });

  /* Datos visuales de los mundos temáticos */
  const WORLDS = {
    forest: {
      skyTop: "#0d2618",
      skyBottom: "#1f4d32",
      ground: "#2d1e12",
      groundEdge: "#4caf50",
      pipeBody: "#3b2414",
      pipeEdge: "#795548",
      detailColor: "rgba(13, 38, 24, 0.55)"
    },
    sky: {
      skyTop: "#1a4c8b",
      skyBottom: "#7ec8e3",
      ground: "#f0f8ff",
      groundEdge: "#ffffff",
      pipeBody: "#d4af37",
      pipeEdge: "#fff3c4",
      detailColor: "rgba(255, 255, 255, 0.35)"
    },
    hell: {
      skyTop: "#1a0505",
      skyBottom: "#6e1409",
      ground: "#2b0909",
      groundEdge: "#ff5722",
      pipeBody: "#262626",
      pipeEdge: "#ff3d00",
      detailColor: "rgba(255, 87, 34, 0.45)"
    },
    ice: {
      skyTop: "#091f36",
      skyBottom: "#2b5876",
      ground: "#cce7f5",
      groundEdge: "#80deea",
      pipeBody: "#4fc3f7",
      pipeEdge: "#e1f5fe",
      detailColor: "rgba(225, 245, 254, 0.4)"
    }
  };

  /* Sprites retro de 8 × 8 píxeles */
  const CHARACTERS = {
    leaf: {
      colors: { 1: "#4caf50", 2: "#a5d6a7", 3: "#2e7d32" },
      pixels: [
        "00001110", "00112110", "01121110", "11211100",
        "12111000", "11130000", "03300000", "30000000"
      ]
    },
    feather: {
      colors: { 1: "#f5f5f5", 2: "#d4af37", 3: "#bdbdbd" },
      pixels: [
        "00000111", "00001121", "00011210", "00112100",
        "01321000", "03230000", "22000000", "20000000"
      ]
    },
    flame: {
      colors: { 1: "#ff3d00", 2: "#ffea00", 3: "#ff9100" },
      pixels: [
        "00010000", "00111000", "01131100", "11323110",
        "13222310", "13222310", "01323100", "00111000"
      ]
    },
    snowflake: {
      colors: { 1: "#80deea", 2: "#ffffff", 3: "#26c6da" },
      pixels: [
        "00010000", "10020010", "01020100", "12222221",
        "01020100", "10020010", "00010000", "00000000"
      ]
    }
  };

  /* Traduce los valores existentes en los botones a identificadores en inglés */
  const CHARACTER_IDS = {
    hoja: "leaf",
    pluma: "feather",
    llama: "flame",
    copo: "snowflake"
  };

  const WORLD_IDS = {
    bosque: "forest",
    cielo: "sky",
    infierno: "hell",
    hielo: "ice"
  };

  /* Funciones puras compartidas con las pruebas de física */
  const FlappyGameCore = Object.freeze({
    advanceBird(bird, deltaTime = 1 / 60) {
      const velocity = bird.velocity + bird.gravity * deltaTime;
      const y = bird.y + bird.velocity * deltaTime
        + 0.5 * bird.gravity * deltaTime ** 2;
      return { ...bird, velocity, y };
    },

    hitsBoundary(bird, groundY) {
      return bird.y < 0 || bird.y + bird.size >= groundY;
    },

    hitsPipe(bird, pipe, pipeWidth, pipeGap, padding = 4) {
      const hitX = bird.x + padding;
      const hitY = bird.y + padding;
      const hitSize = bird.size - padding * 2;
      const overlapsX = hitX + hitSize > pipe.x && hitX < pipe.x + pipeWidth;
      const overlapsY = hitY < pipe.topHeight || hitY + hitSize > pipe.topHeight + pipeGap;

      return overlapsX && overlapsY;
    },

    hasPassedPipe(birdX, pipeX, pipeWidth) {
      return pipeX + pipeWidth < birdX;
    },

    getPipeTop(baseTop, elapsedTime, phase, score, minimum, maximum) {
      if (score < GAME_CONFIG.difficultyScore) return baseTop;

      const movement = Math.sin(
        elapsedTime * GAME_CONFIG.movingPipeFrequency + phase
      ) * GAME_CONFIG.movingPipeAmplitude;
      return Math.max(minimum, Math.min(maximum, baseTop + movement));
    }
  });

  if (typeof window !== "undefined") {
    window.FlappyGameCore = FlappyGameCore;
  }

  const canvas = document.getElementById("flappy-canvas");

  /* Permite cargar las funciones de física sin iniciar el juego (pruebas) */
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const registrationSection = document.getElementById("registro-seccion");
  const gameSection = document.getElementById("juego-seccion");
  const playerForm = document.getElementById("player-form");
  const nicknameInput = document.getElementById("nickname");
  const nameInput = document.getElementById("nombre");
  const emailInput = document.getElementById("email");
  const nicknameDisplay = document.getElementById("display-nickname");
  const scoreDisplay = document.getElementById("current-score");
  const scorePopup = document.getElementById("score-pop");
  const finalScoreDisplay = document.getElementById("final-score");
  const gameOverTitle = document.getElementById("gameover-title");
  const recordBanner = document.getElementById("record-banner");
  const recordMessage = document.getElementById("record-message");
  const recordScoreDisplay = document.getElementById("record-score");
  const confettiContainer = document.getElementById("confetti-container");
  const startOverlay = document.getElementById("start-overlay");
  const gameOverOverlay = document.getElementById("gameover-overlay");
  const restartButton = document.getElementById("btn-restart");
  const difficultyHint = document.getElementById("difficulty-hint");
  const canvasWrapper = document.querySelector(".canvas-wrapper");

  const requiredElements = [
    context,
    registrationSection,
    gameSection,
    playerForm,
    nicknameInput,
    nameInput,
    emailInput,
    nicknameDisplay,
    scoreDisplay,
    scorePopup,
    finalScoreDisplay,
    gameOverTitle,
    recordBanner,
    recordMessage,
    recordScoreDisplay,
    confettiContainer,
    startOverlay,
    gameOverOverlay,
    restartButton,
    difficultyHint,
    canvasWrapper
  ];

  if (requiredElements.some(element => !element)) {
    console.error("Faltan elementos necesarios para iniciar Flappy Bird.");
    return;
  }

  scoreDisplay.addEventListener("animationend", () => {
    scoreDisplay.classList.remove("score-bump");
  });
  scorePopup.addEventListener("animationend", () => {
    scorePopup.classList.remove("score-popup-active");
  });

  const bird = {
    x: 80,
    y: 250,
    size: 32,
    velocity: 0,
    gravity: GAME_CONFIG.gravity,
    jumpVelocity: GAME_CONFIG.jumpVelocity
  };

  let currentPlayer = { nickname: "PLY", name: "", email: "" };
  let currentCharacter = "leaf";
  let currentWorld = "forest";
  let gameStatus = GAME_STATUS.READY;
  let score = 0;
  let frameCount = 0;
  let elapsedTime = 0;
  let pipeSpawnTimer = 0;
  let lastFrameTimestamp = null;
  let sharedBestAtStart = 0;
  let sharedBestLoaded = false;
  let pipes = [];
  let loopIsRunning = false;

  /* =========================================================
     FORMULARIO Y SELECTORES
     ========================================================= */
  playerForm.addEventListener("submit", event => {
    event.preventDefault();

    const nickname = nicknameInput.value.trim().slice(0, 8).toUpperCase();
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!nickname) {
      nicknameInput.setCustomValidity("Enter a nickname to continue.");
      nicknameInput.reportValidity();
      return;
    }

    nicknameInput.setCustomValidity("");
    nameInput.setCustomValidity(name ? "" : "Enter your name.");
    emailInput.setCustomValidity(email ? "" : "Enter your email address.");

    if (!playerForm.reportValidity()) return;

    currentPlayer = { nickname, name, email };
    nicknameDisplay.textContent = nickname;
    registrationSection.classList.add("hidden");
    gameSection.classList.remove("hidden");

    resetGame();
    startGameLoop();
  });

  [nicknameInput, nameInput, emailInput].forEach(input => {
    input.addEventListener("input", () => input.setCustomValidity(""));
  });

  function setupSelector(selectorId, dataKey, translations, onSelect) {
    const selector = document.getElementById(selectorId);
    if (!selector) return;

    selector.addEventListener("click", event => {
      const button = event.target.closest(`button[data-${dataKey}]`);
      if (!button || !selector.contains(button)) return;

      const selectedId = translations[button.dataset[dataKey]];
      if (!selectedId) return;

      selector.querySelector(".active")?.classList.remove("active");
      button.classList.add("active");
      onSelect(selectedId);
    });
  }

  setupSelector("char-selector", "char", CHARACTER_IDS, id => {
    currentCharacter = id;
  });

  setupSelector("world-selector", "world", WORLD_IDS, id => {
    currentWorld = id;
  });

  /* =========================================================
     CONTROLES
     ========================================================= */
  function flap() {
    if (gameStatus === GAME_STATUS.READY) {
      gameStatus = GAME_STATUS.PLAYING;
      startOverlay.classList.add("hidden");
    }

    if (gameStatus === GAME_STATUS.PLAYING) {
      bird.velocity = bird.jumpVelocity;
    }
  }

  window.addEventListener("keydown", event => {
    const isJumpKey = event.code === "Space" || event.code === "ArrowUp";
    if (!isJumpKey || event.repeat || gameSection.classList.contains("hidden")) return;
    if (event.target.closest?.("button, a, input")) return;

    event.preventDefault();
    flap();
  });

  canvasWrapper.addEventListener("pointerdown", event => {
    if (event.target.closest("button, a")) return;
    event.preventDefault();
    flap();
  });

  restartButton.addEventListener("click", () => {
    resetGame();
    startGameLoop();
  });

  /* =========================================================
     ACTUALIZACIÓN, PUNTUACIÓN Y COLISIONES
     ========================================================= */
  function resetGame() {
    bird.y = 240;
    bird.velocity = 0;
    pipes = [];
    score = 0;
    frameCount = 0;
    elapsedTime = 0;
    pipeSpawnTimer = 0;
    gameStatus = GAME_STATUS.READY;

    scoreDisplay.textContent = "0";
    scoreDisplay.classList.remove("score-bump");
    scorePopup.textContent = "";
    scorePopup.classList.remove("score-popup-active");
    gameOverTitle.textContent = "GAME OVER";
    recordBanner.classList.add("hidden");
    confettiContainer.replaceChildren();
    difficultyHint.textContent = "Pipes start moving when you reach 20 points.";
    difficultyHint.classList.remove("difficulty-unlocked");
    gameOverOverlay.classList.add("hidden");
    startOverlay.classList.remove("hidden");
    loadSharedRecordAtStart();
    drawGame();
  }

  function loadSharedRecordAtStart() {
    sharedBestAtStart = 0;
    sharedBestLoaded = false;
    if (!window.GameStorage) return;

    window.GameStorage.getSharedTopGames(1).then(({ games, shared }) => {
      if (!shared) return;
      sharedBestAtStart = Number(games[0]?.score) || 0;
      sharedBestLoaded = true;
    });
  }

  function getPersonalBest() {
    const key = `alieo_personal_best_${currentPlayer.nickname}`;
    try {
      return Number(localStorage.getItem(key)) || 0;
    } catch (error) {
      console.warn("Personal best could not be read.", error);
      return 0;
    }
  }

  function savePersonalBest(bestScore) {
    const key = `alieo_personal_best_${currentPlayer.nickname}`;
    try {
      localStorage.setItem(key, String(bestScore));
    } catch (error) {
      console.warn("Personal best could not be saved.", error);
    }
  }

  function launchConfetti() {
    const colors = ["#D4AF37", "#F3E5AB", "#FFF4C2", "#CD7F32", "#FFFFFF"];
    confettiContainer.replaceChildren();

    for (let index = 0; index < 64; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.setProperty("--confetti-left", `${Math.random() * 100}%`);
      piece.style.setProperty("--confetti-delay", `${Math.random() * 0.45}s`);
      piece.style.setProperty("--confetti-color", colors[index % colors.length]);
      piece.style.setProperty("--confetti-spin", `${Math.random() * 900 - 450}deg`);
      piece.style.setProperty("--confetti-sway", `${Math.random() * 140 - 70}px`);
      confettiContainer.appendChild(piece);
    }
  }

  async function saveFinishedGame() {
    if (!window.GameStorage) {
      console.error("GameStorage was not found in js/storage.js.");
      return;
    }

    try {
      await window.GameStorage.saveGame(
        {
          nickname: currentPlayer.nickname,
          name: currentPlayer.name,
          email: currentPlayer.email
        },
        score,
        currentCharacter,
        currentWorld
      );
    } catch (error) {
      console.error("The game could not be saved in this browser.", error);
    }
  }

  function finishGame() {
    if (gameStatus === GAME_STATUS.GAME_OVER) return;

    gameStatus = GAME_STATUS.GAME_OVER;
    finalScoreDisplay.textContent = String(score);

    const previousBest = getPersonalBest();
    const newPersonalRecord = score > previousBest;
    const newGlobalRecord = sharedBestLoaded && score > sharedBestAtStart;

    if (newPersonalRecord) {
      savePersonalBest(score);
    }

    if (newPersonalRecord || newGlobalRecord) {
      gameOverTitle.textContent = "NEW RECORD!";
      recordMessage.textContent = newGlobalRecord
        ? "NEW ALL-TIME HIGH SCORE!"
        : "NEW PERSONAL BEST!";
      recordScoreDisplay.textContent = String(score);
      recordBanner.classList.remove("hidden");
      launchConfetti();
    } else {
      gameOverTitle.textContent = "GAME OVER";
      recordBanner.classList.add("hidden");
      confettiContainer.replaceChildren();
    }

    startOverlay.classList.add("hidden");
    gameOverOverlay.classList.remove("hidden");
    void saveFinishedGame();
  }

  function createPipe() {
    const minimumTop = 60;
    const maximumTop = Math.max(
      minimumTop,
      canvas.height - GAME_CONFIG.groundHeight - GAME_CONFIG.pipeGap - 60
    );
    const safeMinimum = minimumTop + GAME_CONFIG.movingPipeAmplitude;
    const safeMaximum = Math.max(
      safeMinimum,
      maximumTop - GAME_CONFIG.movingPipeAmplitude
    );
    const topHeight = Math.floor(
      Math.random() * (safeMaximum - safeMinimum + 1)
    ) + safeMinimum;

    return {
      x: canvas.width,
      baseTopHeight: topHeight,
      topHeight,
      motionPhase: Math.random() * Math.PI * 2,
      passed: false
    };
  }

  function updateGame(deltaTime) {
    if (gameStatus !== GAME_STATUS.PLAYING) return;

    elapsedTime += deltaTime;
    frameCount += deltaTime * 60;
    pipeSpawnTimer += deltaTime;
    Object.assign(bird, FlappyGameCore.advanceBird(bird, deltaTime));

    if (pipeSpawnTimer >= GAME_CONFIG.pipeIntervalSeconds) {
      pipes.push(createPipe());
      pipeSpawnTimer -= GAME_CONFIG.pipeIntervalSeconds;
    }

    for (const pipe of pipes) {
      pipe.x -= GAME_CONFIG.pipeSpeed * deltaTime;
      pipe.topHeight = FlappyGameCore.getPipeTop(
        pipe.baseTopHeight,
        elapsedTime,
        pipe.motionPhase,
        score,
        60,
        canvas.height - GAME_CONFIG.groundHeight - GAME_CONFIG.pipeGap - 60
      );

      if (FlappyGameCore.hitsPipe(
        bird,
        pipe,
        GAME_CONFIG.pipeWidth,
        GAME_CONFIG.pipeGap,
        GAME_CONFIG.collisionPadding
      )) {
        finishGame();
        return;
      }

      if (!pipe.passed && FlappyGameCore.hasPassedPipe(
        bird.x,
        pipe.x,
        GAME_CONFIG.pipeWidth
      )) {
        pipe.passed = true;
        score += 1;
        scoreDisplay.textContent = String(score);
        scorePopup.textContent = "+1";
        scoreDisplay.classList.remove("score-bump");
        scorePopup.classList.remove("score-popup-active");
        void scorePopup.offsetWidth;
        scoreDisplay.classList.add("score-bump");
        scorePopup.classList.add("score-popup-active");
        if (score >= GAME_CONFIG.difficultyScore) {
          difficultyHint.textContent = "Difficulty increased: the pipes are moving!";
          difficultyHint.classList.add("difficulty-unlocked");
        }
      }
    }

    pipes = pipes.filter(pipe => pipe.x + GAME_CONFIG.pipeWidth >= 0);

    const groundY = canvas.height - GAME_CONFIG.groundHeight;
    if (FlappyGameCore.hitsBoundary(bird, groundY)) {
      finishGame();
    }
  }

  /* =========================================================
     DIBUJO DEL MUNDO, OBSTÁCULOS Y PERSONAJE
     ========================================================= */
  function drawBackground(world) {
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, world.skyTop);
    gradient.addColorStop(1, world.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = world.detailColor;

    if (currentWorld === "forest" || currentWorld === "ice") {
      const peakHeight = currentWorld === "forest" ? 120 : 150;
      const peakWidth = currentWorld === "forest" ? 70 : 120;

      for (let x = -20; x < canvas.width; x += peakWidth) {
        context.beginPath();
        context.moveTo(x, canvas.height - GAME_CONFIG.groundHeight);
        context.lineTo(
          x + peakWidth / 2,
          canvas.height - GAME_CONFIG.groundHeight - peakHeight
        );
        context.lineTo(x + peakWidth, canvas.height - GAME_CONFIG.groundHeight);
        context.fill();
      }
    } else if (currentWorld === "sky") {
      context.fillRect(40, 80, 70, 22);
      context.fillRect(230, 140, 90, 26);
      context.fillRect(120, 240, 60, 18);
    } else {
      for (let index = 0; index < 12; index += 1) {
        const x = (index * 37 + frameCount) % canvas.width;
        const y = (index * 53) % (canvas.height - GAME_CONFIG.groundHeight);
        context.fillRect(x, y, 4, 4);
      }
    }
  }

  function drawPipes(world) {
    context.fillStyle = world.pipeBody;
    context.strokeStyle = world.pipeEdge;
    context.lineWidth = 3;

    pipes.forEach(pipe => {
      const bottomY = pipe.topHeight + GAME_CONFIG.pipeGap;
      const bottomHeight = canvas.height - GAME_CONFIG.groundHeight - bottomY;

      context.fillRect(pipe.x, 0, GAME_CONFIG.pipeWidth, pipe.topHeight);
      context.strokeRect(pipe.x, 0, GAME_CONFIG.pipeWidth, pipe.topHeight);
      context.fillRect(pipe.x, bottomY, GAME_CONFIG.pipeWidth, bottomHeight);
      context.strokeRect(pipe.x, bottomY, GAME_CONFIG.pipeWidth, bottomHeight);
    });
  }

  function drawGround(world) {
    const groundY = canvas.height - GAME_CONFIG.groundHeight;
    context.fillStyle = world.ground;
    context.fillRect(0, groundY, canvas.width, GAME_CONFIG.groundHeight);
    context.fillStyle = world.groundEdge;
    context.fillRect(0, groundY, canvas.width, 5);
  }

  function drawCharacter() {
    const character = CHARACTERS[currentCharacter] || CHARACTERS.leaf;
    const pixelSize = bird.size / 8;
    const rotation = Math.max(-0.45, Math.min(0.85, bird.velocity / 650));

    context.save();
    context.translate(bird.x + bird.size / 2, bird.y + bird.size / 2);
    context.rotate(rotation);
    character.pixels.forEach((row, rowIndex) => {
      [...row].forEach((pixel, columnIndex) => {
        if (pixel === "0") return;

        context.fillStyle = character.colors[pixel];
        context.fillRect(
          -bird.size / 2 + columnIndex * pixelSize,
          -bird.size / 2 + rowIndex * pixelSize,
          pixelSize,
          pixelSize
        );
      });
    });
    context.restore();
  }

  function drawGame() {
    const world = WORLDS[currentWorld] || WORLDS.forest;
    drawBackground(world);
    drawPipes(world);
    drawGround(world);
    drawCharacter();
  }

  /* =========================================================
     BUCLE PRINCIPAL: se detiene al terminar la partida
     ========================================================= */
  function startGameLoop() {
    if (loopIsRunning) return;
    loopIsRunning = true;
    lastFrameTimestamp = null;
    window.requestAnimationFrame(gameLoop);
  }

  function gameLoop(timestamp) {
    if (!loopIsRunning) return;

    const deltaTime = lastFrameTimestamp === null
      ? 1 / 60
      : Math.min((timestamp - lastFrameTimestamp) / 1000, 0.05);
    lastFrameTimestamp = timestamp;

    updateGame(deltaTime);
    drawGame();

    if (gameStatus === GAME_STATUS.GAME_OVER) {
      loopIsRunning = false;
      lastFrameTimestamp = null;
      return;
    }

    window.requestAnimationFrame(gameLoop);
  }
})();
