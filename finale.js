import "./finale.css";
import { fixedTeam } from "./quiz.js";

const answer = (guess) => (guess === 100 ? 99 : guess + 1);
const countTime = (guess) => 2800 + 44 * answer(guess);
export const revealDuration = (guess) => 3000 + countTime(guess) + 1600;

export function finaleScreen(game, labels, button, boards, escape) {
  const { stage, scores, guess, teams } = game;
  const last = scores.flatMap((score, i) =>
    score === Math.min(...scores) ? [i] : [],
  );
  const target = fixedTeam(game);
  const team = last.includes(target) ? target : last[0];

  if (stage === "finale")
    return `
    <h3>Alt eller ingenting</h3>
    ${boards(false, team)}
    <section class="panel card t${team}">
      <h2>${labels[team]} får én siste sjanse!</h2>
      <p>Treffer dere riktig tall, vinner dere hele quizen.</p>
      <h4><label for="number">Quizmasteren har allerede skrevet inn et tall fra 1 til 100. Hvilket tall er det?</label></h4>
      <form id="guess">
        <span class="secret">
          <input type="text" inputmode="numeric" pattern="[1-9][0-9]?|100" autocomplete="off" title="Skriv et heltall fra 1 til 100" id="number" required placeholder=" ">
          <span aria-hidden="true">•••</span>
        </span>
        <button class="primary">Lås svaret</button>
      </form>
      <p class="secret-hint">Tallet er skjult til dere låser svaret.</p>
    </section>`;
  if (stage === "suspense")
    return `
    <section class="blackout">
      <div id="drama" aria-live="polite">Svaret er låst.</div>
      <svg viewBox="0 0 100 88" aria-hidden="true"><path fill="#ff3459" d="M50 86 10 46C-19 14 24-17 50 14 76-17 119 14 90 46Z"/></svg>
      <div class="numbers" hidden>
        <div>Deres tall<strong>${guess}</strong></div>
        <div>Quizmasterens tall<strong id="counter">?</strong></div>
      </div>
    </section>`;
  if (stage === "miss")
    return `
    <h3>Så nær!</h3>
    <section class="panel card t${team}">
      <h2>${labels[team]}</h2>
      <div class="numbers">
        <div>Deres tall<strong>${guess}</strong></div>
        <div>Quizmasterens tall<strong>${answer(guess)}</strong></div>
      </div>
      <p>Ett tall unna seieren. Poengstillingen blir stående.</p>
    </section>
    ${button("ceremony", "Premieutdeling", "trophy")}`;
  return `
    <section class="diploma">
      <i data-lucide="trophy"></i>
      <div>Offisielt kåret til</div>
      <h3>Norges dummeste ${new Date().getFullYear()}</h3>
      ${last.map((i) => `<h2 class="t${i}">${labels[i]}</h2><p>${teams[i].map((player) => escape(player.name)).join(" · ")}</p>`).join("")}
    </section>
    ${boards()}
    <div class="awards">${button("duel", "Vent … én siste sjanse", "arrow-right")}</div>`;
}

export function suspense(game, tone, render) {
  const heart = document.querySelector(".blackout svg");
  const message = document.querySelector("#drama");
  const numbers = document.querySelector(".blackout .numbers");
  const counter = document.querySelector("#counter");
  const final = answer(game.guess);
  const duration = countTime(game.guess);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let next = 0,
    second = 0,
    note = 0;
  const timer = setInterval(() => {
    const now = Date.now(),
      left = game.revealAt - now;
    if (left <= 0) {
      game.stage = "miss";
      tone(120, 0.9);
      render();
      return;
    }
    const elapsed = duration + 1600 - left;
    if (elapsed >= -1600 && numbers.hidden) {
      message.textContent = "Dere valgte …";
      numbers.hidden = false;
      heart.style.display = "none";
      tone(440, 0.5);
    }
    if (elapsed >= 0) {
      if (counter.textContent === "?")
        message.textContent = "Quizmasteren skrev …";
      // Ease out, holding the last few ticks long enough to see the near miss.
      const progress = Math.min(1, elapsed / duration);
      const value = Math.floor(final - final * (1 - progress) ** 1.8);
      if (counter.textContent !== String(value)) {
        counter.textContent = value;
        tone(
          value === final ? 150 : 350 + value * 5,
          value === final ? 0.8 : 0.075,
        );
        if (!reduced && final - value < 4)
          counter.animate([{ scale: 1.12 }, { scale: 1 }], { duration: 140 });
      }
      return;
    }
    if (now >= next) {
      tone(82, 0.24);
      second = now + 145;
      next = now + 350 + left * 0.1;
      if (!reduced)
        heart.animate(
          [{ scale: 1 }, { scale: 1.35, offset: 0.2 }, { scale: 1 }],
          { duration: 350 },
        );
      const hz = [147, 175, 220, 262, 294, 349, 440, 523, 587, 698][
        note++ % 10
      ];
      tone(hz, 0.48);
    } else if (second && now >= second) {
      tone(68, 0.22);
      second = 0;
    }
  }, 24);
  return () => clearInterval(timer);
}

export function celebrate(tone) {
  const timers = [392, 523, 659, 784, 659, 784, 1047].map((hz, i) =>
    setTimeout(() => tone(hz, i === 6 ? 1.2 : 0.32), i * 155),
  );
  const confetti = document.createElement("div");
  confetti.className = "confetti";
  document.body.append(confetti);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < 125; i++) {
      const piece = document.createElement("i");
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = ["#ffdb38", "#b697ff", "#ff84a6", "#68dfd7"][
        i % 4
      ];
      confetti.append(piece);
      piece.animate(
        [
          { transform: "none" },
          {
            transform: `translate(${Math.random() * 36 - 18}vw,110vh) rotate(${Math.random() * 1200}deg)`,
          },
        ],
        { duration: 2300 + Math.random() * 1900, delay: Math.random() * 750 },
      );
    }
  }
  timers.push(setTimeout(() => confetti.remove(), 5000));
  return () => {
    timers.forEach(clearTimeout);
    confetti.remove();
  };
}
