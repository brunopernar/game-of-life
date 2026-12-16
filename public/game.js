import { closest } from "./examples.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const show = (id) => ["join", "game", "reveal", "board"].forEach((s) => ($(s).hidden = s !== id));

const formatOdds = (odds) => odds.toLocaleString("hr-HR", { maximumFractionDigits: 12 });
const formatScore = (score) =>
  score < 1e15
    ? score.toLocaleString("hr-HR", { maximumFractionDigits: score < 1000 ? 2 : 0 })
    : score.toLocaleString("hr-HR", { notation: "scientific", maximumFractionDigits: 2 });

const PRESETS = [...Array.from({ length: 19 }, (_, i) => (i + 1) / 20), 0.33, 0.67].sort((a, b) => a - b);

const SLIDER_MIN = 0.001;
// Shown when the typed odds fall off the slider: [below, text].
const QUIPS = [
  [1e-10, "Točka je napustila zgradu. Pozdravi obitelj."],
  [1e-8, "Ovo više nije rizik, ovo je oporuka."],
  [1e-6, "Slider je dao otkaz."],
  [1e-4, "Ispao si s ljestvice. Doslovno."],
  [SLIDER_MIN, "Ups. Točka je pala sa slidera."],
];

let player = null;
let odds = 0.5;
let tester = false;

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
      item.append(points, " ", nickname); // a long nickname is cut off, never the points
      return item;
    }),
  );
  if (!rows.length) list.textContent = "Još nikoga.";
}

/** Loads the truth from the server and shows the right screen. */
async function refresh(wantBoard = false) {
  try {
    const state = await api("state", { device: device() });
    ({ player, tester } = state);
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
  $("retry").hidden = player.alive || !tester;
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
    ? `${(value * 100).toLocaleString("hr-HR", { maximumFractionDigits: 10 })} %`
    : "Upiši broj od 0,000000000001 do 1.";
  $("reward").textContent = valid ? formatScore(player.score / value) : "–";
  $("example").textContent = valid ? `Otprilike kao šansa da ${closest(value)[0]}.` : "";
  if (!typed) $("odds").value = formatOdds(value);
  if (valid) {
    $("slider").value = Math.log10(value);
    $("slider").setAttribute("aria-valuetext", formatOdds(value));
  }
  const quip = valid && QUIPS.find(([below]) => value < below)?.[1];
  $("track").classList.toggle("out", !!quip);
  $("fallen").hidden = $("quip").hidden = !quip;
  $("quip").textContent = quip || "";
  // 0 just below the slider's minimum, 1 at the smallest odds allowed.
  if (quip) $("fallen").style.setProperty("--depth", (Math.log10(SLIDER_MIN) - Math.log10(value)) / 9);
}

function say(text, className = "") {
  const line = document.createElement("p");
  line.textContent = text;
  line.className = className;
  $("reveal").append(line);
}

async function reveal(chosen) {
  const [, first, second] = closest(chosen); // the closest one was already under the slider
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

for (const value of PRESETS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = formatOdds(value);
  button.onclick = () => setOdds(value);
  $("presets").append(button);
}
// Labelled marks at 1, 0.1, 0.01..., small ones at the presets.
for (const [value, label] of [...PRESETS.map((p) => [p, ""]), ...Array.from({ length: 4 }, (_, i) => [10 ** -i, formatOdds(10 ** -i)])]) {
  const mark = document.createElement("span");
  mark.style.left = `${(1 + Math.log10(value) / 3) * 100}%`;
  mark.className = label && "labelled";
  mark.append(document.createElement("b"));
  mark.lastChild.textContent = label;
  $("marks").append(mark);
}

$("slider").oninput = (e) => setOdds(Number((10 ** e.target.value).toPrecision(3)));
$("odds").oninput = (e) => setOdds(Number(e.target.value.trim().replace(",", ".")), true);

$("join").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("join", { nickname: $("nickname").value, device: device() });
  } catch (e) {
    $("message").textContent = {
      bad_nickname: "Nadimak mora imati od 1 do 20 znakova i barem jedno slovo ili broj.",
      too_many: "Previše novih igrača s tvoje mreže. Pokušaj za minutu.",
    }[e.message] ?? "Igra trenutno nije dostupna. Pokušaj kasnije.";
    return;
  }
  await refresh();
  if ($("join").hidden === false) $("message").textContent = "Za igru moraš dopustiti kolačiće.";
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
    $("message").textContent ||= "Runda nije potvrđena. Provjeri svoje stanje prije nove runde.";
    return;
  }
  $("message").textContent = "";
  reveal(chosen);
};

$("show-board").onclick = () => refresh(true);
$("retry").onclick = async () => {
  await api("reset", {}).catch(() => {});
  refresh();
};
$("back").onclick = () => refresh();

refresh();
