import { closest } from "./examples.js";
import { lang, locale, startLanguage, t } from "./i18n.js";
import { dropSound, gameSounds, preload, startSound, storySounds, tensionSounds, verdictSounds } from "./sound.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const show = (id) => ["gate", "story", "join", "game", "reveal", "board"].forEach((s) => ($(s).hidden = s !== id));

const formatOdds = (odds) => odds.toLocaleString(locale(), { maximumFractionDigits: 12 });
// The score is shown as (made-up) euros, to match the 100 euros in the story.
const formatScore = (score) => {
  const digits = score < 1000 && score % 1 ? 2 : 0;
  return score.toLocaleString(locale(), {
    style: "currency",
    currency: "EUR",
    ...(score < 1e15
      ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
      : { notation: "scientific", maximumFractionDigits: 2 }),
  });
};

const PRESETS = [...Array.from({ length: 19 }, (_, i) => (i + 1) / 20), 0.33, 0.67].sort((a, b) => a - b);

const SLIDER_MIN = 0.001;
// Typed odds below these get the quip at the same position in i18n.js.
const QUIPS_BELOW = [1e-10, 1e-8, 1e-6, 1e-4, SLIDER_MIN];

let player = null;
let odds = 0.5;
let state = null;
let storyTold = false;

function device() {
  const gl = document.createElement("canvas").getContext("webgl");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return JSON.stringify([
    [screen.width, screen.height].sort((a, b) => a - b),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.languages,
    navigator.platform,
    navigator.hardwareConcurrency,
    gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  ]).slice(0, 1000);
}

async function api(path, body) {
  const res = await fetch(`/api/${path}`, { method: "POST", body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function fill(list, rows) {
  list.replaceChildren(
    ...rows.map(({ nickname, score }) => {
      const item = document.createElement("li");
      const money = document.createElement("strong");
      money.textContent = formatScore(score);
      item.append(money, " ", nickname); // a long nickname is cut off, never the money
      return item;
    }),
  );
  if (!rows.length) list.textContent = t("nobody");
}

/** Loads the truth from the server and shows the right screen. */
async function refresh(wantBoard = false) {
  try {
    state = await api("state", { device: device() });
    player = state.player;
    $("message").textContent = "";
  } catch {
    $("message").textContent = t("unavailable");
    return;
  }
  // Every visit opens with the story, except for the dead.
  if (!player || (player.alive && !storyTold)) {
    preload();
    return show("gate"); // sound needs a click first
  }
  if (player.alive && !wantBoard) return showGame();
  showBoard();
}

function showBoard() {
  fill($("alive"), state.alive);
  fill($("dead"), state.dead);
  $("epitaph").textContent = player.alive ? "" : t("epitaph", player.nickname, formatScore(player.score));
  $("epitaph").classList.remove("taunt");
  $("restart").hidden = player.alive;
  $("back").hidden = !player.alive;
  $("retry").hidden = player.alive || !state.tester;
  show("board");
}

function showGame() {
  $("name").textContent = player.nickname;
  $("score").textContent = formatScore(player.score);
  setOdds(odds);
  show("game");
}

/** Pass typed = true while the user is typing, so their text is not rewritten. */
function setOdds(value, typed = false) {
  value = Math.round(value * 1e12) / 1e12; // the server rounds the same way
  odds = value;
  const valid = value >= 1e-12 && value <= 1;
  $("confirm").disabled = !valid;
  $("percent").textContent = valid
    ? `${(value * 100).toLocaleString(locale(), { maximumFractionDigits: 10 })} %`
    : t("range", formatOdds(1e-12));
  $("reward").textContent = valid ? formatScore(player.score / value) : "–";
  $("example").textContent = valid ? t("like", closest(value, lang)[0]) : "";
  if (!typed) $("odds").value = formatOdds(value);
  if (valid) {
    $("slider").value = Math.log10(value);
    $("slider").setAttribute("aria-valuetext", formatOdds(value));
  }
  const quip = valid && t("quips")[QUIPS_BELOW.findIndex((below) => value < below)];
  if (quip && !$("track").classList.contains("out")) dropSound();
  $("track").classList.toggle("out", !!quip);
  $("fallen").hidden = $("quip").hidden = !quip;
  $("quip").textContent = quip || "";
  // 0 just below the slider's minimum, 1 at the smallest odds allowed.
  if (quip) $("fallen").style.setProperty("--depth", (Math.log10(SLIDER_MIN) - Math.log10(value)) / 9);
}

/** Takes a function, so the line can be written again when the language changes. */
function say(text, className = "") {
  const line = document.createElement("p");
  line.write = () => (line.textContent = text());
  line.write();
  line.className = className;
  $("reveal").append(line);
}

async function reveal(chosen) {
  const example = (i) => closest(chosen, lang)[i]; // 0 was already under the slider
  const skipped = new Promise((done) => ($("skip").onclick = done));
  const pause = (ms) => Promise.race([wait(ms), skipped]);
  $("reveal").replaceChildren();
  $("reveal").className = "tense";
  tensionSounds(); // a little longer than the waits below
  show("reveal");
  $("skip").hidden = false;
  say(() => t("yourOdds", formatOdds(chosen)));
  await pause(2400);
  say(() => t("like", example(1)), "example");
  await pause(4300);
  say(() => t("or", example(2)), "example");
  await pause(4300);
  say(() => t("decided"));
  await pause(3500);
  $("skip").hidden = true;
  verdictSounds(player.alive);
  $("reveal").className = player.alive ? "lives" : "dies";
  say(() => t(player.alive ? "alive" : "dies"), "verdict");
  await wait(1500);
  if (!player.alive) {
    await wait(2000);
    return refresh();
  }
  say(() => t("now", formatScore(player.score)));
  const next = document.createElement("button");
  next.dataset.t = "next";
  next.textContent = t("next");
  next.onclick = () => {
    gameSounds();
    showGame();
  };
  $("reveal").append(next);
  next.focus();
}

for (const value of PRESETS) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.odds = value;
  button.onclick = () => setOdds(value);
  $("presets").append(button);
}
// Labelled marks at 1, 0.1, 0.01 and 0.001, small ones at the presets.
const LABELLED = [1, 0.1, 0.01, 0.001];
for (const value of [...PRESETS, ...LABELLED]) {
  const mark = document.createElement("span");
  mark.style.left = `${(1 + Math.log10(value) / 3) * 100}%`;
  if (LABELLED.includes(value)) {
    mark.className = "labelled";
    mark.append(document.createElement("b"));
    mark.lastChild.dataset.odds = value;
  }
  $("marks").append(mark);
}

// A click on a number picks it; a click elsewhere on the scale picks the nearest mark.
$("marks").onclick = (e) => {
  const { left, width } = $("marks").getBoundingClientRect();
  const clicked = 10 ** (((e.clientX - left) / width - 1) * 3);
  const distance = (value) => Math.abs(Math.log(value / clicked));
  setOdds(Number(e.target.dataset.odds) || [...PRESETS, ...LABELLED].sort((a, b) => distance(a) - distance(b))[0]);
};

$("slider").oninput = (e) => setOdds(Number((10 ** e.target.value).toPrecision(3)));
$("odds").oninput = (e) => setOdds(Number(e.target.value.trim().replace(",", ".")), true);

$("begin").onclick = () => {
  $("story").classList.remove("told");
  show("story");
  storySounds();
};
$("story").onclick = () => $("story").classList.add("told"); // a tap shows the whole story at once
$("approach").onclick = () => {
  storyTold = true;
  gameSounds();
  if (player) return showGame();
  show("join");
  $("nickname").focus();
};

$("join").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("join", { nickname: $("nickname").value, device: device() });
  } catch (e) {
    $("message").textContent = t(["bad_nickname", "too_many"].includes(e.message) ? e.message : "unavailable");
    return;
  }
  await refresh();
  if (!player) $("message").textContent = t("cookies");
};

$("game").onsubmit = async (e) => {
  e.preventDefault();
  const chosen = odds;
  $("confirm").disabled = true;
  try {
    // The result is already saved when the reveal starts, so leaving the page changes nothing.
    ({ player } = await api("play", { odds: chosen }));
  } catch {
    // The round may or may not have been saved: ask the server.
    $("confirm").disabled = false;
    await refresh();
    $("message").textContent ||= t("unconfirmed");
    return;
  }
  $("message").textContent = "";
  reveal(chosen);
};

$("show-board").onclick = () => refresh(true);
// It only looks like a restart. The dead get mocked, one line per click.
let taunts = 0;
$("restart").onclick = () => {
  $("epitaph").textContent = t("taunts")[taunts++ % t("taunts").length];
  for (const [id, name] of [["epitaph", "taunt"], ["restart", "denied"]]) {
    $(id).classList.remove(name);
    void $(id).offsetWidth; // restarts the animation on repeated clicks
    $(id).classList.add(name);
  }
};
let copiedTimer;
$("share").onclick = async () => {
  const link = `${location.origin}/`;
  // If the browser refuses to copy, the bubble shows the link itself.
  const copied = await navigator.clipboard.writeText(link).then(() => true, () => false);
  $("copied").textContent = copied ? t("copied") : link;
  $("share").classList.add("done");
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    $("share").classList.remove("done");
    $("copied").textContent = "";
  }, copied ? 2000 : 8000);
};
$("retry").onclick = async () => {
  await api("reset", {}).catch(() => {});
  refresh();
};
$("back").onclick = () => refresh();

const showNumbers = () => document.querySelectorAll("[data-odds]").forEach((el) => (el.textContent = formatOdds(Number(el.dataset.odds))));
startLanguage(() => {
  showNumbers();
  $("message").textContent = "";
  if (!$("game").hidden) setOdds(odds || 0.5);
  if (!$("game").hidden) $("score").textContent = formatScore(player.score);
  if (!$("board").hidden) showBoard();
  for (const line of $("reveal").querySelectorAll("p")) line.write();
});
showNumbers();
startSound($("sound"));
refresh();
