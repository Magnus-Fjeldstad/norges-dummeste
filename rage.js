import photo from "./resource1.jpeg";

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
    const angle = ((i + Math.random() * .6) * 2 * Math.PI) / count;
    const r = Math.random() < .22 ? 55 + Math.random() * 24 : 18 + Math.random() * 26;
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

const cartoon = `<div class="cartoon">
  <svg viewBox="0 0 200 250" aria-hidden="true">
    <g stroke="#280e38" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#ff91b7" d="M100 181C55 147 14 171 18 208C21 245 73 253 100 227C127 253 179 245 182 208C186 171 145 147 100 181Z"/>
      <path fill="#ffafc6" d="M58 191V61H142V191Q100 215 58 191Z"/>
      <path fill="#f56098" d="M100 6C65 6 44 37 46 65Q47 83 100 71Q153 83 154 65C156 37 135 6 100 6Z"/>
      <path stroke="#ffdae6" d="M67 45Q70 31 83 26" fill="none"/>
      <path d="M100 8V20M73 106L85 114L73 122M127 106L115 114L127 122" fill="none"/>
      <ellipse cx="100" cy="147" rx="10" ry="15" fill="#601443"/>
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
  const windup = reduced ? 0 : 900;
  layer.style.setProperty("--windup", `${windup}ms`);
  const origin = layer.querySelector(".cartoon").getBoundingClientRect().height;
  const rise = innerHeight * .46 - origin * .97;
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
          transform: `translate(-50%,-50%) translate(0,${rise}px) scale(0)`,
        },
        {
          transform: `translate(-50%,-50%) translate(${x*.08}vw,${rise}px) translateY(-12vh) scale(.12,.55)`,
          offset: .05,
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
        duration: 4050 + Math.random() * 650,
        delay: windup + Math.random() * 590,
        fill: "both",
      },
    );
  }
  layer.insertAdjacentHTML("beforeend", `<strong>SPLÆSJ!</strong>`);
  setTimeout(() => {
    layer.remove();
    reveal();
  }, 5200 + windup);
  return windup/1000;
}
