import * as THREE from 'three';
import { installToonShading, createOutlineMaterial } from './materials.js';
installToonShading(); // before the first material compiles
const { COLS, ROWS, lane, blocker, passedSleepers, play, makeSolver } = await import('./logic.js');
const { LEVEL } = await import('./level.js');
const { makeToy, mesh, box, cyl, soft } = await import('./toys.js');
const { makePip } = await import('./pip.js');
const { blob, ring, detailFor, paint } = await import('./geo.js');

const D = detailFor('high');
const $ = (id) => document.getElementById(id);
const solver = makeSolver(LEVEL);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer, camera, light (same values as Pocket Forts) ---------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f6e2bd');
const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 80);
scene.add(new THREE.HemisphereLight('#fff7df', '#7d70a8', 1.55));
const sun = new THREE.DirectionalLight('#fff0d2', 2.35);
sun.position.set(-5, 12, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.035;
scene.add(sun);
const fill = new THREE.DirectionalLight('#b9e8ff', 0.45);
fill.position.set(8, 6, -10);
scene.add(fill);

/* ---------- play room ---------- */
const X = (c) => c - (COLS - 1) / 2;
const Z = (r) => r - (ROWS - 1) / 2;

function room() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#f6e2bd' }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  scene.add(floor);
  const mat = mesh([box(COLS + 0.5, 0.3, ROWS + 0.5, 0.14, [0, -0.17, 0], soft('#2ea79b'))]);
  mat.castShadow = false;
  scene.add(mat);
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      tiles.push(box(0.96, 0.06, 0.96, 0.025, [X(c), -0.02, Z(r)], (r + c) % 2 ? '#86d3b6' : '#a6e0c5'));
    }
  }
  const tileMesh = mesh(tiles, { outline: false });
  tileMesh.castShadow = false;
  scene.add(tileMesh);
  // a few toy blocks lying around the mat
  const block = (x, z, color, turn) => {
    const m = mesh([box(0.5, 0.5, 0.5, 0.09, [0, 0, 0], soft(color))]);
    m.position.set(x, -0.04, z);
    m.rotation.y = turn;
    scene.add(m);
  };
  block(-3.45, -3.1, '#ff6f61', 0.4);
  block(3.5, -1.2, '#b79ced', -0.3);
  block(-3.5, 2.4, '#ffc53d', 0.8);
}

const chest = new THREE.Group();
function toyBox() {
  const wood = soft('#c28d5d');
  const gold = soft('#ffc53d');
  chest.add(mesh([
    box(1.9, 0.1, 1.0, 0.04, [0, 0.02, 0], soft('#996a3f')),
    box(1.9, 0.56, 0.12, 0.05, [0, 0.3, 0.46], wood),
    box(1.9, 0.56, 0.12, 0.05, [0, 0.3, -0.46], wood),
    box(0.12, 0.56, 0.96, 0.05, [-0.9, 0.3, 0], wood),
    box(0.12, 0.56, 0.96, 0.05, [0.9, 0.3, 0], wood),
    box(2.0, 0.09, 0.14, 0.04, [0, 0.58, 0.47], gold),
    box(2.0, 0.09, 0.14, 0.04, [0, 0.58, -0.47], gold),
    box(0.26, 0.26, 0.08, 0.04, [0, 0.34, 0.54], gold),
    blob({ c: [-0.45, 0.34, 0.02], r: [0.28, 0.28, 0.28], seg: D.big }, soft('#3a86ff')),
    blob({ c: [0.4, 0.31, -0.04], r: [0.24, 0.24, 0.24], seg: D.big }, soft('#ff6f61')),
  ]));
  chest.position.set(0.95, -0.25, ROWS / 2 + 1.3);
  scene.add(chest);
}

const pip = makePip();
pip.group.scale.setScalar(2.1);
pip.group.position.set(-1.35, -0.3, ROWS / 2 + 1.35);
pip.group.rotation.y = 0.6;

room();
toyBox();
scene.add(pip.group);

/* ---------- toys ---------- */
const toys = LEVEL.map((def, i) => {
  const t = makeToy(def);
  t.def = def;
  t.index = i;
  t.home = new THREE.Vector3(
    def.cells.reduce((s, [c]) => s + X(c), 0) / def.cells.length, 0,
    def.cells.reduce((s, [, r]) => s + Z(r), 0) / def.cells.length,
  );
  t.root.position.copy(t.home);
  t.model.rotation.y = Math.atan2(def.dir[0], def.dir[1]);
  t.root.userData.toy = i;
  scene.add(t.root);
  return t;
});

/* yellow chevrons: "this one can go" */
const chevronShape = new THREE.Shape([[-0.24, -0.06], [0, 0.16], [0.24, -0.06], [0.16, -0.16], [0, -0.03], [-0.16, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)));
const chevronGeo = new THREE.ShapeGeometry(chevronShape);
chevronGeo.rotateX(-Math.PI / 2); // tip now points to -Z
chevronGeo.rotateY(Math.PI); // and now to +Z, like the toys
const chevronMat = new THREE.MeshBasicMaterial({ color: '#ffc53d', toneMapped: false });
const chevronEdge = new THREE.MeshBasicMaterial({ color: '#1c2b4a', toneMapped: false });
const chevrons = toys.map((t) => {
  const g = new THREE.Group();
  const edge = new THREE.Mesh(chevronGeo, chevronEdge);
  edge.scale.setScalar(1.28);
  edge.position.set(0, -0.004, -0.004);
  g.add(edge, new THREE.Mesh(chevronGeo, chevronMat));
  g.rotation.y = t.model.rotation.y;
  scene.add(g);
  return g;
});

/* ---------- tiny tween engine ---------- */
const tweens = new Set();
let generation = 0; // bumps on undo/restart so old sequences stop
function tween(seconds, fn) {
  return new Promise((done) => tweens.add({ t: 0, seconds: calm ? seconds * 0.6 : seconds, fn, done }));
}
const wait = (s) => tween(s, () => {});
const ease = (k) => k * k * (3 - 2 * k);

/* ---------- sparks and confetti ---------- */
const sparkGeo = new THREE.OctahedronGeometry(0.08);
function burst(at, colors, count = 10, power = 1.6) {
  if (calm) return;
  const parts = [...Array(count)].map((_, i) => {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], toneMapped: false }));
    const a = (i / count) * Math.PI * 2;
    m.position.copy(at);
    m.userData.v = new THREE.Vector3(Math.cos(a) * power * (0.5 + Math.random()), 2 + Math.random() * power, Math.sin(a) * power * (0.5 + Math.random()));
    scene.add(m);
    return m;
  });
  tween(0.8, (k) => {
    for (const m of parts) {
      m.position.set(at.x + m.userData.v.x * k * 0.7, at.y + m.userData.v.y * k - 3 * k * k, at.z + m.userData.v.z * k * 0.7);
      m.rotation.x = k * 9;
      m.scale.setScalar(1 - k * k);
    }
  }).then(() => parts.forEach((m) => { scene.remove(m); m.material.dispose(); }));
}

/* ---------- sound (synthesised, starts on first tap) ---------- */
let audio = null;
let muted = false;
function tone(freq, at, len, { type = 'triangle', to = freq, vol = 0.12 } = {}) {
  if (muted || !audio) return;
  const t = audio.currentTime + at;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
const sfx = {
  wind: () => [0, 1, 2, 3, 4].forEach((i) => tone(900 + i * 90, i * 0.045, 0.03, { type: 'square', vol: 0.05 })),
  go: () => tone(260, 0.1, 0.4, { type: 'sawtooth', to: 620, vol: 0.05 }),
  plop: () => tone(500, 0, 0.14, { to: 180 }),
  bonk: () => tone(170, 0, 0.18, { type: 'square', to: 90, vol: 0.09 }),
  wake: () => [659, 880, 1175].forEach((f, i) => tone(f, i * 0.08, 0.18)),
  yawn: () => tone(440, 0, 0.55, { type: 'sine', to: 210, vol: 0.14 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.24)),
};

/* ---------- state + HUD ---------- */
let gone = 0;
let busy = false;
let history = [];
let coached = false;
const count = (mask) => toys.filter((t) => mask & (1 << t.index)).length;
function say(text) {
  if ($('line').textContent === text) return;
  $('line').textContent = text;
  $('bubble').animate?.([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.34,1.56,.64,1)' });
}
function hud() {
  $('count').textContent = `${count(gone)}/${toys.length}`;
  $('undo').disabled = busy || !history.length;
  $('restart').disabled = busy || !history.length;
}
function refreshArrows() {
  toys.forEach((t, i) => {
    const free = !busy && !(gone & (1 << i)) && !t.def.asleep && blocker(LEVEL, gone, i) < 0;
    chevrons[i].visible = free;
  });
}
function settle() {
  toys.forEach((t, i) => {
    t.root.visible = !(gone & (1 << i));
    t.root.position.copy(t.home);
    t.root.scale.setScalar(1);
    t.model.position.set(0, 0, 0);
    t.model.rotation.z = 0;
    t.setAsleep(t.def.asleep && !(gone & (1 << i)));
  });
  busy = false;
  $('undo').classList.remove('nudge');
  refreshArrows();
  hud();
}
function load(mask) {
  generation++;
  for (const tw of tweens) tw.done();
  tweens.clear();
  gone = mask;
  $('win').hidden = true;
  settle();
}

/* ---------- animations ---------- */
function wakeUp(t) {
  sfx.wake();
  t.setAsleep(false);
  t.asleep = false;
  burst(new THREE.Vector3(t.home.x, 0.9, t.home.z), ['#ffc53d', '#fff6de'], 9, 1);
  const cap = t.cap;
  cap.visible = true;
  const from = t.capHome;
  tween(0.55, (k) => {
    cap.position.set(from.x + k * 0.5, from.y + Math.sin(k * Math.PI) * 0.7 - k * 0.3, from.z - k * 0.2);
    cap.rotation.z = -k * 4;
  }).then(() => { if (!t.asleep) cap.visible = false; });
  tween(0.35, (k) => { t.model.position.y = Math.sin(k * Math.PI) * 0.28; });
}

async function doze(t, g) {
  const b = blocker(LEVEL, gone, t.index);
  if (b >= 0) await bonk(t, b);
  if (g !== generation) return;
  sfx.yawn();
  t.setAsleep(true);
  await tween(0.3, (k) => { t.model.scale.set(1 + 0.08 * Math.sin(k * Math.PI), 1 - 0.1 * Math.sin(k * Math.PI), 1 + 0.08 * Math.sin(k * Math.PI)); });
}

async function bonk(t, b) {
  const front = t.def.cells[t.def.cells.length - 1];
  const gap = lane(t.def).findIndex(([c, r]) => toys[b].def.cells.some(([x, y]) => x === c && y === r));
  const reach = Math.max(0, gap) + 0.16;
  const [dx, dz] = t.def.dir;
  const at = new THREE.Vector3(t.home.x + dx * (reach + 0.35 + (t.def.kind === 'train' ? 0.35 : 0)), 0.55, t.home.z + dz * (reach + 0.35 + (t.def.kind === 'train' ? 0.35 : 0)));
  void front;
  await tween(0.18 + 0.07 * gap, (k) => { t.root.position.set(t.home.x + dx * reach * k * k, 0, t.home.z + dz * reach * k * k); });
  sfx.bonk();
  burst(at, ['#ff6f61', '#ffffff'], 7, 0.7);
  tween(0.4, (k) => { toys[b].model.rotation.z = Math.sin(k * Math.PI * 4) * 0.16 * (1 - k); });
  await tween(0.25, (k) => { t.root.position.set(t.home.x + dx * reach * (1 - ease(k)), Math.sin(k * Math.PI) * 0.12, t.home.z + dz * reach * (1 - ease(k))); });
}

async function hopIntoBox(t, g) {
  const from = t.root.position.clone();
  const to = new THREE.Vector3(chest.position.x + (Math.random() - 0.5) * 0.8, 0.35, chest.position.z);
  await tween(0.55, (k) => {
    t.root.position.lerpVectors(from, to, k);
    t.root.position.y += Math.sin(k * Math.PI) * 2.2;
    t.root.scale.setScalar(1 - 0.65 * k * k);
  });
  if (g !== generation) return;
  t.root.visible = false;
  sfx.plop();
  burst(new THREE.Vector3(to.x, 0.8, to.z), ['#ffc53d', '#2ec4b6', '#ff6f61'], 8, 0.8);
  tween(0.3, (k) => { chest.scale.set(1 + 0.07 * Math.sin(k * Math.PI), 1 - 0.09 * Math.sin(k * Math.PI), 1); });
  $('count').textContent = `${++boxed}/${toys.length}`;
}
let boxed = 0;

async function driveOff(step, before, g, hops) {
  const t = toys[step.toy];
  const [dx, dz] = t.def.dir;
  const length = t.def.kind === 'train' ? 2 : 1;
  const travel = lane(t.def).length + length * 0.5 + 0.55;
  // how far this toy has driven when it pulls up next to each sleeper
  const [fc, fr] = t.def.cells[t.def.cells.length - 1];
  const wakes = step.woke.map((s) => {
    const [c, r] = toys[s].def.cells[0];
    return { s, at: Math.max(0.05, (c - fc) * dx + (r - fr) * dz) };
  });
  chevrons[step.toy].visible = false;
  sfx.wind();
  await tween(0.22, (k) => { t.root.position.set(t.home.x - dx * 0.12 * ease(k), 0, t.home.z - dz * 0.12 * ease(k)); });
  if (g !== generation) return;
  sfx.go();
  t.fast = true;
  await tween(0.28 + 0.11 * travel, (k) => {
    const d = -0.12 + (travel + 0.12) * k * k;
    t.root.position.set(t.home.x + dx * d, Math.abs(Math.sin(k * 22)) * 0.03, t.home.z + dz * d);
    for (const w of wakes) if (!w.done && d >= w.at) { w.done = true; wakeUp(toys[w.s]); }
  });
  t.fast = false;
  if (g !== generation) return;
  for (const w of wakes) if (!w.done) wakeUp(toys[w.s]);
  hops.push(hopIntoBox(t, g));
}

async function tap(i) {
  if (busy) return;
  const t = toys[i];
  if (gone & (1 << i)) return;
  $('hand').hidden = true;
  if (t.def.asleep) {
    say('Sst… rijd er vlak langs.');
    tween(0.4, (k) => { t.model.rotation.z = Math.sin(k * Math.PI * 4) * 0.12 * (1 - k); });
    hint(t);
    return;
  }
  const g = generation;
  const b = blocker(LEVEL, gone, i);
  busy = true;
  hud();
  if (b >= 0) {
    say('Bots! Daar staat iemand.');
    refreshArrows();
    await bonk(t, b);
    if (g !== generation) return;
    busy = false;
    refreshArrows();
    hud();
    return;
  }
  const move = play(LEVEL, gone, i);
  history.push(gone);
  boxed = count(gone);
  coached = true;
  refreshArrows();
  hud();
  const hops = [];
  let before = gone;
  for (const step of move.drives) {
    await driveOff(step, before, g, hops);
    if (g !== generation) return;
    before |= 1 << step.toy;
    gone = before;
    if (step.woke.length) say('Wakker! Die wil ook mee.');
    if (step.woke.length) await wait(0.5);
    if (g !== generation) return;
  }
  gone = move.gone;
  for (const s of move.dozed) {
    say('Zijn weg is dicht. Zzz…');
    await doze(toys[s], g);
    if (g !== generation) return;
    toys[s].root.position.copy(toys[s].home);
  }
  await Promise.all(hops);
  if (g !== generation) return;
  busy = false;
  refreshArrows();
  hud();
  if (gone === solver.all) return celebrate(g);
  if (!solver.solvable(gone)) {
    say('Oei, die blijft slapen. Stap terug?');
    $('undo').classList.add('nudge');
  } else if (!move.dozed.length) {
    say(move.drives.length > 1 ? 'Knap! Samen de kist in.' : 'Vroem! In de kist.');
  }
}

async function hint(t) {
  const [c, r] = t.def.cells[0];
  const cells = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS);
  const geo = new THREE.PlaneGeometry(0.9, 0.9);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffc53d', transparent: true, depthWrite: false, toneMapped: false });
  const marks = cells.map(([x, y]) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(X(x), 0.02, Z(y));
    scene.add(m);
    return m;
  });
  await tween(1.4, (k) => { mat.opacity = 0.75 * Math.sin(k * Math.PI); });
  marks.forEach((m) => scene.remove(m));
  geo.dispose();
  mat.dispose();
}

async function celebrate(g) {
  say('Hoera! Alles opgeruimd!');
  sfx.win();
  $('win').hidden = false;
  for (let n = 0; n < 4; n++) {
    burst(new THREE.Vector3((Math.random() - 0.5) * 4, 1.5, (Math.random() - 0.5) * 5), ['#ffc53d', '#2ec4b6', '#ff6f61', '#b79ced'], 16, 2);
    await tween(0.45, (k) => { pip.group.position.y = -0.3 + Math.sin(k * Math.PI) * 0.6; });
    if (g !== generation) return;
  }
}

/* ---------- input ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function toyAt(x, y) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const live = toys.filter((t) => !(gone & (1 << t.index)));
  const hit = ray.intersectObjects(live.map((t) => t.model), true)[0];
  if (hit) {
    let o = hit.object;
    while (o && o.userData.toy === undefined) o = o.parent;
    if (o) return o.userData.toy;
  }
  // forgiving: anywhere on the toy's tile counts
  const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2), new THREE.Vector3());
  if (!p) return -1;
  const c = Math.round(p.x + (COLS - 1) / 2), r = Math.round(p.z + (ROWS - 1) / 2);
  return live.find((t) => t.def.cells.some(([a, b]) => a === c && b === r))?.index ?? -1;
}
canvas.addEventListener('pointerdown', (e) => {
  audio ||= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
  const i = toyAt(e.clientX, e.clientY);
  if (i >= 0) tap(i);
});
$('undo').addEventListener('click', () => {
  if (busy || !history.length) return;
  load(history.pop());
  say('Probeer het nog eens.');
});
const restart = () => {
  history = [];
  load(0);
  say('Tik op een speeltje met een pijl.');
};
$('restart').addEventListener('click', () => { if (!busy) restart(); });
$('again').addEventListener('click', restart);
$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-label', muted ? 'Geluid aan' : 'Geluid uit');
});

/* ---------- camera fit ---------- */
const PITCH = THREE.MathUtils.degToRad(57);
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.position.set(0, Math.sin(PITCH) * 30, Math.cos(PITCH) * 30);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const box3 = [];
  for (const x of [-(COLS / 2 + 0.3), COLS / 2 + 0.3]) {
    for (const [y, z] of [[0.8, -(ROWS / 2 + 0.1)], [0, -(ROWS / 2 + 0.3)], [-0.3, ROWS / 2 + 1.9], [1.3, ROWS / 2 + 0.95]]) {
      box3.push(new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse));
    }
  }
  const minX = Math.min(...box3.map((v) => v.x)), maxX = Math.max(...box3.map((v) => v.x));
  const minY = Math.min(...box3.map((v) => v.y)), maxY = Math.max(...box3.map((v) => v.y));
  const top = $('top').getBoundingClientRect().bottom + 4;
  const bottom = h - $('bottom').getBoundingClientRect().top + 4;
  const scale = Math.max((maxX - minX) / w, (maxY - minY) / Math.max(1, h - top - bottom)); // world units per pixel
  const midX = (minX + maxX) / 2;
  const free = h - top - bottom;
  const topWorld = maxY + (free * scale - (maxY - minY)) / 2 + top * scale;
  camera.left = midX - (w * scale) / 2;
  camera.right = midX + (w * scale) / 2;
  camera.top = topWorld;
  camera.bottom = topWorld - h * scale;
  camera.updateProjectionMatrix();
}
new ResizeObserver(fit).observe($('app'));

function placeHand() {
  if ($('hand').hidden) return;
  const p = toys[6].home.clone().setY(0.4).project(camera);
  $('hand').style.left = `${((p.x + 1) / 2) * canvas.clientWidth}px`;
  $('hand').style.top = `${((1 - p.y) / 2) * canvas.clientHeight}px`;
}

/* ---------- loop ---------- */
let last = performance.now();
let time = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  for (const tw of [...tweens]) {
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.seconds);
    tw.fn(k);
    if (k >= 1) { tweens.delete(tw); tw.done(); }
  }
  toys.forEach((t, i) => {
    const free = chevrons[i].visible;
    t.key.wings.rotation.y += dt * (t.fast || (t.def.asleep && !t.asleep) ? 18 : free ? 2.2 : 0);
    if (t.asleep) {
      const breathe = Math.sin(time * 2 + i) * 0.025;
      t.model.scale.set(1 + breathe, 1 - breathe, 1 + breathe);
      t.zs.forEach((z, n) => {
        const k = calm ? n / 3 : (time * 0.45 + n / 3 + i * 0.17) % 1;
        z.position.set(0.18 + k * 0.3, 0.95 + k * 0.75, -0.1);
        z.scale.setScalar(0.2 + k * 0.2);
        z.material.opacity = Math.min(1, (1 - k) * 2);
      });
    }
    if (free) {
      const front = t.def.cells[t.def.cells.length - 1];
      const push = 0.6 + (calm ? 0 : Math.sin(time * 4) * 0.06);
      chevrons[i].position.set(X(front[0]) + t.def.dir[0] * push, 0.03, Z(front[1]) + t.def.dir[1] * push);
    }
  });
  if (!calm) {
    pip.group.scale.y = 2.1 * (1 + Math.sin(time * 2.4) * 0.015);
    pip.key.wings.rotation.y += dt * 1.5;
  }
  placeHand();
  renderer.render(scene, camera);
});

settle();
fit();
$('loading').hidden = true;
$('hand').hidden = coached;
// hooks for automated checks
window.game = {
  tap, toys, camera, canvas,
  get busy() { return busy; },
  get gone() { return gone; },
};
