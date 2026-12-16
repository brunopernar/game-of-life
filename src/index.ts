import { randomInt, randomUUID } from "node:crypto";
import { deviceHash, network } from "./device.ts";
import { censor } from "./filter.ts";
import { multiplier, survives, toUnits, UNITS } from "./game.ts";

interface Env {
  DB: D1Database;
  DEVICE_SECRET: string;
  TEST_KEY?: string; // without it, test mode is off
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

const cookie = (request: Request, name: string) =>
  request.headers.get("Cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";

const playerId = (request: Request) => cookie(request, "player");

/** The owner's browser, marked by opening /api/tester?key=TEST_KEY once. It may start again after dying. */
const isTester = (request: Request, env: Env) => !!env.TEST_KEY && cookie(request, "tester") === env.TEST_KEY;

const error = (status: number, code: string) => Response.json({ error: code }, { status });

// Never send the id: anyone who has it can play as that player.
const visible = (p: Player) => ({ nickname: p.nickname, score: p.score, alive: p.alive === 1 });

function setCookie(request: Request, name: string, value: string) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return { "Set-Cookie": `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_DAYS * 86400}${secure}` };
}

const withCookie = (request: Request, player: Player, body: unknown) =>
  Response.json(body, { headers: setCookie(request, "player", player.id) });

const byId = (env: Env, id: string) =>
  env.DB.prepare("SELECT id, nickname, score, alive FROM players WHERE id = ?").bind(id).first<Player>();

// Only the dead are recognised by device. Strangers can share a fingerprint (same phone, same
// mobile carrier), so it must never hand over someone's living player.
const deadByDevice = (env: Env, hash: string) =>
  env.DB.prepare("SELECT id, nickname, score, alive FROM players WHERE device_hash = ? AND alive = 0").bind(hash).first<Player>();

const findPlayer = async (request: Request, env: Env, hash: string) =>
  (await byId(env, playerId(request))) ?? (isTester(request, env) ? null : await deadByDevice(env, hash));

async function top(env: Env, alive: 0 | 1) {
  const { results } = await env.DB.prepare(
    "SELECT nickname, score FROM players WHERE alive = ? ORDER BY score DESC LIMIT 10",
  ).bind(alive).all();
  return results;
}

async function state(request: Request, env: Env, hash: string) {
  const [player, alive, dead] = await Promise.all([
    findPlayer(request, env, hash),
    top(env, 1),
    top(env, 0),
  ]);
  const body = { player: player && visible(player), alive, dead, tester: isTester(request, env) || undefined };
  return player ? withCookie(request, player, body) : Response.json(body);
}

/** Inserts a player. A name that is taken gets a number: Bruno, Bruno 2, Bruno 3... */
async function addPlayer(env: Env, hash: string, name: string) {
  const insert = (nickname: string) =>
    env.DB.prepare(
      "INSERT INTO players (id, device_hash, nickname) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING id, nickname, score, alive",
    ).bind(randomUUID(), hash, nickname).first<Player>();

  let player = await insert(name);
  if (player) return player;

  const stem = name.slice(0, 15).trimEnd(); // leaves room for the number within 20 characters
  // "!" follows the space in sort order, so this finds every "stem ...".
  const { results } = await env.DB.prepare(
    "SELECT nickname FROM players WHERE nickname COLLATE NOCASE > ? AND nickname COLLATE NOCASE < ?",
  ).bind(`${stem} `, `${stem}!`).all<{ nickname: string }>();
  const numbers = results.map((p) => p.nickname.slice(stem.length + 1)).filter((s) => /^\d{1,4}$/.test(s)).map(Number);
  // Someone else may take the same number at the same moment, so try the next one.
  for (let n = Math.max(1, ...numbers) + 1; !player; n++) player = await insert(`${stem} ${n}`);
  return player;
}

async function join(request: Request, env: Env, ip: string, hash: string, nickname: unknown) {
  const name = typeof nickname === "string" ? nickname.replace(/\p{Cf}/gu, "").trim() : ""; // Cf = invisible characters
  if (name.length > 20 || !/[\p{L}\p{N}]/u.test(name)) return error(400, "bad_nickname");

  let player = await findPlayer(request, env, hash);
  if (!player) {
    if (!(await env.JOIN_LIMIT.limit({ key: network(ip) })).success) return error(429, "too_many");
    player = await addPlayer(env, hash, censor(name));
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

/** Test mode only: removes the tester's own player, so they can join again. */
async function reset(request: Request, env: Env) {
  if (!isTester(request, env)) return error(404, "not_found");
  await env.DB.prepare("DELETE FROM players WHERE id = ?").bind(playerId(request)).run();
  return Response.json({});
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === "/api/tester" && env.TEST_KEY && searchParams.get("key") === env.TEST_KEY)
      return new Response(null, { status: 302, headers: { Location: "/", ...setCookie(request, "tester", env.TEST_KEY) } });
    if (!["/api/state", "/api/join", "/api/play", "/api/reset"].includes(pathname)) return error(404, "not_found");
    if (request.method !== "POST") return error(405, "method_not_allowed");

    if (pathname === "/api/reset") return reset(request, env);

    const body: any = await request.json().catch(() => null);
    if (pathname === "/api/play") return play(request, env, body?.odds);

    const device = body?.device;
    if (typeof device !== "string" || !device || device.length > 1000) return error(400, "bad_device");
    const ip = request.headers.get("CF-Connecting-IP") ?? "local";
    const hash = deviceHash(ip, device, env.DEVICE_SECRET);
    return pathname === "/api/state" ? state(request, env, hash) : join(request, env, ip, hash, body.nickname);
  },
};
