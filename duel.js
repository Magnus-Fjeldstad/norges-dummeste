import { fixedTeam, shuffle } from "./quiz.js";
import "./duel.css";

// Each pair tests the same subject, one question per player.
const pairs = [
  [
    ["Hva heter hovedstaden i Canada?", "Ottawa"],
    ["Hva heter hovedstaden i Australia?", "Canberra"],
  ],
  [
    ["Hvor mange spillere har et håndballag på banen med keeper?", "7"],
    ["Hvor mange spillere har et basketballag på banen?", "5"],
  ],
  [
    ["Hvem malte «Skrik»?", "Edvard Munch"],
    ["Hvem malte «Mona Lisa»?", "Leonardo da Vinci"],
  ],
  [
    ["Hva er 12 ganger 8?", "96"],
    ["Hva er 11 ganger 9?", "99"],
  ],
  [
    ["Hvilken planet er størst i solsystemet?", "Jupiter"],
    ["Hvilken planet er nærmest sola?", "Merkur"],
  ],
  [
    ["I hvilket år fikk Norge sin grunnlov?", "1814"],
    ["I hvilket år ble unionen mellom Norge og Sverige oppløst?", "1905"],
  ],
  [
    ["Hva er det kjemiske symbolet for gull?", "Au"],
    ["Hva er det kjemiske symbolet for sølv?", "Ag"],
  ],
  [
    ["Hvilken by spiller Arsenal hjemmekampene sine i?", "London"],
    ["Hvilken by spiller Everton hjemmekampene sine i?", "Liverpool"],
  ],
  [
    ["Hvilket hav ligger mellom Europa og Nord-Amerika?", "Atlanterhavet"],
    ["Hvilket hav ligger mellom Asia og Nord-Amerika?", "Stillehavet"],
  ],
  [
    [
      "Hva kalles en trekant der alle sidene er like lange?",
      "Likesidet trekant",
    ],
    [
      "Hva kalles en trekant med én vinkel på 90 grader?",
      "Rettvinklet trekant",
    ],
  ],
  [
    ["Hva heter valutaen i Japan?", "Yen"],
    ["Hva heter valutaen i Storbritannia?", "Pund sterling (pund)"],
  ],
  [
    ["Hvem skrev «Et dukkehjem»?", "Henrik Ibsen"],
    ["Hvem skrev «Romeo og Julie»?", "William Shakespeare"],
  ],
  [
    ["Hva heter Norges høyeste fjell?", "Galdhøpiggen"],
    ["Hva heter Norges største innsjø?", "Mjøsa"],
  ],
  [
    ["Hva er det største organet i menneskekroppen?", "Huden"],
    ["Hva er det største indre organet i menneskekroppen?", "Leveren"],
  ],
  [
    ["Hvilket band hadde en hit med «Bohemian Rhapsody»?", "Queen"],
    ["Hvilket band hadde en hit med «Dancing Queen»?", "ABBA"],
  ],
];

export function startDuel(game) {
  const target = fixedTeam(game);
  // Break ties randomly, putting the returning team first in a tie for last.
  const ranking = [
    target,
    ...shuffle([0, 1, 2].filter((i) => i !== target)),
  ].sort((a, b) => game.scores[a] - game.scores[b]);
  const opponent = ranking[1] === target ? ranking[0] : ranking[1];
  game.stage = "duel";
  game.duel = {
    sides: shuffle([target, opponent]),
    phase: "intro",
    history: [],
  };
}

function totals(d) {
  const score = [0, 0];
  d.history.forEach((point, i) => (score[(d.first + i) % 2] += point));
  return score;
}

function duelQuestions() {
  // The second half reverses who answers each topic because there are 15 pairs.
  const subjects = [
    "geo",
    "sport",
    "art",
    "math",
    "space",
    "history",
    "chemistry",
    "sport",
    "geo",
    "math",
    "money",
    "books",
    "geo",
    "body",
    "music",
  ];
  let deck = pairs.map((_, i) => i);
  for (let attempt = 0; attempt < 50; attempt++) {
    const order = shuffle(deck);
    if (order.every((id, i) => subjects[id] !== subjects[order.at(i - 1)])) {
      deck = order;
      break;
    }
  }
  const topics = deck.map((i) => shuffle(pairs[i]));
  return [...topics.map((pair) => pair[0]), ...topics.map((pair) => pair[1])];
}

function extraPair() {
  const base = 21 + Math.floor(Math.random() * 50);
  const add = 12 + Math.floor(Math.random() * 18);
  return shuffle(
    [0, 1].map((i) => [
      i ? `Hva er ${base + add + 10} − ${add}?` : `Hva er ${base} + ${add}?`,
      String(i ? base + 10 : base + add),
    ]),
  );
}

export function duelAction(game, action, tone, timeLimit) {
  const d = game.duel;
  switch (action) {
    case "duel-draw":
      d.names = d.sides.map((team) => shuffle(game.teams[team])[0].name);
      d.questions = duelQuestions();
      d.phase = "drawing";
      break;
    case "duel-toss":
      d.first = Math.floor(Math.random() * 2);
      d.phase = "toss";
      break;
    case "duel-start":
      game.remaining = timeLimit;
      game.deadline = Date.now() + timeLimit;
      d.phase = "question";
      break;
    case "duel-answer":
      d.phase = "answer";
      break;
    case "duel-right":
    case "duel-wrong": {
      if (d.phase !== "answer") return;
      const point = Number(action === "duel-right");
      d.history.push(point);
      d.phase = "ready";
      if (d.history.length >= 30 && d.history.length % 2 === 0) {
        const [a, b] = totals(d);
        if (a !== b) d.phase = "verdict";
        else if (d.questions.length === d.history.length)
          d.questions.push(...extraPair());
      }
      tone(point ? 840 : 145, 0.36);
      return;
    }
    case "duel-undo":
      if (!d.history.length) return;
      d.history.pop();
      d.phase = "answer";
      break;
  }
  tone(220, 0.2);
}

export function duelScreen(game, labels, button, escape, limit) {
  const d = game.duel;
  const { phase, sides, names, history } = d;
  const n = history.length;
  const active = (n + d.first) % 2;
  const score = totals(d);
  const undo =
    n > 0 ? button("duel-undo", "Angre siste svar", "undo-2", "secondary") : "";
  const lineup = `<div class="fighters">${sides
    .map(
      (id, i) => `
    <section class="panel fighter t${id} ${active === i && phase !== "toss" ? "active" : ""}">
      <div>${labels[id]}</div>
      <strong>${names && phase !== "drawing" ? escape(names[i]) : "?"}</strong>
      ${Number.isInteger(d.first) && phase !== "toss" ? `<b>${score[i]}</b><div class="marks">${history.map((point, j) => ((d.first + j) % 2 === i ? `<i class="hit${point}"></i>` : "")).join("")}</div>` : ""}
    </section>`,
    )
    .join("<span>VS</span>")}</div>`;
  if (
    phase === "intro" ||
    phase === "drawing" ||
    phase === "drawn" ||
    phase === "toss"
  )
    return `
    <div class="duel-kicker">Premieutdelingen er over. Eller?</div>
    <h3>Siste duell</h3>${lineup}
    <p class="duel-copy">Én spiller fra hvert lag. 15 spørsmål hver. Dere starter på 0–0.<br>Taperen tar hele laget med seg. Ved uavgjort får dere ett spørsmål hver til én leder.</p>
    ${phase === "intro" ? button("duel-draw", "Trekk duellantene", "shuffle") : phase === "drawn" ? button("duel-toss", "Trekk hvem som starter", "shuffle") : `<h4 id="duel-reel">${phase === "drawing" ? "Hvem må i ilden?" : "Hvem starter?"}</h4>`}`;
  if (phase === "verdict")
    return `<div class="blackout"><div>Den endelige dommen</div><strong id="duel-reel">3</strong></div>`;
  if (phase === "result") {
    const loser = score[0] < score[1] ? 0 : 1;
    const id = sides[loser];
    return `<section class="diploma">
      <i data-lucide="trophy"></i><div>Den endelige dommen</div>
      <h3>Norges dummeste ${new Date().getFullYear()}</h3>
      <h2 class="t${id}">${labels[id]}</h2>
      <p>${game.teams[id].map((p) => escape(p.name)).join(" · ")}</p>
      <div class="duel-score">${escape(names[0])} ${score[0]} – ${score[1]} ${escape(names[1])}</div>
    </section>
    <p class="duel-copy">${escape(names[1 - loser])} reddet ${labels[sides[1 - loser]]}!</p>
    <div class="awards">${button("restart", "Spill igjen", "rotate-ccw")}${button("print", "Skriv ut diplom", "trophy", "secondary")}</div>${undo}`;
  }
  const [question, answer] = d.questions[n];
  return `<div class="duel-kicker">Siste duell • ${n >= 30 ? `Omspill ${Math.floor((n - 30) / 2) + 1}` : `Spørsmål ${Math.floor(n / 2) + 1} av 15 hver`}</div>
    ${lineup}
    <section class="panel card t${sides[active]}">
      <h2>${escape(names[active])} ${n === 0 ? "starter" : "svarer"}</h2>
      ${
        phase === "ready"
          ? `<p>${n >= 30 && n % 2 === 0 ? "Uavgjort! Ett spørsmål hver til én leder." : `${limit / 1000} sekunder. Ingen hjelp fra laget.`}</p>`
          : `<h4>${question}</h4>${phase === "answer" ? `<div class="answer">Fasit: ${answer}</div>` : `<div id="clock"></div><progress max="${limit}"></progress>`}`
      }
    </section>
    ${
      phase === "ready"
        ? button("duel-start", "Vis spørsmål", "play")
        : phase === "answer"
          ? `<div class="actions">${button("duel-wrong", "Feil", "x", "red")}${button("duel-right", "Riktig", "check", "green")}</div>`
          : `<div class="actions">${game.remaining ? button("pause", game.deadline ? "Pause" : "Fortsett", game.deadline ? "pause" : "play", "secondary") : ""}${button("duel-answer", "Vis fasit", "eye")}</div>`
    }
    ${phase === "ready" ? undo : ""}`;
}

export function animateDuel(game, tone, render, celebrate) {
  const d = game.duel;
  if (!["drawing", "toss", "verdict"].includes(d.phase)) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reel = document.querySelector("#duel-reel");
  const slots = document.querySelectorAll(".fighter strong");
  let timer;
  function finish() {
    const result = d.phase === "verdict";
    d.phase = { drawing: "drawn", toss: "ready", verdict: "result" }[d.phase];
    tone(120, 0.6);
    render();
    if (result) return celebrate(tone);
  }
  let frame = 0;
  function tick() {
    if (d.phase === "verdict") {
      reel.textContent = 3 - frame;
      tone(140 - frame * 25, 0.62);
      timer = setTimeout(++frame === 3 ? finish : tick, 850);
      return;
    }
    if (d.phase === "drawing") {
      slots.forEach((slot, i) => {
        const list = game.teams[d.sides[i]];
        slot.textContent =
          frame >= 14 + i * 5 ? d.names[i] : list[frame % list.length].name;
      });
    } else
      reel.textContent =
        frame === 19
          ? `${d.names[d.first]} starter!`
          : d.names[(d.first + frame + 1) % 2];
    tone(frame === 19 ? 920 : 310 + frame * 20, 0.11);
    timer = setTimeout(
      frame === 19 ? finish : tick,
      frame === 19 ? 750 : 65 + frame * 6,
    );
    frame++;
  }
  if (reduced) timer = setTimeout(finish, 100);
  else tick();
  return () => clearTimeout(timer);
}
