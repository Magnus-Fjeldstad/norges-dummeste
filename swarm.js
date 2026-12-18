import bobby from "./resources/bobby.webp";
import hans from "./resources/hans.webp";
import markus from "./resources/markus.webp";

const colors = ["#ffdc36", "#5afaff", "#ff65cf"];
const words = ["PANG!", "KABOOM!", "POFF!", "ZAPP!", "SMELL!"];
const rand = (min, max) => min + Math.random() * (max - min);
const tau = Math.PI * 2;

// Bake sticker outlines once, so dozens of spinning copies can share a bitmap.
async function sticker(url, index) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const sheet = document.createElement("canvas");
  sheet.width = image.width + 32;
  sheet.height = image.height + 32;
  const ctx = sheet.getContext("2d");
  for (let i = 0; i < 16; i++) {
    ctx.drawImage(
      image,
      16 + 10 * Math.cos((i * tau) / 16),
      16 + 10 * Math.sin((i * tau) / 16),
    );
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = colors[index];
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(image, 16, 16);
  return sheet;
}

function center(node) {
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function startSwarm(arena, heat, zap) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "swarm";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const eyes = [...arena.querySelectorAll(".eye")];
  const sprites = [],
    crowd = [],
    hits = [];
  let width,
    height,
    frame,
    last = 0,
    nextShot = 0,
    serial = 0,
    volley = 0,
    shake = 0;
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  Promise.allSettled([bobby, hans, markus].map(sticker)).then((results) => {
    for (const r of results)
      if (r.status === "fulfilled") sprites.push(r.value);
    if (sprites.length && canvas.isConnected) arena.classList.add("armed");
  });

  function spawn(now, side, level) {
    const id = serial++;
    const boss = id % 17 === 7;
    const sprite = sprites[id % sprites.length];
    const size =
      Math.min(width * 0.17, height * 0.155, 156) *
      rand(0.72, 1.22) *
      (boss ? 1.65 : 1);
    const ratio = sprite.width / sprite.height;
    crowd.push({
      sprite,
      side,
      boss,
      born: now,
      life: rand(2800, 4900) / (1 + level * 0.65),
      w: size * Math.sqrt(ratio),
      h: size / Math.sqrt(ratio),
      lane: rand(-1, 1),
      wave: rand(0, tau),
      spin: rand(-0.5, 0.5),
      color: colors[id % 3],
      x: 0,
      y: 0,
      angle: 0,
    });
  }

  function fly(f, now, origin, level) {
    const t = Math.min(1, (now - f.born) / f.life);
    const phase = f.wave + now * 0.0025;
    const dist = width * (0.56 - t * 0.39) + Math.sin(phase) * width * 0.06;
    f.x = origin.x + dist * f.side;
    f.y =
      origin.y +
      f.lane * Math.min(height * 0.29, width * 0.38) +
      Math.sin(phase * 1.6) * height * 0.095;
    f.angle =
      f.spin +
      Math.sin(phase * 1.7) * 0.31 +
      (f.boss ? 0 : Math.PI * 2 * Math.min(1, t * 3) * f.side);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    if (level > 0.45) {
      ctx.fillStyle = f.color;
      for (let i = -1; i <= 1; i++) {
        ctx.globalAlpha = 0.36;
        ctx.fillRect(
          0,
          i * f.h * 0.16,
          f.side * f.w * (1.3 + Math.sin(phase + i) * 0.38),
          3,
        );
      }
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(f.sprite, -f.w / 2, -f.h / 2, f.w, f.h);
    if (f.boss) {
      ctx.font = `${f.h * 0.32}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("👑", 0, -f.h * 0.39);
    }
    ctx.restore();
  }

  function impact(f, now, chain) {
    const shards = Array.from({ length: 25 }, (_, i) => {
      const angle =
        Math.atan2(Math.floor(i / 5) - 2, (i % 5) - 2) + rand(-0.6, 0.6);
      const speed = rand(95, 390) * (f.boss ? 1.35 : 1);
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        spin: rand(-12, 12),
      };
    });
    hits.push({
      ...f,
      born: now,
      shards,
      chain,
      word: f.boss ? "BOSS DOWN!" : words[volley % words.length],
    });
    shake = Math.max(shake, f.boss ? 9 : 4);
  }

  function effects(hit, now, origins) {
    const t = (now - hit.born) / 1000;
    const { x, y, sprite, w, h, color } = hit;
    ctx.save();
    if (t < 0.19) {
      const from = hit.chain || origins[hit.side < 0 ? 0 : 1];
      ctx.globalAlpha = 1 - (t / 0.19) ** 3;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(x, y);
      for (const [size, ink] of [
        [25, "#ff00563a"],
        [13, "#ff204e"],
        [7, "#ffbc28"],
        [4, "#fff"],
      ]) {
        ctx.lineWidth = size * (1 - t * 2);
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    }
    ctx.translate(x, y);
    if (t < 0.48) {
      ctx.globalAlpha = 1 - t / 0.48;
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.25 + 230 * t, 0, tau);
      ctx.stroke();
      for (let i = 0; i < 18; i++) {
        ctx.rotate(tau / 18);
        ctx.fillStyle = i % 2 ? color : "#fff";
        ctx.fillRect((25 + 260 * t) * (1 + (i % 3) * 0.25), 0, 32, 3);
      }
    }
    ctx.globalAlpha = Math.min(1, (0.88 - t) * 2);
    hit.shards.forEach(({ vx, vy, spin }, i) => {
      const col = i % 5,
        row = Math.floor(i / 5);
      const sw = sprite.width / 5,
        sh = sprite.height / 5;
      ctx.save();
      ctx.translate(
        ((col - 2) * w) / 5 + vx * t,
        ((row - 2) * h) / 5 + vy * t + 440 * t * t,
      );
      ctx.rotate(spin * t);
      ctx.drawImage(
        sprite,
        col * sw,
        row * sh,
        sw,
        sh,
        -w / 10,
        -h / 10,
        w / 5,
        h / 5,
      );
      ctx.restore();
    });
    if (!hit.chain && t < 0.62) {
      const size = Math.min(width * 0.06, 43) * (hit.boss ? 1.2 : 1);
      ctx.translate(0, -45 * t);
      ctx.rotate(-0.19);
      ctx.scale(1 + Math.sin(t * 10) * 0.18, 1 + Math.sin(t * 10) * 0.18);
      ctx.font = `${size}px Anton, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#230a35";
      ctx.fillStyle = color;
      ctx.strokeText(hit.word, 0, 0);
      ctx.fillText(hit.word, 0, 0);
    }
    ctx.restore();
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (!sprites.length || now - last < 15) return;
    last = now;
    const level = heat();
    const origin = center(arena);
    const origins = eyes.map(center);
    const small = width < 700;
    const limit = Math.round((small ? 5 : 9) + level ** 2 * (small ? 8 : 25));
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(rand(-shake, shake), rand(-shake, shake));
    shake *= 0.8;
    if (level > 0.35) {
      ctx.save();
      ctx.translate(origin.x, origin.y);
      ctx.rotate(now * 0.00015);
      for (let i = 0; i < 58; i++) {
        ctx.rotate(tau / 58);
        const distance =
          100 +
          ((now * (0.2 + level * 0.42) + i * 239) % Math.max(width, height));
        ctx.fillStyle = i % 2 ? "#ff617a55" : "#ffcc4455";
        ctx.fillRect(distance, 0, level * 125 + 20, 2 + (i % 3));
      }
      ctx.restore();
    }
    if (crowd.length < limit) spawn(now, serial % 2 ? 1 : -1, level);
    for (const f of crowd) fly(f, now, origin, level);
    if (now >= nextShot) {
      let fired = false;
      for (const side of [-1, 1]) {
        let chain = null;
        const count = level > 0.76 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const index = crowd.findIndex(
            (f) =>
              f.side === side &&
              f.x > 0 &&
              f.x < width &&
              now - f.born > f.life * 0.54,
          );
          if (index < 0) break;
          const f = crowd.splice(index, 1)[0];
          impact(f, now, chain);
          chain = f;
          fired = true;
        }
      }
      if (fired) {
        volley++;
        zap(volley % 5 === 0);
        nextShot = now + 1050 - 810 * level;
      }
    }
    // Keep the eye line clear even during overlapping chain reactions.
    if (small) {
      const gap = ctx.createRadialGradient(
        origin.x,
        origin.y - 32,
        width * 0.12,
        origin.x,
        origin.y - 32,
        width * 0.34,
      );
      gap.addColorStop(0, "black");
      gap.addColorStop(1, "transparent");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = gap;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    }
    for (let i = hits.length - 1; i >= 0; i--) {
      if (now - hits[i].born > 875) hits.splice(i, 1);
      else effects(hits[i], now, origins);
    }
    ctx.restore();
  }
  frame = requestAnimationFrame(draw);
  return {
    stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.remove();
      arena.classList.remove("armed");
    },
  };
}
