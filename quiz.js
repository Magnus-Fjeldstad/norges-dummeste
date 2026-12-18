export const names = [
  "Sondre",
  "Mathias",
  "Steffen",
  "Simon",
  "Markus",
  "Henrik Løtveit",
  "Bobby",
  "Endre",
  "Sebastian",
  "Henrik Tennebekk",
  "Patrick",
  "Hans Markus",
  "Benjamin",
];

export const questions = [
  ["Hva heter hovedstaden i Finland?", "Helsinki"],
  ["Hvor mange dager er det i et skuddår?", "366"],
  ["Hva heter hovedstaden i Burkina Faso?", "Ouagadougou"],
  ["Hvilken farge har den øverste stripen i Tysklands flagg?", "Svart"],
  ["Hvor mange hjerter har en blekksprut?", "3"],
  ["Hva er det kjemiske symbolet for grunnstoffet antimon?", "Sb"],
  ["Hvilken italiensk by regnes som pizzaens fødested?", "Napoli"],
  ["Hva er 15 prosent av 200?", "30"],
  ["Hva er kvadratroten av 17 689?", "133"],
  ["Hvem var konge i Norge rett før Harald V?", "Olav V"],
  ["Hvilken dato feirer svenskene nasjonaldagen?", "6. juni"],
  ["Hvem var Norges statsminister den 14. september 1922?", "Otto Blehr"],
  ["Hvilken planet ligger mellom Saturn og Neptun?", "Uranus"],
  ["Hvilket pattedyr er det eneste som kan fly aktivt?", "Flaggermus"],
  ["Hva heter den største månen til planeten Neptun?", "Triton"],
  ["Hvor mange sekunder er det i to og et halvt minutt?", "150"],
  ["Hva er det offisielle språket i Brasil?", "Portugisisk"],
  ["Hva heter valutaen i Kirgisistan?", "Kirgisisk som"],
  ["Hva heter de tre nevøene til Donald Duck på norsk?", "Ole, Dole og Doffen"],
  ["Hva betyr den gule trøya i Tour de France?", "Rytteren leder sammenlagt"],
  [
    "Hvilket år ble det bysantinske riket endelig oppløst ved Konstantinopels fall?",
    "1453",
  ],
  ["Hvilket grunnstoff har det kjemiske symbolet Fe?", "Jern"],
  [
    "Hvilken klubb spilte Haaland for rett før Manchester City?",
    "Borussia Dortmund",
  ],
  [
    "Hvem vant bronse i herrenes tresteg under sommer-OL i 1996?",
    "Yoelbi Quesada fra Cuba",
  ],
  ["Hvor mange måneder i året har nøyaktig 30 dager?", "4"],
  ["Hva heter Norges lengste elv?", "Glomma (Glåma)"],
  ["Hva heter det lengste beinet i menneskekroppen på latin?", "Femur"],
  ["Hva koster en vare til 600 kr etter 25 prosent rabatt?", "450 kr"],
  ["Hvilket år falt Berlinmuren?", "1989"],
  [
    "Hva er de 15 første desimalene i pi, i riktig rekkefølge?",
    "141592653589793",
  ],
];

export function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function draw(players) {
  const fixed = [4, 5, 6, 11];
  const special = players.filter((p) => fixed.includes(p.id));
  const pool = shuffle(players.filter((p) => !fixed.includes(p.id)));
  const size = Math.max(special.length, Math.floor(players.length / 3));
  special.push(...pool.splice(0, size - special.length));
  const [target, a, b] = shuffle([0, 1, 2]);
  const teams = [];
  teams[target] = shuffle(special);
  teams[a] = pool.splice(0, Math.ceil(pool.length / 2));
  teams[b] = pool;
  return schedule({ teams, order: [a, b, target], index: 0 });
}

export function schedule(game) {
  const { order, index } = game;
  const target = order[2];
  const questionOrder = questions.map((_, i) => i);
  // Keep previously shown rounds intact when loading an older save.
  const start =
    Math.ceil(
      (index + Number(["ready", "question", "answer"].includes(game.stage))) /
        3,
    ) * 3;
  let positions = [];
  for (let i = start; i < questions.length; i += 3) {
    if (!positions.length) {
      const base = shuffle([0, 1, 2]);
      positions = shuffle(
        base.map((_, j) => base.slice(j).concat(base.slice(0, j))),
      );
      if (i && positions.at(-1)[2] === order[i - 1]) positions.reverse();
    }
    const easy = shuffle([i, i + 1]);
    positions.pop().forEach((team, j) => {
      order[i + j] = team;
      questionOrder[i + j] = team === target ? i + 2 : easy.pop();
    });
  }
  return { ...game, questionOrder };
}
