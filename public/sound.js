// File in audio/ -> volume that evens out how loud the recordings are.
const VOLUME = {
  vjetar: 1.8, lampa: 1.2, "koraci-tvoji": 1, "koraci-neznanca": 2.2, "nalet-vjetra": 4, pojava: 1.2,
  srce: 0.9, disanje: 3.5, napetost: 0.25, zivot: 1.8, smrt: 0.9, "lampa-gasi": 0.8, novac: 0.35, "pad-tocke": 0.7,
};
const LOOPS = ["vjetar", "lampa"]; // the wind is played by setWind, because its level follows the screen

const files = {};
const buffers = {};
let ctx;
let master;
let wind;
let scene = []; // what plays on the current screen, besides the wind
let muted = false;

/** Downloads the sounds. They can only be played after start(). */
export function preload() {
  for (const name in VOLUME) files[name] ??= fetch(`audio/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
}

/** Blends the end into the beginning, so the loop has no audible seam. */
function seamless(buffer) {
  const overlap = Math.floor(buffer.sampleRate * 2);
  const length = buffer.length - overlap;
  const loop = ctx.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const from = buffer.getChannelData(c);
    const to = loop.getChannelData(c);
    to.set(from.subarray(0, length));
    for (let i = 0; i < overlap; i++) to[i] = from[i] * Math.sqrt(i / overlap) + from[length + i] * Math.sqrt(1 - i / overlap);
  }
  return loop;
}

const load = (name) =>
  (buffers[name] ??= files[name]
    .then((data) => data && ctx.decodeAudioData(data))
    .then((buffer) => (buffer && LOOPS.includes(name) ? seamless(buffer) : buffer))
    .catch(() => null)); // a missing sound must never stop the game

/** Must run inside a click: browsers do not allow sound before that. */
function start() {
  if (!ctx) {
    preload();
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    document.addEventListener("visibilitychange", () => (document.hidden ? ctx.suspend() : ctx.resume()));
    for (const name in VOLUME) load(name);
  }
  ctx.resume();
}

/** Plays a sound `at` seconds from now, growing from quiet to full over `rise` seconds. */
function play(name, at = 0, rise = 0.02) {
  const gain = ctx.createGain();
  const volume = VOLUME[name];
  const due = ctx.currentTime + at;
  let source;
  let stopped = false;
  gain.connect(master);
  load(name).then((buffer) => {
    const loop = LOOPS.includes(name);
    const when = Math.max(due, ctx.currentTime);
    if (stopped || !buffer || (!loop && when - due > 1)) return; // loaded too late to make sense
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    gain.gain.setValueAtTime(volume * 0.15, when);
    gain.gain.linearRampToValueAtTime(volume, when + Math.min(rise, buffer.duration / 2));
    if (!loop) {
      gain.gain.setValueAtTime(volume, when + buffer.duration - Math.min(1, buffer.duration / 5));
      gain.gain.linearRampToValueAtTime(0, when + buffer.duration);
    }
    source.connect(gain);
    source.start(when);
  });
  return (fade) => {
    stopped = true;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
    source?.stop(ctx.currentTime + fade * 2);
  };
}

function change(sounds, fade) {
  for (const stop of scene) stop(fade);
  scene = sounds;
}

function setWind(level) {
  if (!wind) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    wind = gain.gain;
    load("vjetar").then((buffer) => {
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start();
    });
  }
  wind.cancelScheduledValues(ctx.currentTime);
  wind.setTargetAtTime(level * VOLUME.vjetar, ctx.currentTime, 0.7);
}

// The delays follow the lines of the story in style.css.
export function storySounds() {
  start();
  setWind(1);
  change([], 0.3);
  scene = [
    play("lampa", 0, 3),
    play("koraci-tvoji", 0),
    play("nalet-vjetra", 11),
    play("koraci-neznanca", 11.5, 4),
    play("pojava", 15.3),
  ];
}

export function gameSounds() {
  start();
  setWind(0.4);
  change([], 1.5);
}

export function tensionSounds() {
  start();
  setWind(0);
  change([], 0.3);
  scene = [play("srce", 0, 7), play("disanje", 0.3, 6), play("napetost", 0, 7)];
}

export function verdictSounds(alive) {
  change([], 0.08);
  scene = alive ? [play("zivot", 0.1), play("novac", 1.5)] : [play("smrt"), play("lampa-gasi", 1.6)];
}

export function dropSound() {
  if (ctx) play("pad-tocke", 0.35);
}

/** Connects the sound button. The choice is remembered. */
export function startSound(button) {
  try {
    muted = localStorage.muted === "1";
  } catch {} // storage can be blocked; the button still works for this visit
  const apply = () => {
    button.setAttribute("aria-pressed", !muted);
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  };
  button.onclick = () => {
    muted = !muted;
    try {
      localStorage.muted = muted ? "1" : "";
    } catch {}
    apply();
  };
  apply();
}
