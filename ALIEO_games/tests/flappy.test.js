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
    summary.textContent = `${passed} pruebas correctas; ${failed} fallidas.`;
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
      run("carga de las funciones de física", () => {
        throw new Error("no se encontró FlappyGameCore");
      });
      return;
    }

    run("el salto mueve al personaje hacia arriba", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      if (core.advanceBird(bird).y >= bird.y) throw new Error("el primer salto no subió");
    });

    run("el personaje alcanza la altura esperada", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      const highestPoint = advanceFrames(bird, 19);
      if (highestPoint.y >= 190) throw new Error(`altura alcanzada: ${highestPoint.y}px`);
    });

    run("la gravedad hace que el personaje vuelva a bajar", () => {
      const bird = { y: 250, velocity: -420, gravity: 1200 };
      if (advanceFrames(bird, 50).y <= bird.y) {
        throw new Error("el personaje no volvió a descender");
      }
    });

    run("la trayectoria no depende de la frecuencia de pantalla", () => {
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
        throw new Error("la trayectoria cambia con los FPS");
      }
    });

    run("detecta el choque con el techo y el suelo", () => {
      if (!core.hitsBoundary({ y: -1, size: 32 }, 512)) throw new Error("no detectó el techo");
      if (!core.hitsBoundary({ y: 480, size: 32 }, 512)) throw new Error("no detectó el suelo");
    });

    run("detecta un tubo que invade la hitbox", () => {
      if (!core.hitsPipe(
        { x: 80, y: 100, size: 32 },
        { x: 100, topHeight: 110 },
        56,
        145
      )) {
        throw new Error("no detectó el tubo");
      }
    });

    run("no marca choque con un tubo distante", () => {
      if (core.hitsPipe(
        { x: 80, y: 100, size: 32 },
        { x: 200, topHeight: 110 },
        56,
        145
      )) {
        throw new Error("detectó un falso choque");
      }
    });

    run("cuenta el tubo solo al cruzar su borde", () => {
      if (!core.hasPassedPipe(80, 20, 56)) throw new Error("no contó el tubo cruzado");
      if (core.hasPassedPipe(80, 25, 56)) throw new Error("contó el tubo antes de cruzarlo");
    });

    run("los tubos empiezan a moverse al llegar a 20 puntos", () => {
      const stationaryTop = core.getPipeTop(180, 0.5, 0, 19, 60, 307);
      const movingTop = core.getPipeTop(180, 0.5, 0, 20, 60, 307);
      if (stationaryTop !== 180) throw new Error("el tubo se movió antes de tiempo");
      if (movingTop === 180) throw new Error("el tubo no comenzó a moverse");
    });
  };
})();
