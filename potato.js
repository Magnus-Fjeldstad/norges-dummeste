import "./potato.css";
import { shuffle } from "./quiz.js";

import { portrait, animateFace, splash } from "./rage.js";

export function potatoScreen(
  { stage, potato: p, scores, preview },
  labels,
  button,
) {
  if (stage === "potato")
    return `
    <div class="kicker">Minispill • ${preview ? "Testmodus" : "Etter runde 4"}</div>
    <h3>Ikke gjør ham sint!</h3>
    <div class="mascot">${portrait}</div>
    <h4>Land i Europa</h4>
    <p>Si et europeisk land som ingen har sagt ennå.<br>Verten sender turen videre ved godkjent svar.<br>Etter 8 sekunder går turen automatisk videre.</p>
    <p>Klikker han på deres tur? <b>−1 poeng!</b></p>
    ${button("ignite", "Start minispill", "play")}`;
  if (stage === "boom")
    return `
    <div class="kicker">Land i Europa</div>
    <div class="mascot">${portrait}</div>
    <h3>Der klikka det!</h3>
    <div class="holder t${p.holder}">${labels[p.holder]} • −1 poeng</div>
    <p>${p.accepted} ${p.accepted === 1 ? "godkjent" : "godkjente"} land.</p>
    <p>${labels[p.holder]} har nå ${scores[p.holder]} poeng.</p>
    ${preview ? button("ignite", "Spill igjen", "rotate-ccw") : button("continue", "Videre til runde 5", "arrow-right")}`;
  return `
    <div class="kicker">Ikke gjør ham sint!</div>
    <h3>Land i Europa</h3>
    <div class="arena"><div class="heat"></div>${portrait}</div>
    <div class="holder" aria-live="polite"></div>
    <button class="primary" id="pass">Send videre →</button>
    <p class="hint">Trykk på knappen eller bruk mellomrom</p>
    ${preview ? button("test-splash", "Test slutteffekt", "play", "secondary") : ""}`;
}

const minimumDuration = 70_000;

export function startPotato(target) {
  const order = shuffle([0, 1, 2]);
  return {
    target,
    order,
    holder: order[0],
    passes: 0,
    accepted: 0,
    turn: Date.now(),
    started: Date.now(),
    duration: minimumDuration + Math.random() * 12_000,
  };
}

export function runPotato(p, labels, save, audio, explode) {
  const arena = document.querySelector(".arena");
  const holder = document.querySelector(".holder");
  const pass = document.querySelector("#pass");
  const face = animateFace(arena);
  // Older saved games may still have a shorter timer.
  const duration = Math.max(minimumDuration, p.duration);
  const heat = () => Math.min(1, (Date.now() - p.started) / duration);
  let nextBeat = 0,
    step = 0,
    lastPass = 0;
  function showTeam() {
    holder.className = `holder t${p.holder}`;
    holder.textContent = `${labels[p.holder]} svarer!`;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      arena.animate(
        [
          {
            transform: `translateX(${p.passes % 2 ? 85 : -85}px) rotate(-14deg)`,
          },
          { transform: "none" },
        ],
        { duration: 320, easing: "ease-out" },
      );
    }
  }
  function update() {
    const intensity = heat(),
      now = Date.now();
    if (intensity >= 1 && p.holder === p.target) {
      if (!p.burstAt) {
        p.burstAt = now + 650 + Math.random() * 900;
        save();
      }
      if (now >= p.burstAt) return explode();
    } else if (now - p.turn >= 8000) return send(false);
    face(intensity);
    if (now >= nextBeat) {
      beat(audio(), step++, intensity);
      nextBeat = now + 320 - 200 * intensity;
    }
  }
  function send(accepted = true) {
    if (accepted && audio()?.state === "suspended") audio().resume();
    if (Date.now() - lastPass < 280) return;
    lastPass = Date.now();
    if (heat() >= 1 && p.holder === p.target) return explode();
    if (accepted) p.accepted++;
    p.turn = Date.now();
    p.holder = p.order[++p.passes % 3];
    save();
    showTeam();
    update();
  }
  function key(e) {
    if (
      e.code !== "Space" ||
      document.querySelector("dialog[open]") ||
      e.target.closest("button:not(#pass)")
    )
      return;
    e.preventDefault();
    if (!e.repeat) send();
  }
  pass.onclick = () => send();
  document.addEventListener("keydown", key);
  showTeam();
  const interval = setInterval(update, 35);
  return () => {
    pass.disabled = true;
    clearInterval(interval);
    document.removeEventListener("keydown", key);
  };
}

// A rising minor arpeggio with kick, bass and a ticking counter-rhythm.
function note(ctx, type, hz, end, length, level, delay = 0) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length);
}
function beat(ctx, n, heat) {
  if (!ctx) return;
  const root = 110 * 2 ** (Math.floor(heat * 6) / 12);
  const pitch = root * 2 ** ([0, 7, 12, 15, 14, 7, 12, 3][n % 8] / 12);
  note(ctx, "triangle", pitch, pitch, 0.25, 0.13);
  note(ctx, "square", 1500, 820, 0.035, 0.018);
  if (n % 2 === 0) {
    note(ctx, "sine", 165, 38, 0.21, 0.24);
    note(ctx, "sawtooth", root / 2, root / 2, 0.29, 0.055);
  }
  if (heat > 0.4)
    note(ctx, "triangle", pitch * 2, pitch * 2, 0.14, 0.095, 0.065);
  if (heat > 0.72) note(ctx, "square", root * 4, root * 4, 0.09, 0.024);
}

export function blast(ctx, reveal) {
  const delay = splash(reveal);
  if (!ctx) return;
  if (delay) note(ctx,"triangle",140,860,delay,.13);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * 0.38 * Math.exp((-6 * i) / data.length);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.frequency.setValueAtTime(5000, ctx.currentTime + delay);
  filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + delay + 0.7);
  source.connect(filter).connect(ctx.destination);
  source.start(ctx.currentTime + delay);
  note(ctx, "sine", 175, 24, 1.1, 0.6,delay);
  for (let i = 0; i < 22; i++)
    note(
      ctx,
      "sine",
      190 + Math.random() * 200,
      600 + Math.random() * 640,
      0.12,
      0.09,
      delay + Math.random() * 0.64,
    );
  note(ctx, "triangle", 1400, 120, 0.55, 0.18, delay + 0.24);
  [294, 277, 262, 196].forEach((hz, i) =>
    note(
      ctx,
      "sawtooth",
      hz,
      i === 3 ? 65 : hz,
      i === 3 ? 0.86 : 0.22,
      0.065,
      delay + 0.78 + i * 0.19,
    ),
  );
}
