import { closest } from "./examples.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const show = (id) => ["join", "game", "reveal", "board"].forEach((s) => ($(s).hidden = s !== id));

const formatOdds = (odds) => odds.toLocaleString("hr-HR", { maximumFractionDigits: 8 });
const formatScore = (score) =>
  score < 1e15
    ? score.toLocaleString("hr-HR", { maximumFractionDigits: score < 1000 ? 2 : 0 })
    : score.toLocaleString("hr-HR", { notation: "scientific", maximumFractionDigits: 2 });

let player = null;
let odds = 0.5;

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
      const points = document.createElement("strong");
      points.textContent = formatScore(score);
      item.append(nickname, " ", points);
      return item;
    }),
  );
  if (!rows.length) list.textContent = "Još nikoga.";
}

/** Loads the truth from the server and shows the right screen. */
async function refresh(wantBoard = false) {
  try {
    const state = await api("state", { device: device() });
    player = state.player;
    fill($("alive"), state.alive);
    fill($("dead"), state.dead);
    $("message").textContent = "";
  } catch {
    $("message").textContent = "Igra trenutno nije dostupna. Pokušaj kasnije.";
    return;
  }
  if (!player) return show("join");
  if (player.alive && !wantBoard) return showGame();
  $("epitaph").textContent = player.alive ? "" : `${player.nickname}, tvoja igra je gotova. Bodovi: ${formatScore(player.score)}`;
  $("back").hidden = !player.alive;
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
  odds = value;
  const valid = value >= 1e-8 && value <= 1;
  $("confirm").disabled = !valid;
  $("percent").textContent = valid
    ? `${(value * 100).toLocaleString("hr-HR", { maximumFractionDigits: 6 })} %`
    : "Upiši broj od 0,00000001 do 1.";
  $("reward").textContent = valid ? formatScore(player.score / value) : "–";
  if (!typed) $("odds").value = formatOdds(value);
  if (valid) {
    $("slider").value = Math.log10(value);
    $("slider").setAttribute("aria-valuetext", formatOdds(value));
  }
}

function say(text, className = "") {
  const line = document.createElement("p");
  line.textContent = text;
  line.className = className;
  $("reveal").append(line);
}

async function reveal(chosen) {
  const [first, second] = closest(chosen);
  $("reveal").replaceChildren();
  $("reveal").className = "tense";
  show("reveal");
  say(`Tvoja šansa da preživiš je ${formatOdds(chosen)}.`);
  await wait(1500);
  say(`Otprilike kao šansa da ${first}.`, "example");
  await wait(2700);
  say(`Ili da ${second}.`, "example");
  await wait(2700);
  say("Ali tvoja šansa odlučila je da ćeš…");
  await wait(2200);
  $("reveal").className = player.alive ? "lives" : "dies";
  say(player.alive ? "ŽIVJETI" : "UMRIJETI", "verdict");
  await wait(1500);
  if (!player.alive) {
    await wait(2000);
    return refresh();
  }
  say(`Sada imaš ${formatScore(player.score)} bodova.`);
  const next = document.createElement("button");
  next.textContent = "Dalje";
  next.onclick = showGame;
  $("reveal").append(next);
  next.focus();
}

$("slider").oninput = (e) => setOdds(Math.max(1e-8, Number((10 ** e.target.value).toPrecision(3))));
$("odds").oninput = (e) => setOdds(Number(e.target.value.trim().replace(",", ".")), true);

$("join").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("join", { nickname: $("nickname").value, device: device() });
  } catch {
    $("message").textContent = "Nije uspjelo. Nadimak mora imati od 1 do 20 znakova.";
    return;
  }
  refresh();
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
    return refresh();
  }
  reveal(chosen);
};

$("show-board").onclick = () => refresh(true);
$("back").onclick = () => refresh();

refresh();
