/* =========================================================
   ALMACENAMIENTO LOCAL DE LAS PARTIDAS (JSON)
   ========================================================= */
(() => {
  const STORAGE_KEY = "alieo_games_scores";
  const SHARED_SCORES_ENDPOINT = "/api/scores";

  function normalizeGame(game) {
    const savedScore = Number(game.score ?? game.Points ?? 0);

    return {
      id: game.id ?? Date.now(),
      nickname: String(game.nickname ?? "").toUpperCase(),
      name: game.name ?? "",
      email: game.email ?? "",
      score: Number.isFinite(savedScore) ? savedScore : 0,
      character: game.character ?? game.caracters ?? "",
      world: game.world ?? "",
      date: game.date ?? ""
    };
  }

  function getGames() {
    try {
      const savedGames = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(savedGames)) return [];
      return savedGames.map(normalizeGame);
    } catch (error) {
      console.warn("Saved scores could not be read.", error);
      return [];
    }
  }

  async function saveGame(player, score, character, world, options = {}) {
    const safeScore = Math.max(0, Math.floor(Number(score) || 0));
    const newGame = normalizeGame({
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      nickname: player.nickname,
      name: player.name,
      email: player.email,
      score: safeScore,
      character,
      world,
      date: new Date().toLocaleString("es-ES", {
        timeZone: "Europe/Istanbul"
      })
    });

    const games = [...getGames(), newGame]
      .sort((first, second) => second.score - first.score);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(games));

    /* Las pruebas usan el guardado local para no insertar registros globales */
    if (options.remote === false) return newGame;

    const response = await fetch(SHARED_SCORES_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname: newGame.nickname,
        score: newGame.score,
        character: newGame.character,
        world: newGame.world
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Score API returned ${response.status}.`);
    }

    const sharedGame = normalizeGame(await response.json());
    const localSyncedGame = {
      ...sharedGame,
      name: newGame.name,
      email: newGame.email
    };
    const updatedGames = [...getGames().filter(game => game.id !== newGame.id), localSyncedGame]
      .sort((first, second) => second.score - first.score);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedGames));
    return sharedGame;
  }

  function getTopGames(limit = 10) {
    const safeLimit = Math.max(0, Number(limit) || 0);
    return getGames()
      .sort((first, second) => second.score - first.score)
      .slice(0, safeLimit);
  }

  async function getSharedTopGames(limit = 10) {
    const safeLimit = Math.max(0, Number(limit) || 0);

    try {
      const response = await fetch(
        `${SHARED_SCORES_ENDPOINT}?limit=${safeLimit}`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error(`Score API returned ${response.status}.`);
      }

      const payload = await response.json();
      if (!Array.isArray(payload.scores)) {
        throw new Error("Score API returned an invalid response.");
      }

      return {
        games: payload.scores.map(normalizeGame).slice(0, safeLimit),
        shared: true
      };
    } catch (error) {
      console.warn("Shared scores are unavailable; using this browser's cache.", error);
      return {
        games: getTopGames(safeLimit),
        shared: false
      };
    }
  }

  /* API compartida por el juego, la tabla y las pruebas */
  window.GameStorage = Object.freeze({
    storageKey: STORAGE_KEY,
    getGames,
    saveGame,
    getTopGames,
    getSharedTopGames
  });
})();
