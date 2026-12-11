/* =========================================================
   ALMACENAMIENTO LOCAL DE LAS PARTIDAS (JSON)
   ========================================================= */
(() => {
  const STORAGE_KEY = "alieo_games_scores";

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
      console.warn("No se pudieron leer las puntuaciones guardadas.", error);
      return [];
    }
  }

  function saveGame(player, score, character, world) {
    const safeScore = Math.max(0, Math.floor(Number(score) || 0));
    const newGame = normalizeGame({
      id: Date.now(),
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
    return newGame;
  }

  function getTopGames(limit = 10) {
    const safeLimit = Math.max(0, Number(limit) || 0);
    return getGames()
      .sort((first, second) => second.score - first.score)
      .slice(0, safeLimit);
  }

  /* API compartida por el juego, la tabla y las pruebas */
  window.GameStorage = Object.freeze({
    storageKey: STORAGE_KEY,
    getGames,
    saveGame,
    getTopGames
  });
})();
