import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { getPlatformProxy } from "wrangler";
import { network } from "../src/device.ts";
import { censor } from "../src/filter.ts";
import { multiplier, survives, toUnits } from "../src/game.ts";
import worker from "../src/index.ts";

let proxy: any;
let env: any;

before(async () => {
  proxy = await getPlatformProxy({ persist: false });
  env = { DB: proxy.env.DB, DEVICE_SECRET: "test", JOIN_LIMIT: { limit: async () => ({ success: true }) } };
  const folder = new URL("../migrations/", import.meta.url);
  const sql = readdirSync(folder).sort().map((file) => readFileSync(new URL(file, folder), "utf8")).join("\n");
  for (const statement of sql.split(";")) if (statement.trim()) await env.DB.prepare(statement).run();
});
beforeEach(() => env.DB.prepare("DELETE FROM players").run());
after(() => proxy.dispose());

async function call(path: string, body: unknown, { cookie = "", ip = "1.2.3.4" } = {}) {
  const res = await worker.fetch(
    new Request(`http://localhost/api/${path}`, {
      method: "POST",
      headers: { Cookie: cookie, "CF-Connecting-IP": ip },
      body: JSON.stringify(body),
    }),
    env,
  );
  const text = await res.text();
  return { status: res.status, text, body: JSON.parse(text), cookie: res.headers.get("Set-Cookie")?.split(";")[0] ?? "" };
}
const join = (device = "phone") => call("join", { nickname: "Ana", device });
const rested = () => env.DB.prepare("UPDATE players SET last_played_at = 0").run();

test("survival is decided exactly at the boundary", () => {
  const half = toUnits(0.5)!;
  assert.equal(survives(half, 499_999_999_999), true);
  assert.equal(survives(half, 500_000_000_000), false);
  const tiny = toUnits(1e-12)!;
  assert.equal(survives(tiny, 0), true);
  assert.equal(survives(tiny, 1), false);
  assert.equal(survives(toUnits(1)!, 999_999_999_999), true);
});

test("the score multiplies by 1 / odds", () => {
  assert.equal(multiplier(toUnits(0.5)!), 2);
  assert.equal(multiplier(toUnits(0.1)!), 10);
  assert.equal(multiplier(toUnits(1)!), 1);
});

test("IPv6 addresses in one /64 block are one network", () => {
  assert.equal(network("2001:db8:0:1::5"), network("2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd"));
  assert.notEqual(network("2001:db8:0:1::5"), network("2001:db8:0:2::5"));
  assert.equal(network("::ffff:1.2.3.4"), "1.2.3.4");
});

test("a new player can play at once, but not twice within a second", async () => {
  const { cookie } = await join();
  const first = await call("play", { odds: 1 }, { cookie });
  assert.deepEqual(first.body, { player: { nickname: "Ana", score: 100, alive: true } });
  assert.equal((await call("play", { odds: 1 }, { cookie })).status, 429);
});

test("surviving at 0.5 saves a doubled score", async () => {
  for (let i = 0; ; i++) {
    const { cookie } = await join(`phone ${i}`);
    const { body } = await call("play", { odds: 0.5 }, { cookie });
    if (!body.player.alive) continue;
    assert.equal(body.player.score, 200);
    assert.equal((await call("state", { device: "x" }, { cookie })).body.player.score, 200);
    return;
  }
});

test("death is final, keeps the score and shows on the dead list", async () => {
  const { cookie } = await join();
  const died = await call("play", { odds: 1e-12 }, { cookie });
  assert.deepEqual(died.body, { player: { nickname: "Ana", score: 100, alive: false } });
  await rested();
  assert.equal((await call("play", { odds: 1 }, { cookie })).status, 403);
  const { body } = await call("state", { device: "phone" }, { cookie });
  assert.deepEqual(body.dead, [{ nickname: "Ana", score: 100 }]);
  assert.deepEqual(body.alive, []);
});

test("20 simultaneous requests save exactly one round", async () => {
  const { cookie } = await join();
  const all = await Promise.all(Array.from({ length: 20 }, () => call("play", { odds: 1 }, { cookie })));
  assert.equal(all.filter((r) => r.status === 200).length, 1);
});

test("a matching device never gets someone's living player", async () => {
  const { cookie } = await join();
  assert.equal((await call("state", { device: "phone" })).body.player, null);
  assert.notEqual((await join()).cookie, cookie);
});

test("a repeated name gets the next number", async () => {
  const name = async (nickname: string, device: string) => (await call("join", { nickname, device })).body.player.nickname;
  assert.equal(await name("Bruno", "a"), "Bruno");
  assert.equal(await name("bruno", "b"), "bruno 2");
  assert.equal(await name("Bruno", "c"), "Bruno 3");
  assert.equal(await name("Brunolina", "d"), "Brunolina");
  assert.equal(await name("x".repeat(20), "e"), "x".repeat(20));
  assert.equal(await name("x".repeat(20), "f"), `${"x".repeat(15)} 2`);
  const together = await Promise.all(Array.from({ length: 8 }, (_, i) => name("Iva", `iva ${i}`)));
  assert.deepEqual(together.sort(), ["Iva", ...[2, 3, 4, 5, 6, 7, 8].map((n) => `Iva ${n}`)]);
});

test("swear words are masked, ordinary names are not", async () => {
  const masked = {
    kurac: "k****", "Veliki Kurac": "Veliki K****", kuuurac: "k******", "k.u.r.a.c": "k********", "k u r a c": "k********",
    Pička: "P****", jebemti: "j******", Zajebant: "Zaj*****", kurčina: "k******", p1zda: "p****", курац: "к****", KURVA: "K****",
    fuck: "f***", "Mr Sh1thead": "Mr S*******", motherfucker: "motherf*****", cock: "c***", "kurac kurac": "k**** k****",
  };
  for (const [name, expected] of Object.entries(masked)) assert.equal(censor(name), expected);
  const fine = ["Bruno", "Ana 2", "Pickard", "Pickering", "Pickett", "Hancock", "Cockburn", "Jebediah", "Yoshito", "Scunthorpe", "Nigeria",
    "Slutsky", "Swank", "Kurt", "Serena", "Maj Ebert", "Đurđica", "Žana", "Ignazio", "Kruno", "Dražen", "Šime", "😀 Iva", "007"];
  for (const name of fine) assert.equal(censor(name), name);

  const join = async (nickname: string, device: string) => (await call("join", { nickname, device })).body.player.nickname;
  assert.equal(await join("ku\u200brac", "a"), "k****");
  assert.equal(await join("Kurva", "b"), "K**** 2");
});

test("too many new players from one network are refused", async () => {
  const limited = { ...env, JOIN_LIMIT: { limit: async () => ({ success: false }) } };
  const request = new Request("http://localhost/api/join", { method: "POST", body: JSON.stringify({ nickname: "Ana", device: "phone" }) });
  assert.equal((await worker.fetch(request, limited)).status, 429);
});

test("a device that has died stays dead without a cookie", async () => {
  const { cookie } = await join();
  await call("play", { odds: 1e-12 }, { cookie });
  const again = await call("join", { nickname: "Novi", device: "phone" });
  assert.equal(again.cookie, cookie);
  assert.deepEqual(again.body.player, { nickname: "Ana", score: 100, alive: false });
});

test("only the tester's browser can start again", async () => {
  const { cookie } = await join();
  await call("play", { odds: 1e-12 }, { cookie });
  const enter = (key: string) => worker.fetch(new Request(`http://localhost/api/tester?key=${key}`), { ...env, TEST_KEY: "secret" });
  assert.equal((await enter("wrong")).status, 404);
  assert.equal((await worker.fetch(new Request("http://localhost/api/tester?key=undefined"), env)).status, 404);
  const tester = (await enter("secret")).headers.get("Set-Cookie")!.split(";")[0];

  env.TEST_KEY = "secret";
  try {
    for (const bad of [cookie, `${cookie}; tester=wrong`]) assert.equal((await call("reset", {}, { cookie: bad })).status, 404);
    assert.equal((await call("state", { device: "phone" }, { cookie })).body.player.alive, false);
    assert.equal((await call("reset", {}, { cookie: `${cookie}; ${tester}` })).status, 200);
    assert.equal((await call("join", { nickname: "Ana", device: "phone" }, { cookie: tester })).body.player.alive, true);
  } finally {
    delete env.TEST_KEY;
  }
});

test("another device or network is another player", async () => {
  const { cookie } = await join();
  assert.notEqual((await join("laptop")).cookie, cookie);
  assert.equal((await call("state", { device: "phone" }, { ip: "5.6.7.8" })).body.player, null);
});

test("bad input is refused", async () => {
  const { cookie } = await join();
  for (const odds of [0, -1, 1.1, 1e-13, "0.5", null])
    assert.equal((await call("play", { odds }, { cookie })).status, 400, String(odds));
  for (const nickname of ["", "   ", "\u200b", "x".repeat(21), 5])
    assert.equal((await call("join", { nickname, device: "new" })).status, 400, String(nickname));
  assert.equal((await call("state", {})).status, 400);
  assert.equal((await call("play", { odds: 0.5 })).status, 404);
});

test("responses never contain the player id or device hash", async () => {
  const joined = await join();
  const { cookie } = joined;
  const row = await env.DB.prepare("SELECT id, device_hash FROM players").first();
  const replies = [joined, await call("state", { device: "phone" }, { cookie }), await call("play", { odds: 1 }, { cookie })];
  for (const { text } of replies) {
    assert.ok(!text.includes(row.id));
    assert.ok(!text.includes(row.device_hash));
  }
});
