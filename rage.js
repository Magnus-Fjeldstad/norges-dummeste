import photo from "./resources/resource1.jpeg";
import markus from "./resources/markus.webp";

// Square crop of the supplied photo, starting at x=176.
export const portrait = `<div class="portrait" aria-hidden="true">
  <div class="crop"><img src="${photo}" alt=""><canvas width="415" height="415"></canvas></div>
  <div class="eye left"><i></i></div><div class="eye right"><i></i></div>
</div>`;

export function animateFace(arena) {
  const canvas = arena.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const image = arena.querySelector("img");
  const size = canvas.width;
  const shifts = new Float32Array(size * size);
  let original,
    last = -1;
  const frame = ctx.createImageData(size, size);
  image
    .decode()
    .then(() => {
      ctx.drawImage(image, -176, 0);
      original = ctx.getImageData(0, 0, size, size).data;
      // Lower the inner brows and the corners of the mouth, leaving pupils fixed.
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const d = Math.abs(x - 209);
          const brow =
            (23 * Math.exp(-(((d - 30) / 32) ** 2)) -
              17 * Math.exp(-(((d - 89) / 34) ** 2))) *
            Math.exp(-(((y - 94) / 27) ** 2));
          const frown =
            (24 * Math.exp(-(((d - 65) / 32) ** 2)) -
              6 * Math.exp(-((d / 40) ** 2))) *
            Math.exp(-(((y - 292) / 43) ** 2));
          shifts[y * size + x] = brow + frown;
        }
    })
    .catch(() => {}); // The original portrait remains visible while decoding.
  return (heat) => {
    arena.style.setProperty("--heat", heat);
    const level = Math.round(heat * 48);
    if (!original || level === last) return;
    last = level;
    for (let i = 0; i < shifts.length; i++) {
      const y = Math.floor(i / size) - (shifts[i] * level) / 48;
      const row = Math.floor(y),
        mix = y - row;
      const src = (row * size + (i % size)) * 4;
      for (let c = 0; c < 3; c++)
        frame.data[i * 4 + c] =
          original[src + c] * (1 - mix) +
          (original[src + size * 4 + c] ?? original[src + c]) * mix;
      frame.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
  };
}

// Round the corners of an uneven outline so each splash has its own lobes.
function splatter() {
  const count = 16 + Math.floor(Math.random() * 15);
  const points = Array.from({ length: count }, (_, i) => {
    const angle = ((i + Math.random() * 0.6) * 2 * Math.PI) / count;
    const r =
      Math.random() < 0.22 ? 55 + Math.random() * 24 : 18 + Math.random() * 26;
    return [50 + Math.cos(angle) * r, 50 + Math.sin(angle) * r];
  });
  const mid = ([x, y], [u, v]) => `${(x + u) / 2} ${(y + v) / 2}`;
  const curves = points
    .map(
      (point, i) =>
        `Q${point.join(" ")} ${mid(point, points[(i + 1) % points.length])}`,
    )
    .join("");
  return `<svg viewBox="0 0 100 100"><path fill="ivory" d="M${mid(points.at(-1), points[0])}${curves}Z"/></svg>`;
}

// Shared by the animation and the sound cues. Leave a short silence before impact.
export const rhythm = [
  { start: 1000, beats: 5, period: 480 },
  { start: 3400, beats: 7, period: 300 },
  { start: 5500, beats: 10, period: 180 },
];
const cartoon = `<div class="cartoon">
  <svg viewBox="0 0 660 250" aria-hidden="true">
    <g stroke="#280e38" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#ff91b7" d="M100 181C55 147 14 171 18 208C21 245 73 253 100 227C127 253 179 245 182 208C186 171 145 147 100 181Z"/>
      <path fill="#ffafc6" d="M58 191V61H142V191Q100 215 58 191Z"/>
      <path fill="#f56098" d="M100 6C65 6 44 37 46 65Q47 83 100 71Q153 83 154 65C156 37 135 6 100 6Z"/>
      <path stroke="#ffdae6" d="M67 45Q70 31 83 26" fill="none"/>
      <path d="M100 8V20M73 106L85 114L73 122M127 106L115 114L127 122" fill="none"/>
      <ellipse cx="100" cy="147" rx="10" ry="15" fill="#601443"/>
    </g>
    <g class="performer">
      <image href="${markus}" x="310" y="-125" width="340" height="409"/>
      <g transform="translate(310 -125) scale(.9444)">
        <g class="uwu" transform="rotate(-5 157 115)">
          <g fill="#291533" stroke="#170b22" stroke-width="4">
            <rect x="105" y="100" width="45" height="31" rx="12"/>
            <rect x="159" y="100" width="47" height="31" rx="12"/>
            <path d="M149 108Q155 104 161 108" fill="none"/>
          </g>
          <path class="smile-eyes" d="M115 110Q127 135 140 110M170 110Q182 135 195 110" fill="none" stroke="#fff2fa" stroke-width="6" stroke-linecap="round"/>
          <g class="stars" fill="#ffe454">
            <path d="M127 100L132 110L143 111L135 119L137 130L127 125L117 130L119 119L111 111L122 110Z"/>
            <path d="M182 100L187 110L198 111L190 119L192 130L182 125L172 130L174 119L166 111L177 110Z"/>
          </g>
          <g class="blush" fill="#ff6896">
            <ellipse cx="127" cy="140" rx="14" ry="7"/>
            <ellipse cx="188" cy="140" rx="14" ry="7"/>
          </g>
          <path d="M135 156Q146 163 155 153Q164 163 177 156C174 190 139 190 135 156Z" fill="#521333" stroke="#280e38" stroke-width="4" stroke-linejoin="round"/>
          <g class="tongue">
            <path d="M144 170Q155 163 168 170L170 183C171 202 144 201 144 184Z" fill="#ff6289" stroke="#511336" stroke-width="3"/>
            <path d="M156 169L157 180" stroke="#c93664" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
      </g>
      <g class="glove" stroke="#280e38" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#70465e" d="M161 107Q193 87 235 103L360 73C427 61 444 155 389 178L241 210Q184 207 157 177Z"/>
      <path fill="#492744" stroke="none" d="M174 156Q214 201 284 177L386 154Q410 149 418 128Q415 165 387 175L241 207Q191 201 174 156"/>
      <path fill="#d7afce" stroke="none" d="M242 118Q246 148 272 150Q246 154 242 182Q239 155 215 150Q238 146 242 118"/>
      <path fill="#fff9ee" d="M176 112Q151 83 117 87L64 92Q42 97 55 115Q38 126 52 138Q40 154 58 162Q49 179 75 183L122 187Q158 191 179 165Z"/>
      <path fill="#ded5ec" stroke="none" d="M64 171Q135 184 163 136L168 169Q153 190 78 180Z"/>
      <path fill="none" stroke-width="5" d="M55 115L109 114M52 138L106 137M58 162L99 160"/>
      <path fill="#fff9ee" d="M148 97Q126 86 101 89L84 97Q67 114 90 120L118 115Q100 143 128 154"/>
      <rect x="156" y="99" width="33" height="85" rx="13" fill="#a37596" transform="rotate(7 172 142)"/>
      <path stroke="#754766" stroke-width="4" d="M174 111L166 171"/>
      </g>
    </g>
  </svg>
</div>`;

export function splash(reveal) {
  const layer = document.createElement("div");
  layer.className = "yoghurt";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  layer.innerHTML = cartoon;
  const windup = reduced ? 0 : 7600;
  if (!reduced) {
    for (const { start, beats, period } of rhythm) {
      layer.querySelector(".glove").animate(
        [{ transform: "rotate(-5deg)" }, { transform: "rotate(6deg)" }],
        { delay: start, duration: period / 2, iterations: beats * 2,
          direction: "alternate", easing: "ease-in-out" },
      );
    }
  }
  layer.style.setProperty("--windup", `${windup}ms`);
  const scene = layer.querySelector(".cartoon");
  if (reduced) scene.querySelector("svg").setAttribute("viewBox", "0 0 200 250");
  const rise = innerHeight * 0.46 - scene.offsetHeight * 0.97;
  const startX = -scene.offsetWidth * (230 / 660);
  for (let i = 0; i < 160; i++) {
    const drop = document.createElement("i");
    layer.append(drop);
    const big = i < 16;
    const x = big
      ? ((i % 4) - 1.5) * 26 + Math.random() * 14 - 7
      : Math.random() * 104 - 52;
    const y = big
      ? (Math.floor(i / 4) - 1.5) * 25 + Math.random() * 14 - 7
      : Math.random() * 102 - 51;
    drop.style.width = `${big ? 19 + Math.random() * 19 : 0.35 + Math.random() ** 2 * 4.8}vmin`;
    if (big) drop.innerHTML = splatter();
    const at = (offset, stretch) =>
      `translate(-50%,-50%) translate(${x}vw,${y + offset}vh) scaleY(${stretch})`;
    if (reduced) {
      drop.style.transform = at(0, 1);
      continue;
    }
    const drift = 1 + Math.random() * 8;
    drop.animate(
      [
        {
          transform: `translate(-50%,-50%) translate(${startX}px,${rise}px) scale(0)`,
        },
        {
          transform: `translate(-50%,-50%) translate(${startX}px,${rise}px) translate(${x * 0.08}vw,-12vh) scale(.12,.55)`,
          offset: 0.05,
          easing: "ease-out",
        },
        { transform: at(0, 1), offset: 0.21 },
        {
          transform: at(drift, 1 + drift * 0.05),
          offset: 0.8,
          easing: "ease-in",
        },
        { transform: at(120, 1.8) },
      ],
      {
        duration: 1900 + Math.random() * 250,
        delay: windup + Math.random() * 220,
        fill: "both",
      },
    );
  }
  layer.insertAdjacentHTML("beforeend", `<strong>SPLÆSJ!</strong>`);
  setTimeout(() => {
    layer.remove();
    reveal();
  }, reduced ? 5200 : 10000);
  return windup / 1000;
}
