/* =========================================================
   PUNTUACIONES Y PRUEBAS DE ALMACENAMIENTO
   ========================================================= */
(() => {
  const leaderboardBody = document.getElementById("leaderboard-body");
  const leaderboardMessage = document.getElementById("leaderboard-message");
  const testButton = document.getElementById("run-tests");
  const jsonPreview = document.getElementById("storage-json");

  function renderLeaderboard() {
    leaderboardBody.replaceChildren();

    try {
      const games = window.GameStorage.getTopGames(20);

      if (games.length === 0) {
        leaderboardMessage.textContent = "Todavía no hay puntuaciones guardadas.";
        return;
      }

      leaderboardMessage.textContent = "";
      games.forEach((game, index) => {
        const row = document.createElement("tr");
        const rank = document.createElement("td");
        const nickname = document.createElement("td");
        const score = document.createElement("td");

        rank.textContent = String(index + 1).padStart(2, "0");
        rank.className = index < 3 ? `rank-${index + 1}` : "";
        nickname.textContent = game.nickname || "PLAYER";
        score.textContent = String(game.score);

        row.append(rank, nickname, score);
        leaderboardBody.appendChild(row);
      });
    } catch (error) {
      leaderboardMessage.textContent =
        "No se pudieron leer las puntuaciones de este navegador.";
      console.error("Error al pintar el leaderboard.", error);
    }
  }

  function runStorageTests() {
    const runner = window.FlappyTestRunner;
    const storage = window.GameStorage;

    if (!runner || !storage) return;

    let originalJson;

    try {
      originalJson = localStorage.getItem(storage.storageKey);
    } catch (error) {
      runner.run("Acceso a localStorage", () => {
        throw new Error(error.message);
      });
      runner.finish();
      return;
    }

    let savedGames = [];

    try {
      localStorage.setItem(storage.storageKey, "[]");

      storage.saveGame(
        { nickname: "TESTLOW", name: "Prueba", email: "test@example.test" },
        12,
        "leaf",
        "forest"
      );
      storage.saveGame(
        { nickname: "TESTHIGH", name: "Prueba", email: "test@example.test" },
        42,
        "feather",
        "sky"
      );

      const rawJson = localStorage.getItem(storage.storageKey);
      savedGames = JSON.parse(rawJson);

      runner.run("serializa y recupera las puntuaciones como JSON", () => {
        if (!Array.isArray(savedGames) || savedGames.length !== 2) {
          throw new Error("se esperaban dos registros en el JSON");
        }
        if (savedGames[0].nickname !== "TESTHIGH" || savedGames[0].score !== 42) {
          throw new Error("no se recuperó la puntuación guardada");
        }
      });

      runner.run("ordena el leaderboard de mayor a menor", () => {
        if (savedGames[0].score < savedGames[1].score) {
          throw new Error("las puntuaciones no están ordenadas");
        }
        if (storage.getTopGames(1)[0].nickname !== "TESTHIGH") {
          throw new Error("el Top 1 no coincide con la puntuación más alta");
        }
      });

      const validTestJson = localStorage.getItem(storage.storageKey);
      localStorage.setItem(storage.storageKey, "{ JSON inválido");
      runner.run("maneja JSON dañado sin detener la página", () => {
        if (storage.getGames().length !== 0) {
          throw new Error("se esperaba una lista vacía al leer JSON inválido");
        }
      });
      localStorage.setItem(storage.storageKey, validTestJson);

      /* No se muestran nombre ni correo en el panel de pruebas */
      jsonPreview.textContent = JSON.stringify(
        savedGames.map(({ nickname, score, character, world }) => ({
          nickname,
          score,
          character,
          world
        })),
        null,
        2
      );
    } catch (error) {
      runner.run("Prueba de persistencia JSON", () => {
        throw new Error(error.message);
      });
    } finally {
      try {
        if (originalJson === null) {
          localStorage.removeItem(storage.storageKey);
        } else {
          localStorage.setItem(storage.storageKey, originalJson);
        }
      } catch (error) {
        runner.run("Restauración de los datos originales", () => {
          throw new Error(error.message);
        });
      }

      renderLeaderboard();
      runner.finish();
    }
  }

  function runAllTests() {
    if (typeof window.runFlappyPhysicsTests === "function") {
      window.runFlappyPhysicsTests();
    }
    runStorageTests();
  }

  renderLeaderboard();
  testButton.addEventListener("click", runAllTests);
  window.addEventListener("load", runAllTests, { once: true });
})();
