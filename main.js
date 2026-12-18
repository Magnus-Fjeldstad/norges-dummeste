import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/outfit";
import "./style.css";
import {
  createIcons,
  BookOpen,
  Volume2,
  VolumeX,
  Users,
  Timer,
  Layers,
  Shuffle,
  Pencil,
  X,
  Plus,
  ArrowRight,
  RotateCcw,
  Check,
  Eye,
  Play,
  Pause,
  Trophy,
  House,
  Undo2,
} from "lucide";
import {
  names,
  questions,
  draw,
  drawRespondents,
  shuffle,
  schedule,
  fixedTeam,
} from "./quiz.js";
import { plinko } from "./plinko.js";
import { potatoScreen, startPotato, runPotato, blast } from "./potato.js";
import { startWheel, wheelScreen, wheelAction, animateWheel } from "./wheel.js";
import { finaleScreen, suspense, celebrate, revealDuration } from "./finale.js";
import { startDuel, duelScreen, duelAction, animateDuel } from "./duel.js";

const icons = {
  BookOpen,
  Volume2,
  VolumeX,
  Users,
  Timer,
  Layers,
  Shuffle,
  Pencil,
  X,
  Plus,
  ArrowRight,
  RotateCcw,
  Check,
  Eye,
  Play,
  Pause,
  Trophy,
  House,
  Undo2,
};
const refresh = () => createIcons({ icons });
const $ = (selector) => document.querySelector(selector);
const main = $("main"),
  modal = $("dialog");
const icon = (name) => `<i data-lucide="${name}"></i>`;
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const palette = [
  "#b094ff",
  "#64dbeb",
  "#ff929e",
  "#83e4b5",
  "#ffc46a",
  "#ec98e6",
  "#87b4ff",
  "#ff9a7a",
  "#80d9ff",
  "#b89aff",
  "#8ae3af",
  "#ffca72",
  "#ff93bc",
];
const labels = ["Seal Team Sigma", "Gooners", "Rizz Rangers"];
const storage = "quizkveld-v1";
const seconds = 10;
const timeLimit = seconds * 1000;
// Correct the old spelling in saved rosters, teams and duels.
let game = JSON.parse(localStorage.getItem(storage), (_, value) =>
  typeof value === "string" && /^(ednre|edrne)$/i.test(value) ? "Endre" : value,
) || {
  players: names.map((name, id) => ({ name, id })),
  stage: "lobby",
};
let sound = localStorage.getItem("sound") !== "off",
  audio,
  timer,
  stopPotato,
  stopWheel;
// Temporary standalone minigame preview. Never write its scores to the quiz.
if (new URLSearchParams(location.search).has("minispill")) {
  const useCurrentTeams =
    game.teams && !new URLSearchParams(location.search).get("minispill");
  game = {
    ...(useCurrentTeams
      ? { teams: game.teams, target: fixedTeam(game) }
      : draw(game.players)),
    preview: true,
    stage: "potato",
    scores: [0, 0, 0],
  };
  if (new URLSearchParams(location.search).get("minispill") === "hjul")
    startWheel(game);
  if (new URLSearchParams(location.search).get("minispill") === "finale") {
    game.stage = "finale";
    game.scores = [8, 6, 7];
    game.scores[fixedTeam(game)] = 1;
  }
  if (new URLSearchParams(location.search).get("minispill") === "duell") {
    game.scores = [8, 6, 7];
    game.scores[fixedTeam(game)] = 1;
    startDuel(game);
  }
}
const save = () => {
  if (!game.preview) localStorage.setItem(storage, JSON.stringify(game));
};
if (game.order && !game.questionOrder) game = schedule(game);
if (game.order && !game.respondents) game.respondents = drawRespondents(game);
function tone(freq = 540, duration = 0.09) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.value = 0.08;
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}
function soundButton() {
  $("#sound").innerHTML = icon(sound ? "volume-2" : "volume-x");
  $("#sound").title = sound ? "Slå av lyd" : "Slå på lyd";
  $("#sound").setAttribute("aria-label", $("#sound").title);
  refresh();
}
$("#sound").onclick = () => {
  sound = !sound;
  localStorage.setItem("sound", sound ? "on" : "off");
  soundButton();
  tone();
};
function dialog(title, body) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2><button aria-label="Lukk" id="close">${icon("x")}</button></div>${body}`;
  $("#close").onclick = () => modal.close();
  refresh();
  modal.showModal();
}
$("#rules").onclick = () =>
  dialog(
    "Spilleregler",
    `<ol>
  <li>Trekk tre lag og velg en som leser spørsmålene og styrer spillet.</li>
  <li>Hvert lag får ett spørsmål i hver av de 10 rundene. Spillet trekker én spiller som svarer alene. Alle på laget får en tur før noen trekkes på nytt.</li>
  <li>Spilleren har ${seconds} sekunder fra spørsmålet vises. Stopp klokka når spilleren svarer høyt.</li>
  <li>Vis fasiten og marker riktig eller feil. Riktig svar gir ett poeng. Feil svar eller utløpt tid gir null.</li>
  <li>Etter runde 4 kommer «Ikke gjør ham sint!». Si et nytt land i Europa og send turen videre. Laget som har turen når han klikker, mister ett poeng.</li>
  <li>Etter runde 7 får hvert lag ett spinn på Dødens lykkehjul. Jackpot gir fem ekstra poeng. Konkurs nullstiller lagets poeng. Ved bytte eller tyveri velger laget en motstander.</li>
  <li>Etter runde 10 får laget med færrest poeng gjette i «Alt eller ingenting». Ved delt sisteplass får ett av lagene gjette.</li>
  <li>Etter premieutdelingen avgjøres tittelen i Siste duell. To spillere får 15 spørsmål hver. Ved uavgjort fortsetter de med ett spørsmål hver til én leder. Taperens lag blir Norges dummeste.</li></ol>`,
  );

const art = `<svg class="art" viewBox="0 0 760 260" aria-hidden="true">
  <path fill="#ffa51e" d="M99 73l-49 58 36 3-21 53 69-75-38 1 36-41z"/>
  <path fill="#ffde36" d="M91 69l-41 62 35-3-20 59 63-79-36 3 38-47z"/>
  <g fill="none" stroke-linecap="round">
  <path stroke="#af83ff" stroke-width="17" d="M645 84c6-39 74-26 56 9-7 14-30 10-32 32"/>
  <path stroke="#af83ff" stroke-width="20" d="M664 152l-.3 1"/>
  <path stroke="#ffdd38" stroke-width="5" d="M187 42l-14-17m36 9-1-24m-37 52-23-6M715 167l18-12m-14 30 26 1m-33 16 16 13"/>
  </g>
  <path id="star" fill="#bc92ff" d="M31 32Q33 48 47 50Q33 51 31 68Q29 51 15 50Q29 48 31 32"/>
  <use href="#star" x="81" y="150"/>
  <use href="#star" x="532" y="-26"/>
  <path fill="#ffdc3a" d="M611 180q3 21 19 22-16 3-19 23-3-20-19-23 16-1 19-22M607 61q1 10 10 11-9 2-10 12-2-10-10-12 8-1 10-11"/>
</svg>`;
function chip({ name, id }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return `<span class="chip"><b style="background:${palette[id % palette.length]}">${escape(initials)}</b>${escape(name)}</span>`;
}
function lobby() {
  return `<div class="hero">${art}<h1>Norges <span>Dummeste</span></h1></div>
    <div class="facts">${icon("layers")}10 runder<em></em>${icon("users")}3 lag<em></em>${icon("timer")}${seconds} sek per spørsmål</div>
    <section class="panel roster">
      <div class="row"><h2>${icon("users")}Deltakere <small>${game.players.length}</small></h2>
      <button data-action="edit">${icon("pencil")}Rediger</button></div>
      <div class="chips">${game.players.map(chip).join("")}</div>
    </section>
    <button class="primary" data-action="draw">${icon("shuffle")}Trekk lag</button>
    <div class="tools"><a href="?minispill">Test minispill</a><a href="?minispill=hjul">Test lykkehjulet</a><a href="?minispill=finale">Test finalen</a><a href="?minispill=duell">Test duellen</a></div>`;
}
function edit() {
  const field = ({ name, id }) =>
    `<div class="field"><input aria-label="Navn" maxlength="28" required data-id="${id}" value="${escape(name)}"><button type="button" aria-label="Fjern deltaker">${icon("x")}</button></div>`;
  dialog(
    "Rediger deltakere",
    `<form><div id="fields">${game.players.map(field).join("")}</div>
    <p id="error" role="alert"></p><div class="row"><button type="button" id="add">${icon("plus")}Legg til</button><button class="primary">Lagre</button></div></form>`,
  );
  let id = Math.max(12, ...game.players.map((p) => p.id));
  $("#fields").onclick = (e) => e.target.closest("button")?.parentNode.remove();
  $("#add").onclick = () => {
    $("#fields").insertAdjacentHTML("beforeend", field({ id: ++id, name: "" }));
    refresh();
    $("#fields").lastElementChild.firstChild.focus();
  };
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const players = Array.from(modal.querySelectorAll("input"), (el) => ({
      name: el.value.trim(),
      id: Number(el.dataset.id),
    }));
    if (players.length < 6 || players.some((p) => !p.name)) {
      $("#error").textContent =
        "Skriv inn minst seks deltakere og fyll ut alle navn.";
      return;
    }
    game.players = players;
    modal.close();
    render();
  };
}
const button = (action, text, symbol, cls = "primary") =>
  `<button class="${cls}" data-action="${action}">${icon(symbol)}${text}</button>`;
function boards(full = false, active = -1) {
  return `<div class="boards">${game.teams
    .map(
      (
        team,
        i,
      ) => `<section class="panel team t${i} ${active === i ? "active" : ""}">
    <h2>${labels[i]}</h2>${full ? team.map((p) => `<div>${escape(p.name)}</div>`).join("") : `<strong>${game.scores[i]}</strong>`}
    </section>`,
    )
    .join("")}</div>`;
}
function play() {
  const { stage, index, order, scores } = game;
  if (stage === "duel")
    return duelScreen(game, labels, button, escape, timeLimit);
  if (stage === "wheel") return wheelScreen(game, labels, button);
  if (["potato", "hot", "boom"].includes(stage))
    return potatoScreen(game, labels, button);
  if (stage === "teams")
    return `<h3>Lagene er klare!</h3>${boards(true)}
    ${button("spin", "Trekk første spiller", "shuffle")}${button("draw", "Trekk på nytt", "rotate-ccw", "secondary")}`;
  if (["finale", "suspense", "miss", "end"].includes(stage))
    return finaleScreen(game, labels, button, boards, escape);
  const team = order[index],
    round = Math.floor(index / 3) + 1;
  const intro = `<div class="facts">${round === 10 ? "Finalen" : "Runde " + round + " av 10"}<em></em>Spørsmål ${(index % 3) + 1} av 3</div>${boards(false, stage === "next" ? -1 : team)}`;
  if (stage === "next")
    return intro + button("spin", "Trekk neste spiller", "shuffle");
  const name = escape(game.teams[team][game.respondents[index]].name);
  const [q, a] = questions[game.questionOrder[index]];
  const ready = stage === "ready",
    answer = stage === "answer";
  return (
    intro +
    `<section class="panel card t${team}">
    <h2>${ready ? labels[team] : `${name} svarer for ${labels[team]}`}</h2>
    ${
      ready
        ? `<h4>${name}</h4><p>Bare du får svare!</p>`
        : `<h4>${q}</h4>${answer ? `<div class="answer">Fasit: ${a}</div>` : `<div id="clock"></div><progress max="${timeLimit}"></progress>`}`
    }
    </section>` +
    (ready
      ? button("start", "Vis spørsmål", "play")
      : answer
        ? `<div class="actions">${button("wrong", "Feil", "x", "red")}${button("right", "Riktig", "check", "green")}</div>`
        : `<div class="actions">${game.remaining > 0 ? button("pause", game.deadline ? "Pause" : "Fortsett", game.deadline ? "pause" : "play", "secondary") : ""}${button("answer", "Vis fasit", "eye")}</div>`)
  );
}
let stopFinale;
function render() {
  stopFinale?.();
  stopFinale = null;
  stopWheel?.();
  stopWheel = null;
  stopPotato?.();
  stopPotato = null;
  clearInterval(timer);
  save();
  const home = game.stage === "lobby";
  main.className = home
    ? "lobby"
    : ["potato", "hot", "boom"].includes(game.stage)
      ? "bonus"
      : "game";
  main.innerHTML = home
    ? lobby()
    : play() +
      `<div class="tools">${button("home", "Avslutt", "house", "")}${game.index && !["hot", "boom", "wheel", "duel"].includes(game.stage) ? button("undo", "Angre poeng", "undo-2", "") : ""}</div>`;
  refresh();
  if (game.stage === "duel")
    stopFinale = animateDuel(game, tone, render, () => {
      stopFinale = celebrate(tone);
    });
  if (game.stage === "finale") {
    $("#guess").onsubmit = (e) => {
      e.preventDefault();
      game.guess = Number($("#number").value);
      game.revealAt = Date.now() + revealDuration(game.guess);
      game.stage = "suspense";
      tone(110, 0.22);
      render();
    };
  }
  if (game.stage === "suspense") stopFinale = suspense(game, tone, render);
  if (game.stage === "wheel" && game.wheel.phase === "spinning")
    stopWheel = animateWheel(game, tone, render);
  if (game.stage === "hot") {
    game.potato.target = fixedTeam(game);
    if (sound && !audio) tone(440);
    stopPotato = runPotato(
      game.potato,
      labels,
      save,
      () => (sound ? audio : null),
      () => {
        const { holder, target } = game.potato;
        if (game.stage !== "hot" || holder !== target) return;
        game.stage = "boom";
        game.scores[target]--;
        stopPotato();
        stopPotato = null;
        save();
        blast(sound ? audio : null, render);
      },
    );
  }
  if (game.stage === "question" || game.duel?.phase === "question") {
    if (game.deadline) timer = setInterval(tick, 80);
    tick();
  }
}
function tick() {
  const left = game.deadline
    ? Math.max(0, game.deadline - Date.now())
    : game.remaining;
  const sec = Math.ceil(left / 1000);
  if (sec <= 3 && sec > 0 && $("#clock").textContent !== `${sec} s`) tone(400);
  $("#clock").textContent = sec ? `${sec} s` : "Tiden er ute!";
  $("#clock").className = sec <= 3 ? "urgent" : "";
  $("progress").value = left;
  if (game.deadline && !left) {
    tone(170, 0.7);
    game.remaining = game.deadline = 0;
    render();
  }
}
function spin() {
  const team = game.order[game.index];
  const options = [
    team,
    ...shuffle(labels.map((_, i) => i).filter((i) => i !== team)),
  ];
  main.innerHTML = `<h3>Hvem svarer?</h3><section class="panel reel"></section>`;
  const reel = $(".reel");
  let frames = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 13;
  function frame() {
    const side = options[frames % options.length];
    const members = game.teams[side];
    const player = frames
      ? Math.floor(Math.random() * members.length)
      : game.respondents[game.index];
    reel.textContent = members[player].name;
    if (frames === 0) {
      reel.classList.add(`t${team}`, "active");
      reel.style.color = "var(--team)";
      tone(860, 0.4);
      return setTimeout(render, 700);
    }
    tone(300 + frames * 25);
    setTimeout(frame, 55 + 300 / frames);
    frames--;
  }
  frame();
}
main.onclick = (e) => {
  const action = e.target.closest("button")?.dataset.action;
  if (!action) return;
  if (action === "duel") {
    startDuel(game);
    tone(98, 0.9);
    return render();
  }
  if (game.stage === "duel" && action.startsWith("duel-")) {
    duelAction(game, action, tone, timeLimit);
    return render();
  }
  if (game.stage === "wheel" && action.startsWith("wheel-")) {
    if (action === "wheel-spin") tone(420);
    wheelAction(game, action);
    return render();
  }
  switch (action) {
    case "edit":
      return edit();
    case "home":
      if (game.preview) return location.assign(location.pathname);
      dialog(
        "Avslutte spillet?",
        `<p>Poengene slettes. Deltakerlisten beholdes.</p><button class="primary" id="quit">Avslutt spill</button>`,
      );
      $("#quit").onclick = () => {
        modal.close();
        game = { players: game.players, stage: "lobby" };
        render();
      };
      return;
    case "restart":
      if (game.preview) return location.reload();
      game = { players: game.players, stage: "lobby" };
      break;
    case "ceremony":
      game.stage = "end";
      render();
      stopFinale = celebrate(tone);
      return;
    case "print":
      return window.print();
    case "ignite":
      if (game.preview) game.scores = [0, 0, 0];
      game.potato = startPotato(fixedTeam(game));
      game.stage = "hot";
      break;
    case "test-swarm":
      if (!game.preview || game.stage !== "hot") return;
      game.potato.maxSwarm = true;
      return;
    case "test-splash":
      if (!game.preview || game.stage !== "hot") return;
      game.potato.started = 0;
      game.potato.holder = game.potato.target;
      break;
    case "continue":
      game.stage = "next";
      break;
    case "draw":
      game = {
        players: game.players,
        ...draw(game.players),
        stage: "teams",
        index: 0,
        scores: [0, 0, 0],
        history: [],
      };
      save();
      return plinko(main, game.teams, labels, palette, tone, render);
    case "spin":
      game.stage = "ready";
      save();
      return spin();
    case "start":
      game.stage = "question";
      game.remaining = timeLimit;
      game.deadline = Date.now() + timeLimit;
      tone();
      break;
    case "pause":
      if (game.deadline) {
        game.remaining = Math.max(0, game.deadline - Date.now());
        game.deadline = 0;
      } else game.deadline = Date.now() + game.remaining;
      break;
    case "answer":
      game.stage = "answer";
      break;
    case "right":
    case "wrong": {
      const point = Number(action === "right");
      game.history.push(point);
      game.scores[game.order[game.index]] += point;
      game.stage = ++game.index === questions.length ? "finale" : "next";
      if (game.index === 12) game.stage = "potato";
      if (game.index === 21) startWheel(game);
      tone(point ? 800 : 190, 0.35);
      break;
    }
    case "undo":
      if (game.index === 21 && game.wheel) {
        game.scores = game.wheel.before;
        delete game.wheel;
      }
      if (game.index === 12 && game.potato) {
        game.scores[game.potato.holder]++;
        delete game.potato;
      }
      game.scores[game.order[--game.index]] -= game.history.pop();
      game.stage = "answer";
      break;
  }
  render();
};
soundButton();
render();
