{
// All sizes in metres. x runs along the hall towards the stage, z across it.
const L = 26.46, W = 16.57, H = 4.4, HX = L / 2, HZ = W / 2;
const BW = 2, BD = 1.5;               // one booth
const TL = 1.2, TX = -0.35;           // table length, and its middle: pushed to one side so the seller can get in
const SHELVES = [1.05, 1.4], SHELF = 0.15; // shelf heights and depth
const $ = id => document.getElementById(id);
const film = location.hash === '#film';
if (film) document.body.classList.add('film');

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: film });
renderer.setPixelRatio(film ? 1 : Math.min(devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8a4a4c).convertSRGBToLinear();
const camera = new THREE.PerspectiveCamera(60, 1, 0.08, 120);

// repeatable random numbers, so the hall looks the same every time
const portrait = () => innerWidth < innerHeight;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const col = h => new THREE.Color(h).convertSRGBToLinear();
const mat = (h, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: col(h), roughness: rough, metalness: metal, ...extra });
const glow = (h, k = 1) => new THREE.MeshBasicMaterial({ color: col(h).multiplyScalar(k) });

function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return t;
}
function box(w, h, d, m, x, y, z, parent = scene, shadow = true) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
}
function plane(w, h, m, x, y, z, ry = 0, parent = scene) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; parent.add(o); return o;
}

// ---- soft reflections from a simple lit room
{
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 20), new THREE.MeshBasicMaterial({ color: col('#8d7a68'), side: THREE.BackSide }));
  env.add(room);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(19, 0.2, 19), new THREE.MeshBasicMaterial({ color: col('#6d4a2c') })); fl.position.y = -3.8; env.add(fl);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.4, 7.4) }));
    b.position.set(i * 3.6, 3.8, j * 3.6); env.add(b);
  }
  const g = new THREE.PMREMGenerator(renderer);
  scene.environment = g.fromScene(env, 0.03).texture;
}
scene.add(new THREE.HemisphereLight(0xfff1e0, 0x8a5a36, 0.35));
const sun = new THREE.DirectionalLight(0xfff0dc, 0.75);
sun.position.set(5, 18, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 12, bottom: -12, near: 1, far: 40 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun);

// ---- floor, walls and ceiling, following the video of the hall
const wood = paint(1024, 1024, (g, w, h) => {
  const tones = ['#a8703f', '#b87f4b', '#9b6336', '#c08a55', '#8f5a31', '#b17643'];
  const rows = 16, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 400;
    while (x < w) {
      const len = 260 + rnd() * 260;
      g.fillStyle = pick(tones); g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = `rgba(${rnd() < 0.5 ? '70,36,14' : '222,170,112'},${0.06 + rnd() * 0.14})`;
        g.lineWidth = 1 + rnd() * 2.5; g.beginPath();
        const y = r * rh + rnd() * rh; g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + rnd() * 8 - 4, x + len * 0.6, y + rnd() * 8 - 4, x + len, y); g.stroke();
      }
      g.fillStyle = 'rgba(50,24,8,.55)'; g.fillRect(x, r * rh, 1.5, rh); x += len;
    }
    g.fillStyle = 'rgba(50,24,8,.5)'; g.fillRect(0, r * rh, w, 1.5);
  }
});
wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(L / 3.2, W / 3.2);
{
  const f = new THREE.Mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshStandardMaterial({ map: wood, color: new THREE.Color(0.68, 0.62, 0.58), roughness: 0.26, envMapIntensity: 0.9 }));
  f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
}
const wallM = mat('#e9dfce', 0.9), whiteM = mat('#f3f0ea', 0.8), trim = mat('#4a3d33', 0.8), maroon = mat('#6b1f1d', 0.45), maroonD = mat('#4d1413', 0.5), beamM = mat('#1d2029', 0.7);
const metal = mat('#b9b5ad', 0.3, 0.9), black = mat('#141416', 0.6);
plane(L, H, wallM, 0, H / 2, -HZ, 0);
plane(L, H, wallM, 0, H / 2, HZ, Math.PI);
plane(W, H, whiteM, -HX, H / 2, 0, Math.PI / 2);
{
  const c = new THREE.Mesh(new THREE.PlaneGeometry(L + 4.4, W), new THREE.MeshBasicMaterial({ color: col('#cdb9a6') }));
  c.rotation.x = Math.PI / 2; c.position.set(2.2, H, 0); scene.add(c);
}
// brown band and pilasters are thin boxes that sit inside the wall line, hidden from above
const inside = new THREE.Group(); scene.add(inside);
for (const s of [-1, 1]) {
  box(L, 0.45, 0.12, trim, 0, H - 0.225, s * (HZ - 0.06), inside, false);
  for (const x of [-8.8, -4.6, 5, 9.4]) box(0.42, H, 0.02, trim, x, H / 2, s * (HZ - 0.01), inside, false);
  box(L, 0.1, 0.04, mat('#b98250'), 0, 0.05, s * (HZ - 0.02), scene, false);
}
box(0.12, 0.45, W, trim, -HX + 0.06, H - 0.225, 0, inside, false);
for (const z of [-5.9, 5.9]) box(0.5, H, 0.7, trim, -HX + 0.25, H / 2, z, inside, false);
// middle beam, floor track and the folded partition panels at each side
box(0.55, 0.75, W, beamM, 0, H - 0.375, 0, inside, false);
box(0.09, 0.012, W, metal, 0, 0.006, 0, scene, false);
for (const s of [-1, 1]) {
  box(0.5, 3.6, 0.75, maroon, 0, 1.8, s * (HZ - 0.38));
  for (const y of [0.55, 1.75, 3]) box(0.52, 0.03, 0.62, maroonD, 0, y, s * (HZ - 0.38), scene, false);
}
// double doors with lit exit signs
const exitT = paint(256, 96, (g, w, h) => { g.fillStyle = '#0f8a4c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 58px Arial'; g.textAlign = 'center'; g.fillText('EXIT', w / 2, 68); });
function door(x, s) {
  const g = new THREE.Group(); g.position.set(x, 0, s * (HZ - 0.03)); if (s > 0) g.rotation.y = Math.PI; scene.add(g);
  box(1.8, 2.3, 0.05, maroonD, 0, 1.15, 0, g, false);
  for (const k of [-1, 1]) {
    box(0.8, 2.16, 0.05, maroon, k * 0.41, 1.1, 0.02, g, false);
    box(0.12, 0.03, 0.05, mat('#d4a24a', 0.3, 0.9), k * 0.1, 1.05, 0.07, g, false);
  }
  plane(0.42, 0.16, new THREE.MeshBasicMaterial({ map: exitT }), 0, 2.55, 0.04, 0, g);
}
door(-1.75, -1); door(1.75, -1); door(-2.1, 1); door(-12.2, 1);
for (const [x, s] of [[-10.6, 1], [5.3, 1], [-9.2, -1]]) {
  const e = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 14), mat('#c3141a', 0.35)); e.position.set(x, 1.25, s * (HZ - 0.2)); scene.add(e);
}
// ceiling lights and air vents
{
  const pts = [], v = [];
  for (let x = -12.2; x < 13; x += 1.75) for (let z = -7.2; z <= 7.3; z += 2.06) if (Math.abs(x) > 0.6) pts.push([x, z]);
  const d = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.9, 3.6) }), pts.length);
  const o = new THREE.Object3D(); o.rotation.x = Math.PI / 2;
  pts.forEach((p, i) => { o.position.set(p[0], H - 0.012, p[1]); o.updateMatrix(); d.setMatrixAt(i, o.matrix); });
  scene.add(d);
  const ventT = paint(128, 128, (g, w) => { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#6e6154' : '#d8cbb9'; g.fillRect(i * 9, i * 9, w - i * 18, w - i * 18); } });
  const vm = new THREE.MeshBasicMaterial({ map: ventT });
  for (let x = -10.5; x < 13; x += 4.2) for (const z of [-5.2, 0, 5.2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), vm); p.rotation.x = Math.PI / 2; p.position.set(x + 0.8, H - 0.01, z + 0.5); scene.add(p); }
}

// ---- stage, just beyond the measured floor
const SX = HX, SD = 4.2;
{
  box(SD, 1, W - 5, whiteM, SX + SD / 2, 0.5, 0);
  box(SD, 0.03, W - 5, mat('#5d3b22', 0.5), SX + SD / 2, 1.015, 0);
  box(SD, 0.9, 2.5, whiteM, SX + SD / 2 + 1.2, 0.45, -(HZ - 1.25)); box(SD, 0.9, 2.5, whiteM, SX + SD / 2 + 1.2, 0.45, HZ - 1.25);
  const red = mat('#a01522', 0.95);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(0.3, 0.2 * (i + 1), 1.5, red, SX - 0.15 + i * 0.3, 0.1 * (i + 1), s * (HZ - 1.75));
  plane(W, H, whiteM, SX + SD, H / 2, 0, -Math.PI / 2);
  plane(SD, H, wallM, SX + SD / 2, H / 2, -HZ, 0); plane(SD, H, wallM, SX + SD / 2, H / 2, HZ, Math.PI);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(SD, W), mat('#8f5a31')); base.rotation.x = -Math.PI / 2; base.position.set(SX + SD / 2, -0.01, 0); scene.add(base);
  const led = paint(2048, 1024, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#5a1230'); b.addColorStop(0.55, '#a83246'); b.addColorStop(1, '#e58a3a');
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 260, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,214,150,.20)'); q.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    bottleArt(g, 330, 560, 2.5, '#ffe9cf'); bottleArt(g, w - 330, 560, 2.5, '#ffe9cf');
    g.fillStyle = '#fff6ea'; g.textAlign = 'center';
    g.font = '700 220px Georgia, serif'; g.fillText('Khayalie', w / 2, 470);
    g.font = '400 92px Georgia, serif'; g.fillText('Perfume Event', w / 2, 610);
    g.font = '400 50px Arial'; g.fillText('Powered by GetGo Advertising', w / 2, 745);
  });
  box(0.12, 2.75, 5.7, black, SX + 3.4, 2.5, 0);
  plane(5.5, 2.6, new THREE.MeshBasicMaterial({ map: led, toneMapped: false }), SX + 3.32, 2.5, 0, -Math.PI / 2);
  const val = paint(1024, 96, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#1d9a51' : '#27b862'; g.beginPath(); g.ellipse(i * 64 + 32, 30, 36, 60, 0, 0, 7); g.fill(); } g.fillStyle = '#1a8746'; g.fillRect(0, 0, w, 26); });
  plane(9, 0.5, new THREE.MeshStandardMaterial({ map: val, transparent: true, roughness: 0.7 }), SX + 0.1, H - 0.72, 0, -Math.PI / 2, inside);
  box(0.12, 0.5, W, trim, SX + 0.2, H - 0.25, 0, inside, false);
  for (const s of [-1, 1]) { box(0.45, 0.75, 0.45, black, SX - 0.35, 0.375, s * 5.1); box(0.36, 0.62, 0.36, black, SX - 0.35, 1.9, s * 5.1); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), metal); p.position.set(SX - 0.35, 1.2, s * 5.1); scene.add(p); }
  // oud demonstration table on the stage
  box(0.7, 0.75, 1.8, mat('#8c2a48', 0.9), SX + 1.5, 1.4, 4); box(0.75, 0.03, 1.86, whiteM, SX + 1.5, 1.79, 4);
}
function bottleArt(g, x, y, k, c) {
  g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = c; g.lineWidth = 3; g.lineJoin = 'round';
  g.strokeRect(-46, -40, 92, 120); g.strokeRect(-16, -62, 32, 22); g.strokeRect(-24, -98, 48, 36); g.globalAlpha *= 0.35; g.fillStyle = c; g.fillRect(-40, 8, 80, 66); g.restore();
}

// ---- booth positions: two wall rows and two back-to-back islands
// Premium booths are 50 cm wider. Booths 5 and 45 stand next to doors, so they are 50 cm deeper instead.
const booths = [], prem = new Set(window.BOOKING.premiumBooths), deeper = new Set([5, 45]);
const row = (from, count, front, ry, area) => {
  let x = from;
  for (let i = 0; i < count; i++) {
    const n = booths.length + 1, big = prem.has(n), w = BW + (big && !deeper.has(n) ? 0.5 : 0), d = BD + (big && deeper.has(n) ? 0.5 : 0);
    booths.push({ x: x + w / 2, z: front + Math.cos(ry) * (d - BD), ry, area, n, w, d, tl: w - 0.8 }); x += w;
  }
};
row(-13.2, 5, -(HZ - BD), 0, 'left wall'); row(3.2, 4, -(HZ - BD), 0, 'left wall');
for (const [z, ry, area] of [[-4.26, Math.PI, 'left island'], [-1.26, 0, 'left island'], [1.26, Math.PI, 'right island'], [4.26, 0, 'right island']]) { row(-9.8, 4, z, ry, area); row(1.3, 4, z, ry, area); }
row(-11.2, 4, HZ - BD, Math.PI, 'right wall'); row(1.2, 5, HZ - BD, Math.PI, 'right wall');

const looks = [['#5a1230', '#c25068'], ['#17443f', '#4f9a86'], ['#3b1d14', '#b87536'], ['#2b2350', '#8067b0'], ['#ece2d2', '#cbb092']];
const backs = looks.map(([a, b], i) => new THREE.MeshStandardMaterial({ roughness: 0.75, map: paint(512, 600, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w * 0.4, h); q.addColorStop(0, b); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (const x of [w * 0.27, w * 0.73]) { const s = g.createRadialGradient(x, 70, 0, x, 120, 330); s.addColorStop(0, 'rgba(255,240,205,.62)'); s.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
  g.globalAlpha = 0.85; bottleArt(g, w / 2, 112, 0.85, i === 4 ? '#6b4526' : '#ffe9cf');
}) }));
const names = ['Oud House', 'Attar Corner', 'Musk & Rose', 'Amber Lane', 'Bakhoor Room', 'Sandal Studio', 'Jasmine Bar', 'Saffron Scents', 'Royal Oud', 'Desert Rose'];
const cloths = ['#3a0d20', '#0f322e', '#2a130c', '#1d183a', '#f3ece0'].map(c => mat(c, 0.95));
const gold = mat('#d9a54c', 0.28, 0.9), panelM = mat('#f6f2ea', 0.6), skin = ['#c68e6a', '#a56d49', '#dcae8b', '#8a5636'];

const signT = names.map((n, i) => paint(512, 96, (g, w, h) => { g.fillStyle = '#fffaf1'; g.fillRect(0, 0, w, h); g.fillStyle = looks[i % 4][0]; g.font = '700 54px Georgia, serif'; g.textAlign = 'center'; g.fillText(n, w / 2, 66); }));
const signM = signT.map(t => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.35, 0.33, 0.3), roughness: 0.6 }));

// everything that repeats is drawn as instances, to keep phones smooth
const batches = new Map(), tmp = new THREE.Object3D();
function put(key, geo, m, matrix, color) {
  if (!batches.has(key)) batches.set(key, { geo, m, list: [] });
  batches.get(key).list.push([matrix, color]);
}
const G = {
  shelf: new THREE.BoxGeometry(BW - 0.3, 0.024, SHELF),
  back: new THREE.BoxGeometry(BW - 0.03, 2.3, 0.05), sign: new THREE.BoxGeometry(BW - 0.1, 0.34, 0.09),
  cloth: new THREE.BoxGeometry(TL, 0.75, 0.6), top: new THREE.BoxGeometry(TL + 0.04, 0.025, 0.64), step: new THREE.BoxGeometry(TL - 0.1, 0.13, 0.2), side: new THREE.BoxGeometry(0.04, 2.3, BD - 0.02),
  b0: new THREE.BoxGeometry(0.075, 0.11, 0.04), b1: new THREE.CylinderGeometry(0.036, 0.042, 0.13, 14), b2: new THREE.SphereGeometry(0.052, 14, 10),
  cap: new THREE.CylinderGeometry(0.018, 0.018, 0.042, 10), gift: new THREE.BoxGeometry(0.13, 0.17, 0.09), arm: new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), lamp: new THREE.CylinderGeometry(0.035, 0.055, 0.12, 12), bulb: new THREE.CircleGeometry(0.045, 12)
};
const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.25, envMapIntensity: 1.5 });
const giftM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
const juice = ['#e0a33c', '#c9566b', '#f0d9a8', '#6d3416', '#8a6bc0', '#3e8f80', '#f4c6c0', '#b5262f'];
const place = (b, x, y, z, rx = 0, ry = 0, sx = 1, sz = 1) => {
  const c = Math.cos(b.ry), s = Math.sin(b.ry);
  tmp.position.set(b.x + x * c + z * s, y, b.z - x * s + z * c); tmp.rotation.set(rx, b.ry + ry, 0, 'YXZ'); tmp.scale.set(sx, 1, sz); tmp.updateMatrix(); return tmp.matrix.clone();
};
for (const b of booths) {
  const k = (b.n * 7 + Math.floor(b.n / 3)) % 5, nm = (b.n * 3 + Math.floor(b.n / 10)) % names.length; b.look = k; b.name = names[nm];
  put('back' + k, G.back, backs[k], place(b, 0, 1.15, -b.d + 0.03, 0, 0, b.w / BW));
  put('sign' + nm, G.sign, signM[nm], place(b, 0, 2.45, -b.d + 0.06, 0, 0, b.w / BW));
  put('cloth' + k, G.cloth, cloths[k], place(b, TX, 0.375, -0.36, 0, 0, b.tl / TL));
  // white partitions: one between neighbours, and one at each end of a row
  const wx = Math.cos(b.ry) * b.w / 2, mid = -b.d / 2;
  put('side', G.side, panelM, place(b, -wx, 1.15, mid, 0, 0, 1, b.d / BD));
  if (!booths.some(o => o.area === b.area && o.ry === b.ry && Math.abs(o.x - o.w / 2 - b.x - b.w / 2) < 0.01)) put('side', G.side, panelM, place(b, wx, 1.15, mid, 0, 0, 1, b.d / BD));
  put('top', G.top, panelM, place(b, TX, 0.762, -0.36, 0, 0, b.tl / TL));
  put('step', G.step, panelM, place(b, TX, 0.84, -0.54, 0, 0, b.tl / TL));
  for (const sx of [-0.5, 0.5]) {
    put('arm', G.arm, metal, place(b, sx, 2.66, -b.d + 0.24, Math.PI / 2)); put('lamp', G.lamp, black, place(b, sx, 2.62, -b.d + 0.44, 0.35)); put('bulb', G.bulb, glow('#fff0cf', 3), place(b, sx, 2.556, -b.d + 0.46, Math.PI / 2));
  }
  for (const [row, y, z, n] of [[0, 0.775, -0.2, b.w > BW ? 10 : 7], [1, 0.905, -0.54, b.w > BW ? 10 : 7]]) for (let i = 0; i < n; i++) {
    if (rnd() < 0.1) continue;
    const x = TX - b.tl / 2 + 0.11 + i * 0.16 + rnd() * 0.02, t = Math.floor(rnd() * 3), hh = [0.055, 0.065, 0.048][t];
    put('b' + t, G['b' + t], glass, place(b, x, y + hh, z, 0, rnd() * 0.5), col(pick(juice)));
    put('cap', G.cap, gold, place(b, x, y + hh * 2 + 0.018, z));
  }
  // two shelves on the back wall, below the logo
  for (const y of SHELVES) {
    put('shelf', G.shelf, panelM, place(b, 0, y, -b.d + 0.055 + SHELF / 2, 0, 0, b.w / BW));
    const n = Math.floor((b.w - 0.42) / 0.17);
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * 0.17, t = Math.floor(rnd() * 3), hh = [0.055, 0.065, 0.048][t], z = -b.d + 0.055 + SHELF / 2;
      put('b' + t, G['b' + t], glass, place(b, x, y + 0.012 + hh, z, 0, rnd() * 0.5), col(pick(juice)));
      put('cap', G.cap, gold, place(b, x, y + 0.03 + hh * 2, z));
    }
  }
  for (const x of [TX - b.tl / 2 + 0.08, TX + b.tl / 2 - 0.08]) if (rnd() < 0.8) put('gift', G.gift, giftM, place(b, x, 0.86, -0.36, 0, 0.3), col(looks[(k + 1) % 5][1]));
}

// ---- people: simple figures in everyday Gulf and casual dress
const people = new THREE.Group(); scene.add(people);
const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 18);
const P = {
  robe: lathe([[0, 0.02], [0.23, 0.02], [0.2, 0.5], [0.17, 0.95], [0.2, 1.25], [0.21, 1.38], [0.1, 1.47], [0.055, 1.5], [0, 1.5]]),
  legs: lathe([[0, 0], [0.12, 0], [0.13, 0.5], [0.16, 0.9], [0, 0.92]]), shirt: lathe([[0, 0.84], [0.17, 0.85], [0.17, 1.05], [0.21, 1.32], [0.18, 1.4], [0.06, 1.48], [0, 1.49]]),
  head: new THREE.SphereGeometry(0.105, 18, 14), hair: new THREE.SphereGeometry(0.115, 18, 12, 0, 7, 0, 1.5),
  scarf: lathe([[0, 1.79], [0.07, 1.775], [0.122, 1.7], [0.13, 1.6], [0.14, 1.5], [0.2, 1.36], [0, 1.36]]),
  ring: new THREE.TorusGeometry(0.112, 0.011, 8, 24), arm: new THREE.CylinderGeometry(0.045, 0.038, 0.56, 8), hand: new THREE.SphereGeometry(0.042, 8, 6), bag: new THREE.BoxGeometry(0.24, 0.28, 0.1)
};
const softM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
const pb = new Map();
const pput = (key, geo, m, c) => { if (!pb.has(key)) pb.set(key, { geo, m: softM, list: [] }); pb.get(key).list.push([m.clone(), c]); };
const root = new THREE.Object3D(), part = new THREE.Object3D(), M = new THREE.Matrix4();
function person(x, z, ry, kind, reach) {
  const s = kind === 1 ? 0.93 + rnd() * 0.05 : 0.98 + rnd() * 0.07;
  root.position.set(x, 0, z); root.rotation.set(0, ry, 0); root.scale.setScalar(s); root.updateMatrix();
  const at = (px, py, pz, rx = 0, rz = 0) => { part.position.set(px, py, pz); part.rotation.set(rx, 0, rz); part.updateMatrix(); return M.multiplyMatrices(root.matrix, part.matrix); };
  const sk = col(pick(skin));
  const main = kind === 0 ? col(pick(['#f7f5ef', '#f7f5ef', '#e8dfcf'])) : kind === 1 ? col(pick(['#16151a', '#16151a', '#3c2a35', '#4b3b52'])) : col(pick(['#7d2f3a', '#2f5d73', '#c9772e', '#e6e0d4', '#4c6b4f', '#27303f']));
  if (kind < 2) pput('robe', P.robe, at(0, 0, 0), main); else { pput('legs', P.legs, at(0, 0, 0), col(pick(['#23262f', '#3a4a63', '#6a5846']))); pput('shirt', P.shirt, at(0, 0, 0), main); }
  pput('head', P.head, at(0, 1.62, 0.015), sk);
  if (kind === 0) { pput('scarf', P.scarf, at(0, 0, -0.05), col(rnd() < 0.7 ? '#fbfaf6' : '#d9b9b0')); pput('ring', P.ring, at(0, 1.72, -0.035, Math.PI / 2 - 0.12), col('#121114')); } else if (kind === 1) pput('scarf', P.scarf, at(0, 0, -0.045), main); else pput('hair', P.hair, at(0, 1.635, -0.012, -0.3), col(pick(['#1b1512', '#2d1c12'])));
  for (const k of [-1, 1]) {
    const f = reach && k > 0 ? -0.95 : -0.12 - rnd() * 0.2;
    pput('arm', P.arm, at(k * 0.215, 1.34 - 0.27 * Math.cos(f), -0.27 * Math.sin(f), f, k * 0.09), main);
    pput('hand', P.hand, at(k * 0.24, 1.34 - 0.57 * Math.cos(f), -0.57 * Math.sin(f)), sk);
    if (!reach && k > 0 && rnd() < 0.4) pput('bag', P.bag, at(k * 0.26, 0.58, 0.1), col(pick(['#d9a54c', '#f6efe2', '#8d2440'])));
  }
}
for (const b of booths) {
  const c = Math.cos(b.ry), s = Math.sin(b.ry), at = (x, z) => [b.x + x * c + z * s, b.z - x * s + z * c];
  let p = at(rnd() * 0.7 - 0.35, -0.98); person(p[0], p[1], b.ry, pick([0, 1, 2, 2]), rnd() < 0.5);
  if (rnd() < 0.62) { p = at(rnd() * 1.1 - 0.75, 0.42 + rnd() * 0.12); person(p[0], p[1], b.ry + Math.PI + rnd() * 0.5 - 0.25, pick([0, 1, 1, 2]), rnd() < 0.6); }
}
for (const [x, z, r, k] of [[0.75, -3.4, 0.4, 0], [0.95, -2.7, 2.8, 1], [-0.85, -2.2, 0.1, 1], [-0.85, 2.6, 3, 0], [0.8, 3.2, 3.3, 2], [12.3, -2.6, 1.5, 1], [12.35, -2, 1.6, 0], [12.2, 2.3, 1.5, 2], [12.3, 2.95, 1.4, 1], [-12.4, -1.1, 1.6, 0], [-12.3, -1.9, 1.2, 1], [-12.4, 1.7, 1.8, 2]]) person(x, z, r, k, false);

function flush(map, parent) {
  for (const { geo, m, list } of map.values()) {
    const i = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach(([mx, c], n) => { i.setMatrixAt(n, mx); if (c) i.setColorAt(n, c); });
    i.castShadow = i.receiveShadow = true; i.frustumCulled = false; parent.add(i);
  }
}
flush(batches, scene);
flush(pb, people);

// welcome banner beside the entrance
{
  const t = paint(400, 900, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a1230'); q.addColorStop(1, '#d9763a'); g.fillStyle = q; g.fillRect(0, 0, w, h); bottleArt(g, w / 2, 600, 1.9, '#ffe9cf'); g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.font = '400 50px Georgia,serif'; g.fillText('Welcome to', w / 2, 150); g.font = '700 84px Georgia,serif'; g.fillText('Khayalie', w / 2, 245); g.font = '400 42px Georgia,serif'; g.fillText('Perfume Event', w / 2, 315); });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide });
  for (const x of [2.95]) { const o = plane(0.85, 1.95, m, x, 1.0, -HZ + 0.9, 0); o.castShadow = true; box(0.9, 0.06, 0.25, metal, x, 0.03, -HZ + 0.9); }
}
// booth tags with number and price: green is free, purple is a free premium booth, grey is booked, orange is the one chosen
const booked = new Set(window.BOOKING.booked), premium = new Set(window.BOOKING.premiumBooths);
const priceOf = b => premium.has(b.n) ? window.BOOKING.premiumPrice : window.BOOKING.price;
const nums = new THREE.Group(); nums.visible = !film; scene.add(nums);
const wide = portrait();   // on a phone the number sits beside the price, so rows do not cover each other
const badge = (b, back, ink) => {
  const sold = booked.has(b.n);
  return wide ? paint(300, 112, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = back; g.fillRect(0, 0, 110, h);
    g.textAlign = 'center'; g.fillStyle = ink; g.font = '700 74px Arial'; g.fillText(b.n, 55, 83);
    g.fillStyle = sold ? '#6d6661' : '#24120f'; g.font = `700 ${sold ? 46 : 64}px Arial`; g.fillText(sold ? 'Booked' : priceOf(b), 205, sold ? 72 : 79, 178);
  }) : paint(320, 190, (g, w, h) => {
    g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(8, 108, w - 16, 74);
    g.textAlign = 'center'; g.fillStyle = ink; g.font = '700 92px Arial'; g.fillText(b.n, w / 2, 88);
    g.fillStyle = sold ? '#6d6661' : '#24120f'; g.font = '700 58px Arial'; g.fillText(sold ? 'Booked' : 'AED ' + priceOf(b), w / 2, 166, w - 28);
  });
};
for (const b of booths) {
  b.mark = booked.has(b.n) ? badge(b, '#6d6661', '#ffffff') : badge(b, premium.has(b.n) ? '#6a2c91' : '#137a45', '#ffffff');
  b.markOn = badge(b, '#e9a23b', '#24120f');
  const s = b.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: b.mark, toneMapped: false }));
  s.position.set(b.x, 3.2, b.z - Math.cos(b.ry) * ((wide ? 0.05 : 0.75) + b.d - BD));
  nums.add(s);
}
// full size from above, smaller when standing among the booths
const sizeTags = above => { for (const b of booths) { const k = above ? 1 : 0.45; b.sprite.scale.set((wide ? 2.75 : 1.85) * k, (wide ? 1.03 : 1.1) * k, 1); b.sprite.position.y = above ? 3.2 : 3; } };
let chosen = null;
function choose(b) {
  if (chosen) chosen.sprite.material.map = chosen.mark;
  chosen = b; if (b) b.sprite.material.map = b.markOn;
}

// one entrance and one exit for visitors. The other two doors are for emergencies only.
function doorSign(text, x, side, back) {
  const t = paint(text.length * 34 + 60, 88, (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 54px Arial'; g.textAlign = 'center'; g.fillText(text, w / 2, 63); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false })), k = (portrait() ? 0.85 : 0.62) * (text.length > 10 ? 0.68 : 1);
  s.scale.set(k * t.image.width / t.image.height, k, 1);
  if (portrait()) s.center.set(side < 0 ? 0 : 1, 0.5);
  else if (x < -10) s.center.set(0.2, 0.5); // keeps the corner sign clear of the end wall
  // the two main-side signs sit clear of the tags on booths 5, 13 and 14
  const main = side < 0;
  s.position.set(main && portrait() ? (x > 0 ? 0.75 : -0.75) : x, main && !portrait() && x < 0 ? 4 : 3.25, side * (HZ - 0.35)); scene.add(s);
}
doorSign('Entrance', 1.75, -1, '#1257b8'); doorSign('Emergency exit', -1.75, -1, '#4a4441');
doorSign('Exit', -2.1, 1, '#8d1d1d'); doorSign('Emergency exit', -12.2, 1, '#4a4441');

// measurements drawn on one end booth, shown in the Sizes view
const sizes = new THREE.Group(); sizes.visible = false; scene.add(sizes);
const SB = booths.find(b => b.area === 'left island' && b.ry === 0);
{
  sizes.position.set(SB.x, 0, SB.z);
  const ink = { booth: '#ffb638', table: '#5fe0d0' };
  const bar = (a, b, m, t = 0.018) => {
    const d = [0, 1, 2].map(i => Math.max(Math.abs(b[i] - a[i]), t)), o = new THREE.Mesh(new THREE.BoxGeometry(...d), m);
    o.position.set(...a.map((v, i) => (v + b[i]) / 2)); o.renderOrder = 10; sizes.add(o);
  };
  // a to b is the measured line, tick is the axis of its end marks, at is where the label sits
  const dim = (a, b, tick, text, kind, at) => {
    const m = new THREE.MeshBasicMaterial({ color: col(ink[kind]), toneMapped: false, depthTest: false, transparent: true });
    bar(a, b, m);
    for (const e of [a, b]) { const p = [...e], q = [...e]; p[tick] -= 0.07; q[tick] += 0.07; bar(p, q, m); }
    let ratio = 1;
    const t = paint(640, 96, (g, w, h) => {
      g.font = '700 54px Arial'; const tw = g.measureText(text).width + 44; ratio = tw / h;
      g.canvas.width = Math.ceil(tw); g.font = '700 54px Arial';
      g.fillStyle = '#24120f'; g.fillRect(0, 0, tw, h); g.fillStyle = ink[kind]; g.fillRect(0, 0, 10, h);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, tw / 2 + 4, 67);
    });
    const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false, depthTest: false })); l.renderOrder = 11;
    const k = portrait() ? 0.2 : 0.15; l.scale.set(k * ratio, k, 1); l.position.set(...at); sizes.add(l);
  };
  const h = BW / 2;
  dim([-h, 0.02, 0.3], [h, 0.02, 0.3], 2, 'Booth width 2 m', 'booth', [0, 0.02, 0.5]);
  dim([-h - 0.3, 0.02, -BD], [-h - 0.3, 0.02, 0], 0, 'Booth depth 1.5 m', 'booth', [-h - 0.45, 0.02, -0.95]);
  dim([-h - 0.1, 0, -BD + 0.03], [-h - 0.1, 2.3, -BD + 0.03], 0, 'Back wall 2.3 m high', 'booth', [-h + 0.35, 1.95, -BD + 0.03]);
  dim([TX - TL / 2, 0.5, 0], [TX + TL / 2, 0.5, 0], 1, 'Table length 1.2 m', 'table', [TX, 0.3, 0]);
  dim([0.32, 0.78, -0.66], [0.32, 0.78, -0.06], 1, 'Table depth 0.6 m', 'table', [0.72, 0.98, -0.5]);
  dim([-h, 2.42, -BD + 0.02], [-h, 2.42, 0], 1, 'Partition 1.5 m deep', 'booth', [-h - 0.1, 2.6, -0.35]);
  dim([-h + 0.15, 1.52, -BD + 0.22], [h - 0.15, 1.52, -BD + 0.22], 1, 'Shelves 1.7 m × 15 cm', 'table', [0.15, 1.68, -BD + 0.22]);
  dim([0.32, 0, 0], [0.32, 0.775, 0], 0, 'Table height 0.78 m', 'table', [0.82, 0.55, 0]);
}

// the customer's own booth: their name, colour and logo drawn over the sample design
const mine = new THREE.Group(); mine.visible = false; scene.add(mine);
const shades = { Maroon: ['#5a1230', '#b04560'], Green: ['#12403a', '#4a9382'], Brown: ['#3b1d14', '#b87536'], Purple: ['#2b2350', '#7d63ad'], Blue: ['#10294f', '#4a7ab8'], Black: ['#0d0d10', '#4b4a50'], Cream: ['#dccbb0', '#f6eee0'] };
const design = { name: '', shade: 'Maroon', logo: null };
{
  const own = (geo, x, y, z) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 })); o.position.set(x, y, z); o.receiveShadow = true; mine.add(o); return o; };
  mine.userData.wall = own(new THREE.PlaneGeometry(BW - 0.05, 2.28), 0, 1.15, -BD + 0.065);
  mine.userData.sign = own(new THREE.BoxGeometry(BW - 0.08, 0.36, 0.11), 0, 2.45, -BD + 0.06);
  mine.userData.cloth = own(new THREE.BoxGeometry(TL + 0.012, 0.745, 0.612), TX, 0.374, -0.36);
}
const fit = (g, text, max, size) => { do g.font = `700 ${size}px Georgia, serif`; while (g.measureText(text).width > max && (size -= 4) > 16); return size; };
function dress() {
  const [deep, light] = shades[design.shade], pale = design.shade === 'Cream', ink = pale ? '#4a2f18' : '#fff4e2', name = design.name.trim() || 'Your shop name', { wall, sign, cloth } = mine.userData;
  for (const o of [wall, sign]) if (o.material.map) o.material.map.dispose();
  wall.material.map = paint(chosen ? 512 * chosen.w : 1024, 1200, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w * 0.4, h); q.addColorStop(0, light); q.addColorStop(1, deep); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    if (design.logo) { const k = Math.min(680 / design.logo.width, 220 / design.logo.height), a = design.logo.width * k, b = design.logo.height * k; g.drawImage(design.logo, (w - a) / 2, 140 - b / 2, a, b); }
    else bottleArt(g, w / 2, 145, 1.15, ink);
    g.fillStyle = ink; fit(g, name, w - 140, 96); g.fillText(name, w / 2, 352);
  });
  sign.material.map = paint(chosen ? 512 * chosen.w : 1024, 192, (g, w, h) => { g.fillStyle = '#fffaf1'; g.fillRect(0, 0, w, h); g.fillStyle = pale ? '#4a2f18' : deep; g.textAlign = 'center'; const z = fit(g, name, w - 80, 112); g.fillText(name, w / 2, h / 2 + z * 0.33); });
  sign.material.emissive.setRGB(0.3, 0.29, 0.27); sign.material.emissiveMap = sign.material.map;
  cloth.material.color.copy(col(deep));
  for (const o of [wall, sign]) o.material.needsUpdate = true;
  if (chosen) {
    const k = chosen.w / BW; wall.scale.x = sign.scale.x = k; cloth.scale.x = chosen.tl / TL; wall.position.z = -chosen.d + 0.065; sign.position.z = -chosen.d + 0.06;
    mine.position.set(chosen.x, 0, chosen.z); mine.rotation.y = chosen.ry; }
}

// ---- cameras
const orbit = new THREE.OrbitControls(camera, canvas);
orbit.enableDamping = true; orbit.maxPolarAngle = 1.5; orbit.minDistance = 1.2; orbit.maxDistance = 62;
// people step aside in the Sizes view so the measurements stay readable
let wantPeople = true, wantNums = true;
const showPeople = () => { people.visible = wantPeople && mode !== 'sizes' && mode !== 'mine'; nums.visible = !film && wantNums && mode !== 'sizes' && mode !== 'mine'; sizeTags(mode === 'top'); renderer.shadowMap.needsUpdate = true; };
let mode = '', yaw = 0, pitch = 0, tour = 0, fly = null;
const dir = new THREE.Vector3();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const path = new THREE.CatmullRomCurve3([[1.7, -7.3], [1.9, -6.2], [3.2, -5.5], [6, -5.5], [10.2, -5.3], [11.3, -3], [10.6, -0.3], [7, 0], [0, 0], [-6, 0], [-10.3, 0.3], [-11.3, 2.8], [-10, 5.4], [-5, 5.5], [2, 5.5], [6.5, 5.4], [10, 4.6], [10.3, 1.4], [8.6, 0]].map(p => V(p[0], 1.65, p[1])), false, 'centripetal');
const smooth = x => x * x * (3 - 2 * x);
function tourAt(u) {
  u = Math.min(Math.max(u, 0), 1);
  const p = path.getPointAt(u), a = path.getPointAt(Math.min(u + 0.045, 1));
  camera.position.copy(p);
  dir.copy(a).sub(p); if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize();
  const end = smooth(Math.min(Math.max((u - 0.93) / 0.07, 0), 1));
  const side = Math.sin(u * 34) * 0.42 * (1 - end);
  dir.applyAxisAngle(V(0, 1, 0), side); dir.lerp(V(1, 0.04, 0), end); dir.y -= 0.06 * (1 - end);
  camera.lookAt(p.clone().add(dir));
}
const views = {
  top: () => portrait() ? [V(-38, 40, 0.01), V(-1.8, 0, 0)] : [V(-10, 21.5, 23.5), V(1, 0, 0.2)],
  door: () => [V(1.75, 1.7, -7.7), V(-0.3, 1.45, -2)],
  aisle: () => [V(-10.4, 1.75, 0), V(0, 1.4, 0)],
  booth: () => [V(5.0, 1.62, 1.0), V(4.4, 1.35, -1.9)],
  sizes: () => portrait() ? [V(SB.x - 1.6, 2.2, SB.z + 3.8), V(SB.x - 0.3, 1.0, SB.z - 0.4)] : [V(SB.x - 1.5, 2.1, SB.z + 3.5), V(SB.x + 0.2, 1.05, SB.z - 0.4)],
  mine: () => { const b = chosen || booths[0], c = Math.cos(b.ry), low = portrait() ? 0.1 : 1.2; return [V(b.x + (portrait() ? 0.2 : 0.7) * c, 1.65, b.z + ((portrait() ? 2.6 : 2.3) + (b.w - BW) * 0.6) * c), V(b.x + (portrait() ? 0 : 0.55) * c, low, b.z - 0.8 * c)]; },
  stage: () => [V(6.8, 1.75, 0), V(14, 1.95, 0)]
};
const hint = t => { $('hint').textContent = t; $('hint').style.display = t ? 'block' : 'none'; };
function go(name, cut) {
  mode = name; document.body.classList.toggle('mine', name === 'mine'); mine.visible = name === 'mine' || mine.userData.kept;
  sizes.visible = name === 'sizes'; showPeople();
  for (const b of document.querySelectorAll('nav [id^=v-]')) b.setAttribute('aria-pressed', b.id === 'v-' + name);
  const free = name === 'walk'; $('stick').style.display = free ? 'block' : 'none';
  orbit.enabled = !free && name !== 'tour';
  camera.fov = name === 'top' ? 45 : portrait() ? 78 : 62; camera.updateProjectionMatrix();
  hint(free ? (matchMedia('(pointer:coarse)').matches ? 'Use the circle to walk, drag to look' : 'Use the arrow keys to walk, drag to look') : ''); 
  fly = null;
  if (name === 'tour') { tour = 0; return; }
  if (free) { camera.position.set(1.5, 1.65, -7.2); yaw = Math.PI; pitch = -0.03; return; }
  const [p, t] = views[name]();
  orbit.maxDistance = name === 'top' ? 62 : 6;
  if (cut || matchMedia('(prefers-reduced-motion:reduce)').matches) { camera.position.copy(p); orbit.target.copy(t); orbit.update(); }
  else fly = { a: camera.position.clone(), b: p, c: orbit.target.clone(), d: t, k: 0 };
}
for (const n of ['top', 'door', 'aisle', 'booth', 'sizes', 'stage', 'walk', 'tour']) $('v-' + n).onclick = () => go(n);
$('t-people').onclick = e => { wantPeople = !wantPeople; e.currentTarget.setAttribute('aria-pressed', wantPeople); showPeople(); };
$('t-num').onclick = e => { wantNums = !wantNums; e.currentTarget.setAttribute('aria-pressed', wantNums); showPeople(); };
renderer.shadowMap.autoUpdate = false;
const shadowDirty = () => { renderer.shadowMap.needsUpdate = true; };

// walking: keys, drag to look, and a thumb circle on phones
const keys = {}, stick = { x: 0, y: 0 };
addEventListener('keydown', e => { if (dlg.open || /INPUT|SELECT/.test(e.target.tagName)) return; keys[e.key.toLowerCase()] = 1; if (mode === 'walk' && e.key.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
let drag = null, down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (mode === 'walk') { drag = [e.pointerId, e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => { if (drag && drag[0] === e.pointerId) { yaw += (e.clientX - drag[1]) * 0.0045; pitch = Math.max(-1, Math.min(0.8, pitch + (e.clientY - drag[2]) * 0.0035)); drag = [e.pointerId, e.clientX, e.clientY]; } });
canvas.addEventListener('pointerup', e => { drag = null; if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) tap(e); down = null; });
canvas.addEventListener('pointercancel', () => { drag = down = null; });
const S = $('stick'), knob = S.firstElementChild;
const moveStick = e => { const r = S.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; knob.style.transform = `translate(${stick.x * 32}px,${stick.y * 32}px)`; };
S.addEventListener('pointerdown', e => { S.setPointerCapture(e.pointerId); moveStick(e); });
S.addEventListener('pointermove', e => { if (S.hasPointerCapture(e.pointerId)) moveStick(e); });
for (const t of ['pointerup', 'pointercancel']) S.addEventListener(t, () => { stick.x = stick.y = 0; knob.style.transform = ''; });
const solid = booths.map(b => { const d = Math.cos(b.ry); return [b.x - b.w / 2 - 0.1, b.x + b.w / 2 + 0.1, Math.min(b.z, b.z - d * b.d) - 0.15, Math.max(b.z, b.z - d * b.d) + 0.15]; });
solid.push([-0.45, 0.45, -HZ, -HZ + 0.95], [-0.45, 0.45, HZ - 0.95, HZ]);
const free = (x, z) => Math.abs(z) < HZ - 0.35 && x > -HX + 0.35 && x < HX - 0.6 && !solid.some(s => x > s[0] && x < s[1] && z > s[2] && z < s[3]);
function walk(dt) {
  const f = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 1 : 0) - stick.y, r = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + stick.x;
  yaw -= ((keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0)) * dt * 1.6;
  const sp = 2.1 * dt, sx = -Math.sin(yaw), cz = -Math.cos(yaw);
  const nx = camera.position.x + (sx * f - cz * r) * sp, nz = camera.position.z + (cz * f + sx * r) * sp;
  if (free(nx, camera.position.z)) camera.position.x = nx;
  if (free(camera.position.x, nz)) camera.position.z = nz;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}
// tap a booth to see what it is
const ray = new THREE.Raycaster(), hits = new THREE.Group();
for (const b of booths) { const h = new THREE.Mesh(new THREE.BoxGeometry(b.w, 2.6, b.d)); h.position.set(b.x, 1.3, b.z - Math.cos(b.ry) * b.d / 2); h.userData = b; h.updateMatrixWorld(); hits.add(h); }
hits.updateMatrixWorld(true);
function tap(e) {
  if (mode === 'mine') return;
  // a number badge wins over whatever is drawn behind it
  let b = null, near = 24;
  if (nums.visible) for (const o of booths) {
    dir.copy(o.sprite.position).project(camera); if (dir.z > 1) continue;
    const d = Math.hypot((dir.x + 1) / 2 * innerWidth - e.clientX, (1 - dir.y) / 2 * innerHeight - e.clientY);
    if (d < near) { near = d; b = o; }
  }
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const h = b ? null : ray.intersectObjects(hits.children)[0]; if (!b && !h) { closeCard(); return; }
  b = b || h.object.userData;
  choose(b);
  $('card').querySelector('h2').textContent = 'Booth ' + b.n + (booked.has(b.n) ? ' is booked' : ' is available');
  $('card').querySelector('p').textContent = `${premium.has(b.n) ? 'Premium booth on the central walkway. ' : ''}AED ${priceOf(b)} ${window.BOOKING.priceNote}. Booth ${b.w} m wide × ${b.d} m deep, ${b.area}. Table ${+b.tl.toFixed(1)} m long × 0.6 m deep × 0.78 m high. Two back shelves, ${b.w - 0.3} m long × 15 cm deep. Partitions and back wall 2.3 m high.`;
  $('pick').hidden = $('see').hidden = booked.has(b.n);
  $('card').style.display = 'block';
}
const closeCard = () => { $('card').style.display = 'none'; };
$('shut').onclick = closeCard;

// see my booth: everything stays on the customer's own device
for (const [n, c] of Object.entries(shades)) {
  const o = document.createElement('button'); o.type = 'button'; o.id = 'shade-' + n.toLowerCase(); o.className = 'shade'; o.style.background = `linear-gradient(${c[1]},${c[0]})`; o.setAttribute('aria-label', n); o.setAttribute('aria-pressed', n === design.shade);
  o.onclick = () => { design.shade = n; for (const x of $('shades').children) x.setAttribute('aria-pressed', x === o); dress(); };
  $('shades').append(o);
}
const showMine = () => {
  if (!chosen || booked.has(chosen.n)) { const free = booths.find(b => !booked.has(b.n)); if (!free) return; choose(free); }
  closeCard(); mine.userData.kept = true; $('m-title').textContent = `Your booth ${chosen.n}, AED ${priceOf(chosen)}`; dress(); go('mine');
};
$('see').onclick = showMine; $('v-mine').onclick = showMine;
$('m-name').addEventListener('input', () => { design.name = $('m-name').value; $('b-shop').value = design.name; dress(); });
$('m-logo').addEventListener('change', () => {
  const f = $('m-logo').files[0]; $('m-err').hidden = true; if (!f) { design.logo = null; dress(); return; }
  const url = URL.createObjectURL(f), i = new Image();
  i.onload = () => { design.logo = i; dress(); URL.revokeObjectURL(url); };
  i.onerror = () => { $('m-err').hidden = false; URL.revokeObjectURL(url); };
  i.src = url;
});
$('m-back').onclick = () => go('top'); $('m-book').onclick = () => openBooking();

// booking: the form writes a WhatsApp message, and the shop sends it from its own phone
const form = $('form'), dlg = $('book');
for (const b of booths) if (!booked.has(b.n)) $('b-booth').add(new Option(`Booth ${b.n}, ${premium.has(b.n) ? 'premium' : 'standard'}, ${b.w} × ${b.d} m, AED ${priceOf(b)}`, b.n));
const openBooking = () => { closeCard(); if (chosen && !booked.has(chosen.n)) $('b-booth').value = chosen.n; ready(); dlg.showModal(); };
function ready() {
  const v = id => $(id).value.trim(), wa = String(window.BOOKING.whatsapp).replace(/\D/g, '');
  const text = ['Hello GetGo Advertising, I want to book a booth at the Khayalie perfume event.', '',
    `Trade licence number: ${v('b-lic')}`, `Licence issued in: ${v('b-place')}`, `Licence expiry: ${v('b-exp')}`,
    `Booth: ${v('b-booth')} (${booths[v('b-booth') - 1].w} × ${booths[v('b-booth') - 1].d} m)`, `Price shown: AED ${priceOf(booths[v('b-booth') - 1])} ${window.BOOKING.priceNote}`,
    `Shop: ${v('b-shop')}`, `Name: ${v('b-name')}`, `Phone: ${v('b-phone')}`, `We sell: ${v('b-sell')}`, mine.userData.kept && `Booth design: ${design.shade}, sign "${design.name.trim() || v('b-shop')}"${design.logo ? ', I will send my logo' : ''}`,
    v('b-web') && `Instagram or website: ${v('b-web')}`, '', 'I am sending a copy of my trade licence in this chat.'].filter(x => x !== false && x !== undefined && x !== null).filter((x, i, a) => x || i === 1 || i === a.length - 2).join('\n');
  $('price').textContent = `Booth ${v('b-booth')}, ${booths[v('b-booth') - 1].w} × ${booths[v('b-booth') - 1].d} m: AED ${priceOf(booths[v('b-booth') - 1])} ${window.BOOKING.priceNote}.`;
  $('send').href = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : '#';
  $('send').hidden = !wa; $('soon').hidden = !!wa;
}
form.addEventListener('input', () => { $('sent').hidden = true; ready(); });
form.addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
$('b-booth').addEventListener('change', () => { choose(booths[$('b-booth').value - 1]); if (mine.userData.kept) { $('m-title').textContent = `Your booth ${chosen.n}, AED ${priceOf(chosen)}`; dress(); if (mode === 'mine') go('mine'); } });
$('send').addEventListener('click', e => { ready(); if (!form.reportValidity()) { e.preventDefault(); return; } $('sent').hidden = false; });
$('v-book').onclick = openBooking; $('pick').onclick = openBooking; $('b-close').onclick = () => dlg.close();

function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
go(film ? 'tour' : 'top', true); shadowDirty();
const TOUR = 62; let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min((t - last) / 1000 || 0, 0.05); last = t;
  if (mode === 'walk') walk(dt);
  else if (mode === 'tour') { tour += dt / TOUR; tourAt(tour); if (tour >= 1) go('top'); }
  else if (fly) { fly.k = Math.min(1, fly.k + dt / 1.5); const e = smooth(fly.k); camera.position.lerpVectors(fly.a, fly.b, e); orbit.target.lerpVectors(fly.c, fly.d, e); camera.lookAt(orbit.target); if (fly.k === 1) { fly = null; orbit.update(); } }
  else orbit.update();
  inside.visible = camera.position.y < H;
  renderer.render(scene, camera);
}
$('load').remove();
if (film) window.film = { tour(u) { inside.visible = true; tourAt(u); renderer.render(scene, camera); }, view(n) { go(n, true); inside.visible = camera.position.y < H; renderer.render(scene, camera); }, look(p, t, fov) { camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...p); camera.lookAt(...t); inside.visible = p[1] < H; renderer.render(scene, camera); }, booths: booths.length };
else requestAnimationFrame(frame);
}
