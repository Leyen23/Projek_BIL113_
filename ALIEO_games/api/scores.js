/* =========================================================
   Vercel Function: shared leaderboard backed by Upstash Redis
   Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
   in the Vercel project environment.
   ========================================================= */
const { randomUUID } = require("node:crypto");

const SCORE_KEY = "liogames:flappy:scores";
const MAX_SCORES = 1000;
const ALLOWED_CHARACTERS = new Set(["leaf", "feather", "flame", "snowflake"]);
const ALLOWED_WORLDS = new Set(["forest", "sky", "hell", "ice"]);

async function redisCommand(command) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });

  const payload = await response.json();
  if (!response.ok || payload.error) {
    throw new Error("Redis request failed.");
  }

  return payload.result;
}

function getRequestBody(body) {
  if (typeof body === "string") return JSON.parse(body);
  if (Buffer.isBuffer(body)) return JSON.parse(body.toString("utf8"));
  return body || {};
}

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", "application/json; charset=utf-8");

  if (request.method !== "GET" && request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return response.status(503).json({
      error: "Shared leaderboard storage is not configured."
    });
  }

  try {
    if (request.method === "GET") {
      const requestedLimit = Number(request.query?.limit || 20);
      const limit = Number.isFinite(requestedLimit)
        ? Math.min(20, Math.max(1, Math.floor(requestedLimit)))
        : 20;
      const entries = await redisCommand([
        "ZREVRANGE",
        SCORE_KEY,
        "0",
        String(limit - 1),
        "WITHSCORES"
      ]);
      const scores = [];

      for (let index = 0; index < entries.length; index += 2) {
        try {
          const game = JSON.parse(entries[index]);
          game.score = Number(entries[index + 1]);
          scores.push(game);
        } catch {
          // Skip a malformed entry so it cannot break the public leaderboard.
        }
      }

      return response.status(200).json({ scores });
    }

    const body = getRequestBody(request.body);
    const nickname = String(body.nickname || "").trim().toUpperCase();
    const score = Number(body.score);
    const character = String(body.character || "");
    const world = String(body.world || "");

    if (nickname.length < 1 || nickname.length > 8) {
      return response.status(400).json({ error: "Nickname must be 1–8 characters." });
    }
    if (!Number.isSafeInteger(score) || score < 0 || score > 1000000) {
      return response.status(400).json({ error: "Score is invalid." });
    }
    if (!ALLOWED_CHARACTERS.has(character) || !ALLOWED_WORLDS.has(world)) {
      return response.status(400).json({ error: "Character or world is invalid." });
    }

    const game = {
      id: randomUUID(),
      nickname,
      score,
      character,
      world,
      date: new Date().toISOString()
    };

    await redisCommand(["ZADD", SCORE_KEY, String(score), JSON.stringify(game)]);

    const storedCount = Number(await redisCommand(["ZCARD", SCORE_KEY]));
    if (storedCount > MAX_SCORES) {
      await redisCommand([
        "ZREMRANGEBYRANK",
        SCORE_KEY,
        "0",
        String(-MAX_SCORES - 1)
      ]);
    }

    return response.status(201).json(game);
  } catch (error) {
    console.error("Leaderboard API error:", error);
    return response.status(500).json({ error: "Could not access shared scores." });
  }
};
