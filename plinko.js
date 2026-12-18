import { shuffle } from "./quiz.js";

// Each step moves one half-spacing to the left or right on the next row.
function route(team) {
  const target = (team - 1) * 6;
  const start = shuffle([-2, 0, 2])[0];
  const rights = (8 + target - start) / 2;
  const steps = shuffle(
    Array.from({ length: 8 }, (_, i) => (i < rights ? 1 : -1)),
  );
  const path = [450 + start * 50];
  for (const step of steps) path.push(path.at(-1) + step * 50);
  return path;
}

export function plinko(main, teams, labels, palette, tone, finish) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  const players = shuffle(
    teams.flatMap((list, team) => list.map((player) => ({ ...player, team }))),
  );
  main.className = "draw";
  main.innerHTML = `
    <div class="row"><h2>Lagtrekning <small>0 / ${players.length}</small></h2>
      <button>Hopp over</button></div>
    <div class="machine">
      <svg viewBox="0 0 900 486" aria-hidden="true">
        <defs>
          <radialGradient id="gloss" cx="30%" cy="20%" r="80%">
            <stop stop-color="white" stop-opacity=".8"/>
            <stop offset=".46" stop-color="white" stop-opacity="0"/>
            <stop offset="1" stop-color="#17062d" stop-opacity=".23"/>
          </radialGradient>
        </defs>
        ${Array.from({ length: 8 }, (_, row) =>
          Array.from(
            { length: 9 - (row % 2) },
            (_, col) =>
              `<circle id="peg-${row}-${50 + col * 100 + (row % 2) * 50}" cx="${50 + col * 100 + (row % 2) * 50}" cy="${108 + row * 46}" r="7" fill="#d6bbff"/>`,
          ).join(""),
        ).join("")}
        <path d="M300 441v45M600 441v45" stroke="#ae83ff" stroke-width="10" stroke-linecap="round"/>
      </svg>
      <div class="bins">${labels.map((name, i) => `<section class="t${i}" aria-live="polite"><h2>${name}</h2></section>`).join("")}</div>
    </div>`;
  const board = main.querySelector("svg");
  const bins = main.querySelectorAll("section");
  const counter = main.querySelector("small");
  const step = 255,
    stagger = 880;
  const balls = players.map(({ name, id, team }, i) => {
    const ball = document.createElementNS(board.namespaceURI, "g");
    const color = palette[id % palette.length];
    ball.innerHTML = `<circle r="23" fill="${color}" stroke="white" stroke-width="2"/>
      <circle r="23" fill="url(#gloss)"/>
      <text class="initials" y="7"></text>
      <rect y="-62" height="32" rx="14" fill="#160c30" stroke="${color}" stroke-width="2"/>
      <text y="-39"></text>`;
    const [initials, label] = ball.querySelectorAll("text");
    initials.textContent = name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
    label.textContent = name;
    ball.style.visibility = "hidden";
    board.append(ball);
    const width = Math.min(320, label.getComputedTextLength() + 26);
    const rect = ball.querySelector("rect");
    rect.setAttribute("width", width);
    if (width === 320) {
      label.setAttribute("textLength", 294);
      label.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    return {
      ball,
      team,
      name,
      label,
      rect,
      width,
      path: route(team),
      start: i * stagger,
      hit: -1,
    };
  });
  let landed = 0,
    frame;
  const start = performance.now();
  main.querySelector("button").onclick = () => {
    cancelAnimationFrame(frame);
    finish();
  };
  tone(480);
  function animate(now) {
    const elapsed = now - start;
    for (const item of balls) {
      const { ball, team, name, path, width, label, rect } = item;
      const time = (elapsed - item.start) / step;
      if (time < 0 || item.done) continue;
      if (time >= 9) {
        item.done = true;
        ball.remove();
        const entry = document.createElement("div");
        entry.textContent = name;
        bins[team].append(entry);
        bins[team].querySelector("h2").animate(
          [
            { filter: "brightness(1.8)", transform: "scale(1.08)" },
            { filter: "brightness(1)", transform: "scale(1)" },
          ],
          { duration: 420 },
        );
        counter.textContent = `${++landed} / ${players.length}`;
        tone([660, 830, 990][team], 0.35);
        continue;
      }
      const row = Math.floor(time) - 1;
      const t = time - Math.floor(time);
      if (row > item.hit) {
        item.hit = row;
        board.querySelector(`#peg-${row}-${path[row]}`).animate(
          [
            { fill: "#ffde36", r: "15px" },
            { fill: "#d6bbff", r: "7px" },
          ],
          { duration: 320 },
        );
        tone(320 + row * 44, 0.06);
      }
      const x = row < 0 ? path[0] : path[row] + (path[row + 1] - path[row]) * t;
      const y =
        row < 0
          ? -25 + 103 * t * t
          : 78 +
            46 * time -
            46 -
            132 * t * (1 - t) +
            (row === 7 ? 50 * t * t : 0);
      ball.style.visibility = "visible";
      ball.setAttribute("transform", `translate(${x} ${y})`);
      const offset = Math.max(
        width / 2 + 4 - x,
        Math.min(896 - width / 2 - x, 0),
      );
      label.setAttribute("x", offset);
      rect.setAttribute("x", offset - width / 2);
    }
    if (elapsed > (players.length - 1) * stagger + 9 * step + 1150) {
      tone(1100, 0.45);
      finish();
    } else frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}
