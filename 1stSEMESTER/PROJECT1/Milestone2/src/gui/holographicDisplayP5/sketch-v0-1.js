const W = 1200, H = 800;
const CYAN = "#82faff", PINK = "#ff91d9", WHITE = "#edfaff";

const DEMO = true;
const SOURCE = "Inserir referência exata às tabelas da OCDE";
const YEARS = [2015, 2018, 2022];
const DOMAINS = ["Matemática", "Leitura", "Ciências"];
const MODES = ["Média", "Distribuição", "Grupos", "Histórico", "Previsão"];
const LEVELS = ["< N1", "N1", "N2", "N3", "N4", "N5", "N6"];

const MIN = 350, MAX = 600;
const XL = 150, XR = 1050, AXIS_Y = 530;
const ORB_X = 600, ORB_Y = 345;
const THREADS = 72, STEPS = 56, DOTS = 100;

const LOOK = {
  tinyDot: 4.5,
  columnDot: 19,
  zoom: 1.42,
  zoomInMs: 260,
  zoomOutMs: 300,
  dotsOutMs: 300,
  dotsBackMs: 225,
  overlayMs: 150,
  historyOutMs: 1100,
  historyBackMs: 850,
  backgroundOrbOpacity: 0.34
};

// Dados fictícios: RAW[domínio][edição].
// [média PT, média OCDE, % por nível,
//  média do quarto menos favorecido, média do quarto mais favorecido]
const RAW = [
  [
    [495,490,[6,14,23,26,19,9,3],452,539],
    [491,487,[6,15,24,25,19,8,3],448,535],
    [470,475,[9,21,24,23,15,6,2],426,518]
  ],
  [
    [485,481,[7,17,25,24,17,8,2],443,530],
    [493,484,[6,16,24,25,19,8,2],448,534],
    [479,478,[8,19,25,24,16,6,2],435,523]
  ],
  [
    [490,488,[6,15,25,26,18,8,2],450,531],
    [484,486,[7,17,25,25,17,7,2],442,527],
    [487,485,[7,16,25,25,18,7,2],446,530]
  ]
];

const s = {
  mode: 0, domain: 0, year: YEARS.length - 1,
  mirror: false, guess: null, revealed: false,
  visited: new Set([0]),
  lastInput: 0, revealedAt: 0, time: 0,
  twist: 0, spread: 0, weave: 0,
  weaveHold: null, guessPointer: null
};

const motion = {
  zoom: 0,
  radius: null,
  release: 0,
  groupLine: 0,
  overlay: [1, 0, 0],
  dots: [],
  history: 0,
  historyItems: []
};

let buttons = [];
let silk = [];
let dotImage;
let dataKey = "";

function setup() {
  pixelDensity(1);
  const c = createCanvas(W, H);
  frameRate(60);
  textFont("monospace");

  document.body.style.margin = "0";
  document.body.style.background = "#000";
  Object.assign(c.elt.style, {
    display: "block",
    width: "min(100vw, 150vh)",
    height: "auto",
    margin: "auto",
    touchAction: "none"
  });

  c.elt.addEventListener("pointerdown", pointerDown);
  c.elt.addEventListener("pointermove", pointerMove);

  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    c.elt.addEventListener(name, e => {
      if (s.weaveHold?.id === e.pointerId) s.weaveHold = null;
      if (s.guessPointer === e.pointerId) s.guessPointer = null;
    });
  }

  silk = Array.from({ length: THREADS }, (_, i) => ({
    arm: (i % 4) * HALF_PI,
    lane: floor(i / 4) / (THREADS / 4 - 1) - 0.5,
    seed: floor(i / 4) * 0.73
  }));

  makeDot();
  syncDots();
  s.lastInput = millis();

  // startESP32(); // Descomenta também a função no fim.
}

function makeDot() {
  dotImage = createGraphics(32, 32);
  dotImage.pixelDensity(1);
  dotImage.clear();

  const ctx = dotImage.drawingContext;
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.22, "rgba(255,255,255,0.95)");
  glow.addColorStop(0.46, "rgba(255,255,255,0.23)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 32, 32);
}

function draw() {
  background(0);
  buttons = [];

  s.time = millis() / 1000;
  syncDots();
  updateMotion(min(deltaTime, 50));

  push();
  if (s.mirror) {
    translate(W, 0);
    scale(-1, 1);
  }

  drawHeader();

  if (s.mode === 4) drawPrediction();
  else drawOrbStage();

  drawControls();
  pop();
}

function row() {
  return RAW[s.domain][s.year];
}

function fmt(n) {
  return n.toLocaleString("pt-PT", { maximumFractionDigits: 2 });
}

function scoreX(n) {
  return map(n, MIN, MAX, XL, XR);
}

function meanRadius(n) {
  return map(n, MIN, MAX, 111, 178);
}

function ease(u) {
  u = constrain(u, 0, 1);
  return u * u * (3 - 2 * u);
}

function approach(value, target, dt, ms) {
  if (abs(value - target) < 0.0005) return target;
  return lerp(value, target, 1 - exp(-dt / ms));
}

function historyItems() {
  return YEARS.map((year, i) => ({
    year,
    index: i,
    score: RAW[s.domain][i][0],
    selected: i === s.year
  })).filter(item => Number.isFinite(item.score));
}

function updateMotion(dt) {
  s.twist = approach(s.twist, s.weaveHold?.twist ?? 0, dt, 115);
  s.spread = approach(s.spread, s.weaveHold?.spread ?? 0, dt, 115);
  s.weave = approach(s.weave, s.weaveHold ? 1 : 0, dt, 115);

  const n = row()[0];
  const targetRadius = meanRadius(Number.isFinite(n) ? n : 475);
  motion.radius = approach(motion.radius ?? targetRadius, targetRadius, dt, 180);

  const remaining = motion.dots.reduce((m, d) => max(m, d.travel), 0);
  const wantHistory = s.mode === 3 && motion.historyItems.length > 0;
  const centralReady = motion.zoom < 0.045 && remaining < 0.025;

  // Um único progresso serve para abrir e recolher o Histórico.
  // Se vier da Distribuição, espera que a esfera volte primeiro ao centro.
  if (!wantHistory) {
    motion.history = max(0, motion.history - dt / LOOK.historyBackMs);
  } else if (motion.history > 0 || centralReady) {
    motion.history = min(1, motion.history + dt / LOOK.historyOutMs);
  }

  // Ao sair do Histórico para Distribuição, o zoom espera pela reunião.
  const distribution = s.mode === 1 &&
    motion.history === 0 && motion.dots.length > 0;

  const zoomTarget = distribution ? 1 : 0.78 * remaining;
  motion.zoom = approach(
    motion.zoom, zoomTarget, dt,
    distribution ? LOOK.zoomInMs : LOOK.zoomOutMs
  );

  const releaseTarget = distribution ? ease((motion.zoom - 0.48) / 0.48) : 0;
  motion.release = approach(
    motion.release, releaseTarget, dt, distribution ? 180 : 130
  );

  for (const dot of motion.dots) {
    const target = distribution
      ? ease((motion.release - dot.delay) / (1 - dot.delay))
      : 0;

    dot.travel = approach(
      dot.travel, target, dt,
      distribution ? LOOK.dotsOutMs : LOOK.dotsBackMs
    );

    dot.x = approach(dot.x, dot.targetX, dt, 200);
    dot.y = approach(dot.y, dot.targetY, dt, 200);
  }

  for (let i = 0; i < motion.overlay.length; i++) {
    // Deixa o conteúdo da nova vista entrar perto do fim do regresso.
    const arrival = 1 - ease(motion.history / 0.25);
    const target = s.mode === i ? arrival : 0;
    motion.overlay[i] = approach(motion.overlay[i], target, dt, LOOK.overlayMs);
  }

  motion.groupLine = approach(
    motion.groupLine, s.mode === 2 ? motion.overlay[2] : 0, dt, 240
  );
}

function floatingPose(time = s.time) {
  return {
    time,
    twist: s.twist + 0.24 * sin(time * 0.63),
    spread: s.spread + 0.32 * sin(time * 0.49),
    weave: s.weave + 0.08 * (1 + sin(time * 0.54))
  };
}

function breathingRadius(radius, p) {
  return radius * (1 + 0.024 * sin(p.time * 2));
}

function silkPoint(thread, u, p, radius, rotation = 0) {
  const { arm, lane, seed } = thread;
  const t = p.time;

  const envelope = pow(max(0, sin(PI * u)), 0.78);
  const bend = sin(TWO_PI * u + seed * 0.28 + t * 1.2);
  const fibre = 0.91 + 0.13 * cos(seed + t * 0.62);
  const orbit = radius * envelope * fibre *
    (1 + (0.055 + p.spread * 0.064) * bend);

  const angle = arm + rotation + t * 0.15
    + u * (3.45 + p.twist * 0.9)
    + lane * (0.85 + p.spread * 0.38)
    + 0.29 * sin(TWO_PI * u - t * 0.77) * envelope;

  return [
    orbit * cos(angle),
    orbit * sin(angle) * (0.94 + 0.035 * sin(t * 0.7))
  ];
}

function drawOrb(
  x, y, radius, palette = "cyan", opacity = 1,
  p = floatingPose(), rotation = 0, reduced = false
) {
  if (opacity <= 0.001) return;

  const ctx = drawingContext;
  const size = breathingRadius(radius, p);
  const steps = reduced ? max(20, floor(STEPS * 0.65)) : STEPS;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  for (let i = 0; i < silk.length; i++) {
    const laneIndex = floor(i / 4);
    if (reduced && laneIndex % 2 !== 0) continue;

    const accent = laneIndex % 5 === 0;
    const hue0 = palette === "pink" ? 314 : 184;
    const hue = hue0 + (accent ? 50 : laneIndex * 1.1) + p.weave * 60;
    const light = accent ? 73 : 67;

    ctx.beginPath();
    for (let j = 0; j <= steps; j++) {
      const [px, py] = silkPoint(silk[i], j / steps, p, size, rotation);
      if (j === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    ctx.lineWidth = accent ? 4.2 : 2.8;
    ctx.strokeStyle = `hsla(${hue}, 95%, ${light}%, ${opacity * 0.035})`;
    ctx.stroke();

    ctx.lineWidth = accent ? 1.15 : 0.66;
    ctx.strokeStyle =
      `hsla(${hue}, 96%, ${light}%, ${opacity * (accent ? 0.35 : 0.20)})`;
    ctx.stroke();
  }

  ctx.restore();
}

function syncDots() {
  const key = `${s.domain}:${s.year}`;
  if (key === dataKey) return;
  dataKey = key;

  if (s.mode === 3) motion.historyItems = historyItems();

  const shares = row()[2];
  if (!Array.isArray(shares) || shares.length !== LEVELS.length ||
      shares.some(v => !Number.isFinite(v) || v < 0)) {
    motion.dots = [];
    return;
  }

  const total = shares.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    motion.dots = [];
    return;
  }

  const quotas = shares.map(v => DOTS * v / total);
  const counts = quotas.map(Math.floor);
  const order = quotas.map((q, i) => ({ i, rest: q - counts[i] }))
    .sort((a, b) => b.rest - a.rest);
  const missing = DOTS - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < missing; i++) counts[order[i].i]++;

  const previous = motion.dots;
  const next = [];

  counts.forEach((count, group) => {
    for (let j = 0; j < count; j++) {
      const i = next.length;
      const x = 150 + group * 135 + (j % 5 - 2) * 13;
      const y = 515 - floor(j / 5) * 16;
      const dot = previous[i] ?? {
        thread: silk[(i * 37) % THREADS],
        u: 0.15 + ((i * 29) % 97) / 97 * 0.70,
        delay: ((i * 13) % 19) * 0.017,
        arc: 18 + (i % 7) * 7,
        travel: 0,
        x,
        y
      };

      dot.targetX = x;
      dot.targetY = y;
      dot.ink = color(group < 2 ? PINK : CYAN);
      next.push(dot);
    }
  });

  motion.dots = next;
}

function centralOrb() {
  return {
    x: ORB_X,
    y: ORB_Y - 10 * motion.zoom,
    radius: motion.radius * lerp(1, LOOK.zoom, motion.zoom)
  };
}

function drawSharedOrb(core, opacity = 1) {
  if (opacity < 0.001) return;

  const p = floatingPose();
  const size = breathingRadius(core.radius, p);
  const amountOut = motion.dots.reduce((sum, d) => sum + d.travel, 0)
    / max(1, motion.dots.length);
  const orbOpacity = lerp(1, LOOK.backgroundOrbOpacity, ease(amountOut));

  drawOrb(core.x, core.y, core.radius, "cyan", opacity * orbOpacity, p);

  push();
  imageMode(CENTER);

  for (const dot of motion.dots) {
    const [fx, fy] = silkPoint(dot.thread, dot.u, p, size);
    const t = dot.travel;
    const x = lerp(core.x + fx, dot.x, t);
    const y = lerp(core.y + fy, dot.y, t) - sin(PI * t) * dot.arc;
    const d = lerp(LOOK.tinyDot + 2.5 * motion.zoom, LOOK.columnDot, t);

    dot.ink.setAlpha(opacity * lerp(210, 255, t));
    tint(dot.ink);
    image(dotImage, x, y, d, d);
  }

  pop();
}

function drawOrbStage() {
  const [mean, , , low, high] = row();
  const hasMean = Number.isFinite(mean);
  const hasGroups = [low, high].every(Number.isFinite);
  const hasDistribution = motion.dots.length > 0;
  const hasHistory = motion.historyItems.length > 0;
  const h = motion.history;

  const available = [
    hasMean, hasDistribution, hasGroups, hasHistory
  ][s.mode];

  if (!available && h === 0) {
    unavailable();
    return;
  }

  const core = centralOrb();
  drawSharedOrb(core, 1 - ease(h / 0.42));

  if (h > 0) drawHistoryOrbs(core, h);

  const referenceOpacity = 1 - ease(h / 0.48);
  withOpacity(referenceOpacity, meanReference);

  if (hasMean) {
    withOpacity(motion.overlay[0], drawMeanOverlay);
  }

  if (hasDistribution) {
    const showLabels = ease((motion.zoom - 0.38) / 0.50);
    withOpacity(motion.overlay[1] * showLabels, drawDistributionOverlay);
  }

  if (hasGroups) {
    withOpacity(motion.overlay[2], drawGroupsOverlay);
  }
}

function drawHistoryOrbs(core, progress) {
  const details = ease((progress - 0.55) / 0.37);

  for (const item of motion.historyItems) {
    const i = item.index;
    const delay = i * 0.065;
    const u = ease((progress - delay) / (1 - delay));
    if (u <= 0) continue;

    const endX = scoreX(item.score);
    const endY = 206 + 104 * i;
    const endRadius = item.selected ? 67 : 49;
    const arc = sin(PI * u) * (i - 1) * 44;
    const x = lerp(core.x, endX, u) + arc;
    const y = lerp(core.y, endY, u);
    const radius = lerp(core.radius * 0.68, endRadius, u);
    const opacity = ease(u / 0.40) * (item.selected ? 1 : 0.68);

    drawOrb(
      x, y, radius, item.selected ? "cyan" : "pink", opacity,
      floatingPose(s.time - i * 0.23 * u), i * 0.6 * u, !item.selected
    );

    withOpacity(details, () => {
      label(`${item.year} · ${fmt(item.score)}`, x + 81, y, 16,
        item.selected ? CYAN : PINK);
    });
  }

  withOpacity(details, () => {
    axis();
    const selected = motion.historyItems.find(item => item.selected);

    if (selected) mark(selected.score, String(selected.year), CYAN);
    else label("Edição selecionada sem dados.", W / 2, 475, 16, WHITE, CENTER);

    label("A posição horizontal mostra a pontuação; cada linha é uma edição.",
      W / 2, 607, 15, WHITE, CENTER);
  });
}

function withOpacity(alpha, drawLayer) {
  if (alpha < 0.004) return;
  const ctx = drawingContext;
  ctx.save();
  ctx.globalAlpha *= constrain(alpha, 0, 1);
  drawLayer();
  ctx.restore();
}

function label(msg, x, y, size = 16, ink = WHITE, align = LEFT) {
  push();
  noStroke();
  fill(ink);
  textSize(size);
  textAlign(align, CENTER);
  text(msg, x, y);
  pop();
}

function drawHeader() {
  label("PISA // O QUE A MÉDIA ESCONDE", 38, 38, 25, CYAN);
  label(`Portugal / ${DOMAINS[s.domain]} / ${YEARS[s.year]}`, 39, 72);
  label(`0${s.mode + 1} // ${MODES[s.mode].toUpperCase()}`, 39, 114, 18, PINK);

  if (DEMO) {
    label("DEMONSTRAÇÃO · DADOS FICTÍCIOS", W - 38, 38, 15, PINK, RIGHT);
  }
}

function meanReference() {
  const n = row()[0];
  if (!Number.isFinite(n)) return;

  const x = 1090;
  const y = map(n, MIN, MAX, 514, 238);

  push();
  stroke("#427082");
  line(x, 238, x, 514);
  stroke(CYAN);
  strokeWeight(2);
  line(x - 9, y, x + 9, y);
  pop();

  label("MÉDIA", x, 215, 13, CYAN, CENTER);
  label(fmt(n), x + 15, y, 15, CYAN);
}

function drawMeanOverlay() {
  label(`${fmt(row()[0])} pontos`, ORB_X, 160, 25, CYAN, CENTER);
  label("Arrasta sobre a esfera para torcer os fios.",
    W / 2, 570, 17, WHITE, CENTER);

  const hint = motion.dots.length
    ? "Os pontos já estão na esfera. Abre «Distribuição» para os separar."
    : "A distribuição por níveis não está disponível para esta seleção.";

  label(hint, W / 2, 603, 15, WHITE, CENTER);
}

function drawDistributionOverlay() {
  const shares = row()[2];

  LEVELS.forEach((name, i) => {
    const x = 150 + i * 135;
    label(name, x, 551, 15, WHITE, CENTER);
    label(`${fmt(shares[i])}%`, x, 577, 16, i < 2 ? PINK : CYAN, CENTER);
  });

  label("Cada ponto luminoso ≈ 1 ponto percentual; não é um aluno.",
    W / 2, 620, 15, WHITE, CENTER);
}

function axis(y = AXIS_Y) {
  push();
  stroke("#507888");
  line(XL, y, XR, y);

  for (let n = MIN; n <= MAX; n += 50) {
    const x = scoreX(n);
    line(x, y - 5, x, y + 5);
    label(n, x, y + 22, 14, WHITE, CENTER);
  }

  pop();
}

function mark(n, title, ink, offset = 0) {
  const x = scoreX(n);
  const y = AXIS_Y - 24 - offset;

  push();
  stroke(ink);
  line(x, AXIS_Y + 7, x, y + 12);
  pop();

  label(`${title} ${fmt(n)}`, x, y, 15, ink, CENTER);
}

function drawGroupsOverlay() {
  const [, , , low, high] = row();
  const a = scoreX(low);
  const b = scoreX(high);

  label(`${fmt(abs(high - low))} pontos de diferença`,
    ORB_X, 160, 22, WHITE, CENTER);

  axis();

  push();
  stroke(CYAN);
  strokeWeight(3);
  line(a, AXIS_Y, lerp(a, b, ease(motion.groupLine)), AXIS_Y);
  pop();

  mark(low, "A", PINK);
  mark(high, "B", CYAN, abs(b - a) < 125 ? 28 : 0);

  label("A: quarto menos favorecido  /  B: quarto mais favorecido",
    W / 2, 591, 16, WHITE, CENTER);
  label("A diferença entre as médias não demonstra uma causa.",
    W / 2, 620, 14, WHITE, CENTER);
}

function drawPrediction() {
  const [mean, oecd] = row();
  if (![mean, oecd].every(Number.isFinite)) return unavailable();

  label("Onde colocarias Portugal nesta escala?", W / 2, 160, 24, WHITE, CENTER);
  label("Arrasta na régua e carrega em «Revelar».", W / 2, 194, 16, WHITE, CENTER);

  if (s.guess !== null) {
    drawOrb(scoreX(s.guess), 370, 88, "pink", s.revealed ? 0.58 : 1);
  }

  if (s.revealed) {
    const t = ease((millis() - s.revealedAt) / 700);
    drawOrb(scoreX(mean), 284, lerp(38, 90, t), "cyan", t, floatingPose(), 0.5);
  }

  axis();
  if (s.guess !== null) mark(s.guess, "Palpite", PINK);
  mark(oecd, "OCDE", WHITE, 29);

  if (s.revealed) {
    mark(mean, "Portugal", CYAN, 61);
    label(`Distância entre o palpite e o resultado: ${fmt(abs(mean - s.guess))} pontos`,
      W / 2, 604, 17, WHITE, CENTER);
  } else {
    label("O resultado de Portugal só aparece depois de revelares.",
      W / 2, 604, 16, WHITE, CENTER);
  }
}

function unavailable() {
  label("Sem dados para esta combinação.", W / 2, 379, 20, WHITE, CENTER);
}

function button(x, y, w, h, title, action, active = false, enabled = true) {
  if (enabled) buttons.push({ x, y, w, h, action });

  push();
  stroke(!enabled ? "#30404a" : active ? CYAN : "#5c8697");
  strokeWeight(active ? 2 : 1);
  if (active) fill("#09212a");
  else noFill();
  rect(x, y, w, h, 5);
  label(title, x + w / 2, y + h / 2, 15, enabled ? WHITE : "#64818d", CENTER);
  pop();
}

function drawControls() {
  MODES.forEach((name, i) => {
    button(39 + i * 226, 652, 216, 42, `${i + 1}  ${name}`,
      { type: "mode", value: i }, s.mode === i);
  });

  button(39, 707, 245, 42, `D  ${DOMAINS[s.domain]}`, { type: "domain" });
  button(296, 707, 62, 42, "←", { type: "year", value: -1 }, false, s.year > 0);
  button(368, 707, 62, 42, "→", { type: "year", value: 1 },
    false, s.year < YEARS.length - 1);
  button(442, 707, 164, 42, "Revelar", { type: "reveal" }, false, canReveal());
  button(618, 707, 164, 42, "R  Reiniciar", { type: "reset" });
  button(794, 707, 192, 42, "M  Espelhar imagem", { type: "mirror" }, s.mirror);

  let hint = DEMO ? "MODO DE ENSAIO // dados fictícios" : `FONTE // ${SOURCE}`;
  if (millis() - s.lastInput > 12000) {
    if (!s.visited.has(1)) hint = "SUGESTÃO // abre «Distribuição» para seguir os pontos.";
    else if (!s.visited.has(2)) hint = "SUGESTÃO // abre «Grupos» para comparar duas médias.";
    else if (!s.visited.has(3)) hint = "SUGESTÃO // abre «Histórico» para separar as edições.";
    else if (!s.visited.has(4)) hint = "SUGESTÃO // experimenta fazer um palpite.";
  }

  label(hint, 39, 776, 14, CYAN);
}

function canReveal() {
  return s.mode === 4 && s.guess !== null && !s.revealed &&
    Number.isFinite(row()[0]) && Number.isFinite(row()[1]);
}

function clearGuess() {
  s.guess = null;
  s.revealed = false;
  s.guessPointer = null;
}

function dispatch({ type, value }) {
  s.lastInput = millis();

  switch (type) {
    case "mode":
      if (!Number.isInteger(value) || !MODES[value] || value === s.mode) return;
      if (value === 3) motion.historyItems = historyItems();
      s.mode = value;
      s.visited.add(value);
      s.weaveHold = null;
      s.guessPointer = null;
      break;

    case "domain":
      s.domain = (s.domain + 1) % DOMAINS.length;
      clearGuess();
      break;

    case "year": {
      if (value !== -1 && value !== 1) return;
      const next = constrain(s.year + value, 0, YEARS.length - 1);
      if (next === s.year) return;
      s.year = next;
      clearGuess();
      break;
    }

    case "guess":
      if (s.mode === 4 && !s.revealed && Number.isFinite(value)) {
        s.guess = round(constrain(value, MIN, MAX));
      }
      break;

    case "reveal":
      if (canReveal()) {
        s.revealed = true;
        s.revealedAt = millis();
        s.guessPointer = null;
      }
      break;

    case "mirror":
      s.mirror = !s.mirror;
      break;

    case "reset":
      s.mode = 0;
      s.domain = 0;
      s.year = YEARS.length - 1;
      s.visited = new Set([0]);
      s.weaveHold = null;
      clearGuess();
      break;
  }
}

function pointerCoords(e) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width;
  return { x: s.mirror ? W - x : x, y: (e.clientY - r.top) * H / r.height };
}

function pointerDown(e) {
  if (!e.isPrimary || e.button !== 0) return;

  const { x, y } = pointerCoords(e);
  const hit = buttons.find(b =>
    x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
  );

  if (hit) {
    dispatch(hit.action);
    return;
  }

  if (s.mode === 4 && !s.revealed && x >= XL && x <= XR &&
      abs(y - AXIS_Y) < 39 && row().slice(0, 2).every(Number.isFinite)) {
    s.guessPointer = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    dispatch({ type: "guess", value: map(x, XL, XR, MIN, MAX) });
    return;
  }

  const core = centralOrb();
  if (s.mode === 0 && motion.history < 0.2 && Number.isFinite(row()[0]) &&
      dist(x, y, core.x, core.y) < core.radius * 1.18) {
    s.weaveHold = { id: e.pointerId, x, y, twist: 0, spread: 0 };
    s.lastInput = millis();
    e.currentTarget.setPointerCapture(e.pointerId);
  }
}

function pointerMove(e) {
  const hold = s.weaveHold;
  if (e.pointerId !== s.guessPointer && e.pointerId !== hold?.id) return;
  const { x, y } = pointerCoords(e);

  if (e.pointerId === s.guessPointer) {
    dispatch({ type: "guess", value: map(x, XL, XR, MIN, MAX) });
  } else {
    hold.twist = constrain((x - hold.x) / 95, -2.4, 2.4);
    hold.spread = constrain((hold.y - y) / 85, -0.8, 1.8);
    s.lastInput = millis();
  }
}

function keyPressed() {
  const k = key.toLowerCase();

  if (/^[1-5]$/.test(k)) dispatch({ type: "mode", value: Number(k) - 1 });
  else if (k === "d") dispatch({ type: "domain" });
  else if (k === "m") dispatch({ type: "mirror" });
  else if (k === "r") dispatch({ type: "reset" });
  else if (keyCode === ENTER) dispatch({ type: "reveal" });
  else if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) {
    const dir = keyCode === LEFT_ARROW ? -1 : 1;
    if (s.mode === 4 && !s.revealed) {
      dispatch({ type: "guess", value: (s.guess ?? row()[1] ?? 475) + dir * 5 });
    } else {
      dispatch({ type: "year", value: dir });
    }
  } else return;

  return false;
}

/*
ESP32 — CLIENTE OPCIONAL

Retira este comentário exterior e descomenta startESP32() em setup().
O servidor deve responder a GET /api/trigger com:
  204 se ainda não houver evento; ou
  200 {"id":"arranque17-0042","action":"history"}
  200 {"id":"arranque17-0043","action":"guess","value":475}

Usa um ID novo a cada pressão. O cliente ignora repetições e, na
primeira leitura, não executa um evento que já estava no servidor.
Serve a página e a API na mesma origem para usar a URL relativa.
Numa origem diferente, configura CORS; uma página HTTPS pode
bloquear o acesso a um ESP32 servido por HTTP.
Este exemplo lê o último evento, não uma fila de pressões.

function startESP32() {
  const url = "/api/trigger";
  const actions = new Map([
    ["mean",         { type: "mode", value: 0 }],
    ["distribution", { type: "mode", value: 1 }],
    ["groups",       { type: "mode", value: 2 }],
    ["history",      { type: "mode", value: 3 }],
    ["prediction",   { type: "mode", value: 4 }],
    ["domain",       { type: "domain" }],
    ["prev_year",    { type: "year", value: -1 }],
    ["next_year",    { type: "year", value: 1 }],
    ["reveal",       { type: "reveal" }],
    ["reset",        { type: "reset" }]
  ]);
  let armed = false;
  let lastId = null;

  async function poll() {
    const ctl = new AbortController();
    const timeout = setTimeout(() => ctl.abort(), 1200);

    try {
      const res = await fetch(url, { cache: "no-store", signal: ctl.signal });

      if (res.status === 204) {
        armed = true;
        return;
      }
      if (!res.ok) return;

      const event = await res.json();
      if (typeof event?.id !== "string" || event.id === lastId) return;

      lastId = event.id;
      if (!armed) {
        armed = true;
        return;
      }

      if (event.action === "guess" && Number.isFinite(event.value)) {
        dispatch({ type: "guess", value: event.value });
      } else if (actions.has(event.action)) {
        dispatch(actions.get(event.action));
      }
    } catch (error) {
      // Os controlos locais continuam ativos sem o ESP32.
    } finally {
      clearTimeout(timeout);
      setTimeout(poll, 180);
    }
  }

  poll();
}
*/