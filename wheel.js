import { shuffle } from "./quiz.js";
import "./wheel.css";

// Sectors run clockwise from the top. Clockwise motion carries the pointer
// from the first sector into the last at half a sector's rotation.
const prizes = [
  ["JACKPOT", "#ffdb35", "+5 poeng", 5],
  ["−2 POENG", "#fb567c", "−2 poeng", -2],
  ["BYTT", "#8b66fc", "Bytt poeng med et lag"],
  ["+3 POENG", "#43dfc2", "+3 poeng", 3],
  ["STJEL 1", "#ff9959", "Stjel ett poeng fra et lag"],
  ["DOBBEL", "#6db9ff", "Doble poengsummen"],
  ["+1 POENG", "#db85fa", "+1 poeng", 1],
  ["KONKURS", "#251535", "Poengene nullstilles"],
];
const step = 360 / prizes.length;
const edge = step / 2;
const spinTime = 7800;

export function startWheel(game) {
  if (game.preview) game.scores = [5, 6, 4];
  const target = game.order[game.questionOrder.indexOf(2)];
  game.stage = "wheel";
  game.wheel = {
    before: [...game.scores],
    order: [...shuffle([0, 1, 2].filter((i) => i !== target)), target],
    turn: 0,
    phase: "ready",
    angle: 135,
    results: [],
  };
}

const disc = `<svg viewBox="-260 -260 520 520" aria-hidden="true">
  <circle r="252" fill="#431a67" stroke="#ffaa27" stroke-width="7"/>
  ${Array.from({ length: 40 }, (_, i) => `<circle transform="rotate(${9 * i})" cy="-239" r="5" fill="${i % 2 ? "#ffe66a" : "white"}"/>`).join("")}
  <circle r="226" fill="#ffc244"/>
  ${prizes
    .map(
      ([title, color], i) => `<g transform="rotate(${step * i})">
    <path d="M0 0 L-85 -205 A222 222 0 0 1 85 -205 Z" fill="${color}" stroke="#37193f" stroke-width="2"/>
    <text transform="translate(0 -139) rotate(-90)" text-anchor="middle" y="10" fill="${i === 7 || i === 2 ? "white" : "#240f35"}">${title}</text>
    <circle transform="rotate(${-edge})" cy="-221" r="5" fill="#fff8dc" stroke="#6b381d" stroke-width="2"/>
  </g>`,
    )
    .join("")}
  <circle r="49" fill="#ffb62f" stroke="#421643" stroke-width="5"/>
  <circle r="39" fill="#411e66" stroke="#fff3a0" stroke-width="3"/>
  <path fill="#ffdc36" d="M0-30L9-9 31-8 14 7 19 28 0 16 -19 28 -14 7 -31-8 -9-9Z"/>
</svg>`;

export function wheelScreen(game, labels, button) {
  const { phase, turn, order, angle, result, results } = game.wheel;
  const team = order[turn];
  let status = `${labels[team]} spinner`;
  let detail = "Ett spinn per lag. Jackpot gir +5. Konkurs gir 0 totalt.";
  let controls = button("wheel-spin", "Snurr hjulet", "rotate-ccw");
  if (phase === "spinning") {
    detail = "Hvor stopper hjulet?";
    controls = "";
  } else if (phase === "choose" || phase === "done") {
    status = prizes[result][0];
    detail = `${labels[team]}: ${prizes[result][2]}`;
    if (phase === "choose") {
      controls = labels
        .map((label, i) =>
          i === team
            ? ""
            : button(`wheel-pick-${i}`, label, "arrow-right", "secondary"),
        )
        .join("");
    } else {
      const other = results[turn].other;
      if (other !== undefined)
        detail =
          result === 2
            ? `${labels[team]} byttet poeng med ${labels[other]}.`
            : `${labels[team]} stjal ett poeng fra ${labels[other]}.`;
      controls = button(
        "wheel-next",
        turn < 2
          ? "Neste lag"
          : game.preview
            ? "Spill igjen"
            : "Videre til runde 8",
        "arrow-right",
      );
    }
  }
  return `<section class="wheel-page t${team}">
    <div class="wheel-disc">
      <div class="rotor" style="transform:rotate(${angle}deg)">${disc}</div>
      <svg class="needle" viewBox="0 0 60 76" aria-hidden="true"><path fill="#ff4866" stroke="#300f38" stroke-width="5" d="M5 20Q30-12 55 20L30 70Z"/><circle fill="white" cx="30" cy="22" r="7"/></svg>
    </div>
    <div class="wheel-info">
      <div class="kicker">${game.preview ? "Testmodus" : "Etter runde 7"} • Spinn ${turn + 1} av 3</div>
      <h3>Dødens lykkehjul</h3>
      <div class="standings">${order.map((id, i) => `<div class="t${id} ${turn === i ? "current" : ""}"><span>${labels[id]}</span><small>${results[i] ? prizes[results[i].result][0] : i === turn ? "Nå" : "Venter"}</small><b>${game.scores[id]} p</b></div>`).join("")}</div>
      <div aria-live="polite"><h2>${status}</h2><p>${detail}</p></div>
      <div class="wheel-controls">${controls}</div>
    </div>
  </section>`;
}

function award({ wheel: w, scores }, other) {
  const team = w.order[w.turn];
  switch (w.result) {
    case 2:
      [scores[team], scores[other]] = [scores[other], scores[team]];
      break;
    case 4:
      scores[other]--;
      scores[team]++;
      break;
    case 5:
      scores[team] *= 2;
      break;
    case 7:
      scores[team] = 0;
      break;
    default:
      scores[team] += prizes[w.result][3];
  }
  w.results.push({ result: w.result, other });
  w.phase = "done";
}

export function wheelAction(game, action) {
  const w = game.wheel;
  if (action === "wheel-spin" && w.phase === "ready") {
    w.result = w.turn === 2 ? 7 : Math.floor(Math.random() * prizes.length);
    // Keep ordinary stops comfortably inside their randomly selected wedge.
    const stop =
      w.turn === 2 ? edge + 1 : -step * w.result + (Math.random() - 0.5) * 30;
    w.end = w.angle + 360 * 6 + ((((stop - w.angle) % 360) + 360) % 360);
    w.started = Date.now();
    w.phase = "spinning";
  } else if (action.startsWith("wheel-pick-") && w.phase === "choose") {
    const other = Number(action.at(-1));
    if (w.order.includes(other) && other !== w.order[w.turn])
      award(game, other);
  } else if (action === "wheel-next" && w.phase === "done") {
    if (w.turn < 2) {
      w.turn++;
      w.phase = "ready";
    } else if (game.preview) startWheel(game);
    else game.stage = "next";
  }
}

export function animateWheel(game, tone, render) {
  const w = game.wheel;
  const rotor = document.querySelector(".rotor");
  const needle = document.querySelector(".needle");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame, previous = Math.floor((w.angle + edge) / step);
  function move() {
    const elapsed = Math.max(0, Date.now() - w.started);
    const progress = reduce ? 1 : Math.min(1, elapsed / spinTime);
    // Every spin decelerates continuously to its final angle.
    const remaining = 1 - progress;
    const angle = w.end - (w.end - w.angle) * remaining ** 3;
    const done = progress === 1;
    rotor.style.transform = `rotate(${angle}deg)`;
    const sector = Math.floor((angle + edge) / step);
    if (previous !== sector) {
      previous = sector;
      tone(550 + progress * 210, 0.055);
      if (!reduce)
        needle.animate([{ rotate: "-12deg" }, { rotate: "0deg" }], {
          duration: 95,
        });
    }
    if (!done) {
      frame = requestAnimationFrame(move);
      return;
    }
    w.angle = w.end % 360;
    if (w.result === 2 || w.result === 4) w.phase = "choose";
    else award(game);
    tone(w.result === 7 ? 87 : 850, 0.85);
    render();
  }
  frame = requestAnimationFrame(move);
  return () => cancelAnimationFrame(frame);
}
