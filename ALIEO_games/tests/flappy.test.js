/* =========================================================
   PRUEBAS AUTOMÁTICAS DE LA FÍSICA DEL JUEGO
   ========================================================= */
(() => {
  const results = document.getElementById("test-results");
  const summary = document.getElementById("test-summary");
  const core = window.FlappyGameCore;
  let passed = 0;
  let failed = 0;

  function updateSummary() {
    summary.textContent = `${passed} tests passed; ${failed} failed.`;
    summary.className = `test-summary ${failed === 0 ? "test-pass" : "test-fail"}`;
  }

  function reset() {
    passed = 0;
    failed = 0;
    results.replaceChildren();
    summary.textContent = "";
  }

  function run(name, test) {
    const item = document.createElement("li");

    try {
      test();
      item.className = "test-pass";
      item.textContent = `OK — ${name}`;
      passed += 1;
    } catch (error) {
      item.className = "test-fail";
      item.textContent = `FALLO — ${name}: ${error.message}`;
      failed += 1;
    }

    results.appendChild(item);
    updateSummary();
  }

  function advanceFrames(bird, frameCount) {
    let position = { ...bird };
    for (let frame = 0; frame < frameCount; frame += 1) {
      position = core.advanceBird(position, 1 / 60);
    }
    return position;
  }

  window.FlappyTestRunner = { reset, run, finish: updateSummary };

  window.runFlappyPhysicsTests = function runFlappyPhysicsTests() {
    reset();

    if (!core) {
      run("loads the physics functions", () => {
        throw new Error("FlappyGameCore was not found");
      });
      return;
    }

    run("jump moves the character upward", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      if (core.advanceBird(bird).y >= bird.y) throw new Error("the first jump did not rise");
    });

    run("the character reaches the expected height", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      const highestPoint = advanceFrames(bird, 19);
      if (highestPoint.y >= 190) throw new Error(`reached height: ${highestPoint.y}px`);
    });

    run("gravity brings the character back down", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      if (advanceFrames(bird, 50).y <= bird.y) {
        throw new Error("the character did not descend");
      }
    });

    run("trajectory is consistent at different frame rates", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      let atSixtyFps = { ...bird };
      let atOneTwentyFps = { ...bird };

      for (let frame = 0; frame < 60; frame += 1) {
        atSixtyFps = core.advanceBird(atSixtyFps, 1 / 60);
      }
      for (let frame = 0; frame < 120; frame += 1) {
        atOneTwentyFps = core.advanceBird(atOneTwentyFps, 1 / 120);
      }

      if (Math.abs(atSixtyFps.y - atOneTwentyFps.y) > 0.01) {
        throw new Error("trajectory changed with the frame rate");
      }
    });

    run("detects collisions with the ceiling and ground", () => {
      if (!core.hitsBoundary({ y: -1, size: 32 }, 512)) throw new Error("ceiling collision was missed");
      if (!core.hitsBoundary({ y: 480, size: 32 }, 512)) throw new Error("ground collision was missed");
    });

    run("detects a pipe entering the hitbox", () => {
      if (!core.hitsPipe(
        { x: 80, y: 100, size: 32 },
        { x: 100, topHeight: 110 },
        56,
        145
      )) {
        throw new Error("pipe collision was missed");
      }
    });

    run("does not report a collision with a distant pipe", () => {
      if (core.hitsPipe(
        { x: 80, y: 100, size: 32 },
        { x: 200, topHeight: 110 },
        56,
        145
      )) {
        throw new Error("reported a false collision");
      }
    });

    run("scores only after the bird passes a pipe", () => {
      if (!core.hasPassedPipe(80, 20, 56)) throw new Error("did not score after passing the pipe");
      if (core.hasPassedPipe(80, 25, 56)) throw new Error("scored before passing the pipe");
    });

    run("pipes start moving at 20 points", () => {
      const stationaryTop = core.getPipeTop(180, 0.5, 0, 19, 60, 307);
      const movingTop = core.getPipeTop(180, 0.5, 0, 20, 60, 307);
      if (stationaryTop !== 180) throw new Error("pipes moved before the score threshold");
      if (movingTop === 180) throw new Error("pipes did not start moving");
    });
  };
})();
