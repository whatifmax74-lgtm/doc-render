// doc01c: energy layer. Sub-cuts every ~2.5 s with rotating collage looks (polaroid, torn paper, document,
// film strip, triptych, evidence board, duotone), map looks, punch-ins on key words, pop text, styled transitions.
'use strict';
const CUTLEN = 2.5;
// ---------- textures ----------
const TEX = {};
function mk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function makeTex() {
  const paper = (g, w, h, base) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const n = (rnd(i * 0.13) - 0.5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 14; i++) { const x = rnd(i + 7) * w, y = rnd(i + 70) * h, r = 40 + rnd(i + 700) * 160; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,80,30,0.10)'); gr.addColorStop(1, 'rgba(120,80,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(90,70,40,0.10)'; for (let i = 0; i < 160; i++) { const x = rnd(i + 3) * w, y = rnd(i + 33) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i + 5) - 0.5) * 30, y + (rnd(i + 9) - 0.5) * 30); g.stroke(); }
  };
  TEX.paper = mk(960, 540, (g, w, h) => paper(g, w, h, '#d9ccad'));
  TEX.doc = mk(960, 540, (g, w, h) => {
    paper(g, w, h, '#e2d8c0');
    g.fillStyle = 'rgba(40,36,30,0.55)';
    for (let l = 0; l < 30; l++) { let x = 60; const y = 40 + l * 16; while (x < w - 60) { const ww = 12 + rnd(l * 31 + x) * 46; g.fillRect(x, y, ww, 5); x += ww + 7; } }
    g.fillStyle = 'rgba(10,10,10,0.92)'; for (let i = 0; i < 9; i++) { const l = Math.floor(rnd(i + 400) * 30); g.fillRect(60 + rnd(i + 500) * 500, 38 + l * 16, 90 + rnd(i + 600) * 260, 10); }
  });
  TEX.desk = mk(960, 540, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a2119'); gr.addColorStop(1, '#120e0a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 70; i++) { const y = rnd(i) * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6); g.stroke(); }
  });
  TEX.cork = mk(960, 540, (g, w, h) => {
    g.fillStyle = '#7d5e3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd(i) > 0.5 ? 'rgba(40,25,10,0.35)' : 'rgba(200,160,110,0.25)'; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 2.5, 1 + rnd(i + 4) * 2.5); }
  });
  const dot = mk(9, 9, g => { g.fillStyle = '#000'; g.beginPath(); g.arc(4.5, 4.5, 2.2, 0, 7); g.fill(); });
  TEX.half = ctx0.createPattern(dot, 'repeat');
}
// ---------- helpers ----------
function cover(img, x, y, w, h, s = 1, fx = 0.5, fy = 0.5, filter) {
  if (!img) return;
  const k = Math.max(w / img.width, h / img.height) * s, dw = img.width * k, dh = img.height * k;
  const dx = clamp(x + w / 2 - (fx - 0.5) * dw - dw / 2, x + w - dw, x), dy = clamp(y + h / 2 - (fy - 0.5) * dh - dh / 2, y + h - dh, y);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.filter = filter || 'saturate(0.55) contrast(1.1) brightness(0.9) sepia(0.15)';
  ctx.drawImage(img, dx, dy, dw, dh); ctx.restore();
}
function bg(tex, f = 'none') { ctx.save(); ctx.filter = f; ctx.drawImage(TEX[tex], 0, 0, W, H); ctx.restore(); }
function torn(x, y, w, h, seed, amp = 9) {
  const P = [], st = 16;
  for (let u = 0; u <= w; u += st) P.push([x + u, y + (rnd(seed + u) - 0.5) * amp]);
  for (let v = 0; v <= h; v += st) P.push([x + w + (rnd(seed + 900 + v) - 0.5) * amp, y + v]);
  for (let u = w; u >= 0; u -= st) P.push([x + u, y + h + (rnd(seed + 1800 + u) - 0.5) * amp]);
  for (let v = h; v >= 0; v -= st) P.push([x + (rnd(seed + 2700 + v) - 0.5) * amp, y + v]);
  ctx.beginPath(); ctx.moveTo(...P[0]); for (const p of P) ctx.lineTo(...p); ctx.closePath();
}
function halftone(x, y, w, h, a) { ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = TEX.half; ctx.fillRect(x, y, w, h); ctx.restore(); }
function tape(x, y, rot, w = 150) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = 'rgba(232,222,190,0.72)'; ctx.fillRect(-w / 2, -18, w, 36); ctx.strokeStyle = 'rgba(150,140,110,0.4)'; ctx.strokeRect(-w / 2, -18, w, 36); ctx.restore(); }
function pin(x, y) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4; ctx.fillStyle = '#c8241c'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 3.5, 0, 7); ctx.fill(); }
function stamp(s, x, y, rot, a = 1, size = 44) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = 0.85 * a;
  const w = tw(s, { size, weight: 600, spacing: 6 }) + 40; ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, -size * 0.85, w, size * 1.3);
  ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); text(s, 0, size * 0.18, { size, weight: 600, spacing: 6, align: 'center', color: '#b3261e', alpha: 0.85 * a }); ctx.restore();
}
const YEAR = window.EP_YEAR || { 'harbour.jpg': 'TODAY', 'entrada.jpg': 'TODAY', 'village.jpg': 'TODAY', 'valley2.jpg': '1985', 'dented.jpg': 'MUSEUM', 'casings_museum.jpg': 'MUSEUM', 'collision_recon.jpg': 'RECONSTRUCTION', 'valley.jpg': 'ALMERÍA', 'b52d.jpg': 'B-52', 'b52g.jpg': 'B-52', 'refuel.jpg': 'KC-135', 'chromedome.jpg': '1960s' };   // per-episode: set window.EP_YEAR in doc01b.js
const yr = n => YEAR[n] || window.EP_YEAR_DEFAULT || '1966';
const place = () => window.EP_PLACE || 'PALOMARES';

// ---------- photo looks (u = time since the cut began, e = entrance 0..1) ----------
const LOOK = {
  print(img, n, u, e, sd) {   // polaroid dropped on a desk
    bg('desk');
    const ar = img.width / img.height, ph = ar > 1.25 ? 600 : 700, pw = Math.min(1100, ph * ar), sgn = sd % 2 ? 1 : -1;
    ctx.save(); ctx.translate(W / 2 + sgn * 40, H / 2 + 10); ctx.rotate(lerp(sgn * 0.22, sgn * 0.035, e) + Math.sin(u * 0.5) * 0.006); const s = lerp(1.12, 1, e) * (1 + u * 0.008); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20; ctx.fillStyle = '#efe9dc'; ctx.fillRect(-pw / 2 - 28, -ph / 2 - 28, pw + 56, ph + 130); ctx.shadowColor = 'transparent';
    cover(img, -pw / 2, -ph / 2, pw, ph, 1.05, 0.5, 0.5, 'saturate(0.45) contrast(1.12) brightness(0.92) sepia(0.25)');
    text(yr(n) === 'TODAY' ? place() + ', TODAY' : place() + ' · ' + yr(n), 0, ph / 2 + 72, { size: 40, font: 'Courier Prime', weight: 400, align: 'center', color: '#2b2620', spacing: 2 });
    tape(-pw / 2 + 40, -ph / 2 - 20, -0.5); tape(pw / 2 - 40, -ph / 2 - 20, 0.5);
    ctx.restore();
  },
  torn(img, n, u, e, sd) {   // torn paper collage on a colour block, halftone
    const cols = ['#c8401a', '#1d2a33', '#d9ccad'], c = cols[sd % 3];
    ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); if (c === '#d9ccad') bg('paper'); halftone(0, 0, W, H, 0.12);
    const x = lerp(W, 300, e) + u * -10, y = 170, w = 1360, h = 800;
    ctx.save(); torn(x - 14, y - 14, w + 28, h + 28, sd * 77, 18); ctx.fillStyle = '#ece4d2'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.fill(); ctx.restore();
    ctx.save(); torn(x, y, w, h, sd * 77 + 5, 14); ctx.clip(); cover(img, x, y, w, h, 1.04 + u * 0.02, 0.5, 0.5, 'grayscale(1) contrast(1.35) brightness(0.95)'); halftone(x, y, w, h, 0.35); ctx.restore();
    ctx.save(); const sx = lerp(-700, 90, easeOut(prog(u, 0.15, 0.6))); torn(sx, 40, 620, 110, sd * 13, 10); ctx.fillStyle = c === '#1d2a33' ? ACC : '#111'; ctx.fill(); ctx.restore();
    text(yr(n), sx + 40, 118, { size: 64, weight: 600, spacing: 10, color: '#f4f1ea' });
  },
  doc(img, n, u, e, sd) {   // photo clipped to a typed page
    bg('doc', 'brightness(0.85)'); black(0.15);
    const ar = img.width / img.height, ph = 560, pw = Math.min(900, ph * ar), x = lerp(W + 100, W - pw - 200, e), y = 230 + Math.sin(u) * 3;
    ctx.save(); ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate(0.03 * (sd % 2 ? 1 : -1)); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.fillStyle = '#f2ede2'; ctx.fillRect(-pw / 2 - 14, -ph / 2 - 14, pw + 28, ph + 28); ctx.shadowColor = 'transparent';
    cover(img, -pw / 2, -ph / 2, pw, ph, 1.03 + u * 0.02, 0.5, 0.5, 'grayscale(1) contrast(1.2) brightness(0.9)');
    ctx.strokeStyle = '#8d8d8d'; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(-pw / 2 + 30, -ph / 2 - 40, 34, 110, 17); ctx.stroke(); ctx.restore();
    stamp(yr(n), 420, 300, -0.12, prog(u, 0.35, 0.5), 54);
  },
  film(img, n, u, e, sd) {   // moving film strip
    black(1);
    const fh = 560, fw = fh * 1.45, gap = 50, y = H / 2 - fh / 2 - 10, off = lerp(-700, 0, e) - u * 60;
    ctx.fillStyle = '#0b0b0b'; ctx.fillRect(0, y - 70, W, fh + 140);
    ctx.fillStyle = '#d8d2c4'; for (let x = (off % 60) - 60; x < W + 60; x += 60) { ctx.fillRect(x, y - 52, 30, 20); ctx.fillRect(x, y + fh + 32, 30, 20); }
    for (let j = -2; j <= 2; j++) {
      const fx = W / 2 - fw / 2 + j * (fw + gap) + off;
      cover(img, fx, y, fw, fh, j === 0 ? 1.05 : 1.4, 0.5 + j * 0.12, 0.5, `grayscale(1) contrast(1.15) brightness(${j === 0 ? 0.95 : 0.5})`);
    }
    text(yr(n), W / 2, y + fh + 120, { size: 30, font: 'Courier Prime', align: 'center', spacing: 8, color: '#d8d2c4', alpha: 0.8 });
  },
  tri(img, n, u, e, sd) {   // three panels, staggered
    black(1);
    const pw = (W - 4 * 18) / 3;
    for (let j = 0; j < 3; j++) {
      const k = easeOut(prog(u, j * 0.1, j * 0.1 + 0.45)), x = 18 + j * (pw + 18), y = lerp(j % 2 ? -H : H, 18, k);
      cover(img, x, y, pw, H - 36, j === 1 ? 1.6 + u * 0.05 : 1.15 + u * 0.03, [0.25, 0.5, 0.75][j], 0.5, j === 1 ? 'saturate(0.6) contrast(1.15)' : 'grayscale(1) contrast(1.2) brightness(0.75)');
    }
  },
  board(img, n, u, e, sd) {   // evidence board with red string
    bg('cork', 'brightness(0.8)'); black(0.15);
    const ar = img.width / img.height, ph = 520, pw = Math.min(820, ph * ar), x = 200, y = 230;
    ctx.save(); ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate(-0.04); const s = lerp(1.08, 1, e); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; ctx.fillStyle = '#efe9dc'; ctx.fillRect(-pw / 2 - 18, -ph / 2 - 18, pw + 36, ph + 36); ctx.shadowColor = 'transparent';
    cover(img, -pw / 2, -ph / 2, pw, ph, 1.04, 0.5, 0.5, 'saturate(0.4) contrast(1.15) sepia(0.2)'); ctx.restore();
    const cx = 1420, cy = 640, ck = easeOut(prog(u, 0.3, 0.7));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.05); ctx.globalAlpha = ck; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.fillStyle = '#f3efe4'; ctx.fillRect(-230, -130, 460, 260); ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(80,120,170,0.35)'; for (let l = 0; l < 4; l++) ctx.fillRect(-210, -60 + l * 50, 420, 2);
    ctx.fillStyle = '#c8241c'; ctx.fillRect(-210, -100, 420, 3); ctx.restore();
    if (ck > 0) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.05); text(place(), 0, -20, { size: 46, font: 'Courier Prime', align: 'center', color: '#1d1a16', alpha: ck }); text(yr(n) === 'TODAY' ? 'TODAY' : yr(n), 0, 50, { size: 40, font: 'Courier Prime', align: 'center', color: '#b3261e', alpha: ck }); ctx.restore(); }
    const p0 = [x + pw / 2, y - 6], p1 = [cx, cy - 128], sk = easeOut(prog(u, 0.6, 1.2));
    if (sk > 0) { ctx.save(); ctx.strokeStyle = '#c8241c'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 4; ctx.beginPath(); ctx.moveTo(...p0); const mx = (p0[0] + p1[0]) / 2, my = Math.min(p0[1], p1[1]) - 60; const q = (a, b, c, k) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c; for (let i = 1; i <= 30 * sk; i++) { const k = i / 30; ctx.lineTo(q(p0[0], mx, p1[0], k), q(p0[1], my, p1[1], k)); } ctx.stroke(); ctx.restore(); }
    pin(...p0); if (ck > 0.5) pin(...p1);
  },
  duo(img, n, u, e, sd) {   // orange duotone, halftone, giant outline year
    cover(img, 0, 0, W, H, lerp(1.14, 1.06, e) + u * 0.012, 0.5, 0.5, 'grayscale(1) contrast(1.3) brightness(1.05)');
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = sd % 2 ? '#ff6a1a' : '#d43a2a'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#1a0f22'; ctx.fillRect(0, 0, W, H); ctx.restore();
    halftone(0, 0, W, H, 0.22);
    ctx.save(); ctx.font = '600 420px Oswald'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,245,230,${0.55 * e})`; ctx.strokeText(yr(n), W / 2 + lerp(300, 0, e) - u * 20, H / 2 + 150); ctx.restore();
  }
};
const PHOTO_LOOKS = ['print', 'torn', 'film', 'board', 'duo', 'tri', 'doc'];
const FRAME_LOOKS = ['print', 'board', 'film', 'doc'];   // documents/maps: looks that keep the whole picture readable
const MAP_LOOKS = ['blue', 'paper', 'radar'];

// ---------- cuts ----------
// slow keyframe zooms (user, 12 Dec 2026: DOC01 punch-ins were too fast). Targets are small and eased over the whole sub-cut.
const CV = [[1.08, -0.03, 0.015], [1.05, 0.035, -0.02], [1.1, 0.02, 0.025], [1.06, -0.025, -0.015], [1.09, 0.0, 0.03]];
const ZOOM_IN = 1.4;   // seconds a punch-in takes to settle (was 0.2)
const PUNCHW = [];
(function () {
  const strong = new Set(['bomb', 'bombs', 'hydrogen', 'plutonium', 'exploded', 'intact', 'lost', 'nuclear', 'never', 'collided', 'killed', 'dead', 'banned', 'found', 'gone', 'robot', 'billion', 'deeper', 'parted', 'tangled', 'radioactive', 'contaminated', 'secret']);
  for (const w of window.WORDS) { const s = w.w.toLowerCase().replace(/[^a-z0-9]/g, ''); if (/\d/.test(s) || strong.has(s)) PUNCHW.push(w.t); }
})();
function punch(t) { let p = 0; for (const tw of PUNCHW) { if (tw > t + 0.6) break; const d = t - tw + 0.6; if (d > 0 && d < 1.8) p = Math.max(p, Math.sin(Math.PI * d / 1.8) ** 2); } return p; }   // soft 1.8 s swell (was a 0.17 s jolt)
const CUT = { c: 0, cs: 0, look: 'base', sd: 0 };
let lastLook = '';
function cutFor(id, t, a, b, kind) {
  const n = Math.max(1, Math.round((b - a) / CUTLEN)), L = (b - a) / n, c = Math.min(n - 1, Math.max(0, Math.floor((t - a) / L)));
  const sd = id * 13 + c * 7;
  let look = 'base', cam = [1, 0, 0];
  if (c > 0) {
    const styled = (c + id) % 2 === 1;   // alternate: style, punch-in, style ...
    const pool = kind === 'photo' ? PHOTO_LOOKS : kind === 'frame' ? FRAME_LOOKS : kind === 'map' ? MAP_LOOKS : null;
    if (styled && pool) look = pool[Math.floor(rnd(sd) * pool.length)];
    else cam = CV[Math.floor(rnd(sd + 3) * CV.length)];
  }
  CUT.c = c; CUT.cs = a + c * L; CUT.look = look; CUT.sd = sd;
  const e = c > 0 ? ease(prog(t, CUT.cs, CUT.cs + ZOOM_IN)) : 1, prev = [1, 0, 0];
  CAM.s = lerp(1, cam[0], e) * (1 + 0.012 * prog(t, CUT.cs + ZOOM_IN, CUT.cs + L)); CAM.dx = lerp(prev[1], cam[1], e); CAM.dy = lerp(prev[2], cam[2], e);
  CAM.s *= (1 + 0.015 * Math.sin((t - a) * 0.5 + id)) * (1 + 0.015 * punch(t));
  CAM.dx += 0.012 * Math.sin((t - a) * 0.45 + id * 2);
}
function lookActive(img, n) {   // draws a look for the current cut; false when the shot's own picture should show
  if (CUT.look === 'base' || !img || !LOOK[CUT.look]) return false;
  const u = T - CUT.cs; LOOK[CUT.look](img, n, u, ease(prog(u, 0, 0.9)), CUT.sd);
  return true;
}
function mapLook(t) {
  const u = t - CUT.cs, e = prog(u, 0, 0.3);
  if (CUT.look === 'blue') {
    ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = `rgba(20,110,140,${0.6 * e})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.strokeStyle = `rgba(150,230,255,${0.16 * e})`; ctx.lineWidth = 1; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = `rgba(150,230,255,${0.6 * e})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, 60 + 10 * Math.sin(u * 4), 0, 7); ctx.moveTo(W / 2 - 110, H / 2); ctx.lineTo(W / 2 + 110, H / 2); ctx.moveTo(W / 2, H / 2 - 110); ctx.lineTo(W / 2, H / 2 + 110); ctx.stroke(); ctx.restore();
  } else if (CUT.look === 'paper') {
    ctx.save(); ctx.globalAlpha = 0.85 * e; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(TEX.paper, 0, 0, W, H); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(150,110,60,0.7)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.globalAlpha = e; for (const x of [W / 3, 2 * W / 3]) { const g = ctx.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.28)'); g.addColorStop(0.52, 'rgba(255,240,210,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30, 0, 60, H); } ctx.restore();
  } else if (CUT.look === 'radar') {
    const ang = u * 2.4; ctx.save(); ctx.translate(W / 2, H / 2);
    const g = ctx.createConicGradient ? ctx.createConicGradient(ang, 0, 0) : null;
    if (g) { g.addColorStop(0, `rgba(120,255,170,${0.32 * e})`); g.addColorStop(0.12, 'rgba(120,255,170,0)'); g.addColorStop(1, 'rgba(120,255,170,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1200, 0, 7); ctx.fill(); }
    ctx.strokeStyle = `rgba(140,255,180,${0.35 * e})`; ctx.lineWidth = 2; for (let r = 150; r < 1100; r += 150) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
}
// map HUD: coordinates and a scale bar, top right
function mapHUD(v, a) {
  if (a <= 0) return;
  const lat = v.lat, lon = v.lon, kmpx = v.span * 111.32 * Math.cos(lat * Math.PI / 180) / W;
  const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]; let km = nice[0]; for (const n of nice) if (n / kmpx < 260) km = n;
  const bw = km / kmpx;
  text(`${Math.abs(lat).toFixed(3)}°${lat >= 0 ? 'N' : 'S'}  ${Math.abs(lon).toFixed(3)}°${lon < 0 ? 'W' : 'E'}`, W - 70, 76, { size: 24, font: 'Courier Prime', align: 'right', alpha: 0.8 * a, shadow: 8 });
  ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(W - 70 - bw, 100, bw, 4); ctx.fillRect(W - 70 - bw, 92, 3, 18); ctx.fillRect(W - 73, 92, 3, 18); ctx.restore();
  text(km + ' KM', W - 70 - bw / 2, 140, { size: 20, spacing: 4, align: 'center', alpha: 0.8 * a, shadow: 6 });
}

// ---------- overrides: shot types use the looks ----------
function PH(t, a, b, o) {
  const k = prog(t, a, b);
  if (!lookActive(IMG[o.img], o.img)) {
    const sh = o.shake ? (t > o.shake && t < o.shake + 0.9 ? (1 - prog(t, o.shake, o.shake + 0.9)) * 14 : 0) : 0;
    ctx.save(); ctx.translate(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh);
    photo(IMG[o.img], lerp(o.s0 || 1.04, o.s1 || 1.16, k), lerp(o.fx0 == null ? 0.5 : o.fx0, o.fx1 == null ? (o.fx0 == null ? 0.5 : o.fx0) : o.fx1, k), lerp(o.fy0 == null ? 0.5 : o.fy0, o.fy1 == null ? (o.fy0 == null ? 0.5 : o.fy0) : o.fy1, k), o.filter);
    ctx.restore();
    if (o.dark) black(o.dark);
  } else if (o.dark) black(o.dark * 0.5);
  if (o.fx) o.fx(t, null, k);
  for (const L of o.labels || []) label(L[0], L[2] || 80, L[3] || H - 170, prog(t, L[1], L[1] + 0.5) * (L[4] ? 1 - prog(t, L[4] - 0.3, L[4]) : 1), { size: L[5] || 30 });
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
function framed(img, k, o = {}) {
  if (!img) return;
  blurBG(img, k);
  const kin = o._in == null ? 1 : easeOut(o._in), sgn = (img.width % 2) ? 1 : -1;
  const maxW = W * (o.mw || 0.62), maxH = H * (o.mh || 0.7);
  const s = Math.min(maxW / img.width, maxH / img.height) * lerp(1.0, o.zoom || 1.06, k) * Math.sqrt(CAM.s) * lerp(1.08, 1, kin);
  const w = img.width * s, h = img.height * s, cx = W / 2 + (o.dx || 0) + CAM.dx * 300, cy = H / 2 - 20 + (o.dy || 0) + lerp(60, 0, kin);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(sgn * lerp(0.09, 0.012, kin) + Math.sin(T * 0.4) * 0.004);
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = '#e9e4d8'; ctx.fillRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16); ctx.shadowColor = 'transparent';
  ctx.filter = o.filter || 'saturate(0.6) contrast(1.08) brightness(0.92) sepia(0.12)'; ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
function FR(t, a, b, o) {
  const k = prog(t, a, b);
  o._in = prog(t, a, a + 1.0);
  if (!lookActive(IMG[o.img], o.img)) framed(IMG[o.img], k, o);
  if (o.fx) o.fx(t, null, k);
  for (const L of o.labels || []) label(L[0], L[2] || 80, L[3] || H - 170, prog(t, L[1], L[1] + 0.5) * (L[4] ? 1 - prog(t, L[4] - 0.3, L[4]) : 1), { size: L[5] || 30 });
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
// numbers and titles pop in
function bigNum(s, sub, t0, t, o = {}) {
  const a = prog(t, t0, t0 + 0.2) * (o.t1 ? 1 - prog(t, o.t1 - 0.3, o.t1) : 1);
  if (a <= 0) return;
  if (o.dim) black(o.dim * a);
  const x = o.x || W / 2, y = o.y || H / 2 + 60, size = o.size || 200;
  const pop = 1 + 0.35 * (1 - easeOut(prog(t, t0, t0 + 0.32))) + 0.015 * (t - t0);
  ctx.save(); ctx.translate(x, y - size * 0.35); ctx.scale(pop, pop); ctx.translate(-x, -(y - size * 0.35));
  const bw = tw(s, { size, weight: 600 }) * easeOut(prog(t, t0 + 0.1, t0 + 0.5));
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ACC; const al = o.align || 'center', bx = al === 'center' ? x - bw / 2 : al === 'right' ? x - bw : x; ctx.fillRect(bx, y + 18, bw, 6); ctx.restore();
  text(s, x, y, { size, weight: 600, align: al, alpha: a, color: o.color || '#f4f1ea', shadow: 30 });
  ctx.restore();
  if (sub) text(sub, x, y + 80, { size: o.subSize || 40, spacing: 12, weight: 400, align: o.align || 'center', alpha: a * prog(t, t0 + 0.25, t0 + 0.6), color: o.subColor || ACC, shadow: 12 });
}
function chapterCard(n, title, t, a, b, img) {
  const k = prog(t, a, b);
  if (img) { cover(IMG[img], 0, 0, W, H, lerp(1.35, 1.15, easeOut(k)), 0.5, 0.5, 'grayscale(1) brightness(0.32) contrast(1.2)'); halftone(0, 0, W, H, 0.25); } else { black(1); halftone(0, 0, W, H, 0.0); }
  const sl = easeOut(prog(t, a + 0.1, a + 0.38)), al = (1 - prog(t, b - 0.3, b));
  const sh = t > a + 0.38 && t < a + 0.6 ? (1 - prog(t, a + 0.38, a + 0.6)) * 12 : 0;
  ctx.save(); ctx.translate(W / 2 + Math.sin(t * 90) * sh, H / 2 - 90); const s = lerp(3, 1, sl); ctx.scale(s, s);
  text(String(n).padStart(2, '0'), 0, 50, { size: 170, weight: 600, align: 'center', alpha: sl * al, color: ACC, shadow: 20 }); ctx.restore();
  const lw = 520 * easeOut(prog(t, a + 0.35, a + 0.9));
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(W / 2 - lw / 2, H / 2 + 6, lw, 3); ctx.restore();
  const tk = prog(t, a + 0.45, a + 1.1), tws = tw(title, { size: 70, weight: 500, spacing: 16 });
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - tws / 2 - 20, H / 2 + 20, (tws + 40) * easeOut(tk), 110); ctx.clip();
  text(title, W / 2, H / 2 + 102, { size: 70, weight: 500, spacing: 16, align: 'center', alpha: al, shadow: 14 }); ctx.restore();
  const sw = prog(t, a + 0.4, a + 1.3); if (sw > 0 && sw < 1) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const x = lerp(-400, W + 400, sw); const g = ctx.createLinearGradient(x - 250, 0, x + 250, 0); g.addColorStop(0, 'rgba(255,200,150,0)'); g.addColorStop(0.5, 'rgba(255,200,150,0.22)'); g.addColorStop(1, 'rgba(255,200,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  black(1 - prog(t, a, a + 0.15));
}

// ---------- render with styled transitions ----------
const OFF2 = document.createElement('canvas'); OFF2.width = W; OFF2.height = H; const offx2 = OFF2.getContext('2d');
const KIND = new Map([[PH, 'photo'], [FR, 'frame'], [MP, 'map']]);
function drawShot(i, t) {
  const [a, fn, o, b] = SH[i];
  cutFor(i + 1, t, a, b, o.xf === false ? 'card' : (KIND.get(fn) || 'scene'));
  ctx.save();
  if (!KIND.has(fn) && o.xf !== false && !(window.NOPUNCH || []).includes(fn)) {   // illustrations: punch-ins on the whole scene
    const s = Math.sqrt(CAM.s); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2 + CAM.dx * 200, -H / 2 + CAM.dy * 120);
  }
  fn(t, a, b, o); ctx.restore();
  CAM.s = 1; CAM.dx = 0; CAM.dy = 0;
}
function into(c, i, t) { ctx = c; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); drawShot(i, t); ctx = ctx0; }
const XTYPES = ['whip', 'zoom', 'leak', 'whip', 'slide', 'zoom', 'leak', 'slide'];
window.XT = [];
function ghosts(c, x, y, s, a, dx, dy) {   // motion blur via offset copies
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2 + x, H / 2 + y); ctx.scale(s, s); ctx.drawImage(c, -W / 2, -H / 2); ctx.restore();
  if (Math.abs(dx) + Math.abs(dy) > 1) for (let j = 1; j <= 4; j++) { ctx.save(); ctx.globalAlpha = a * 0.22; ctx.translate(W / 2 + x - dx * j, H / 2 + y - dy * j); ctx.scale(s, s); ctx.drawImage(c, -W / 2, -H / 2); ctx.restore(); }
}
window.render = function (t) {
  T = t; ctx = ctx0;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (P0.length && t < 55.0) {
    for (let j = 0; j < P0.length; j++) { const [a, b, f] = P0[j]; if (t >= a && t < b) { cutFor(200 + j, t, a, b, 'p0'); ctx.save(); f(t); ctx.restore(); CAM.s = 1; CAM.dx = 0; CAM.dy = 0; } }
  } else {
    let i = SH.length - 1; while (i > 0 && SH[i][0] > t) i--;
    const XF = 0.4, a = SH[i][0];
    if (i > 0 && t < a + XF && SH[i][2].xf !== false && SH[i - 1][2].xf !== false) {
      into(offx2, i - 1, t); into(offx, i, t);
      const e = ease(prog(t, a, a + XF)), ty = XTYPES[i % XTYPES.length], dir = i % 2 ? 1 : -1, sp = Math.sin(Math.PI * e);
      if (ty === 'whip') { ghosts(OFF2, -dir * W * e, 0, 1, 1, -dir * 60 * sp, 0); ghosts(OFF, dir * W * (1 - e), 0, 1, 1, -dir * 60 * sp, 0); }
      else if (ty === 'slide') { ghosts(OFF2, 0, -H * 0.35 * e, 1, 1 - e, 0, -40 * sp); ghosts(OFF, 0, H * (1 - e), 1, 1, 0, -60 * sp); }
      else if (ty === 'zoom') { ghosts(OFF, 0, 0, lerp(0.92, 1, e), e, 0, 0); ghosts(OFF2, 0, 0, lerp(1, 1.18, e), 1 - e, 0, 0); }   // softer zoom transition
      else { ctx.drawImage(OFF2, 0, 0); ctx.save(); ctx.globalAlpha = e; ctx.drawImage(OFF, 0, 0); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'screen'; const lx = lerp(-200, W + 200, e), g = ctx.createRadialGradient(lx, H * 0.4, 0, lx, H * 0.4, 1100); g.addColorStop(0, `rgba(255,170,90,${0.75 * sp})`); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    } else drawShot(i, t);
    chapterOverlay(t);
  }
  grade(t);
  return window.MISSING.length ? 'MISSING:' + window.MISSING.join('|') : 'canvas2d';
};
window.afterBuild = () => {
  makeTex();
  for (let i = 1; i < SH.length; i++) if (SH[i][2].xf !== false && SH[i - 1][2].xf !== false) window.XT.push([+SH[i][0].toFixed(2), XTYPES[i % XTYPES.length]]);
};
