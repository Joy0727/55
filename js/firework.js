/**
 * 结尾烟花秀 - 抽完 52 张后全屏播放，最后打出「新年快乐」四字
 */
const FIXED_COUNT = 160;
  const FIXED_TRAIL_LEN = 6;
  const PARTICLE_BASE_SIZE = 0.9;
  const START_INTERVAL = 650;
  const MIN_INTERVAL = 380;
  const ACCEL_PER_SHOT = 18;
  const GRAVITY = 0.14;
  const AIR = 0.99;
  const TOTAL_DURATION_MS = 15000;

  const PALETTES = [
    ['#e85578', '#ff8fab', '#ffb3c6', '#ffc2d4', '#ffacc7'],
    ['#c77dff', '#e0aaff', '#b388eb', '#9d4edd', '#d0b0ff'],
    ['#ff9e5c', '#ffb088', '#ffcc99', '#ff8c69', '#ffab76'],
    ['#70d6ff', '#a8e6cf', '#88d8b0', '#5cd1e8', '#b4f1e8'],
    ['#ffd93d', '#ffec8b', '#ffdf6b', '#ffe082', '#fff59d'],
  ];

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const RGB_PALETTES = PALETTES.map((row) => row.map(hexToRgb));
  const choice = (arr) => arr[(Math.random() * arr.length) | 0];
  const rand = (a, b) => a + Math.random() * (b - a);

  let canvas, ctx, W, H, DPR;
  let fireworks = [];
  let interval = START_INTERVAL;
  let rafId = null;
  let containerEl = null;
  let spawnTimeoutId = null;
  let showStartTime = 0;

  let happyState = 'hidden';
  let happyAlpha = 0;
  let happyShowStart = 0;

  class Particle {
    constructor(x, y, vx, vy, color, life, noGrav = false) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.c = color;
      this.life = life;
      this.max = life;
      this.noGrav = noGrav;
      this.trail = [];
    }
    step() {
      if (!this.noGrav) this.vy += GRAVITY * DPR;
      this.vx *= AIR;
      this.vy *= AIR;
      this.x += this.vx;
      this.y += this.vy;
      this.trail.push([this.x, this.y]);
      if (this.trail.length > FIXED_TRAIL_LEN) this.trail.shift();
      this.life--;
      return this.life > 0;
    }
    draw(g) {
      for (let i = 1; i < this.trail.length; i++) {
        const [x1, y1] = this.trail[i - 1];
        const [x2, y2] = this.trail[i];
        const t = i / this.trail.length;
        g.strokeStyle = `rgba(${this.c.r},${this.c.g},${this.c.b},${0.12 + 0.3 * t})`;
        g.lineWidth = Math.max(1, 2 * DPR * (0.4 + 0.6 * t));
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
      const t = this.life / this.max;
      const r = (2.4 + 4.0 * (t > 0.6 ? 1 : t > 0.3 ? 0.7 : 0.45)) * DPR * PARTICLE_BASE_SIZE;
      const grad = g.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 2.2);
      grad.addColorStop(0, `rgba(${this.c.r},${this.c.g},${this.c.b},${0.85 * t + 0.15})`);
      grad.addColorStop(0.6, `rgba(${this.c.r},${this.c.g},${this.c.b},${0.25 * t})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = grad;
      g.beginPath();
      g.arc(this.x, this.y, r * 2.2, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    }
  }

  class Firework {
    constructor(x, y, vx, vy, color, shape, explodeNow = false) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.c = color;
      this.shape = shape;
      this.exploded = false;
      this.parts = [];
      if (explodeNow) this.explode();
    }
    step() {
      if (!this.exploded) {
        this.vy += GRAVITY * 0.5 * DPR;
        this.x += this.vx;
        this.y += this.vy;
        if (this.vy >= 0) this.explode();
        return true;
      }
      this.parts = this.parts.filter((p) => p.step());
      return this.parts.length > 0;
    }
    draw(g) {
      if (!this.exploded) {
        const grad = g.createRadialGradient(this.x, this.y, 0, this.x, this.y, 10 * DPR);
        grad.addColorStop(0, `rgba(${this.c.r},${this.c.g},${this.c.b},0.9)`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = grad;
        g.beginPath();
        g.arc(this.x, this.y, 10 * DPR, 0, Math.PI * 2);
        g.fill();
        g.globalCompositeOperation = 'source-over';
      } else {
        this.parts.forEach((p) => p.draw(g));
      }
    }
    explode() {
      this.exploded = true;
      const pal = choice(RGB_PALETTES);
      const life = Math.round(rand(50, 74));
      const s = typeof this.shape === 'function' ? this.shape(FIXED_COUNT) : this.shape;
      for (const [dx, dy] of s) {
        const sp = rand(3.2 * DPR, 6.0 * DPR);
        const vx = dx * sp * rand(0.9, 1.1);
        const vy = dy * sp * rand(0.9, 1.1);
        const color = choice(pal);
        this.parts.push(new Particle(this.x, this.y, vx, vy, color, life));
      }
    }
  }

  const shapeCircle = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      out.push([Math.cos(a), Math.sin(a)]);
    }
    return out;
  };
  const shapeHeart = (n) => {
    const pts = [];
    let maxr = 1;
    for (let i = 0; i < n; i++) {
      const t = (2 * Math.PI * i) / n;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x, -y]);
      maxr = Math.max(maxr, Math.hypot(x, y));
    }
    return pts.map(([x, y]) => [x / maxr, y / maxr]);
  };
  const shapeRing = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      out.push([Math.cos(a) * 0.85, Math.sin(a) * 0.85]);
    }
    return out;
  };
  const shapeBurst = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n + Math.random() * 0.3;
      const r = 0.7 + Math.random() * 0.3;
      out.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return out;
  };
  const shapeRandom = () => choice([shapeCircle, shapeHeart, shapeRing, shapeBurst]);

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1020');
    g.addColorStop(1, '#03060d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, W, H);
  }

  function drawHappyText() {
    if (happyState === 'hidden') return;
    ctx.save();
    ctx.font = `bold ${130 * DPR}px "Microsoft YaHei", "SimHei", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gradient = ctx.createLinearGradient(
      W / 2 - 250 * DPR,
      H / 2,
      W / 2 + 250 * DPR,
      H / 2
    );
    gradient.addColorStop(0, '#4aa8ff');
    gradient.addColorStop(1, '#aaddff');
    ctx.fillStyle = gradient;
    ctx.shadowColor = 'rgba(100,180,255,0.9)';
    ctx.shadowBlur = 45 * DPR;
    ctx.globalAlpha = happyAlpha;
    ctx.fillText('新年快乐', W / 2, H / 2);
    ctx.restore();
  }

  function updateHappy() {
    if (happyState === 'fadeIn') {
      happyAlpha += 0.03;
      if (happyAlpha >= 1) {
        happyAlpha = 1;
        happyState = 'show';
        happyShowStart = performance.now();
      }
    } else if (happyState === 'show') {
      if (performance.now() - happyShowStart > 8000) {
        happyState = 'fadeOut';
      }
    } else if (happyState === 'fadeOut') {
      happyAlpha -= 0.02;
      if (happyAlpha <= 0) {
        happyAlpha = 0;
        happyState = 'hidden';
      }
    }
  }

  function spawnRandom() {
    const x = rand(W * 0.2, W * 0.8);
    const y = H - 2 * DPR;
    const vx = rand(-1.2 * DPR, 1.2 * DPR);
    const vy = rand(-7.2 * DPR, -8.8 * DPR);
    const color = choice(choice(RGB_PALETTES));
    const shape = shapeRandom();
    fireworks.push(new Firework(x, y, vx, vy, color, shape));
  }

  /** 汉字烟花：支持单字或整句，用轮廓作为爆炸形状，同时出现 */
  function textFirework(str) {
    const cw = str.length > 1 ? 520 : 220;
    const ch = str.length > 1 ? 140 : 220;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const g = off.getContext('2d');
    g.fillStyle = '#fff';
    const fontSize = str.length > 1 ? 72 : 160;
    g.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", "SimHei", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(str, cw / 2, ch / 2);
    const img = g.getImageData(0, 0, cw, ch).data;
    const pts = [];
    const step = str.length > 1 ? 2 : 3;
    for (let y = 0; y < ch; y += step) {
      for (let x = 0; x < cw; x += step) {
        if (img[(y * cw + x) * 4 + 3] > 200) pts.push([(x / cw) * 2 - 1, (y / ch) * 2 - 1]);
      }
    }
    if (pts.length < 10) return;
    const dirs = [];
    const n = Math.min(FIXED_COUNT, pts.length * 2);
    for (let i = 0; i < n; i++) {
      const p = pts[(Math.random() * pts.length) | 0];
      dirs.push([p[0], p[1]]);
    }
    const color = choice(choice(RGB_PALETTES));
    fireworks.push(new Firework(W / 2, H * 0.5, 0, 0, color, dirs, true));
  }

  function autoLoop() {
    const elapsed = Date.now() - showStartTime;
    if (elapsed >= TOTAL_DURATION_MS - 2500) return;
    spawnRandom();
    interval = Math.max(MIN_INTERVAL, interval - ACCEL_PER_SHOT);
    spawnTimeoutId = setTimeout(autoLoop, interval + Math.random() * 80);
  }

  /** 新年快乐出现时：在画面四周同时绽放多朵烟花，不挡中间文字 */
  function spawnHappyBurst() {
    const positions = [
      [W * 0.15, H * 0.35], [W * 0.85, H * 0.35], [W * 0.15, H * 0.65], [W * 0.85, H * 0.65],
      [W * 0.08, H * 0.5], [W * 0.92, H * 0.5], [W * 0.5, H * 0.22], [W * 0.5, H * 0.78],
      [W * 0.28, H * 0.28], [W * 0.72, H * 0.28], [W * 0.28, H * 0.72], [W * 0.72, H * 0.72],
    ];
    for (const [x, y] of positions) {
      const color = choice(choice(RGB_PALETTES));
      const shape = shapeRandom();
      fireworks.push(new Firework(x, y, 0, 0, color, shape, true));
    }
  }

  function tick() {
    drawBackground();
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      if (!f.step()) fireworks.splice(i, 1);
      else f.draw(ctx);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 15; i++) {
      const x = (Math.random() * W) | 0;
      const y = (Math.random() * H) | 0;
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
    updateHappy();
    drawHappyText();
    rafId = requestAnimationFrame(tick);
  }

  function resize() {
    W = canvas.width = Math.floor(innerWidth * DPR);
    H = canvas.height = Math.floor(innerHeight * DPR);
  }

  /** 对外：启动结尾烟花秀，约 15 秒，最后同时打出「新年快乐」 */
  export function startFireworkShow() {
    containerEl = document.getElementById('firework-overlay');
    if (!containerEl) return;
    canvas = document.getElementById('firework-canvas');
    if (!canvas) return;

    ctx = canvas.getContext('2d');
    DPR = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    resize();
    window.addEventListener('resize', resize);

    containerEl.style.display = 'block';
    containerEl.style.opacity = '1';
    fireworks = [];
    interval = START_INTERVAL;
    showStartTime = Date.now();
    happyState = 'hidden';
    happyAlpha = 0;

    setTimeout(autoLoop, 400);
    setTimeout(() => {
      happyState = 'fadeIn';
      spawnHappyBurst();
    }, TOTAL_DURATION_MS - 800);

    tick();
  }

/** 对外：停止并隐藏（可选） */
export function stopFireworkShow() {
  if (spawnTimeoutId) clearTimeout(spawnTimeoutId);
  if (rafId) cancelAnimationFrame(rafId);
  if (containerEl) containerEl.style.display = 'none';
}
