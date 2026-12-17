
(() => {
  const leaderboardBody = document.getElementById("leaderboard-body");
  const leaderboardMessage = document.getElementById("leaderboard-message");
  const top3Preview = document.getElementById("top3-preview");
  const testButton = document.getElementById("run-tests");
  const jsonPreview = document.getElementById("storage-json");

  function appendScoreRows(target, games) {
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
      target.appendChild(row);
    });
  }

  async function renderScoreboards() {
    if (!window.GameStorage) {
      if (leaderboardMessage) {
        leaderboardMessage.textContent = "Score storage is unavailable.";
      }
      return;
    }

    try {
      const { games, shared } = await window.GameStorage.getSharedTopGames(20);

      if (leaderboardBody) {
        leaderboardBody.replaceChildren();

        if (games.length > 0) {
          appendScoreRows(leaderboardBody, games);
        }

        if (!shared) {
          leaderboardMessage.textContent =
            "Shared leaderboard unavailable; showing scores saved in this browser.";
        } else if (games.length === 0) {
          leaderboardMessage.textContent = "No scores have been saved yet.";
        } else {
          leaderboardMessage.textContent = "";
        }
      }

      if (top3Preview) {
        top3Preview.replaceChildren();
        const topScores = games.slice(0, 3);

        if (topScores.length > 0) {
          appendScoreRows(top3Preview, topScores);
        } else {
          const row = document.createElement("tr");
          const message = document.createElement("td");
          message.colSpan = 3;
          message.textContent = "No scores yet.";
          row.appendChild(message);
          top3Preview.appendChild(row);
        }
      }
    } catch (error) {
      if (leaderboardMessage) {
        leaderboardMessage.textContent = "Scores could not be read from this browser.";
      }
      console.error("Could not render saved scores.", error);
    }
  }

  function runStorageTests() {
    const runner = window.FlappyTestRunner;
    const storage = window.GameStorage;

    if (!runner || !storage || !testButton || !jsonPreview) return;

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
        { nickname: "TESTLOW", name: "Test Record", email: "test@example.test" },
        12,
        "leaf",
        "forest",
        { remote: false }
      );
      storage.saveGame(
        { nickname: "TESTHIGH", name: "Test Record", email: "test@example.test" },
        42,
        "feather",
        "sky",
        { remote: false }
      );

      const rawJson = localStorage.getItem(storage.storageKey);
      savedGames = JSON.parse(rawJson);

      runner.run("serializes and reads scores as JSON", () => {
        if (!Array.isArray(savedGames) || savedGames.length !== 2) {
          throw new Error("expected two records in the JSON");
        }
        if (savedGames[0].nickname !== "TESTHIGH" || savedGames[0].score !== 42) {
          throw new Error("the saved score was not read correctly");
        }
      });

      runner.run("sorts the leaderboard from highest to lowest", () => {
        if (savedGames[0].score < savedGames[1].score) {
          throw new Error("scores are not sorted");
        }
        if (storage.getTopGames(1)[0].nickname !== "TESTHIGH") {
          throw new Error("the top score does not match the highest score");
        }
      });

      const validTestJson = localStorage.getItem(storage.storageKey);
      localStorage.setItem(storage.storageKey, "{ invalid JSON");
      runner.run("handles invalid JSON without breaking the page", () => {
        if (storage.getGames().length !== 0) {
          throw new Error("expected an empty list for invalid JSON");
        }
      });
      localStorage.setItem(storage.storageKey, validTestJson);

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
      runner.run("JSON persistence test", () => {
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
        runner.run("restores the original saved data", () => {
          throw new Error(error.message);
        });
      }

      renderScoreboards();
      runner.finish();
    }
  }

  function runAllTests() {
    if (typeof window.runFlappyPhysicsTests === "function") {
      window.runFlappyPhysicsTests();
    }
    runStorageTests();
  }

  renderScoreboards();

  if (testButton) {
    testButton.addEventListener("click", runAllTests);
    window.addEventListener("load", runAllTests, { once: true });
  }
})();
