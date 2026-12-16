import { randomInt, randomUUID } from "node:crypto";
import { deviceHash, network } from "./device.ts";
import { multiplier, survives, toUnits, UNITS } from "./game.ts";

interface Env {
  DB: D1Database;
  DEVICE_SECRET: string;
  JOIN_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

interface Player {
  id: string;
  nickname: string;
  score: number;
  alive: number;
}

const COOKIE_DAYS = 400; // the longest browsers allow
const MIN_GAP_MS = 1000;

const playerId = (request: Request) =>
  request.headers.get("Cookie")?.match(/(?:^|;\s*)player=([0-9a-f-]{36})(?:;|$)/)?.[1] ?? "";

const error = (status: number, code: string) => Response.json({ error: code }, { status });

// Never send the id: anyone who has it can play as that player.
const visible = (p: Player) => ({ nickname: p.nickname, score: p.score, alive: p.alive === 1 });

function withCookie(request: Request, player: Player, body: unknown) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json(body, {
    headers: {
      "Set-Cookie": `player=${player.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_DAYS * 86400}${secure}`,
    },
  });
}

const byId = (env: Env, id: string) =>
  env.DB.prepare("SELECT id, nickname, score, alive FROM players WHERE id = ?").bind(id).first<Player>();

// Only the dead are recognised by device. Strangers can share a fingerprint (same phone, same
// mobile carrier), so it must never hand over someone's living player.
const deadByDevice = (env: Env, hash: string) =>
  env.DB.prepare("SELECT id, nickname, score, alive FROM players WHERE device_hash = ? AND alive = 0").bind(hash).first<Player>();

async function top(env: Env, alive: 0 | 1) {
  const { results } = await env.DB.prepare(
    "SELECT nickname, score FROM players WHERE alive = ? ORDER BY score DESC LIMIT 10",
  ).bind(alive).all();
  return results;
}

async function state(request: Request, env: Env, hash: string) {
  const [player, alive, dead] = await Promise.all([
    byId(env, playerId(request)).then((p) => p ?? deadByDevice(env, hash)),
    top(env, 1),
    top(env, 0),
  ]);
  const body = { player: player && visible(player), alive, dead };
  return player ? withCookie(request, player, body) : Response.json(body);
}

async function join(request: Request, env: Env, ip: string, hash: string, nickname: unknown) {
  const name = typeof nickname === "string" ? nickname.trim() : "";
  if (name.length > 20 || !/[\p{L}\p{N}]/u.test(name)) return error(400, "bad_nickname");

  let player = (await byId(env, playerId(request))) ?? (await deadByDevice(env, hash));
  if (!player) {
    if (!(await env.JOIN_LIMIT.limit({ key: network(ip) })).success) return error(429, "too_many");
    player = (await env.DB.prepare(
      "INSERT INTO players (id, device_hash, nickname) VALUES (?, ?, ?) RETURNING id, nickname, score, alive",
    ).bind(randomUUID(), hash, name).first<Player>())!;
  }
  return withCookie(request, player, { player: visible(player) });
}

async function play(request: Request, env: Env, odds: unknown) {
  const units = toUnits(odds);
  if (units === null) return error(400, "bad_odds");

  const id = playerId(request);
  const now = Date.now();
  const alive = survives(units, randomInt(UNITS));
  // One statement checks and saves, so simultaneous requests cannot slip past a death.
  const saved = await env.DB.prepare(
    `UPDATE players SET score = score * ?, alive = ?, last_played_at = ?
     WHERE id = ? AND alive = 1 AND last_played_at <= ?
     RETURNING id, nickname, score, alive`,
  ).bind(alive ? multiplier(units) : 1, alive ? 1 : 0, now, id, now - MIN_GAP_MS).first<Player>();
  if (saved) return Response.json({ player: visible(saved) });

  const player = await byId(env, id);
  if (!player) return error(404, "unknown");
  return player.alive ? error(429, "too_fast") : error(403, "dead");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!["/api/state", "/api/join", "/api/play"].includes(pathname)) return error(404, "not_found");
    if (request.method !== "POST") return error(405, "method_not_allowed");

    const body: any = await request.json().catch(() => null);
    if (pathname === "/api/play") return play(request, env, body?.odds);

    const device = body?.device;
    if (typeof device !== "string" || !device || device.length > 1000) return error(400, "bad_device");
    const ip = request.headers.get("CF-Connecting-IP") ?? "local";
    const hash = deviceHash(ip, device, env.DEVICE_SECRET);
    return pathname === "/api/state" ? state(request, env, hash) : join(request, env, ip, hash, body.nickname);
  },
};
