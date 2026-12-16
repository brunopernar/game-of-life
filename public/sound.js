// Heartbeat and deep breathing for the reveal, made in the browser, so there are no files to load.
const BEAT = 1.1; // seconds, the same as the heartbeat animation in style.css
const BREATH = 3.6;

function thump(ctx, out, at, volume) {
  // The higher tone is there because phone speakers cannot play the low one.
  for (const [type, from, to, level] of [["sine", 75, 38, 1], ["triangle", 150, 70, 0.35]]) {
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + 0.12);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume * level, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    tone.connect(gain).connect(out);
    tone.start(at);
    tone.stop(at + 0.25);
  }
}

function breathe(ctx, out, at, length, from, to, volume) {
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, Math.ceil(length * ctx.sampleRate), ctx.sampleRate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const throat = ctx.createBiquadFilter();
  throat.type = "bandpass";
  throat.Q.value = 1.2;
  throat.frequency.setValueAtTime(from, at);
  throat.frequency.linearRampToValueAtTime(to, at + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + length * 0.45);
  gain.gain.linearRampToValueAtTime(0, at + length);
  noise.connect(throat).connect(gain).connect(out);
  noise.start(at);
}

/** Schedules the sounds, growing louder towards the end. */
export function schedule(ctx, out, start, seconds) {
  for (let s = 0; s < seconds; s += BEAT) {
    const volume = 0.45 + 0.45 * (s / seconds);
    thump(ctx, out, start + s + 0.13, volume);
    thump(ctx, out, start + s + 0.36, volume * 0.7);
  }
  for (let s = 0.3; s < seconds; s += BREATH) {
    const volume = 0.16 + 0.14 * (s / seconds);
    breathe(ctx, out, start + s, 1.4, 600, 1300, volume); // in
    breathe(ctx, out, start + s + 1.6, 1.8, 950, 380, volume); // out
  }
}

let ctx;
let muted = false;
let playing = null;

/** Starts the tension and returns a function that cuts it to silence. Call it after a click. */
export function tension(seconds) {
  ctx ??= new AudioContext();
  ctx.resume();
  const out = ctx.createGain();
  out.gain.value = muted ? 0 : 1;
  out.connect(ctx.destination);
  schedule(ctx, out, ctx.currentTime, seconds);
  playing = out;
  return () => {
    playing = null;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    setTimeout(() => out.disconnect(), 300);
  };
}

/** Connects the sound button. The choice is remembered. */
export function startSound(button) {
  try {
    muted = localStorage.muted === "1";
  } catch {} // storage can be blocked; the button still works for this visit
  const apply = () => button.setAttribute("aria-pressed", !muted);
  button.onclick = () => {
    muted = !muted;
    try {
      localStorage.muted = muted ? "1" : "";
    } catch {}
    if (playing) playing.gain.value = muted ? 0 : 1;
    apply();
  };
  apply();
}
