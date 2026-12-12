// doc02 (Shackleton) base engine; the old Palomares P0 shot functions below are unused. Canvas 2D documentary engine: photos with camera moves, labels, maps, number cards, grade.
// Contract with runner/render_chunk.py: window.ready = true once assets load; window.render(t) draws frame at t seconds.
'use strict';
const W = 1920, H = 1080;
const cv = document.getElementById('c'); let ctx = cv.getContext('2d'); const ctx0 = ctx;
const ACC = '#ff6a1a';
const CAM = { s: 1, dx: 0, dy: 0 }; let T = 0;   // per-shot camera (sub-cuts, punches), global clock                      // accent: warning orange
const VO = 1.0;                             // voice starts 1.0 s into the video
const DUR = 55.0;

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const easeOut = k => { k = clamp(k); return 1 - Math.pow(1 - k, 3); };
const prog = (t, a, b) => clamp((t - a) / (b - a));
const fadeIO = (t, a, b, f = 0.5) => Math.min(prog(t, a, a + f), 1 - prog(t, b - f, b));
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

const IMG = {};
function load(name) { return new Promise(r => { const i = new Image(); i.onload = () => { IMG[name] = i; r(); }; i.onerror = () => { console.error('img ' + name); r(); }; i.src = 'img/' + name; }); }

// cover-fit an image, zoom s around focus (fx, fy) in 0..1 image coords
function photo(img, s, fx, fy, filter) {
  if (!img) return;
  s *= CAM.s; fx = clamp(fx + CAM.dx); fy = clamp(fy + CAM.dy);
  const base = Math.max(W / img.width, H / img.height) * s;
  const dw = img.width * base, dh = img.height * base;
  let x = W / 2 - fx * dw, y = H / 2 - fy * dh;
  x = clamp(x, W - dw, 0); y = clamp(y, H - dh, 0);
  ctx.save(); ctx.filter = filter || 'saturate(0.55) contrast(1.1) brightness(0.88) sepia(0.12)';
  ctx.drawImage(img, x, y, dw, dh); ctx.restore();
  return { x, y, k: base };   // to map image coords to screen
}
const toScreen = (P, u, v) => [P.x + u * P.k * 1, P.y + v * P.k * 1];

function text(s, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 500} ${o.size || 40}px ${o.font || 'Oswald'}`;
  ctx.fillStyle = o.color || '#f2efe8'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  if (o.spacing) ctx.letterSpacing = o.spacing + 'px';
  if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = o.shadow; }
  ctx.fillText(s, x, y); ctx.restore();
}
function tw(s, o) { ctx.save(); ctx.font = `${o.weight || 500} ${o.size || 40}px ${o.font || 'Oswald'}`; if (o.spacing) ctx.letterSpacing = o.spacing + 'px'; const w = ctx.measureText(s).width; ctx.restore(); return w; }

// boxed label with orange bar; reveal 0..1 wipes it in
function label(s, x, y, reveal, o = {}) {
  if (reveal <= 0) return;
  const size = o.size || 34, padX = 18, padY = 12;
  const w = tw(s, { size, spacing: 3 }) + padX * 2 + 8, h = size + padY * 2;
  const ww = w * easeOut(reveal);
  ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  ctx.beginPath(); ctx.rect(x, y, ww, h); ctx.clip();
  ctx.fillStyle = 'rgba(8,10,12,0.78)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ACC; ctx.fillRect(x, y, 6, h);
  text(s, x + padX + 8, y + padY + size * 0.86, { size, spacing: 3 });
  ctx.restore();
  if (o.point) {   // leader line to a point
    const k = easeOut(reveal);
    ctx.save(); ctx.strokeStyle = 'rgba(242,239,232,0.85)'; ctx.lineWidth = 2;
    const sx = x + (o.point[0] > x ? w : 0), sy = y + h / 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(lerp(sx, o.point[0], k), lerp(sy, o.point[1], k)); ctx.stroke();
    ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(o.point[0], o.point[1], 7 * k, 0, 7); ctx.fill();
    ctx.restore();
  }
}
// small credit line, bottom right
function credit(s, a) { text(s, W - 40, H - 34, { size: 20, font: 'Inter', weight: 400, align: 'right', alpha: 0.6 * a, color: '#d8d4cc' }); }
// location / date caption, bottom left, typewriter
function caption(s, t0, t, o = {}) {
  const n = Math.floor(clamp((t - t0) / (o.cps ? 1 / o.cps : 0.045), 0, s.length) + 0.0001);
  const sub = s.slice(0, Math.max(0, Math.floor((t - t0) / 0.045)));
  if (t < t0) return;
  text(sub, o.x || 80, o.y || H - 90, { size: o.size || 34, font: 'Courier Prime', weight: 400, spacing: 2, alpha: o.alpha == null ? 1 : o.alpha, shadow: 8 });
}

// ---------- grade: vignette + grain ----------
const GRAIN = [];
function makeGrain() {
  for (let k = 0; k < 6; k++) {
    const g = document.createElement('canvas'); g.width = 480; g.height = 270;
    const gx = g.getContext('2d'), d = gx.createImageData(480, 270);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i * 0.37 + k * 9973) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    gx.putImageData(d, 0, 0); GRAIN.push(g);
  }
}
const DUST = Array.from({ length: 46 }, (_, i) => [rnd(i + 1), rnd(i + 51), 0.6 + rnd(i + 99) * 2.2, rnd(i + 151)]);
function grade(t) {
  ctx.save();
  for (const [x0, y0, r, sp] of DUST) {
    const x = ((x0 + t * 0.006 * (0.4 + sp)) % 1) * W, y = ((y0 - t * 0.01 * (0.3 + sp) + 10) % 1) * H;
    ctx.fillStyle = `rgba(255,248,235,${0.10 + 0.18 * sp})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  const lk = 0.5 + 0.5 * Math.sin(t * 0.23), lx = W * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.11)));
  ctx.globalCompositeOperation = 'screen';
  const lg = ctx.createRadialGradient(lx, -80, 0, lx, -80, 900); lg.addColorStop(0, `rgba(255,150,70,${0.10 * lk})`); lg.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(GRAIN[Math.floor(t * 24) % GRAIN.length], 0, 0, W, H); ctx.restore();
}
function flash(a, color = '255,255,255') { if (a > 0) { ctx.fillStyle = `rgba(${color},${clamp(a)})`; ctx.fillRect(0, 0, W, H); } }
function black(a) { if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(a)})`; ctx.fillRect(0, 0, W, H); } }

// ---------- map ----------
// view: centre lon/lat, span = degrees of longitude across the frame
// Web Mercator; view = {lon, lat, span} with span = degrees of longitude across the frame
const MX = lon => (lon + 180) / 360;
const MY = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; };
function proj(v, lon, lat) { const k = W / (v.span / 360); return [W / 2 + (MX(lon) - MX(v.lon)) * k, H / 2 + (MY(lat) - MY(v.lat)) * k]; }
const SAT_ORDER = ['atl', 'satl', 'wed', 'scotia', 'ei', 'sg', 'stro'];
function drawSat(v, bright) {
  ctx.fillStyle = '#05080b'; ctx.fillRect(0, 0, W, H);
  const k = W / (v.span / 360), vx0 = MX(v.lon) - W / 2 / k, vx1 = MX(v.lon) + W / 2 / k, vy0 = MY(v.lat) - H / 2 / k, vy1 = MY(v.lat) + H / 2 / k;
  const L = SAT_ORDER.map(n => ({ n, ...window.SAT[n] })).filter(l => IMG['sat_' + l.n] && l.x1 > vx0 && l.x0 < vx1 && l.y1 > vy0 && l.y0 < vy1);
  let use = null;   // finest single layer that covers the whole view and is not shrunk to a fraction
  for (let i = L.length - 1; i >= 0; i--) { const l = L[i], dens = l.w / (l.x1 - l.x0); if (l.x0 <= vx0 && l.x1 >= vx1 && l.y0 <= vy0 && l.y1 >= vy1 && k / dens >= 0.12) { use = [l]; break; } }
  ctx.save(); ctx.filter = `saturate(0.8) contrast(1.08) brightness(${bright || 0.74})`;
  for (const l of (use || L)) ctx.drawImage(IMG['sat_' + l.n], (l.x0 - MX(v.lon)) * k + W / 2, (l.y0 - MY(v.lat)) * k + H / 2, (l.x1 - l.x0) * k, (l.y1 - l.y0) * k);
  ctx.restore();
}
function mapLab(s, x, y, o = {}) { text(s, x, y, { size: o.size || 30, spacing: o.spacing == null ? 8 : o.spacing, weight: o.weight || 500, align: o.align || 'center', alpha: o.alpha == null ? 1 : o.alpha, color: o.color || '#f4f1ea', shadow: 14 }); }
function drawMap(v, o = {}) {
  drawSat(v, o.bright);
  if (o.sea) mapLab('MEDITERRANEAN SEA', ...proj(v, o.sea[0], o.sea[1]), { size: 28, spacing: 12, weight: 300, alpha: 0.75 * (o.seaA == null ? 1 : o.seaA), color: '#cfe0ea' });
}
// Lamplight-style red glow spot
function glow(x, y, r, a, pulse) {
  if (a <= 0) return;
  const rr = r * (1 + (pulse ? 0.12 * Math.sin(pulse * 5) : 0));
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
  g.addColorStop(0, `rgba(255,70,40,${0.95 * a})`); g.addColorStop(0.35, `rgba(232,24,15,${0.6 * a})`); g.addColorStop(1, 'rgba(232,24,15,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); ctx.restore();
}
function ring(x, y, a, col) {   // expanding radar rings
  for (let j = 0; j < 2; j++) {
    const ph = (T * 0.7 + j * 0.5 + (x % 97) / 97) % 1;
    ctx.save(); ctx.strokeStyle = `rgba(${col},${0.7 * a * (1 - ph)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 14 + ph * 70, 0, 7); ctx.stroke(); ctx.restore();
  }
}
function townDot(v, lon, lat, name, a) {
  if (a <= 0) return;
  const [x, y] = proj(v, lon, lat);
  ring(x, y, a, '242,239,232');
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#f2efe8'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(242,239,232,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke();
  ctx.restore();
  label(name, x + 30, y - 24, a, { size: 30 });
}
function parachute(x, y, s, a, sway) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(sway * 0.08); ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(242,239,232,0.9)'; ctx.fillStyle = 'rgba(242,239,232,0.92)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, -60, 38, Math.PI, 0); ctx.quadraticCurveTo(0, -48, -38, -60); ctx.fill();
  ctx.beginPath(); for (const dx of [-36, -12, 12, 36]) { ctx.moveTo(dx, -60); ctx.lineTo(0, -8); } ctx.stroke();
  ctx.fillStyle = '#c9c4ba'; ctx.beginPath(); ctx.roundRect(-7, -10, 14, 34, 6); ctx.fill();
  ctx.restore();
}
function marker(x, y, a, solid, txt) {
  if (a <= 0) return;
  glow(x, y, solid ? 54 : 40, a * (solid ? 1 : 0.7), T * 0.8);
  ring(x, y, a, '255,90,60');
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.stroke();
  if (solid) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
  ctx.restore();
  if (txt) text(txt, x, y + 50, { size: 24, spacing: 4, align: 'center', alpha: a, color: '#f4f1ea', shadow: 10 });
}

// ---------- scene data ----------
const PAL = [-1.797, 37.249];                       // Palomares
const BOMBS = [[-1.806, 37.233, 'BOMB 1'], [-1.840, 37.252, 'BOMB 2'], [-1.815, 37.272, 'BOMB 3'], [-1.70, 37.215, 'BOMB 4']];   // approximate, illustrative
const vWide = { lon: -2.0, lat: 37.3, span: 3.6 }, vNear = { lon: -1.77, lat: 37.235, span: 0.42 };
const lerpView = (a, b, k) => { const sp = Math.exp(lerp(Math.log(a.span), Math.log(b.span), k)), cs = Math.sqrt(CAM.s); return { lon: lerp(a.lon, b.lon, k) + CAM.dx * sp * 0.35, lat: lerp(a.lat, b.lat, k) - CAM.dy * sp * 0.2, span: sp / cs }; };

// ---------- shots ----------
// times are video seconds (voice word time + VO)
function shotOpen(t) {   // 0 - 4.9: black, date caption
  black(1);
  const a = fadeIO(t, 0.4, 5.0, 0.5);
  caption('17 JANUARY 1966', 0.6, t, { x: W / 2 - tw('17 JANUARY 1966', { size: 64, font: 'Courier Prime', spacing: 2 }) / 2, y: H / 2 + 10, size: 64, alpha: a });
  if (t > 2.2) text('ALMERÍA  ·  SPAIN', W / 2, H / 2 + 80, { size: 28, spacing: 10, weight: 300, align: 'center', alpha: a * prog(t, 2.2, 2.9) * 0.8 });
}
function shotValley(t) {   // 4.6 - 12.6
  const k = prog(t, 4.6, 12.6);
  const up = ease(prog(t, 8.4, 10.2));            // "looked up": tilt to the sky
  photo(IMG['valley.jpg'], lerp(1.10, 1.22, k), 0.5, lerp(0.62, 0.30, up));
  // the sky catches fire
  const f = ease(prog(t, 10.3, 11.6));
  if (f > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const fl = 0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 17);
    g.addColorStop(0, `rgba(255,110,30,${0.95 * f * fl})`); g.addColorStop(0.45, `rgba(255,70,20,${0.55 * f})`); g.addColorStop(0.8, `rgba(120,30,10,${0.2 * f})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  label('ALMANZORA VALLEY  ·  ALMERÍA', 80, H - 150, prog(t, 5.6, 6.4) * (1 - prog(t, 9.6, 10.0)), { size: 30 });
  credit('Photo: LBM1948 / Wikimedia Commons, CC BY-SA 4.0 (1985)', fadeIO(t, 5.2, 12.4));
  black(1 - prog(t, 4.6, 5.4));
  flash(prog(t, 11.9, 12.6) * 0.9, '255,170,110');
}
function shotRefuel(t) {   // 12.6 - 17.2
  const k = prog(t, 12.6, 17.2);
  const shake = t > 14.6 && t < 15.6 ? (1 - prog(t, 14.6, 15.6)) * 14 : 0;
  ctx.save(); ctx.translate(Math.sin(t * 90) * shake, Math.cos(t * 77) * shake);
  const P = photo(IMG['refuel.jpg'], lerp(1.05, 1.25, k), 0.55, 0.42);
  ctx.restore();
  const tanker = toScreen(P, 1386, 606), bomber = toScreen(P, 630, 874);
  const lab = 1 - prog(t, 14.4, 14.7);
  label('KC-135  TANKER', tanker[0] - 420, tanker[1] - 170, prog(t, 12.9, 13.5) * lab, { point: tanker });
  label('B-52  BOMBER', bomber[0] + 60, bomber[1] + 110, prog(t, 13.2, 13.8) * lab, { point: bomber });
  // altitude card
  const ca = prog(t, 13.4, 13.9) * (1 - prog(t, 16.6, 17.2));
  if (ca > 0) {
    const ft = Math.round(lerp(0, 31000, easeOut(prog(t, 13.4, 14.4))) / 100) * 100;
    text(ft.toLocaleString('en-US') + ' FT', W - 90, 150, { size: 72, weight: 600, align: 'right', alpha: ca, shadow: 12 });
    text('≈ 6 MILES UP', W - 92, 196, { size: 26, spacing: 6, weight: 300, align: 'right', alpha: ca * 0.85, shadow: 8 });
  }
  credit('Similar aircraft · USAF photo', fadeIO(t, 12.8, 14.5));
  // the collision
  flash((1 - prog(t, 14.62, 15.3)) * (t >= 14.62 ? 1 : 0));
  if (t > 14.62) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = prog(t, 14.62, 15.2); ctx.fillStyle = 'rgb(255,96,40)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; const gg = ctx.createRadialGradient(W * 0.6, H * 0.45, 0, W * 0.6, H * 0.45, W * 0.6); gg.addColorStop(0, `rgba(255,150,60,${0.55 * (1 - prog(t, 14.7, 16.8))})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H); ctx.restore();
    black(prog(t, 15.2, 17.2) * 0.55); }
}
function shotWreck(t) {   // 17.2 - 20.2
  const k = prog(t, 17.2, 20.2);
  photo(IMG['collision_recon.jpg'], lerp(1.15, 1.32, k), 0.48, 0.42, 'saturate(0.35) contrast(1.15) brightness(0.62) sepia(0.2)');
  // smoke darkening from top
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(10,8,6,0.65)'); g.addColorStop(0.6, 'rgba(10,8,6,0.1)'); g.addColorStop(1, 'rgba(10,8,6,0.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // falling burning debris: glowing embers with short trails
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 45; i++) {
    const sp = 120 + rnd(i) * 260, x0 = rnd(i + 50) * W, ph = rnd(i + 90) * 6;
    const y = ((t - 17.2 + ph) * sp) % (H + 200) - 100, x = x0 + Math.sin(t * 1.3 + i) * 30;
    const r = 3 + rnd(i + 7) * 7, al = 0.5 + rnd(i + 5) * 0.5;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 4); gr.addColorStop(0, `rgba(255,200,120,${al})`); gr.addColorStop(0.3, `rgba(255,110,30,${al * 0.6})`); gr.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,40,${al * 0.35})`; ctx.lineWidth = r * 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(t + i) * 6, y - sp * 0.12); ctx.stroke();
  }
  ctx.restore();
  label('RECONSTRUCTION', 80, 80, prog(t, 17.5, 18.1), { size: 26 });
  credit('3D reconstruction · Wikimedia Commons, CC0', fadeIO(t, 17.4, 20.0));
  black(1 - prog(t, 17.2, 17.5));
}
function shotMapDrop(t) {   // 20.2 - 24.0
  const z = ease(prog(t, 20.2, 22.4));
  const v = lerpView(vWide, { lon: -1.78, lat: 37.24, span: 0.9 }, z);
  drawMap(v, { sea: [-1.25, 37.0], seaA: 1 - z * 0.3 });
  text('SPAIN', ...proj(v, -2.75, 37.75), { size: 44, spacing: 24, weight: 300, alpha: 0.5 * (1 - z), align: 'center' });
  townDot(v, ...PAL, 'PALOMARES', prog(t, 21.0, 21.6));
  BOMBS.forEach((b, i) => {
    const t0 = 21.4 + i * 0.35, kk = prog(t, t0, t0 + 2.2);
    if (kk <= 0) return;
    const [x, y] = proj(v, b[0], b[1]);
    const yy = lerp(-120, y - 30, easeOut(kk));
    parachute(x, yy, 0.8, Math.min(1, kk * 4) * (1 - prog(kk, 0.92, 1)), Math.sin(t * 2 + i));
    if (kk > 0.9) marker(x, y, prog(kk, 0.9, 1), false);
  });
  black(1 - prog(t, 20.2, 20.6));
}
function shotBomb(t) {   // 24.0 - 32.2
  const k = prog(t, 24.0, 32.2);
  const dim = ease(prog(t, 26.6, 27.4));
  photo(IMG['b28.jpg'], lerp(1.06, 1.24, k), 0.42, 0.45, `saturate(${lerp(0.5, 0.2, dim)}) contrast(1.12) brightness(${lerp(0.86, 0.38, dim)}) sepia(0.1)`);
  label('B28  THERMONUCLEAR  BOMB', 80, H - 170, prog(t, 24.8, 25.5) * (1 - prog(t, 26.4, 26.8)), { size: 32 });
  credit('B28 bombs on display · USAF photo, public domain', fadeIO(t, 24.2, 26.8));
  // number card
  const a = prog(t, 27.0, 27.5);
  if (a > 0) {
    const n = Math.round(lerp(1, 70, easeOut(prog(t, 27.2, 28.8))));
    text('MORE THAN', W / 2, H / 2 - 150, { size: 40, spacing: 14, weight: 300, align: 'center', alpha: a });
    text(n + '×', W / 2, H / 2 + 90, { size: 260, weight: 600, align: 'center', alpha: a, color: '#f2efe8', shadow: 30 });
    const h = prog(t, 30.9, 31.4);
    text('HIROSHIMA', W / 2, H / 2 + 190, { size: 54, spacing: 16, weight: 500, align: 'center', alpha: h, color: ACC });
    ctx.fillStyle = ACC; ctx.globalAlpha = a; ctx.fillRect(W / 2 - 90 * easeOut(prog(t, 27.2, 28.0)), H / 2 + 118, 180 * easeOut(prog(t, 27.2, 28.0)), 3); ctx.globalAlpha = 1;
  }
}
function shotFound(t) {   // 32.2 - 38.0
  const z = ease(prog(t, 32.2, 34.0));
  const v = lerpView({ lon: -1.78, lat: 37.24, span: 0.9 }, vNear, z);
  drawMap(v, { sea: [-1.69, 37.18] });
  townDot(v, ...PAL, 'PALOMARES', 1);
  BOMBS.forEach((b, i) => {
    const [x, y] = proj(v, b[0], b[1]);
    if (i < 3) { const f = prog(t, 33.9 + i * 0.5, 34.3 + i * 0.5); marker(x, y, 1, f > 0.5, f > 0.5 ? 'FOUND' : ''); }
    else {   // the fourth flickers and fades
      const fl = t < 36.5 ? 1 : (Math.sin(t * 40) > 0 ? 1 : 0.25) * (1 - prog(t, 36.5, 37.6));
      marker(x, y, fl, false, '');
      if (t > 37.0) { ctx.save(); ctx.setLineDash([8, 10]); ctx.strokeStyle = 'rgba(242,239,232,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 60, 0, 7); ctx.stroke(); ctx.restore();
        text('?', x, y + 16, { size: 48, weight: 600, align: 'center', alpha: prog(t, 37.0, 37.5), color: ACC }); }
    }
  });
  text('APPROXIMATE POSITIONS', 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.6 });
}
function shotSearch(t) {   // 38.0 - 43.6
  const v = lerpView(vNear, { lon: -1.74, lat: 37.215, span: 0.36 }, ease(prog(t, 38.0, 43.6)));
  drawMap(v, { sea: [-1.66, 37.17] });
  townDot(v, ...PAL, 'PALOMARES', 1);
  BOMBS.slice(0, 3).forEach(b => { const [x, y] = proj(v, b[0], b[1]); marker(x, y, 0.5, true); });
  const [cx, cy] = proj(v, BOMBS[3][0], BOMBS[3][1]);
  // search grid squares lighting up
  const gs = 70, ga = prog(t, 38.6, 39.4);
  ctx.save(); ctx.globalAlpha = ga;
  for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) {
    const x = cx + i * gs, y = cy + j * gs, d = Math.hypot(i, j * 1.3);
    const on = prog(t, 39.0 + d * 0.22, 39.4 + d * 0.22);
    ctx.strokeStyle = 'rgba(120,170,200,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x - gs / 2, y - gs / 2, gs, gs);
    if (on > 0) { ctx.fillStyle = `rgba(255,106,26,${0.05 + 0.25 * on * Math.exp(-d * 0.35)})`; ctx.fillRect(x - gs / 2, y - gs / 2, gs, gs); }
  }
  ctx.restore();
  // sonar rings
  for (let r = 0; r < 3; r++) { const ph = ((t - 38.4) * 0.6 + r / 3) % 1; if (t < 38.4) break;
    ctx.save(); ctx.strokeStyle = `rgba(160,210,235,${0.5 * (1 - ph)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 40 + ph * 420, 0, 7); ctx.stroke(); ctx.restore(); }
  label('SEARCH AREA', cx + 90, cy - 160, prog(t, 39.2, 39.9), { size: 30 });
  // day counter
  const d = Math.round(lerp(1, 80, ease(prog(t, 40.4, 42.6))));
  const ca = prog(t, 40.0, 40.5);
  text('DAY', W - 300, 140, { size: 34, spacing: 10, weight: 300, alpha: ca });
  text(String(d), W - 90, 170, { size: 110, weight: 600, align: 'right', alpha: ca, color: d === 80 ? ACC : '#f2efe8' });
}
function shotBoat(t) {   // 43.6 - 49.8: illustration
  const k = prog(t, 43.6, 49.8), s = lerp(1.0, 1.12, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  const hz = 600;
  let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#1a2128'); g.addColorStop(1, '#5d6a72'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, hz + 200);
  g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#2c363d'); g.addColorStop(1, '#0d1215'); ctx.fillStyle = g; ctx.fillRect(-200, hz, W + 400, H - hz + 200);
  // distant hills
  ctx.fillStyle = '#29323a'; ctx.beginPath(); ctx.moveTo(-200, hz);
  for (let x = -200; x <= W + 200; x += 40) ctx.lineTo(x, hz - 40 - 30 * Math.sin(x * 0.004) - 18 * Math.sin(x * 0.011 + 1)); ctx.lineTo(W + 200, hz); ctx.fill();
  // wave lines
  ctx.strokeStyle = 'rgba(200,215,225,0.08)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = hz + 12 + i * i * 0.75; ctx.beginPath(); for (let x = -200; x <= W + 200; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.01 + t * 1.2 + i) * (1 + i * 0.15)); ctx.stroke(); }
  // parachute coming down far out, and the splash
  const pk = prog(t, 44.2, 47.6), px = 1330, py = lerp(160, hz + 6, pk);
  if (pk < 1) parachute(px, py, 0.55, 0.9, Math.sin(t * 1.5));
  if (t > 47.6) { const rk = prog(t, 47.6, 49.6); for (let r = 0; r < 3; r++) { const kk = clamp(rk - r * 0.15); if (kk <= 0) continue;
      ctx.strokeStyle = `rgba(230,235,240,${0.5 * (1 - kk)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, hz + 8, 20 + kk * 120, 4 + kk * 16, 0, 0, 7); ctx.stroke(); } }
  // the fishing boat
  const bob = Math.sin(t * 1.4) * 5, rock = Math.sin(t * 1.1) * 0.02;
  ctx.save(); ctx.translate(560, hz + 150 + bob); ctx.rotate(rock); ctx.fillStyle = '#07090b';
  ctx.beginPath(); ctx.moveTo(-190, 0); ctx.lineTo(180, 0); ctx.quadraticCurveTo(170, 40, 120, 52); ctx.lineTo(-150, 52); ctx.quadraticCurveTo(-185, 30, -190, 0); ctx.fill();
  ctx.fillRect(-40, -58, 80, 58); ctx.fillRect(-4, -170, 6, 120); ctx.fillRect(-120, -100, 4, 100);
  ctx.strokeStyle = '#07090b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-1, -170); ctx.lineTo(-118, -100); ctx.moveTo(-1, -170); ctx.lineTo(170, -4); ctx.stroke();
  ctx.restore();
  ctx.restore();
  label('ILLUSTRATION', 80, 80, prog(t, 44.0, 44.6), { size: 26 });
  black(1 - prog(t, 43.6, 44.2));
  black(prog(t, 49.2, 49.8));
}
function shotTitle(t) {   // 49.8 - 55
  black(1);
  const a = prog(t, 50.2, 51.4) * (1 - prog(t, 54.0, 54.9));
  text('THE LOST BOMB', W / 2, H / 2 - 10, { size: 118, weight: 600, spacing: 18, align: 'center', alpha: a });
  text('OF  PALOMARES', W / 2, H / 2 + 80, { size: 52, weight: 300, spacing: 26, align: 'center', alpha: a * prog(t, 50.8, 51.8), color: '#d9d3c7' });
  const lw = 520 * easeOut(prog(t, 50.6, 52.0));
  ctx.fillStyle = ACC; ctx.globalAlpha = a; ctx.fillRect(W / 2 - lw / 2, H / 2 + 22, lw, 3); ctx.globalAlpha = 1;
}

