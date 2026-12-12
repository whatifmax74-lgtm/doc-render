// doc01b: the full episode. Chapters P1-P8 + ending, keyed to narration words (window.WORDS from words.js).
'use strict';
const G = window.LAYOUT.groups, END = window.LAYOUT.end;
window.DUR = END;
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const WN = window.WORDS.map(w => norm(w.w));
window.MISSING = [];
// time of the first word of `ph` at or after `from`
function at(ph, from = 0) {
  const tk = ph.split(/\s+/).map(norm).filter(Boolean);
  for (let i = 0; i < WN.length; i++) {
    if (window.WORDS[i].t < from - 0.01) continue;
    let ok = true; for (let k = 0; k < tk.length; k++) if (WN[i + k] !== tk[k]) { ok = false; break; }
    if (ok) return window.WORDS[i].t;
  }
  window.MISSING.push(ph); console.error('MISSING phrase: ' + ph); return NaN;
}
const gs = g => G[g].start;

// ---------- building blocks ----------
function nameplate(title, sub, t0, t, dur = 4.6) {
  const r = prog(t, t0, t0 + 0.5) * (1 - prog(t, t0 + dur - 0.4, t0 + dur));
  if (r <= 0) return;
  const x = 96, y = H - 210, k = easeOut(r);
  ctx.save(); ctx.globalAlpha = r;
  const w = Math.max(tw(title, { size: 46, weight: 600, spacing: 3 }), tw(sub, { size: 24, font: 'Inter', weight: 400, spacing: 2 })) + 60;
  ctx.beginPath(); ctx.rect(x, y - 10, w * k, 130); ctx.clip();
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(6,8,10,0.82)'); g.addColorStop(1, 'rgba(6,8,10,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y - 10, w, 130);
  ctx.fillStyle = ACC; ctx.fillRect(x, y, 6, 106);
  text(title, x + 28, y + 52, { size: 46, weight: 600, spacing: 3 });
  text(sub, x + 30, y + 92, { size: 24, font: 'Inter', weight: 400, spacing: 2, color: '#cfc9bd' });
  ctx.restore();
}
function bigNum(s, sub, t0, t, o = {}) {
  const a = prog(t, t0, t0 + 0.4) * (o.t1 ? 1 - prog(t, o.t1 - 0.4, o.t1) : 1);
  if (a <= 0) return;
  if (o.dim) black(o.dim * a);
  const y = o.y || H / 2 + 60;
  text(s, o.x || W / 2, y, { size: o.size || 200, weight: 600, align: o.align || 'center', alpha: a, color: o.color || '#f4f1ea', shadow: 30 });
  if (sub) text(sub, o.x || W / 2, y + 80, { size: o.subSize || 40, spacing: 12, weight: 400, align: o.align || 'center', alpha: a * prog(t, t0 + 0.2, t0 + 0.7), color: o.subColor || ACC, shadow: 12 });
}
function countTo(n, t0, t, d = 1.2) { return Math.round(lerp(0, n, easeOut(prog(t, t0, t0 + d)))); }
const fmt = n => n.toLocaleString('en-US');
function blurBG(img, k) {
  if (!img) return;
  ctx.save(); ctx.filter = 'blur(26px) brightness(0.32) saturate(0.4)';
  const s = Math.max(W / img.width, H / img.height) * (1.15 + 0.05 * k);
  ctx.drawImage(img, W / 2 - img.width * s / 2, H / 2 - img.height * s / 2, img.width * s, img.height * s); ctx.restore();
}
// archive photo inside a frame, on a blurred copy of itself
function framed(img, k, o = {}) {
  if (!img) return;
  blurBG(img, k);
  const maxW = W * (o.mw || 0.62), maxH = H * (o.mh || 0.7);
  const s = Math.min(maxW / img.width, maxH / img.height) * lerp(1.0, o.zoom || 1.06, k);
  const w = img.width * s, h = img.height * s, x = W / 2 - w / 2 + (o.dx || 0), y = H / 2 - h / 2 - 20 + (o.dy || 0);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#e9e4d8'; ctx.fillRect(x - 8, y - 8, w + 16, h + 16); ctx.restore();
  ctx.save(); ctx.filter = o.filter || 'saturate(0.6) contrast(1.08) brightness(0.92) sepia(0.12)'; ctx.drawImage(img, x, y, w, h); ctx.restore();
  return { x, y, w, h };
}
function typeText(s, t0, t, x, y, o = {}) {
  if (t < t0) return;
  const n = Math.floor((t - t0) / (o.cps || 0.05));
  text(s.slice(0, n), x, y, { size: o.size || 40, font: 'Courier Prime', weight: 400, spacing: 2, align: o.align || 'left', alpha: o.alpha == null ? 1 : o.alpha, color: o.color || '#f4f1ea', shadow: 10 });
}
function person(x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 46 * s, 15 * s, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x - 20 * s, y - 26 * s, 40 * s, 52 * s, 14 * s); ctx.fill();
}
function chapterCard(n, title, t, a, b, img) {
  const k = prog(t, a, b);
  if (img) { photo(IMG[img], lerp(1.1, 1.18, k), 0.5, 0.5, 'saturate(0.3) brightness(0.35) contrast(1.1)'); } else black(1);
  const al = prog(t, a + 0.15, a + 0.7) * (1 - prog(t, b - 0.35, b));
  text(String(n).padStart(2, '0'), W / 2, H / 2 - 40, { size: 150, weight: 600, align: 'center', alpha: al, color: ACC, shadow: 20 });
  const lw = 360 * easeOut(prog(t, a + 0.3, a + 1.1));
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(W / 2 - lw / 2, H / 2 + 2, lw, 2); ctx.restore();
  text(title, W / 2, H / 2 + 92, { size: 64, weight: 500, spacing: 16, align: 'center', alpha: al * prog(t, a + 0.4, a + 1.0), shadow: 14 });
  black(1 - prog(t, a, a + 0.35));
}
const CHO = [];   // chapter overlays inside a running group: [t0, n, title]
function chapterOverlay(t) {
  for (const [t0, n, title] of CHO) {
    const r = prog(t, t0, t0 + 0.5) * (1 - prog(t, t0 + 3.2, t0 + 3.7));
    if (r <= 0) continue;
    black(0.35 * r);
    text(String(n).padStart(2, '0'), 110, 210, { size: 110, weight: 600, alpha: r, color: ACC, shadow: 16 });
    text(title, 112, 290, { size: 54, weight: 500, spacing: 12, alpha: r, shadow: 14 });
  }
}

// ---------- shot types ----------
function PH(t, a, b, o) {
  const k = prog(t, a, b);
  const sh = o.shake ? (t > o.shake && t < o.shake + 0.9 ? (1 - prog(t, o.shake, o.shake + 0.9)) * 14 : 0) : 0;
  ctx.save(); ctx.translate(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh);
  const P = photo(IMG[o.img], lerp(o.s0 || 1.04, o.s1 || 1.16, k), lerp(o.fx0 == null ? 0.5 : o.fx0, o.fx1 == null ? (o.fx0 == null ? 0.5 : o.fx0) : o.fx1, k), lerp(o.fy0 == null ? 0.5 : o.fy0, o.fy1 == null ? (o.fy0 == null ? 0.5 : o.fy0) : o.fy1, k), o.filter);
  ctx.restore();
  if (o.dark) black(o.dark);
  if (o.fx) o.fx(t, P, k);
  for (const L of o.labels || []) label(L[0], L[2] || 80, L[3] || H - 170, prog(t, L[1], L[1] + 0.5) * (L[4] ? 1 - prog(t, L[4] - 0.3, L[4]) : 1), { size: L[5] || 30 });
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
function FR(t, a, b, o) {
  const k = prog(t, a, b);
  const r = framed(IMG[o.img], k, o);
  if (o.fx) o.fx(t, r, k);
  for (const L of o.labels || []) label(L[0], L[2] || 80, L[3] || H - 170, prog(t, L[1], L[1] + 0.5) * (L[4] ? 1 - prog(t, L[4] - 0.3, L[4]) : 1), { size: L[5] || 30 });
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
function goldLine(v, pts, k, o = {}) {
  if (k <= 0) return;
  const P = pts.map(p => proj(v, p[0], p[1]));
  let total = 0; for (let i = 1; i < P.length; i++) total += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  let left = total * k;
  ctx.save(); ctx.strokeStyle = o.col || '#f2c14e'; ctx.lineWidth = o.w || 4; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(242,193,78,0.8)'; ctx.shadowBlur = 16;
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.beginPath(); ctx.moveTo(...P[0]); let end = P[0];
  for (let i = 1; i < P.length && left > 0; i++) {
    const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), f = Math.min(1, left / d);
    end = [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]; ctx.lineTo(...end); left -= d;
  }
  ctx.stroke(); ctx.restore();
  return end;
}
function arc(a, b, n = 24, bend = 0.25) {   // curved route between two lon/lat points
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * bend, cy = my + dx * bend, P = [];
  for (let i = 0; i <= n; i++) { const u = i / n; P.push([(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * cx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * cy + u * u * b[1]]); }
  return P;
}
function MP(t, a, b, o) {
  const v = lerpView(o.v0, o.v1 || o.v0, ease(prog(t, a + (o.z0 || 0), o.z1 ? a + o.z1 : b)));
  drawMap(v, { sea: o.sea, bright: o.bright }); mapLook(t);
  for (const it of o.items || []) {
    if (t < it.at) continue;
    const r = prog(t, it.at, it.at + (it.f || 0.5)) * (it.until ? 1 - prog(t, it.until - 0.3, it.until) : 1);
    if (r <= 0) continue;
    const [x, y] = it.lon != null ? proj(v, it.lon, it.lat) : [0, 0];
    if (it.k === 'pin') { townDot(v, it.lon, it.lat, it.txt, r); }
    else if (it.k === 'glow') { glow(x, y, it.r || 60, r, it.pulse ? t : 0); if (it.txt) text(it.txt, x, y + (it.ty || 64), { size: 24, spacing: 4, align: 'center', alpha: r, shadow: 10 }); }
    else if (it.k === 'mark') marker(x, y, r, it.solid, it.txt);
    else if (it.k === 'lab') mapLab(it.txt, x, y, { size: it.size || 30, alpha: r * (it.alpha || 1), spacing: it.sp, weight: it.w, color: it.col });
    else if (it.k === 'line') { const e = goldLine(v, it.pts, prog(t, it.at, it.at + (it.dur || 2)), it); if (it.ship && e) { ctx.save(); ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(e[0], e[1], 7, 0, 7); ctx.fill(); ctx.restore(); } }
    else if (it.k === 'x') {
      const s = 26, kk = easeOut(r);
      ctx.save(); ctx.strokeStyle = ACC; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(lerp(x - s, x + s, Math.min(1, kk * 2)), lerp(y - s, y + s, Math.min(1, kk * 2)));
      if (kk > 0.5) { ctx.moveTo(x + s, y - s); ctx.lineTo(lerp(x + s, x - s, (kk - 0.5) * 2), lerp(y - s, y + s, (kk - 0.5) * 2)); } ctx.stroke(); ctx.restore();
      if (it.txt) label(it.txt, x + 50, y - 26, r, { size: 26 });
    }
    else if (it.k === 'cloud') {   // drifting plutonium dust
      const g = prog(t, it.at, it.at + (it.dur || 5));
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 26; i++) {
        const src = it.src[i % it.src.length], [sx, sy] = proj(v, src[0], src[1]);
        const ang = (it.dir || -0.6) + (rnd(i + 3) - 0.5) * 1.2, d = g * (60 + rnd(i) * 320);
        const cx = sx + Math.cos(ang) * d, cy = sy + Math.sin(ang) * d, rr = 40 + g * (60 + rnd(i + 9) * 120);
        const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(232,40,20,${0.22 * r})`); gr.addColorStop(1, 'rgba(232,40,20,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill();
      }
      ctx.restore();
      if (it.txt) label(it.txt, x + 60, y - 160, prog(t, it.at + 1.2, it.at + 1.8), { size: 30 });
    }
    else if (it.k === 'grid') {   // Bayesian search grid, squares warming toward the hot cell
      const gsz = it.gs || 64, hx = x, hy = y;
      ctx.save(); ctx.globalAlpha = r;
      for (let i = -7; i <= 7; i++) for (let j = -4; j <= 4; j++) {
        const cx = hx + i * gsz, cy = hy + j * gsz, d = Math.hypot(i + (it.offx || 0), j + (it.offy || 0));
        const heat = clamp(prog(t, it.at + 0.4, it.at + (it.dur || 3)) * Math.exp(-d * 0.45) * 1.25 + 0.05 * rnd(i * 13 + j));
        ctx.strokeStyle = 'rgba(150,200,230,0.28)'; ctx.lineWidth = 1; ctx.strokeRect(cx - gsz / 2, cy - gsz / 2, gsz, gsz);
        ctx.fillStyle = `rgba(${Math.round(lerp(60, 255, heat))},${Math.round(lerp(120, 70, heat))},${Math.round(lerp(200, 30, heat))},${0.08 + 0.42 * heat})`;
        ctx.fillRect(cx - gsz / 2 + 1, cy - gsz / 2 + 1, gsz - 2, gsz - 2);
      }
      ctx.restore();
      if (it.txt) label(it.txt, 80, 80, r, { size: 28 });
    }
    else if (it.k === 'stamp') {
      const s = lerp(1.6, 1, easeOut(prog(t, it.at, it.at + 0.25)));
      ctx.save(); ctx.translate(W / 2 + (it.dx || 0), H / 2 + (it.dy || 0)); ctx.rotate(-0.08); ctx.scale(s, s); ctx.globalAlpha = r;
      const w = tw(it.txt, { size: 70, weight: 600, spacing: 6 }) + 70;
      ctx.strokeStyle = '#e8180f'; ctx.lineWidth = 8; ctx.strokeRect(-w / 2, -70, w, 140); ctx.restore();
      ctx.save(); ctx.translate(W / 2 + (it.dx || 0), H / 2 + (it.dy || 0)); ctx.rotate(-0.08); ctx.scale(s, s);
      text(it.txt, 0, 24, { size: 70, weight: 600, spacing: 6, align: 'center', alpha: r, color: '#ff3a2a' });
      if (it.sub) text(it.sub, 0, 110 + 20, { size: 30, spacing: 10, align: 'center', alpha: r, color: '#f4f1ea', shadow: 10 });
      ctx.restore();
    }
    else if (it.k === 'hatch') {
      const rr = it.r || 120;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rr * 1.4, rr, -0.5, 0, 7); ctx.clip();
      ctx.fillStyle = `rgba(232,24,15,${0.25 * r})`; ctx.fillRect(x - 400, y - 400, 800, 800);
      ctx.strokeStyle = `rgba(255,80,50,${0.75 * r})`; ctx.lineWidth = 3;
      for (let i = -30; i < 30; i++) { ctx.beginPath(); ctx.moveTo(x - 400 + i * 22, y + 400); ctx.lineTo(x + 400 + i * 22, y - 400); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.strokeStyle = `rgba(255,90,60,${r})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, rr * 1.4, rr, -0.5, 0, 7); ctx.stroke(); ctx.restore();
      if (it.txt) label(it.txt, x + rr * 1.5, y - rr, r, { size: 30 });
    }
    else if (it.k === 'note') text(it.txt, 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.75 * r, shadow: 6 });
  }
  mapHUD(v, fadeIO(t, a + 0.3, b - 0.1));
  if (o.credit !== false) credit(o.credit || 'Satellite: Sentinel-2 cloudless by EOX (Copernicus Sentinel data 2016)', fadeIO(t, a + 0.2, b - 0.1) * 0.8);
  if (o.fx) o.fx(t, v);
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
}

// ---------- illustrations ----------
function seaBase(t, hz, o = {}) {
  let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, o.sky0 || '#151b21'); g.addColorStop(1, o.sky1 || '#4e5a62'); ctx.fillStyle = g; ctx.fillRect(-200, -400, W + 400, hz + 400);
  g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#29333a'); g.addColorStop(1, '#0b1013'); ctx.fillStyle = g; ctx.fillRect(-200, hz, W + 400, H - hz + 600);
  if (o.hills !== false) { ctx.fillStyle = '#242c33'; ctx.beginPath(); ctx.moveTo(-200, hz); for (let x = -200; x <= W + 200; x += 40) ctx.lineTo(x, hz - 34 - 26 * Math.sin(x * 0.004 + 2) - 14 * Math.sin(x * 0.012)); ctx.lineTo(W + 200, hz); ctx.fill(); }
  ctx.strokeStyle = 'rgba(200,215,225,0.08)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = hz + 12 + i * i * 0.75; ctx.beginPath(); for (let x = -200; x <= W + 200; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.01 + t * 1.2 + i) * (1 + i * 0.15)); ctx.stroke(); }
}
function boatShape(x, y, s, t) {
  const bob = Math.sin(t * 1.4) * 5, rock = Math.sin(t * 1.1) * 0.02;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(rock); ctx.scale(s, s); ctx.fillStyle = '#07090b';
  ctx.beginPath(); ctx.moveTo(-190, 0); ctx.lineTo(180, 0); ctx.quadraticCurveTo(170, 40, 120, 52); ctx.lineTo(-150, 52); ctx.quadraticCurveTo(-185, 30, -190, 0); ctx.fill();
  ctx.fillRect(-40, -58, 80, 58); ctx.fillRect(-4, -170, 6, 120); ctx.fillRect(-120, -100, 4, 100);
  ctx.strokeStyle = '#07090b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-1, -170); ctx.lineTo(-118, -100); ctx.moveTo(-1, -170); ctx.lineTo(170, -4); ctx.stroke();
  ctx.restore();
}
function ILL_label(t, a) { label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 }); }
function seaMan(t, a, b, o) {   // a pilot in the water, a boat arriving
  const k = prog(t, a, b), s = lerp(1.0, 1.1, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  const hz = 520; seaBase(t, hz, { hills: false, sky0: '#11171c', sky1: '#3c474f' });
  const mx = 980, my = 760 + Math.sin(t * 1.6) * 6;
  for (let r = 0; r < 3; r++) { const ph = ((t * 0.5 + r / 3) % 1); ctx.strokeStyle = `rgba(220,230,235,${0.35 * (1 - ph)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(mx, my + 8, 30 + ph * 90, 6 + ph * 18, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#0a0d10'; ctx.beginPath(); ctx.arc(mx, my - 14, 16, 0, 7); ctx.fill(); ctx.fillRect(mx - 22, my - 2, 44, 12);
  const bk = ease(prog(t, o.boatAt, o.boatAt + 4)); boatShape(lerp(-300, 640, bk), hz + 110, 0.75, t);
  ctx.restore();
  ILL_label(t, a);
  if (o.min) { const ca = prog(t, o.min, o.min + 0.4); if (ca > 0) { text(countTo(45, o.min, t, 1.4) + ' MIN', W - 100, 190, { size: 110, weight: 600, align: 'right', alpha: ca, shadow: 20 }); text('IN THE SEA', W - 104, 244, { size: 28, spacing: 10, weight: 300, align: 'right', alpha: ca * 0.85, shadow: 8 }); } }
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  black(1 - prog(t, a, a + 0.3));
}
function boatSight(t, a, b, o) {   // the fisherman sees a parachute sink
  const k = prog(t, a, b), s = lerp(1.0, 1.12, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  const hz = 600; seaBase(t, hz);
  const pk = prog(t, o.drop, o.splash), px = 1330, py = lerp(140, hz + 6, pk);
  if (t >= o.drop && pk < 1) parachute(px, py, 0.55, 0.9, Math.sin(t * 1.5));
  if (t > o.splash) { const rk = prog(t, o.splash, o.splash + 2.4); for (let r = 0; r < 3; r++) { const kk = clamp(rk - r * 0.15); if (kk <= 0) continue; ctx.strokeStyle = `rgba(230,235,240,${0.5 * (1 - kk)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, hz + 8, 20 + kk * 120, 4 + kk * 16, 0, 0, 7); ctx.stroke(); } }
  if (o.debris) for (let i = 0; i < 18; i++) { const sp = 90 + rnd(i) * 140, x0 = 300 + rnd(i + 5) * 1300, y = ((t - a + rnd(i + 2) * 4) * sp) % (hz + 50); glow(x0 + Math.sin(t + i) * 20, y, 10 + rnd(i) * 10, 0.6 * (1 - prog(t, o.debrisEnd || b, (o.debrisEnd || b) + 1))); }
  boatShape(560, hz + 150, 1, t);
  ctx.restore();
  ILL_label(t, a);
  black(1 - prog(t, a, a + 0.3));
}
function crewCard(t, a, b, o) {
  black(1);
  const rows = [['KC-135 TANKER', 4, o.tk, 4], ['B-52 BOMBER', 7, o.tb, 3]];
  rows.forEach(([nm, n, td, nd], r) => {
    const y = 420 + r * 260, ra = prog(t, a + 0.2 + r * 0.3, a + 0.7 + r * 0.3);
    text(nm, 300, y - 70, { size: 34, spacing: 8, weight: 400, alpha: ra, color: '#cfc9bd' });
    for (let i = 0; i < n; i++) {
      const dead = i < nd && t > td + i * 0.12, x = 340 + i * 150;
      const surv = r === 1 && i >= nd && t > o.ts;
      ctx.save(); ctx.globalAlpha = ra * prog(t, a + 0.3 + r * 0.3 + i * 0.05, a + 0.6 + r * 0.3 + i * 0.05);
      person(x, y + 70, 1.6, dead ? 'rgba(120,120,120,0.35)' : surv ? ACC : '#f4f1ea'); ctx.restore();
    }
  });
  const ca = prog(t, o.ts + 0.3, o.ts + 0.8);
  text('7 DEAD', W - 300, 470, { size: 90, weight: 600, align: 'right', alpha: prog(t, o.tb + 0.4, o.tb + 0.9), shadow: 10 });
  text('4 SURVIVED', W - 300, 720, { size: 90, weight: 600, align: 'right', alpha: ca, color: ACC, shadow: 10 });
}
function crossSection(t, a, b, o) {   // the canyon slope, half a mile down
  const k = prog(t, a, b);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d2532'); g.addColorStop(0.35, '#07141c'); g.addColorStop(1, '#02060a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // drifting particles
  ctx.save(); ctx.fillStyle = 'rgba(190,220,235,0.35)';
  for (let i = 0; i < 90; i++) { const x = (rnd(i) * W + t * 8 * (0.5 + rnd(i + 4))) % W, y = (rnd(i + 2) * H + t * 5) % H; ctx.fillRect(x, y, 2, 2); } ctx.restore();
  // slope
  const sl = x => 280 + (x - 200) * 0.62;
  ctx.fillStyle = '#1b1c1b'; ctx.beginPath(); ctx.moveTo(200, H + 10); ctx.lineTo(200, sl(200)); ctx.lineTo(1500, sl(1500)); ctx.lineTo(1500, H + 10); ctx.closePath();
  ctx.moveTo(-10, 330); ctx.lineTo(200, sl(200)); ctx.lineTo(200, H + 10); ctx.lineTo(-10, H + 10); ctx.fill();
  ctx.fillStyle = '#121312'; ctx.beginPath(); ctx.moveTo(1500, sl(1500)); ctx.lineTo(W + 10, sl(1500) + 30); ctx.lineTo(W + 10, H + 10); ctx.lineTo(1500, H + 10); ctx.fill();
  ctx.strokeStyle = 'rgba(150,170,175,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 330); ctx.lineTo(200, sl(200)); ctx.lineTo(1500, sl(1500)); ctx.lineTo(W + 10, sl(1500) + 30); ctx.stroke();
  // bomb position along the slope
  let bx = o.bx || 820;
  if (o.slideAt) bx += 480 * ease(prog(t, o.slideAt, o.slideAt + 2.6));
  const by = sl(bx) - 22, ang = Math.atan(0.62);
  // light from Alvin
  const lightA = o.light ? prog(t, o.light, o.light + 1) : 0;
  if (o.alvin) {
    const ax = lerp(1500, bx + 340, ease(prog(t, a, a + 3))), ay = by - 220 + Math.sin(t) * 6;
    if (lightA > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const lg = ctx.createRadialGradient(ax - 60, ay + 40, 10, bx, by, 380); lg.addColorStop(0, `rgba(255,240,200,${0.5 * lightA})`); lg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(ax - 40, ay + 20); ctx.lineTo(bx - 260, by + 120); ctx.lineTo(bx + 120, by + 200); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(ax, ay); ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 34, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#c9c1b0'; ctx.fillRect(-12, -52, 30, 24); ctx.fillStyle = '#ff6a1a'; ctx.beginPath(); ctx.arc(-58, 6, 6, 0, 7); ctx.fill(); ctx.restore();
    label('ALVIN', ax - 40, ay - 120, prog(t, a + 1, a + 1.5), { size: 26 });
  }
  // the bomb in its parachute
  ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(220,215,205,0.55)'; ctx.beginPath(); ctx.moveTo(40, -16); ctx.quadraticCurveTo(140, -60, 200, -10); ctx.quadraticCurveTo(150, 10, 40, 12); ctx.fill();
  ctx.fillStyle = '#b9b6ad'; ctx.beginPath(); ctx.roundRect(-70, -18, 120, 36, 18); ctx.fill(); ctx.restore();
  if (o.found) glow(bx, by, 70, prog(t, o.found, o.found + 0.6) * (o.slideAt ? 1 - prog(t, o.slideAt + 1.6, o.slideAt + 2.8) : 1), t);
  // lifting line, then the snap
  if (o.line) {
    const up = o.snap ? (t < o.snap ? 1 : 0) : 1;
    ctx.strokeStyle = 'rgba(230,230,230,0.8)'; ctx.lineWidth = 2;
    if (up) { ctx.beginPath(); ctx.moveTo(bx, by - 10); ctx.lineTo(bx + 30, -10); ctx.stroke(); }
    else { const f = prog(t, o.snap, o.snap + 1.2); ctx.beginPath(); ctx.moveTo(bx + 30, -10); ctx.lineTo(bx + 30 + 40 * f, lerp(by - 200, -10, f)); ctx.stroke(); }
    if (o.snap && t > o.snap && t < o.snap + 0.12) flash(0.5);
  }
  if (o.robot) {   // CURV wrapped in the parachute
    const rx = bx + 70, ry = by - 110 + Math.sin(t * 1.3) * 4;
    ctx.fillStyle = '#d9a53a'; ctx.fillRect(rx - 60, ry - 34, 120, 68); ctx.fillStyle = '#7c6a3b'; ctx.fillRect(rx - 60, ry + 30, 120, 8);
    ctx.strokeStyle = 'rgba(230,225,215,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(bx + 40, by - 10); ctx.quadraticCurveTo(rx - 80 + i * 20, ry + 80 + Math.sin(t + i) * 10, rx - 50 + i * 16, ry + 30); ctx.stroke(); }
    label('CURV', rx + 80, ry - 60, prog(t, a + 0.6, a + 1.1), { size: 26 });
    if (o.cable) { ctx.strokeStyle = 'rgba(230,230,230,0.8)'; ctx.beginPath(); ctx.moveTo(rx, ry - 34); ctx.lineTo(rx + 20, -10); ctx.stroke(); }
  }
  // depth bar
  ctx.save(); ctx.globalAlpha = prog(t, a + 0.5, a + 1.0);
  ctx.strokeStyle = 'rgba(240,240,240,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110, 60); ctx.lineTo(110, by); ctx.stroke();
  for (let y = 60; y < by; y += 40) { ctx.beginPath(); ctx.moveTo(110, y); ctx.lineTo(124, y); ctx.stroke(); }
  ctx.restore();
  text('SURFACE', 136, 72, { size: 22, spacing: 6, alpha: prog(t, a + 0.5, a + 1), color: '#cfe0ea' });
  text('≈ HALF A MILE DOWN', 136, Math.min(by, H - 80), { size: 30, spacing: 6, weight: 600, alpha: prog(t, a + 0.8, a + 1.3), shadow: 8 });
  if (o.card) bigNum(o.card[0], o.card[1] || '', o.card[2], t, { size: 120, y: 260, color: ACC, subColor: '#f4f1ea', subSize: 30 });
  label('ILLUSTRATION', W - 330, 80, prog(t, a + 0.3, a + 0.8), { size: 24 });
  black(1 - prog(t, a, a + 0.3));
}
function riseUp(t, a, b) {
  const k = ease(prog(t, a, b));
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgb(${Math.round(lerp(10, 120, k))},${Math.round(lerp(30, 160, k))},${Math.round(lerp(42, 180, k))})`); g.addColorStop(1, '#02060a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = 'rgba(200,225,235,0.4)';
  for (let i = 0; i < 120; i++) { const x = rnd(i) * W, y = (rnd(i + 2) * H + (t - a) * (160 + rnd(i + 5) * 200)) % H; ctx.fillRect(x, y, 2, 4); } ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const x = 300 + i * 260 + Math.sin(t * 0.5 + i) * 60; const lg = ctx.createLinearGradient(x, 0, x + 120, H); lg.addColorStop(0, `rgba(220,240,255,${0.18 * k})`); lg.addColorStop(1, 'rgba(220,240,255,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 80, 0); ctx.lineTo(x + 260, H); ctx.lineTo(x + 140, H); ctx.fill(); } ctx.restore();
  label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 });
}
function beach(t, a, b, o) {   // ambassador and minister walk into the sea, cameras flash
  const k = prog(t, a, b), s = lerp(1.0, 1.08, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  const hz = 470; seaBase(t, hz, { sky0: '#2a3640', sky1: '#8a9aa2' });
  ctx.fillStyle = '#6d6455'; ctx.beginPath(); ctx.moveTo(-200, 860); ctx.quadraticCurveTo(W / 2, 780, W + 200, 900); ctx.lineTo(W + 200, H + 200); ctx.lineTo(-200, H + 200); ctx.fill();
  ctx.strokeStyle = 'rgba(240,245,245,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = -200; x <= W + 200; x += 20) ctx.lineTo(x, 835 + Math.sin(x * 0.02 + t * 2) * 6 - (x - W / 2) * 0.0); ctx.stroke();
  const wk = ease(prog(t, o.walk, o.walk + 5));
  for (const [dx, h] of [[0, 1], [90, 0.96]]) {
    const x = 900 + dx, y = lerp(900, 800, wk);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, lerp(900, 830, wk) + 30 * (1 - wk)); ctx.clip(); person(x, y, 2.4 * h, '#0b0e11'); ctx.restore();
  }
  // press on the left
  for (let i = 0; i < 5; i++) { const x = 140 + i * 90; person(x, 1010, 2.2, '#07090b'); }
  for (let i = 0; i < 5; i++) { const fl = Math.sin(t * 7 + i * 2.1) > 0.97 ? 1 : 0; if (fl) glow(170 + i * 90, 900, 70, 0.9); }
  ctx.restore();
  ILL_label(t, a);
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  black(1 - prog(t, a, a + 0.3));
}
function underTilt(t, a, b) {   // camera drops below the surface into the dark
  const k = ease(prog(t, a, b)), off = k * 1100;
  ctx.save(); ctx.translate(0, -off);
  seaBase(t, 470, { sky0: '#2a3640', sky1: '#8a9aa2' });
  const g = ctx.createLinearGradient(0, 600, 0, 2300); g.addColorStop(0, '#16303c'); g.addColorStop(1, '#000'); ctx.fillStyle = g; ctx.fillRect(-200, 600, W + 400, 1800);
  ctx.restore();
  label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8) * (1 - k), { size: 24 });
}
function newsCard(t, a, b, o) {
  black(1);
  const papers = [['THE BOMB THAT WAS LOST', -0.05, 520, 420], ['NAVY HUNTS OFF SPAIN', 0.04, 1180, 470], ['FEAR ON THE COAST', -0.02, 860, 640]];
  papers.forEach(([hd, r, x, y], i) => {
    const pa = prog(t, a + 0.3 + i * 0.8, a + 0.8 + i * 0.8); if (pa <= 0) return;
    const s = lerp(1.25, 1, easeOut(pa));
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.globalAlpha = pa;
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30; ctx.fillStyle = '#d9d2c1'; ctx.fillRect(-380, -250, 760, 500); ctx.shadowBlur = 0;
    ctx.fillStyle = '#1b1915'; ctx.font = '600 58px Oswald'; ctx.textAlign = 'center'; ctx.fillText(hd, 0, -150);
    ctx.fillRect(-340, -120, 680, 4);
    ctx.fillStyle = 'rgba(30,28,24,0.55)'; for (let l = 0; l < 9; l++) for (let c = 0; c < 3; c++) ctx.fillRect(-340 + c * 232, -90 + l * 34, 210 - (l % 3) * 30, 12);
    ctx.restore();
  });
  label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 });
}
function ledger(t, a, b, o) {
  photo(IMG['harbour.jpg'], lerp(1.1, 1.18, prog(t, a, b)), 0.5, 0.5, 'saturate(0.2) brightness(0.3) contrast(1.1)');
  const L = [[o.l1, 'SALVAGE CLAIM', 'MILLIONS?', '#f4f1ea'], [o.l2, 'VALUE OF THE BOMB', '$2,000,000,000', '#f4f1ea'], [o.l3, 'SETTLED · NEW YORK · 1971', '$10,000', ACC]];
  L.forEach(([t0, k, v, col], i) => {
    const ra = prog(t, t0, t0 + 0.5); if (ra <= 0) return;
    const y = 340 + i * 190;
    text(k, 300, y, { size: 32, spacing: 8, weight: 400, alpha: ra, color: '#cfc9bd', shadow: 8 });
    let vv = v; if (i === 1) vv = '$' + fmt(countTo(2000000000, t0, t, 1.4));
    text(vv, W - 300, y + 8, { size: 84, weight: 600, align: 'right', alpha: ra, color: col, shadow: 14 });
    ctx.save(); ctx.globalAlpha = ra * 0.4; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(300, y + 40, W - 600, 1); ctx.restore();
  });
  if (t > o.l3) { const sk = easeOut(prog(t, o.l3 + 0.6, o.l3 + 1.2)); ctx.save(); ctx.strokeStyle = ACC; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W - 300 - tw('MILLIONS?', { size: 84, weight: 600 }) - 10, 340 + 0); ctx.lineTo(W - 300 - tw('MILLIONS?', { size: 84, weight: 600 }) - 10 + (tw('MILLIONS?', { size: 84, weight: 600 }) + 20) * sk, 340 - 30 * sk); ctx.stroke(); ctx.restore(); }
  credit('Craven, quoted on Wikipedia: salvage is usually 1–2% of value', fadeIO(t, a + 0.2, b - 0.1));
}
function streetSign(t, a, b) {
  const k = prog(t, a, b), s = lerp(1.0, 1.1, ease(k));
  photo(IMG['entrada.jpg'], 1.2, 0.5, 0.4, 'saturate(0.3) brightness(0.32) blur(6px)');
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#f2f0ea'; ctx.beginPath(); ctx.roundRect(-560, -150, 1120, 300, 18); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#1f4e8c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-536, -126, 1072, 252, 10); ctx.stroke();
  ctx.fillStyle = '#1f4e8c'; ctx.textAlign = 'center'; ctx.font = '500 40px Oswald'; ctx.fillText('CALLE', 0, -50);
  ctx.font = '600 96px Oswald'; ctx.fillText('17 DE ENERO DE 1966', 0, 60);
  ctx.restore();
  label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 });
  black(1 - prog(t, a, a + 0.4));
}
function calendar(t, a, b, o) {
  photo(IMG['entrada.jpg'], lerp(1.15, 1.25, prog(t, a, b)), 0.5, 0.45, 'saturate(0.25) brightness(0.3)');
  const y = Math.round(lerp(2015, 2025, ease(prog(t, o.t0, o.t0 + 2.6))));
  text('19 OCTOBER 2015', W / 2, 300, { size: 40, spacing: 10, align: 'center', alpha: prog(t, a + 0.1, a + 0.6), color: '#cfc9bd', shadow: 8 });
  text('US AND SPAIN SIGN A STATEMENT OF INTENT', W / 2, 360, { size: 30, spacing: 6, align: 'center', alpha: prog(t, a + 0.3, a + 0.8), shadow: 8 });
  text(String(y), W / 2, 640, { size: 240, weight: 600, align: 'center', alpha: prog(t, o.t0 - 0.3, o.t0), shadow: 20 });
  text('CLEAN-UP NOT COMPLETE', W / 2, 740, { size: 50, spacing: 14, align: 'center', alpha: prog(t, o.t0 + 2.6, o.t0 + 3.1), color: ACC, shadow: 10 });
  credit('Background: Entrada a Palomares · José Guerrero, CC BY-SA 3.0', fadeIO(t, a + 0.2, b - 0.1));
}
function shipsCard(t, a, b, o) {
  photo(IMG['skill.jpg'], lerp(1.2, 1.3, prog(t, a, b)), 0.5, 0.5, 'saturate(0.3) brightness(0.28)');
  for (let i = 0; i < 22; i++) {
    const ra = prog(t, o.t0 + i * 0.06, o.t0 + 0.3 + i * 0.06); if (ra <= 0) continue;
    const x = 260 + (i % 11) * 128, y = 360 + Math.floor(i / 11) * 110;
    ctx.save(); ctx.globalAlpha = ra; ctx.fillStyle = '#f4f1ea';
    ctx.beginPath(); ctx.moveTo(x - 46, y); ctx.lineTo(x + 46, y); ctx.lineTo(x + 34, y + 20); ctx.lineTo(x - 38, y + 20); ctx.fill(); ctx.fillRect(x - 14, y - 22, 26, 22); ctx.fillRect(x - 2, y - 44, 4, 22); ctx.restore();
  }
  bigNum('20+ SHIPS', '', o.t0 + 0.4, t, { size: 110, y: 720, color: '#f4f1ea' });
  bigNum('≈150 DIVERS', '', o.t1, t, { size: 110, y: 870, color: ACC });
  credit('Background: USS Skill off Spain, Feb 1966 · US Navy', fadeIO(t, a + 0.2, b - 0.1));
}
// ---------- DOC02 episode settings ----------
window.EP_PLACE = 'SOUTH GEORGIA';
window.EP_YEAR_DEFAULT = '1916';
window.EP_YEAR = { 'stromness.jpg': 'TODAY', 'stromness_bay.jpg': 'TODAY', 'shack_suit.jpg': '1914', 'night.jpg': '1915', 'beset.jpg': '1915', 'eiparty.jpg': '1916', 'shack_hurley.jpg': '1916', 'waving.jpg': '1916', 'camp.jpg': '1916', 'launch.jpg': '1916', 'sail.jpg': '1915', 'heeled.jpg': '1915', 'sinking.jpg': '1915', 'dogs.jpg': '1915', 'kennel.jpg': '1915', 'oceancamp.jpg': '1915', 'pressure.jpg': '1915', 'chippy.jpg': '1914', 'worsley.jpg': '1917', 'wild.jpg': 'FRANK WILD', 'hurley.jpg': '1915', 'eiboats.jpg': '1916', 'ice2.jpg': '1915', 'lead.jpg': '1915', 'hauling.jpg': '1915', 'allwell.jpg': '1916', 'pointwild.jpg': '1916', 'pardo.jpg': '1916', 'yelcho.jpg': '1916', 'war.jpg': '1917' };
const STROM = [-36.708, -54.158], KHB = [-37.25, -54.15], EI = [-55.1, -61.1], PW = [-54.98, -61.10];
const vAnt = { lon: -37.5, lat: -56.5, span: 62 }, vSG = { lon: -36.6, lat: -54.25, span: 3.2 }, vScotia = { lon: -46.5, lat: -58.3, span: 26 };

// three men walking over the snow (illustration)
function trio(t, a, b, o) {
  const k = prog(t, a, b);
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a3440'); g.addColorStop(0.55, '#7d8a94'); g.addColorStop(1, '#c9d1d6'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  // far peaks
  ctx.fillStyle = '#56636d'; ctx.beginPath(); ctx.moveTo(-200, 640);
  for (let x = -200; x <= W + 200; x += 30) ctx.lineTo(x, 520 - 120 * Math.abs(Math.sin(x * 0.0021 + 0.6)) - 50 * Math.abs(Math.sin(x * 0.007))); ctx.lineTo(W + 200, 640); ctx.fill();
  ctx.fillStyle = 'rgba(235,240,244,0.55)'; ctx.beginPath(); ctx.moveTo(-200, 640);
  for (let x = -200; x <= W + 200; x += 30) ctx.lineTo(x, 540 - 120 * Math.abs(Math.sin(x * 0.0021 + 0.6)) * 0.55); ctx.lineTo(W + 200, 640); ctx.fill();
  // the ridge they walk on
  ctx.fillStyle = '#e8edf0'; ctx.beginPath(); ctx.moveTo(-200, H + 200); ctx.lineTo(-200, 800);
  for (let x = -200; x <= W + 200; x += 30) ctx.lineTo(x, 780 - 90 * Math.sin((x + 300) * 0.0012)); ctx.lineTo(W + 200, H + 200); ctx.fill();
  // three figures, slow walk left to right
  for (let i = 0; i < 3; i++) {
    const x = lerp(520, 980, k) + i * 120, ridge = 780 - 90 * Math.sin((x + 300) * 0.0012), step = Math.sin(t * 3.2 + i * 1.7);
    ctx.save(); ctx.translate(x, ridge - 6 + Math.abs(step) * 3); ctx.fillStyle = '#12161a';
    ctx.beginPath(); ctx.arc(0, -150, 17, 0, 7); ctx.fill();                       // head
    ctx.beginPath(); ctx.roundRect(-24, -132, 48, 80, 16); ctx.fill();             // body
    ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.strokeStyle = '#12161a';
    ctx.beginPath(); ctx.moveTo(-8, -56); ctx.lineTo(-8 + step * 16, 0); ctx.moveTo(8, -56); ctx.lineTo(8 - step * 16, 0); ctx.stroke();   // legs
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(26, -120); ctx.lineTo(44, 4); ctx.stroke();      // stick / axe
    ctx.restore();
  }
  // rope between them
  ctx.save(); ctx.strokeStyle = 'rgba(18,22,26,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 2; i++) { const x0 = lerp(520, 980, k) + i * 120, x1 = x0 + 120, y0 = 780 - 90 * Math.sin((x0 + 300) * 0.0012) - 90, y1 = 780 - 90 * Math.sin((x1 + 300) * 0.0012) - 90; ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 30, x1, y1); }
  ctx.stroke(); ctx.restore();
  // blowing snow
  ctx.save(); for (let i = 0; i < 140; i++) { const sp = 260 + rnd(i) * 520, x = ((rnd(i + 3) * (W + 400) + (t - a) * sp) % (W + 400)) - 200, y = rnd(i + 9) * H + Math.sin(t + i) * 20;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd(i + 5) * 0.5})`; ctx.beginPath(); ctx.arc(x, y, 1 + rnd(i + 7) * 2.5, 0, 7); ctx.fill(); } ctx.restore();
  ILL_label(t, a);
  if (o.names) label('SHACKLETON · WORSLEY · CREAN', 80, H - 170, prog(t, o.names, o.names + 0.5), { size: 30 });
  if (o.quote) { const q0 = o.quote; black(0.25 * prog(t, q0, q0 + 0.4));
    typeText('"A TERRIBLE TRIO OF SCARECROWS"', q0, t, W / 2, 300, { size: 62, align: 'center', cps: 0.035 });
    text('FRANK WORSLEY, CAPTAIN OF THE ENDURANCE', W / 2, 370, { size: 26, spacing: 8, weight: 400, align: 'center', alpha: prog(t, q0 + 1.2, q0 + 1.7), color: ACC, shadow: 10 }); }
}
function titleCard(t, a, b) {
  black(1);
  const al = prog(t, a + 0.4, a + 1.6) * (1 - prog(t, b - 0.9, b - 0.1));
  const s = lerp(1.04, 1, ease(prog(t, a + 0.4, b)));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  text('ENDURANCE', W / 2, H / 2 - 4, { size: 150, weight: 600, spacing: 34, align: 'center', alpha: al });
  const lw = 560 * easeOut(prog(t, a + 0.9, a + 2.2));
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = ACC; ctx.fillRect(W / 2 - lw / 2, H / 2 + 26, lw, 3); ctx.restore();
  text('SHACKLETON  ·  1914 – 1917', W / 2, H / 2 + 96, { size: 40, weight: 300, spacing: 22, align: 'center', alpha: al * prog(t, a + 1.2, a + 2.2), color: '#d9d3c7' });
  ctx.restore();
}
function endCard(t, a, b) {
  black(1);
  const al = prog(t, a + 0.3, a + 1.3);
  text('TINY TOWN TALES', W / 2, H / 2 - 30, { size: 96, weight: 600, spacing: 20, align: 'center', alpha: al });
  const lw = 420 * easeOut(prog(t, a + 0.6, a + 1.6));
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = ACC; ctx.fillRect(W / 2 - lw / 2, H / 2 + 6, lw, 3); ctx.restore();
  text('BIG TRUE STORIES, TOLD SMALL', W / 2, H / 2 + 70, { size: 34, weight: 300, spacing: 14, align: 'center', alpha: al * prog(t, a + 0.9, a + 1.8), color: '#d9d3c7' });
  text('SOURCES AND PHOTO CREDITS IN THE DESCRIPTION', W / 2, H - 120, { size: 24, weight: 300, spacing: 8, align: 'center', alpha: 0.8 * prog(t, a + 1.4, a + 2.2), color: '#bdb6a8' });
}

// ---------- DOC02 illustrations and cards ----------
function RECON_label(t, a) { label('RECONSTRUCTION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 }); }
// the famous advert (probably never printed), then the NEVER FOUND stamp and the real applications
function advert(t, a, b, o) {
  bg('desk', 'brightness(0.8)');
  const k = prog(t, a, b), s = lerp(1.0, 1.07, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2 - 10); ctx.scale(s, s); ctx.rotate(-0.025);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 50; ctx.drawImage(TEX.paper, -560, -340, 1120, 680); ctx.restore();
  ctx.strokeStyle = 'rgba(40,34,26,0.85)'; ctx.lineWidth = 3; ctx.strokeRect(-500, -285, 1000, 570); ctx.lineWidth = 1; ctx.strokeRect(-488, -273, 976, 546);
  const ink = '#221d16';
  const L = [['MEN WANTED', 96, -120, 600], ['FOR HAZARDOUS JOURNEY.', 52, -30, 500], ['SAFE RETURN DOUBTFUL.', 52, 150, 500]];
  L.forEach(([s2, sz, y, wgt], i) => { const r = prog(t, a + 0.3 + i * 0.5, a + 0.8 + i * 0.5); text(s2, 0, y, { size: sz, weight: wgt, spacing: 6, align: 'center', color: ink, alpha: r }); });
  ctx.fillStyle = 'rgba(34,29,22,0.45)'; for (let l = 0; l < 3; l++) { const ww = 640 - l * 120; ctx.fillRect(-ww / 2, 30 + l * 26, ww, 9); }
  ctx.fillRect(-300, 200, 600, 2);
  text('— ERNEST SHACKLETON —', 0, 240, { size: 24, font: 'Courier Prime', weight: 400, spacing: 3, align: 'center', color: ink, alpha: prog(t, a + 1.6, a + 2.1) });
  ctx.restore();
  RECON_label(t, a);
  if (o.stamp) { const r = prog(t, o.stamp, o.stamp + 0.25); if (r > 0) { const sc = lerp(1.7, 1, easeOut(r)); ctx.save(); ctx.translate(W / 2 + 180, H / 2 + 40); ctx.scale(sc, sc); ctx.translate(-(W / 2 + 180), -(H / 2 + 40)); stamp('NEVER FOUND', W / 2 + 180, H / 2 + 40, -0.12, r, 96); ctx.restore(); } }
  if (o.count) bigNum('≈' + fmt(Math.round(countTo(5000, o.count, t, 1.4) / 10) * 10), 'APPLICATIONS', o.count, t, { size: 170, y: H / 2 + 40, dim: 0.62 });
}
// polaroid grid of real people, each with a name tag
function crewGrid(t, a, b, o) {
  bg('cork', 'brightness(0.55)');
  const n = o.cells.length, cw = 330, ch = 420, gap = 60, x0 = W / 2 - (n * cw + (n - 1) * gap) / 2;
  o.cells.forEach(([img, nm, role, t0, fx, fy], i) => {
    const r = prog(t, t0, t0 + 0.45); if (r <= 0) return;
    const x = x0 + i * (cw + gap), y = 250 + (i % 2) * 40, rot = (rnd(i + 3) - 0.5) * 0.08, sc = lerp(1.25, 1, easeOut(r));
    ctx.save(); ctx.globalAlpha = r; ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-cw / 2, -ch / 2);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10; ctx.fillStyle = '#efe9dc'; ctx.fillRect(-16, -16, cw + 32, ch + 120); ctx.restore();
    cover(IMG[img], 0, 0, cw, ch, 1.05 + 0.04 * prog(t, t0, b), fx || 0.5, fy || 0.35);
    text(nm, cw / 2, ch + 52, { size: 32, weight: 600, spacing: 3, align: 'center', color: '#1d1a15' });
    text(role, cw / 2, ch + 88, { size: 22, weight: 400, spacing: 5, align: 'center', color: '#b3261e' });
    ctx.restore(); pin(x + cw / 2, y - 4);
  });
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
// a wall of glass plates; most crack and fall, about a quarter stay
function plates(t, a, b, o) {
  black(1);
  const cols = 8, rows = 4, pw = 200, ph = 150, gx = 22, x0 = W / 2 - (cols * pw + (cols - 1) * gx) / 2, y0 = 170;
  for (let i = 0; i < cols * rows; i++) {
    const c = i % cols, r = Math.floor(i / cols), keep = rnd(i * 7 + 1) < 0.24;
    let x = x0 + c * (pw + gx), y = y0 + r * (ph + gx), al = prog(t, a + 0.1 + i * 0.02, a + 0.4 + i * 0.02), rot = 0;
    const sm = o.smash + rnd(i + 11) * 1.6;
    if (!keep && t > sm) { const f = t - sm; y += 900 * f * f; rot = (rnd(i + 5) - 0.5) * f * 2; al *= 1 - prog(t, sm + 0.4, sm + 1.1); }
    if (al <= 0) continue;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate(rot);
    cover(IMG[o.imgs[i % o.imgs.length]], -pw / 2, -ph / 2, pw, ph, 1.2, rnd(i + 2), rnd(i + 4), 'grayscale(1) contrast(1.1) brightness(0.85)');
    ctx.strokeStyle = 'rgba(220,225,230,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
    if (!keep && t > sm - 0.25) { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); const cx = (rnd(i + 8) - 0.5) * pw * 0.5, cy = (rnd(i + 9) - 0.5) * ph * 0.5; for (let k2 = 0; k2 < 5; k2++) { const an = k2 * 1.3 + rnd(i + k2); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * pw, cy + Math.sin(an) * ph); } ctx.stroke(); }
    if (keep && t > o.smash + 1.8) { ctx.strokeStyle = ACC; ctx.lineWidth = 4 * prog(t, o.smash + 1.8, o.smash + 2.2); ctx.strokeRect(-pw / 2 - 4, -ph / 2 - 4, pw + 8, ph + 8); }
    ctx.restore();
  }
  bigNum('≈120 KEPT', 'ABOUT 400 SMASHED', o.smash + 2.0, t, { size: 130, y: H - 170, subSize: 32 });
  label('ILLUSTRATION · PLATES SHOWN ARE HURLEY PHOTOS', 80, 60, prog(t, a + 0.3, a + 0.8), { size: 22 });
}
// Shackleton's sum on the ice, then the camp sign
function mathCard(t, a, b, o) {
  photo(IMG[o.img], lerp(1.1, 1.18, prog(t, a, b)), 0.5, 0.5, 'saturate(0.2) brightness(0.3) contrast(1.1)');
  const R = [[o.l1, '2ND MARCH · 7 DAYS', '7.5 MILES'], [o.l2, 'DISTANCE TO LAND', '300+ MILES'], [o.l3, 'TIME AT THAT SPEED', '300+ DAYS']];
  if (!o.norows) R.forEach(([t0, k2, v], i) => {
    const ra = prog(t, t0, t0 + 0.5); if (ra <= 0) return;
    const y = 330 + i * 180;
    text(k2, 320, y, { size: 32, spacing: 8, weight: 400, alpha: ra, color: '#cfc9bd', shadow: 8 });
    text(v, W - 320, y + 8, { size: 88, weight: 600, align: 'right', alpha: ra, color: i === 2 ? ACC : '#f4f1ea', shadow: 14 });
    ctx.save(); ctx.globalAlpha = ra * 0.4; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(320, y + 42, W - 640, 1); ctx.restore();
  });
  if (o.sign) { const r = prog(t, o.sign, o.sign + 0.4); if (r > 0) { black(0.6 * r); const sc = lerp(1.3, 1, easeOut(r));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.rotate(-0.03); ctx.globalAlpha = r;
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30; ctx.fillStyle = '#7a5a36'; ctx.fillRect(-470, -110, 940, 220); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 6; ctx.strokeRect(-450, -92, 900, 184);
    text('PATIENCE CAMP', 0, 36, { size: 110, weight: 600, spacing: 14, align: 'center', color: '#f1e6cf' }); ctx.restore(); } }
  credit(o.credit || '', fadeIO(t, a + 0.2, b - 0.1));
}
// ice floe splitting under the tents
function floeCrack(t, a, b, o) {
  const k = prog(t, a, b), sc = lerp(1.0, 1.08, ease(k));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3b4650'); g.addColorStop(0.4, '#a9b4bb'); g.addColorStop(1, '#e3e8eb'); ctx.fillStyle = g; ctx.fillRect(-100, -100, W + 200, H + 200);
  const sp = o.crack ? ease(prog(t, o.crack, o.crack + 2.4)) * 120 : 0, cr = o.crack ? prog(t, o.crack - 0.2, o.crack + 0.5) : 0;
  const cp = []; for (let i = 0; i <= 24; i++) { const u = i / 24; cp.push([lerp(-50, W + 50, u), 560 + Math.sin(u * 9) * 40 + (rnd(i) - 0.5) * 60]); }
  // water in the crack
  if (cr > 0) { ctx.fillStyle = '#0d1a22'; ctx.beginPath(); cp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] - sp / 2 - 6 * cr) : ctx.moveTo(p[0], p[1] - sp / 2 - 6 * cr)); for (let i = cp.length - 1; i >= 0; i--) ctx.lineTo(cp[i][0], cp[i][1] + sp / 2 + 6 * cr); ctx.fill(); }
  // tents on both halves
  for (let i = 0; i < 5; i++) {
    const x = 380 + i * 290, top = i % 2 === 0, base = top ? 470 - sp / 2 : 740 + sp / 2;
    ctx.fillStyle = '#1a1e22'; ctx.beginPath(); ctx.moveTo(x - 70, base); ctx.lineTo(x, base - 90); ctx.lineTo(x + 70, base); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - 80, base, 160, 10);
  }
  if (cr > 0) { ctx.strokeStyle = `rgba(20,30,36,${cr})`; ctx.lineWidth = 3; ctx.beginPath(); cp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] - sp / 2) : ctx.moveTo(p[0], p[1] - sp / 2)); ctx.stroke(); if (t > o.crack && t < o.crack + 0.1) flash(0.4); }
  ctx.restore();
  ILL_label(t, a);
  if (o.date) { const a2 = prog(t, o.date, o.date + 0.4); typeText('8 APRIL 1916', o.date, t, 80, H - 90, { size: 40, alpha: a2 }); }
  black(1 - prog(t, a, a + 0.3));
}
// the James Caird, labelled side view
function cairdDiagram(t, a, b, o) {
  const k = prog(t, a, b);
  ctx.fillStyle = '#0d1a24'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,170,200,0.12)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const sc = lerp(o.zoom || 1.0, (o.zoom || 1.0) + 0.06, ease(k)); ctx.save(); ctx.translate(W / 2, 560); ctx.scale(sc, sc);
  const dr = prog(t, a + 0.2, a + 1.6); ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 4; ctx.setLineDash([2200 * dr, 4000]);
  ctx.beginPath(); ctx.moveTo(-620, -40); ctx.quadraticCurveTo(-560, 130, -380, 150); ctx.lineTo(420, 150); ctx.quadraticCurveTo(600, 120, 640, -60); ctx.lineTo(-620, -40); ctx.stroke();   // hull
  ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-60, -420); ctx.moveTo(-60, -420); ctx.lineTo(-420, -48); ctx.moveTo(-60, -400); ctx.lineTo(380, -56); ctx.moveTo(380, -40); ctx.lineTo(380, -250); ctx.lineTo(560, -56); ctx.stroke(); ctx.setLineDash([]);   // masts and sails
  const rs = prog(t, o.sides || a + 2, (o.sides || a + 2) + 0.6);
  if (rs > 0) { ctx.fillStyle = `rgba(255,106,26,${0.55 * rs})`; ctx.beginPath(); ctx.moveTo(-620, -40); ctx.lineTo(640, -60); ctx.lineTo(640, -60 - 70 * rs); ctx.lineTo(-620, -40 - 70 * rs); ctx.fill(); }
  const cd = prog(t, o.deck || a + 3, (o.deck || a + 3) + 0.6);
  if (cd > 0) { ctx.strokeStyle = `rgba(242,193,78,${cd})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-620, -110); ctx.lineTo(640, -130); ctx.stroke(); }
  ctx.restore();
  // dimension line
  const dl = prog(t, a + 1.0, a + 1.8); if (dl > 0) { ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 640 * sc, 790); ctx.lineTo(W / 2 - 640 * sc + 1280 * sc * dl, 790); ctx.stroke(); text('22.5 FT  ·  6.9 M', W / 2, 850, { size: 54, weight: 600, spacing: 8, align: 'center', alpha: dl, shadow: 10 }); }
  if (rs > 0) label('RAISED SIDES', 160, 330, rs, { size: 28 });
  if (cd > 0) label('DECK: WOOD + CANVAS + SEAL BLOOD', 1060, 300, cd, { size: 28 });
  text('THE JAMES CAIRD', W / 2, 150, { size: 64, weight: 600, spacing: 14, align: 'center', alpha: prog(t, a + 0.2, a + 0.8), shadow: 10 });
  ILL_label(t, a);
}
// sextant against a cloudy sky; the sun breaks through for a moment
function sextant(t, a, b, o) {
  const k = prog(t, a, b);
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#20262c'); g.addColorStop(1, '#55606a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sx = 1340, sy = 300;
  for (const s0 of o.suns || []) { const r = prog(t, s0, s0 + 0.5) * (1 - prog(t, s0 + 1.6, s0 + 2.4)); if (r > 0) glow(sx, sy, 160, r * 0.9); }
  ctx.save(); for (let i = 0; i < 14; i++) { const x = ((rnd(i) * (W + 800) + (t - a) * (40 + rnd(i + 3) * 50)) % (W + 800)) - 400, y = 120 + rnd(i + 6) * 420;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, 260); gr.addColorStop(0, 'rgba(40,46,52,0.75)'); gr.addColorStop(1, 'rgba(40,46,52,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 260, y - 260, 520, 520); } ctx.restore();
  // sextant silhouette
  ctx.save(); ctx.translate(700, 720); ctx.rotate(-0.25 + Math.sin(t * 0.9) * 0.05); ctx.strokeStyle = '#0b0e11'; ctx.fillStyle = '#0b0e11'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(-190, 0); ctx.moveTo(0, -330); ctx.lineTo(190, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -330, 380, Math.PI / 2 - 0.55, Math.PI / 2 + 0.55); ctx.stroke();
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(80, 40); ctx.stroke(); ctx.fillRect(-60, -250, 120, 34); ctx.beginPath(); ctx.arc(0, -330, 24, 0, 7); ctx.fill(); ctx.restore();
  // swell at the bottom
  ctx.fillStyle = '#0f1418'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 30) ctx.lineTo(x, 930 + Math.sin(x * 0.006 + t * 1.3) * 30 + Math.sin(x * 0.017 + t) * 10); ctx.lineTo(W, H); ctx.fill();
  if (o.count) { const n = (o.suns || []).filter(s0 => t > s0).length; const r = prog(t, o.suns[0], o.suns[0] + 0.4); text(n + (n === 1 ? ' SUN SIGHT' : ' SUN SIGHTS'), W - 120, 160, { size: 64, weight: 600, align: 'right', alpha: r, shadow: 12 }); }
  ILL_label(t, a);
  if (o.name) nameplate(o.name[0], o.name[1], o.name[2], t, o.name[3]);
  black(1 - prog(t, a, a + 0.3));
}
// a tiny boat under a huge grey wave
function bigWave(t, a, b, o) {
  const k = prog(t, a, b);
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.dark ? '#040608' : '#0e1317'); g.addColorStop(1, o.dark ? '#121920' : '#2c353c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rise = o.rise ? ease(prog(t, o.rise, o.rise + 2.6)) : ease(k * 1.4);
  const crest = lerp(800, 330, rise), lip = 140 * rise;
  { const wg = ctx.createLinearGradient(0, crest, 0, H); wg.addColorStop(0, o.dark ? '#3a4a55' : '#6f8290'); wg.addColorStop(1, o.dark ? '#141d23' : '#26323a'); ctx.fillStyle = wg; } ctx.beginPath(); ctx.moveTo(-100, H + 50);
  for (let x = -100; x <= W + 100; x += 20) { const u = x / W; ctx.lineTo(x, lerp(820, crest, Math.exp(-Math.pow((u - 0.62) * 2.3, 2))) + Math.sin(x * 0.02 + t * 2) * 8); }
  ctx.lineTo(W + 100, H + 50); ctx.fill();
  if (rise > 0.3) { ctx.strokeStyle = `rgba(235,240,242,${0.8 * rise})`; ctx.lineWidth = 6; ctx.beginPath(); for (let x = W * 0.42; x <= W * 0.82; x += 16) { const u = x / W; const y = lerp(820, crest, Math.exp(-Math.pow((u - 0.62) * 2.3, 2))); ctx.lineTo(x - lip * Math.exp(-Math.pow((u - 0.62) * 7, 2)), y); } ctx.stroke(); }
  ctx.save(); ctx.fillStyle = 'rgba(230,236,240,0.5)'; for (let i = 0; i < 90; i++) { const x = rnd(i) * W, y = ((rnd(i + 2) * H) + (t - a) * (300 + rnd(i + 5) * 300)) % H; ctx.fillRect(x, y, 2, 10); } ctx.restore();
  // the boat on the slope in front
  const bx = 640, by = 800 + Math.sin(t * 1.5) * 10;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.25 * rise + Math.sin(t * 1.2) * 0.06); ctx.fillStyle = '#050607';
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.lineTo(44, 18); ctx.lineTo(-48, 18); ctx.fill(); ctx.fillRect(-3, -70, 5, 70); ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(40, -4); ctx.lineTo(0, -4); ctx.fill(); ctx.restore();
  ILL_label(t, a);
  if (o.card) bigNum(o.card[0], o.card[1] || '', o.card[2], t, { size: 130, y: 190, subSize: 30 });
  if (o.quote) { typeText('"LIFTED AND FLUNG FORWARD LIKE A CORK"', o.quote, t, W / 2, 150, { size: 54, align: 'center', cps: 0.035 }); text('ERNEST SHACKLETON, SOUTH', W / 2, 210, { size: 24, spacing: 8, weight: 400, align: 'center', alpha: prog(t, o.quote + 1.4, o.quote + 1.9), color: ACC, shadow: 10 }); }
  black(1 - prog(t, a, a + 0.3));
}
// the steam whistle: two clock readings
function whistle(t, a, b, o) {
  photo(IMG[o.img], lerp(1.1, 1.18, prog(t, a, b)), 0.5, 0.5, 'saturate(0.25) brightness(0.32) contrast(1.1)');
  const c1 = prog(t, o.t1, o.t1 + 0.4), c2 = prog(t, o.t2, o.t2 + 0.4);
  const big = c2 > 0 ? '7:00 AM' : '6:30 AM';
  if (c1 > 0) {
    const r = 170, cx = 560, cy = H / 2 - 20, hr = c2 > 0 ? 7 : 6.5, mn = c2 > 0 ? 0 : 30;
    ctx.save(); ctx.globalAlpha = c1; ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r * 0.85, cy + Math.sin(an) * r * 0.85); ctx.lineTo(cx + Math.cos(an) * r * 0.95, cy + Math.sin(an) * r * 0.95); ctx.stroke(); }
    const ha = (hr / 12) * Math.PI * 2 - Math.PI / 2, ma = (mn / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = ACC; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * r * 0.8, cy + Math.sin(ma) * r * 0.8); ctx.stroke(); ctx.restore();
    text(big, 860, H / 2 + 20, { size: 150, weight: 600, alpha: c1, shadow: 20 });
    text(c2 > 0 ? 'THE WHISTLE AGAIN · RIGHT TO THE MINUTE' : 'A STEAM WHISTLE', 866, H / 2 + 90, { size: 32, spacing: 8, weight: 400, alpha: c1, color: ACC, shadow: 10 });
    for (let w2 = 0; w2 < 3; w2++) { const ph2 = ((t - (c2 > 0 ? o.t2 : o.t1)) * 0.8 + w2 / 3) % 1; if (t < o.t1) break; ctx.save(); ctx.strokeStyle = `rgba(244,241,234,${0.35 * (1 - ph2)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 20 + ph2 * 160, 0, 7); ctx.stroke(); ctx.restore(); }
  }
  text('20 MAY 1916 · SOUTH GEORGIA', 80, 120, { size: 30, spacing: 8, weight: 400, alpha: prog(t, a + 0.2, a + 0.7), color: '#cfc9bd', shadow: 8 });
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
// 28 figures, all light up
function allHome(t, a, b, o) {
  photo(IMG[o.img], lerp(1.1, 1.18, prog(t, a, b)), 0.5, 0.5, 'saturate(0.2) brightness(0.26) contrast(1.1)');
  for (let i = 0; i < 28; i++) {
    const c = i % 14, r = Math.floor(i / 14), x = 330 + c * 97, y = 470 + r * 190;
    const on = prog(t, o.t0 + i * 0.07, o.t0 + 0.25 + i * 0.07), ap = prog(t, a + 0.1 + i * 0.015, a + 0.4 + i * 0.015);
    ctx.save(); ctx.globalAlpha = ap; person(x, y, 1.5, on > 0 ? `rgba(255,${Math.round(lerp(255, 106, on * 0.35))},${Math.round(lerp(255, 26, on * 0.35))},${0.4 + 0.6 * on})` : 'rgba(200,200,200,0.3)'); ctx.restore();
  }
  bigNum('28 OF 28', 'CAME HOME ALIVE', o.t0 + 2.2, t, { size: 150, y: 300, subSize: 34 });
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
// the wreck, two miles down (illustration): depth bar, then the stern lettering in a sub's light
function wreck(t, a, b, o) {
  const k = prog(t, a, b);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1a24'); g.addColorStop(1, '#010305'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = 'rgba(190,220,235,0.3)'; for (let i = 0; i < 110; i++) { const x = (rnd(i) * W + t * 6 * (0.5 + rnd(i + 4))) % W, y = (rnd(i + 2) * H + t * 4) % H; ctx.fillRect(x, y, 2, 2); } ctx.restore();
  const lt = o.light ? prog(t, o.light, o.light + 1.5) : 0;
  if (o.stern) {
    const sc = lerp(1.0, 1.08, ease(k)); ctx.save(); ctx.translate(W / 2, H / 2 + 40); ctx.scale(sc, sc);
    ctx.fillStyle = `rgba(52,40,30,${0.25 + 0.75 * lt})`; ctx.beginPath(); ctx.moveTo(-760, -260); ctx.quadraticCurveTo(0, -330, 760, -260); ctx.lineTo(640, 300); ctx.quadraticCurveTo(0, 360, -640, 300); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(120,96,70,${lt})`; ctx.lineWidth = 3; for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(-700, i * 44); ctx.quadraticCurveTo(0, i * 44 + 20, 700, i * 44); ctx.stroke(); }
    const lw = prog(t, o.word || o.light + 1.2, (o.word || o.light + 1.2) + 1.6);
    ctx.save(); ctx.beginPath(); ctx.rect(-600, -140, 1200 * lw, 280); ctx.clip();
    text('ENDURANCE', 0, 40, { size: 150, weight: 600, spacing: 30, align: 'center', color: `rgba(210,180,110,${0.9 * lt})`, shadow: 20 }); ctx.restore();
    text('✶', 0, 140, { size: 60, align: 'center', color: `rgba(210,180,110,${0.8 * lt * lw})` });
    ctx.restore();
    if (lt > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const gr = ctx.createRadialGradient(W / 2 + 200, 200, 30, W / 2, H / 2 + 40, 900); gr.addColorStop(0, `rgba(255,240,210,${0.35 * lt})`); gr.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    RECON_label(t, a);
  } else {
    const d = o.full ? 1 : ease(prog(t, a + 0.3, a + 3.2)), by = lerp(120, H - 160, d);
    ctx.save(); ctx.strokeStyle = 'rgba(240,240,240,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(140, 100); ctx.lineTo(140, by); ctx.stroke(); for (let y = 100; y < by; y += 40) { ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(156, y); ctx.stroke(); } ctx.restore();
    text('SURFACE', 172, 112, { size: 24, spacing: 6, color: '#cfe0ea', alpha: prog(t, a + 0.2, a + 0.6) });
    text(fmt(Math.round(3008 * d)) + ' M', 180, by + 14, { size: 70, weight: 600, shadow: 10 });
    text('≈ 2 MILES DOWN', 184, by + 64, { size: 28, spacing: 8, weight: 400, color: ACC, alpha: prog(t, a + 2.4, a + 3.0), shadow: 8 });
    if (o.found) { glow(W * 0.62, H * 0.72, 90, prog(t, o.found, o.found + 0.6), t); text('WRECK FOUND · 5 MARCH 2022', W * 0.62, H * 0.72 + 120, { size: 34, spacing: 8, align: 'center', alpha: prog(t, o.found + 0.3, o.found + 0.8), shadow: 10 }); }
    if (o.off) { const r = prog(t, o.off, o.off + 0.6); if (r > 0) { ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = `rgba(244,241,234,${r})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W * 0.62, H * 0.35, 30, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.62, H * 0.35 + 30); ctx.lineTo(W * 0.62, H * 0.72 - 90); ctx.stroke(); ctx.restore();
      text("WORSLEY'S POSITION", W * 0.62 + 50, H * 0.35 + 10, { size: 26, spacing: 6, alpha: r, shadow: 8 }); text('≈4 MILES', W * 0.62 + 24, H * 0.53, { size: 44, weight: 600, alpha: r, color: ACC, shadow: 8 }); } }
    ILL_label(t, a);
  }
  black(1 - prog(t, a, a + 0.3));
}
// Antarctica seen from above (NASA Blue Marble polar mosaic) with pole glow and the planned crossing
const POL = { cx: 0.5, cy: 0.5, r60: 0.585, rot: 0, dir: 1 };   // calibrated: Ross shelf front 78S at r 294px, peninsula 63S at ~670px (1280px image)   // image fractions: pole position, radius of 60°S, lon at top, east = +1 clockwise
function polarXY(D, lon, lat) {
  const r = D.r * Math.tan((90 + lat) * Math.PI / 360) / Math.tan(15 * Math.PI / 180);
  const an = (lon - POL.rot) * Math.PI / 180 * POL.dir;
  return [D.cx + r * Math.sin(an), D.cy - r * Math.cos(an)];
}
function polarMap(t, a, b, o) {
  const img = IMG['antarctica.jpg']; black(1); if (!img) return;
  const k = ease(prog(t, a, b)), z = lerp(o.z0 || 1.0, o.z1 || 1.12, k);
  const s = H / img.height * 1.25 * z, w = img.width * s, h = img.height * s;
  const pcx = W / 2 + (o.dx || 0), pcy = H / 2 + (o.dy || 0);
  const x0 = pcx - POL.cx * w, y0 = pcy - POL.cy * h;
  ctx.save(); ctx.filter = 'saturate(0.85) contrast(1.05) brightness(0.85)'; ctx.drawImage(img, x0, y0, w, h); ctx.restore();
  mapLook(t);
  const D = { cx: pcx, cy: pcy, r: POL.r60 * w };
  for (const it of o.items || []) {
    if (t < it.at) continue;
    const r = prog(t, it.at, it.at + 0.5) * (it.until ? 1 - prog(t, it.until - 0.3, it.until) : 1); if (r <= 0) continue;
    if (it.k === 'glow') { const [x, y] = polarXY(D, it.lon, it.lat); glow(x, y, it.r || 60, r, it.pulse ? t : 0); if (it.txt) text(it.txt, x, y + (it.ty || 70), { size: 26, spacing: 5, align: 'center', alpha: r, shadow: 10 }); }
    else if (it.k === 'lab') { const [x, y] = polarXY(D, it.lon, it.lat); mapLab(it.txt, x, y, { size: it.size || 30, alpha: r, spacing: it.sp, weight: it.w, color: it.col }); }
    else if (it.k === 'line') {
      const P = it.pts.map(p => polarXY(D, p[0], p[1])), kk = prog(t, it.at, it.at + (it.dur || 2));
      let tot = 0; for (let i = 1; i < P.length; i++) tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      let left = tot * kk; ctx.save(); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(242,193,78,0.8)'; ctx.shadowBlur = 16; if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath(); ctx.moveTo(...P[0]); for (let i = 1; i < P.length && left > 0; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), f = Math.min(1, left / d); ctx.lineTo(lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)); left -= d; } ctx.stroke(); ctx.restore();
    }
  }
  if (o.fx) o.fx(t);
  credit('Antarctica: NASA Blue Marble mosaic · public domain', fadeIO(t, a + 0.2, b - 0.1) * 0.8);
  black(1 - prog(t, a, a + 0.3));
}
// grey WWI card with two names
function warCard(t, a, b, o) {
  photo(IMG[o.img], lerp(1.06, 1.14, prog(t, a, b)), 0.5, 0.5, 'grayscale(1) brightness(0.45) contrast(1.15)');
  text('1914 – 1918', W / 2, 260, { size: 44, spacing: 16, weight: 300, align: 'center', alpha: prog(t, a + 0.2, a + 0.7), color: '#cfc9bd', shadow: 10 });
  if (o.names) { const r = prog(t, o.names, o.names + 0.5); text('TIM McCARTHY', W / 2, H / 2 + 20, { size: 90, weight: 600, spacing: 8, align: 'center', alpha: r, shadow: 16 }); text('ALFRED CHEETHAM', W / 2, H / 2 + 130, { size: 90, weight: 600, spacing: 8, align: 'center', alpha: prog(t, o.names + 0.5, o.names + 1.0), shadow: 16 });
    text('KILLED IN THE FIRST WORLD WAR', W / 2, H / 2 + 210, { size: 30, spacing: 10, weight: 400, align: 'center', alpha: prog(t, o.names + 1.0, o.names + 1.5), color: ACC, shadow: 10 }); }
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}

// ---------- the shot list ----------
const SH = [];
const S = (a, fn, o = {}) => SH.push([a, fn, o]);
const P0 = [];   // DOC02: the cold open also runs through SH, so it gets the collage looks and styled transitions
function build() {
  window.NOPUNCH = [titleCard, endCard];
  // ---- P0 cold open (video time = word time + 1.0)
  const may = at('on the 20th of may');
  S(0, MP, { v0: vAnt, v1: vSG, z0: 1.2, z1: 7.6, bright: 0.95, items: [
    { k: 'lab', txt: 'ANTARCTICA', lon: -50, lat: -63.2, at: 0.6, size: 46, sp: 26, w: 300, until: 4.6 },
    { k: 'lab', txt: 'SOUTH GEORGIA', lon: -36.6, lat: -53.75, at: 4.4, size: 40, sp: 16 },
    { k: 'pin', txt: 'STROMNESS', lon: STROM[0], lat: STROM[1], at: at('into a whaling') - 1.4 }],
    fx: (t) => { const a = fadeIO(t, may + 0.1, 7.4, 0.5); if (a > 0) { typeText('20 MAY 1916', may + 0.2, t, 80, H - 90, { size: 40, alpha: a }); } black(1 - prog(t, 0, 1.0)); } });
  const wh = at('into a whaling');
  S(wh - 0.3, PH, { img: 'stromness.jpg', s0: 1.04, s1: 1.12, fx0: 0.45, fx1: 0.55, fy0: 0.6, labels: [['STROMNESS WHALING STATION · SOUTH GEORGIA', wh + 0.6, 80, H - 170, 0, 28]], credit: 'Stromness today · Photo: nomis-simon, CC BY 2.0' });
  const hair = at('their hair hung');
  S(hair - 0.3, PH, { img: 'eiparty.jpg', s0: 1.05, s1: 1.14, fx0: 0.5, fy0: 0.45, labels: [['THE MEN OF THE ENDURANCE · 1916', hair + 0.6, 80, 80, 0, 26]], credit: 'Frank Hurley, 1916 · public domain' });
  const one = at('one of them later');
  S(one - 0.4, trio, { quote: at('terrible trio') - 0.3 });
  const mgr = at('the station manager');
  S(mgr - 0.3, PH, { img: 'stromness_bay.jpg', s0: 1.05, s1: 1.12, fx0: 0.35, fx1: 0.5, fy0: 0.55, labels: [['STATION MANAGER: THORALF SØRLLE', mgr + 0.8, 80, H - 170, 0, 28]], credit: 'Stromness today · Photo: Liam Quinn, CC BY-SA 2.0' });
  const st = at('he stared at him');
  S(st - 0.3, PH, { img: 'shack_suit.jpg', s0: 1.02, s1: 1.1, fx0: 0.5, fy0: 0.3, labels: [['ERNEST SHACKLETON · c.1914', st + 0.6, 80, 80, 0, 26]], credit: 'Alex Gunn, c.1914 · State Library of Victoria, public domain' });
  const nm = at('my name is shackleton');
  S(at('the man said') - 0.2, PH, { img: 'shack_hurley.jpg', s0: 1.04, s1: 1.12, fx0: 0.5, fy0: 0.36, dark: 0.15,
    fx: (t) => { black(0.35 * prog(t, nm - 0.2, nm + 0.3)); typeText('"MY NAME IS SHACKLETON."', nm, t, W / 2, H / 2 + 20, { size: 72, align: 'center', cps: 0.04 }); },
    name: ['SIR ERNEST SHACKLETON', 'LEADER, IMPERIAL TRANS-ANTARCTIC EXPEDITION', nm + 1.6, 2.6], credit: 'Frank Hurley · public domain' });
  const nob = at('nobody had heard');
  S(nob - 0.3, PH, { img: 'night.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.4, dark: 0.2, fx: (t) => bigNum('1½ YEARS', 'WITHOUT A WORD', at('a year and a half'), t, { size: 150, y: 600, dim: 0.5 }), credit: 'The Endurance at night · Frank Hurley, 1915 · public domain' });
  const rock = at('and on a rock');
  S(rock - 0.2, MP, { v0: vSG, v1: vScotia, z1: 3.2, items: [
    { k: 'pin', txt: 'STROMNESS', lon: STROM[0], lat: STROM[1], at: rock - 0.2, until: rock + 2.4 },
    { k: 'glow', lon: EI[0], lat: EI[1], r: 70, at: rock + 1.6, txt: 'ELEPHANT ISLAND', pulse: 1 },
    { k: 'line', pts: arc(STROM, EI, 30, 0.15), at: rock + 1.0, dur: 2.6, dash: [14, 12] },
    { k: 'lab', txt: 'SCOTIA SEA', lon: -44, lat: -59.8, at: rock + 2.6, size: 30, sp: 14, w: 300, col: '#cfe0ea' }],
    fx: (t) => bigNum('≈800 MILES', '', at('800 miles'), t, { size: 120, y: 330 }) });
  const tw2 = at('22 of his men');
  S(tw2 - 0.4, PH, { img: 'waving.jpg', s0: 1.04, s1: 1.12, fx0: 0.5, fy0: 0.55, fx: (t) => bigNum('22 MEN', 'STILL WAITING', tw2 + 0.1, t, { size: 140, y: 330 }), labels: [['ELEPHANT ISLAND · 24 APRIL 1916', tw2 + 1.6, 80, H - 170, 0, 28]], credit: 'Frank Hurley, 1916 · State Library of NSW, public domain' });
  S(at('come back') + 1.3, titleCard, { xf: false });
  window.NOPUNCH.push(advert, crewGrid, plates, mathCard, cairdDiagram, whistle, allHome, warCard);
  const HUR = 'Frank Hurley · public domain', HURS = 'Frank Hurley · State Library of NSW, public domain', HURF = 'Frank Hurley · National Maritime Museum, Greenwich · no known restrictions';
  const card = (n, title, img) => (t, a, b) => chapterCard(n, title, t, a, b, img);
  const g = {}; for (let i = 1; i <= 8; i++) g[i] = gs('g' + i);
  const gend = i => g[i] + G['g' + i].dur;
  const POLE = [0, -90], VAHSEL = [-35, -77.8], ROSS = [166.7, -77.8], PLY = [-4.14, 50.37], GRY = [-36.51, -54.28];
  const BESET = [-31.5, -76.57], ABAND = [-51.5, -69.08], SANK = [-52.3, -68.75], PAT = [-53.2, -62.6], PAULET = [-55.77, -63.58];

  // ===== 1 · THE LAST PRIZE
  S(55.0, card(1, 'THE LAST PRIZE', 'sail.jpg'), { xf: false });
  S(g[1] - 0.1, polarMap, { z0: 1.0, z1: 1.1, items: [
    { k: 'glow', lon: POLE[0], lat: POLE[1], r: 70, at: at('the south pole', g[1]) + 0.2, txt: 'SOUTH POLE', pulse: 1 },
    { k: 'lab', txt: 'AMUNDSEN: FIRST', lon: 120, lat: -70, at: at('amundsen', g[1]), size: 34, col: '#f4f1ea' },
    { k: 'lab', txt: 'SCOTT: DIED ON THE WAY BACK', lon: 150, lat: -66, at: at('scott had', g[1]), size: 30, col: ACC }] });
  const walk = at('to walk across', g[1]);
  S(at('so ernest', g[1]) - 0.2, PH, { img: 'shack_suit.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.3, name: ['ERNEST SHACKLETON', 'AGED 40 IN 1914', at('so ernest', g[1]) + 0.6, 3.0], credit: 'Alex Gunn, c.1914 · State Library of Victoria, public domain' });
  S(walk - 0.2, polarMap, { z0: 1.06, z1: 1.0, items: [
    { k: 'lab', txt: 'WEDDELL SEA', lon: -40, lat: -71, at: walk, size: 30, col: '#cfe0ea', until: at('1 ,800', g[1]) + 0.2 },
    { k: 'lab', txt: 'ROSS SEA', lon: -178, lat: -74, at: walk + 0.4, size: 30, col: '#cfe0ea' },
    { k: 'line', pts: [VAHSEL, [-20, -84], POLE, [170, -84], ROSS], at: walk + 0.6, dur: 3.0 },
    { k: 'glow', lon: POLE[0], lat: POLE[1], r: 40, at: walk + 1.5 }],
    fx: (t) => bigNum('1,800 MILES', 'ON FOOT', at('1 ,800', g[1]) + 0.2, t, { size: 130, y: 200, subSize: 34 }) });
  const men = at('he needed men', g[1]);
  S(men - 0.2, PH, { img: 'eiparty.jpg', s0: 1.04, s1: 1.1, fx0: 0.5, fy0: 0.45, credit: 'Frank Hurley, 1916 · public domain' });
  S(at('legend says', g[1]) - 0.2, advert, {});
  S(at('it is the most', g[1]) - 0.2, advert, { stamp: at('never existed', g[1]) });
  S(at('nobody has ever', g[1]) - 0.2, advert, { stamp: 0.01, count: at('nearly 5', g[1]) });
  const pk = at('he picked 28', g[1]);
  S(pk - 0.2, PH, { img: 'sail.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.4, fx: (t) => bigNum('28 MEN', 'ONE SHIP', pk + 0.4, t, { size: 140, y: 300, dim: 0.25 }), labels: [['THE ENDURANCE', at('the endurance', pk) + 0.2, 80, H - 170, 0, 30]], credit: HURS });
  S(at('there was a captain', g[1]) - 0.2, crewGrid, { cells: [
    ['worsley.jpg', 'FRANK WORSLEY', 'CAPTAIN · NEW ZEALAND', at('captain from', g[1]), 0.5, 0.3],
    ['hurley.jpg', 'FRANK HURLEY', 'PHOTOGRAPHER · AUSTRALIA', at('a photographer', g[1]), 0.5, 0.3],
    ['chippy.jpg', 'MRS CHIPPY', "THE CARPENTER'S CAT", at('a carpenter', g[1]), 0.62, 0.22],
    ['chippy.jpg', 'PERCE BLACKBOROW', 'STOWAWAY', at('one stowaway', g[1]), 0.45, 0.3]], credit: 'Photos: Frank Hurley and others · public domain' });
  const sail = at('they sailed from', g[1]);
  S(sail - 0.2, MP, { v0: { lon: -30, lat: 20, span: 92 }, v1: { lon: -38, lat: -46, span: 50 }, z0: 0.8, z1: 9.5, items: [
    { k: 'pin', txt: 'PLYMOUTH', lon: PLY[0], lat: PLY[1], at: sail + 0.2 },
    { k: 'line', pts: arc(PLY, GRY, 30, -0.22), at: sail + 1.0, dur: 6.5, ship: 1 },
    { k: 'pin', txt: 'SOUTH GEORGIA', lon: GRY[0], lat: GRY[1], at: at('5th of december', g[1]) - 0.4 },
    { k: 'note', txt: 'ROUTE SIMPLIFIED', at: sail + 1.5 }],
    fx: (t) => { typeText('8 AUG 1914', sail + 0.6, t, 80, 130, { size: 40, alpha: 1 - prog(t, sail + 4.5, sail + 5) }); typeText('5 DEC 1914', at('5th of december', g[1]), t, 80, 130, { size: 40 }); } });
  const last = at('it was the last land', g[1]);
  S(last - 0.2, PH, { img: 'ice2.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, dark: 0.15, fx: (t) => bigNum('≈1½ YEARS', 'BEFORE THEY STOOD ON LAND AGAIN', at('almost a year', last), t, { size: 140, y: 560, dim: 0.35, subSize: 30 }), credit: HURF });

  // ===== 2 · FROZEN IN
  S(gend(1) + 0.4, card(2, 'FROZEN IN', 'beset.jpg'), { xf: false });
  S(g[2] - 0.1, polarMap, { z0: 2.06, z1: 2.3, dx: 420, dy: 600, items: [
    { k: 'lab', txt: 'WEDDELL SEA', lon: -42, lat: -70, at: g[2] + 0.4, size: 40, sp: 18, w: 300, col: '#cfe0ea', until: at('closed around', g[2]) },
    { k: 'glow', lon: BESET[0], lat: BESET[1], r: 60, at: at('closed around', g[2]), txt: 'BESET · 18 JAN 1915', pulse: 1 },
    { k: 'lab', txt: 'LAND: ABOUT A DAY AWAY', lon: -8, lat: -78.5, at: at("about a day's", g[2]), size: 26, col: '#f2c14e' }] });
  const cut = at('the men tried to cut', g[2]);
  S(cut - 0.2, PH, { img: 'lead.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => bigNum('200 YARDS', 'THEN THEY STOPPED', at('200 yards', g[2]), t, { size: 140, y: 330, dim: 0.3 }), credit: HURS });
  const drift = at('the endurance would not', g[2]);
  S(drift - 0.2, MP, { v0: { lon: -40, lat: -74, span: 40 }, v1: { lon: -45, lat: -72, span: 44 }, items: [
    { k: 'glow', lon: BESET[0], lat: BESET[1], r: 40, at: drift },
    { k: 'line', pts: [BESET, [-36, -75.4], [-40, -74.5], [-43, -73.6], [-46.5, -72.2], [-49, -70.6], ABAND], at: at('she was carried', g[2]), dur: 4.5, ship: 1 },
    { k: 'lab', txt: 'DRIFTING WITH THE ICE', lon: -40, lat: -72.4, at: at('slowly', g[2]), size: 30, col: '#f2c14e' },
    { k: 'note', txt: 'DRIFT LINE APPROXIMATE', at: drift + 0.5 }] });
  const win = at('winter came', g[2]);
  S(win - 0.2, PH, { img: 'night.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.45, labels: [['WINTER · NO SUN FOR MONTHS', win + 0.6, 80, 80, 0, 28]], credit: 'The Endurance at night · Frank Hurley, 1915 · public domain' });
  const dg = at('the dogs lived', g[2]);
  S(dg - 0.2, PH, { img: 'kennel.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, labels: [['"DOGLOOS": KENNELS MADE OF ICE', dg + 0.5, 80, H - 170, 0, 28]], credit: 'Frank Hurley, 1915 · Underwood & Underwood / Library of Congress, public domain' });
  const spr = at('spring came', g[2]);
  S(spr - 0.2, PH, { img: 'pressure.jpg', s0: 1.03, s1: 1.12, fx0: 0.45, fx1: 0.55, fy0: 0.5, labels: [['SPRING 1915 · PRESSURE RIDGES', spr + 0.6, 80, 80, 0, 28]], credit: HURS });

  // ===== 3 · SHE'S GOING
  S(gend(2) + 0.4, card(3, "SHE'S GOING", 'heeled.jpg'), { xf: false });
  S(g[3] - 0.1, PH, { img: 'heeled.jpg', s0: 1.03, s1: 1.12, fx0: 0.5, fy0: 0.5, shake: at('cracked', g[3]) - 0.1, labels: [['ICE PRESSURE', g[3] + 0.6, 80, 80, 0, 30]], credit: HURF });
  const oc = at('on the 27th', g[3]);
  S(oc - 0.2, PH, { img: 'camp.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.45, fx: (t) => typeText('27 OCT 1915 · ABANDON SHIP', oc + 0.2, t, 80, 130, { size: 44 }), credit: 'Frank Hurley · from South (1919), public domain' });
  S(at('they had been locked', g[3]) - 0.2, PH, { img: 'beset.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, dark: 0.15, fx: (t) => { bigNum(countTo(281, at('281', oc), t) + ' DAYS', 'LOCKED IN THE ICE', at('281', oc), t, { size: 150, y: 600, dim: 0.35 }); }, credit: HURF });
  const hu = at('hurley had hundreds', g[3]);
  S(hu - 0.2, PH, { img: 'hurley.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.35, name: ['FRANK HURLEY', 'EXPEDITION PHOTOGRAPHER', hu + 0.4, 3.6], credit: HURS });
  S(at('he kept about', g[3]) - 0.3, plates, { smash: at('smashed the rest', g[3]) - 0.2, imgs: ['sail.jpg', 'night.jpg', 'beset.jpg', 'kennel.jpg', 'pressure.jpg', 'heeled.jpg', 'lead.jpg', 'ice2.jpg', 'dogs.jpg'] });
  const an = at('some animals', g[3]);
  S(an - 0.2, PH, { img: 'chippy.jpg', s0: 1.03, s1: 1.12, fx0: 0.6, fy0: 0.25, labels: [['MRS CHIPPY · WITH PERCE BLACKBOROW', at('mrs', an) + 0.2, 80, H - 170, 0, 28]], credit: 'Frank Hurley · public domain' });
  const fw = at('four weeks later', g[3]), go = at("she's going", g[3]), gone = at("she's gone", g[3]);
  S(fw - 0.2, PH, { img: 'sinking.jpg', s0: 1.02, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => { typeText('21 NOVEMBER 1915', fw + 0.3, t, 80, 130, { size: 44 }); black(0.35 * prog(t, go - 0.3, go)); typeText('"SHE\'S GOING, BOYS."', go, t, W / 2, H / 2, { size: 70, align: 'center', cps: 0.04, alpha: 1 - prog(t, gone - 0.6, gone - 0.2) }); typeText('"SHE\'S GONE."', gone, t, W / 2, H / 2, { size: 80, align: 'center', cps: 0.05 }); }, credit: 'The wreck of the Endurance · Frank Hurley, 1915 · public domain' });

  // ===== 4 · LIFE ON A FLOE
  S(gend(3) + 0.4, card(4, 'LIFE ON A FLOE', 'oceancamp.jpg'), { xf: false });
  S(g[4] - 0.1, PH, { img: 'oceancamp.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => bigNum('300+ MILES', 'TO THE NEAREST LAND', at('300 miles', g[4]), t, { size: 130, y: 330, dim: 0.3 }), labels: [['OCEAN CAMP · 1915', g[4] + 0.5, 80, 80, 0, 28]], credit: HURF });
  const mr = at('they tried to march', g[4]);
  S(mr - 0.2, PH, { img: 'hauling.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => bigNum('2 MILES', 'IN 3 DAYS', at('barely two miles', g[4]), t, { size: 140, y: 330, dim: 0.3 }), credit: 'Frank Hurley · from South (1919), public domain' });
  const ta = at('they tried again', g[4]);
  S(ta - 0.2, mathCard, { img: 'camp.jpg', l1: ta + 0.2, l2: at('at that speed', g[4]), l3: at('over 300 days', g[4]) + 0.2, credit: 'Background: Frank Hurley · public domain · Figures: Shackleton, South' });
  S(at('so they stopped', g[4]) - 0.2, mathCard, { img: 'oceancamp.jpg', norows: 1, sign: at('named their', g[4]) + 0.2, credit: 'Background: Frank Hurley · National Maritime Museum, Greenwich' });
  const dr2 = at('for more than three', g[4]);
  S(dr2 - 0.2, MP, { v0: { lon: -50, lat: -67.5, span: 28 }, v1: { lon: -53, lat: -64.5, span: 20 }, items: [
    { k: 'glow', lon: SANK[0], lat: SANK[1], r: 34, at: dr2, txt: 'ENDURANCE SANK', ty: 50 },
    { k: 'line', pts: [ABAND, [-52.4, -67.5], [-52.8, -65.8], [-53.0, -64.2], PAT], at: dr2 + 0.6, dur: 5, ship: 1 },
    { k: 'pin', txt: 'PAULET ISLAND', lon: PAULET[0], lat: PAULET[1], at: dr2 + 1.4 },
    { k: 'note', txt: 'DRIFT LINE APPROXIMATE', at: dr2 + 0.5 }] });
  const ob = at('one by one', g[4]);
  S(ob - 0.2, PH, { img: 'dogs.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, credit: HURF });
  S(at('then on the 8th', g[4]) - 0.2, floeCrack, { crack: at('split in two', g[4]) - 0.1, date: at('8th of april', g[4]) });

  // ===== 5 · ELEPHANT ISLAND
  S(gend(4) + 0.4, card(5, 'ELEPHANT ISLAND', 'eiboats.jpg'), { xf: false });
  const EIp = [-55.1, -61.1];
  S(g[5] - 0.1, MP, { v0: { lon: -54.5, lat: -62.0, span: 9 }, v1: { lon: -54.8, lat: -61.5, span: 6 }, items: [
    { k: 'line', pts: arc([-53.6, -62.35], [-54.6, -61.2], 16, 0.25), at: g[5] + 0.8, dur: 4, ship: 1 },
    { k: 'line', pts: arc([-53.4, -62.4], [-54.7, -61.25], 16, 0.15), at: g[5] + 1.0, dur: 4, ship: 1 },
    { k: 'line', pts: arc([-53.2, -62.45], [-54.8, -61.3], 16, 0.05), at: g[5] + 1.2, dur: 4, ship: 1 },
    { k: 'lab', txt: 'JAMES CAIRD · DUDLEY DOCKER · STANCOMB WILLS', lon: -54.2, lat: -62.75, at: g[5] + 1.6, size: 26, col: '#f2c14e' },
    { k: 'lab', txt: 'ELEPHANT ISLAND', lon: -55.1, lat: -60.95, at: at('rowed for', g[5]), size: 34 },
    { k: 'note', txt: 'BOAT ROUTES ILLUSTRATIVE', at: g[5] + 0.5 }] });
  const sd = at('six days later', g[5]);
  S(sd - 0.2, PH, { img: 'eiboats.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => { typeText('15 APRIL 1916', sd + 0.3, t, 80, 130, { size: 44 }); bigNum('497 DAYS', 'SINCE THEY LAST STOOD ON LAND', at('first solid', g[5]), t, { size: 140, y: 600, dim: 0.35, subSize: 30 }); }, credit: 'Frank Hurley, 1916 · public domain' });
  const ns = at('but no ships', g[5]);
  S(ns - 0.2, MP, { v0: { lon: -55, lat: -61.1, span: 3.0 }, v1: { lon: -55, lat: -61.1, span: 14 }, items: [
    { k: 'glow', lon: EIp[0], lat: EIp[1], r: 80, at: ns + 0.2, pulse: 1 },
    { k: 'lab', txt: 'NO SHIPPING ROUTES', lon: -55, lat: -60.2, at: at('far from any', g[5]), size: 36, col: ACC }] });
  const np = at('the nearest place', g[5]);
  S(np - 0.2, MP, { v0: { lon: -50, lat: -59, span: 30 }, v1: vScotia, items: [
    { k: 'glow', lon: EIp[0], lat: EIp[1], r: 50, at: np, txt: 'ELEPHANT ISLAND' },
    { k: 'pin', txt: 'WHALING STATIONS', lon: STROM[0], lat: STROM[1], at: at('whaling stations', g[5]) },
    { k: 'line', pts: arc(EIp, STROM, 30, -0.15), at: at('whaling stations', g[5]) + 0.4, dur: 2.6, dash: [14, 12] }],
    fx: (t) => bigNum('≈800 MILES', 'THE STORMIEST OCEAN IN THE WORLD', at('800 miles', g[5]), t, { size: 120, y: 280, subSize: 28 }) });
  const dc = at('shackleton decided', g[5]);
  S(dc - 0.2, PH, { img: 'allwell.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, labels: [['THE PLAN: GO FOR HELP IN A LIFEBOAT', dc + 0.5, 80, H - 170, 0, 28]], credit: HUR });

  // ===== 6 · THE BOAT
  S(gend(5) + 0.4, card(6, 'THE BOAT', 'launch.jpg'), { xf: false });
  S(g[6] - 0.1, cairdDiagram, { sides: 1e9, deck: 1e9 });
  S(at('the carpenter', g[6]) - 0.2, cairdDiagram, { zoom: 1.12, sides: at('built up her sides', g[6]), deck: at('covered her', g[6]) });
  const sm = at('six men went', g[6]);
  S(sm - 0.2, PH, { img: 'launch.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => bigNum('FOOD: 1 MONTH', '', at('food for one month', g[6]), t, { size: 120, y: 300, dim: 0.3 }), labels: [['24 APRIL 1916 · SHACKLETON · WORSLEY · CREAN · McNISH · McCARTHY · VINCENT', sm + 0.4, 80, H - 170, 0, 24]], credit: 'Launching the James Caird · Frank Hurley, 1916 · public domain' });
  const cap = at('the captain frank', g[6]);
  S(cap - 0.2, PH, { img: 'worsley.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.3, name: ['FRANK WORSLEY', 'CAPTAIN · NAVIGATOR', cap + 0.5, 3.4], credit: 'Frank Worsley, 1917 · public domain' });
  const sx = at('using a sextant', g[6]);
  S(sx - 0.3, sextant, { suns: [at('he saw the sun', g[6]), at('handful', g[6]) - 0.2, at('handful', g[6]) + 0.9], count: 1 });
  const oce = at('in that ocean', g[6]);
  S(oce - 0.2, bigWave, { card: ['60 FT', 'WAVES', at('60 feet', g[6])] });
  const ice = at('ice built up', g[6]);
  S(ice - 0.2, bigWave, { dark: true, fx: 0, card: ['ICE', 'CHIPPED OFF WITH AN AXE', at('chip it off', g[6]) - 0.3] });
  const may5 = at('on the 5th of may', g[6]);
  S(may5 - 0.2, bigWave, { dark: true, rise: at('a giant wave', g[6]) - 0.3, quote: at('lifted and flung', g[6]) - 0.2 });
  const d14 = at('on the 14th day', g[6]);
  S(d14 - 0.2, MP, { v0: vScotia, v1: { lon: -38, lat: -55, span: 9 }, bright: 0.6, items: [
    { k: 'line', pts: arc(EIp, STROM, 30, -0.15), at: d14, dur: 2.2 },
    { k: 'lab', txt: 'HURRICANE', lon: -36.8, lat: -55.3, at: at('a hurricane', g[6]), size: 40, sp: 16, col: ACC }],
    fx: (t) => bigNum('DAY 14', 'SOUTH GEORGIA IN SIGHT', d14 + 0.3, t, { size: 130, y: 280, subSize: 30, t1: at('a hurricane', g[6]) }) });
  const l10 = at('on the 10th of may', g[6]);
  S(l10 - 0.2, MP, { v0: { lon: -36.9, lat: -54.25, span: 2.6 }, v1: vSG, items: [
    { k: 'glow', lon: KHB[0], lat: KHB[1], r: 50, at: l10 + 0.4, txt: 'KING HAAKON BAY · 10 MAY', pulse: 1 },
    { k: 'x', lon: STROM[0], lat: STROM[1], at: at('wrong side', g[6]), txt: 'THE WHALING STATIONS' }] });

  // ===== 7 · THE MOUNTAINS
  S(gend(6) + 0.4, card(7, 'THE MOUNTAINS', 'stromness.jpg'), { xf: false });
  S(g[7] - 0.1, MP, { v0: vSG, v1: { lon: -36.95, lat: -54.2, span: 1.1 }, items: [
    { k: 'glow', lon: KHB[0], lat: KHB[1], r: 40, at: g[7] + 0.2 },
    { k: 'pin', txt: 'STROMNESS', lon: STROM[0], lat: STROM[1], at: g[7] + 0.6 },
    { k: 'lab', txt: 'UNMAPPED MOUNTAINS', lon: -36.98, lat: -54.22, at: at('stood mountains', g[7]), size: 36, col: '#f2c14e' }] });
  S(at('shackleton worsley', g[7]) - 0.2, trio, { names: at('shackleton worsley', g[7]) + 0.4 });
  const wk2 = at('they walked for', g[7]);
  S(wk2 - 0.2, MP, { v0: { lon: -36.95, lat: -54.2, span: 1.0 }, v1: { lon: -36.85, lat: -54.17, span: 0.8 }, items: [
    { k: 'glow', lon: KHB[0], lat: KHB[1], r: 30, at: wk2 },
    { k: 'line', pts: [KHB, [-37.12, -54.19], [-37.0, -54.23], [-36.9, -54.2], [-36.8, -54.18], STROM], at: wk2 + 0.4, dur: 6 },
    { k: 'pin', txt: 'STROMNESS', lon: STROM[0], lat: STROM[1], at: wk2 + 0.2 },
    { k: 'note', txt: 'ROUTE APPROXIMATE', at: wk2 + 0.5 }],
    fx: (t) => bigNum('≈36 HOURS', 'WITHOUT REST', at('a day and a half', g[7]), t, { size: 130, y: 260, subSize: 30 }) });
  S(at('at half past', g[7]) - 0.2, whistle, { img: 'stromness_bay.jpg', t1: at('a steam whistle', g[7]) - 0.3, t2: at('at seven', g[7]), credit: 'Background: Stromness today · Liam Quinn, CC BY-SA 2.0' });
  const nt = at('they were nearly', g[7]);
  S(nt - 0.2, MP, { v0: { lon: -36.8, lat: -54.17, span: 0.6 }, v1: { lon: -36.71, lat: -54.16, span: 0.25 }, items: [
    { k: 'glow', lon: STROM[0], lat: STROM[1], r: 60, at: nt, txt: 'STROMNESS', pulse: 1 }] });
  const hl = at('hours later', g[7]), nm2 = at('my name is', hl);
  S(hl - 0.2, PH, { img: 'stromness.jpg', s0: 1.02, s1: 1.08, fx0: 0.5, fy0: 0.6, dark: 0.15, fx: (t) => { black(0.35 * prog(t, nm2 - 0.3, nm2)); typeText('"MY NAME IS SHACKLETON."', nm2, t, W / 2, H / 2 + 20, { size: 72, align: 'center', cps: 0.05 }); }, credit: 'Stromness today · Photo: nomis-simon, CC BY 2.0' });

  // ===== 8 · ALL WELL (+ ending)
  S(gend(7) + 0.4, card(8, 'ALL WELL', 'yelcho.jpg'), { xf: false });
  S(g[8] - 0.1, PH, { img: 'pointwild.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => bigNum('22 MEN', 'STILL ON ELEPHANT ISLAND', g[8] + 0.6, t, { size: 140, y: 330, dim: 0.3 }), credit: 'Frank Hurley, 1916 · Library of Congress, public domain' });
  const ut = at('under two upturned', g[8]);
  S(ut - 0.2, PH, { img: 'wild.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.3, name: ['FRANK WILD', 'SECOND-IN-COMMAND', ut + 0.6, 3.6], fx: (t) => bigNum('4+ MONTHS', 'SEAL · PENGUIN · SEAWEED', at('more than four months', g[8]) + 0.3, t, { size: 120, y: 300, dim: 0.3, subSize: 28 }), credit: 'Frank Wild · Kadel & Herbert · public domain' });
  const toes = at("one man's frozen", g[8]);
  S(toes - 0.2, PH, { img: 'chippy.jpg', s0: 1.03, s1: 1.1, fx0: 0.4, fy0: 0.3, dark: 0.25, labels: [['PERCE BLACKBOROW · TOES AMPUTATED BY CANDLELIGHT', toes + 0.5, 80, H - 170, 0, 26]], credit: 'Frank Hurley · public domain' });
  const tr = at('shackleton tried to reach', g[8]);
  S(tr - 0.2, MP, { v0: { lon: -52, lat: -57.5, span: 34 }, v1: { lon: -53, lat: -58.5, span: 28 }, items: [
    { k: 'glow', lon: EIp[0], lat: EIp[1], r: 50, at: tr, txt: '22 MEN', pulse: 1 },
    { k: 'line', pts: [[-57.8, -51.7], [-56.5, -55.5], [-56, -58.6]], at: tr + 0.8, dur: 1.4 },
    { k: 'x', lon: -56, lat: -58.6, at: tr + 2.1, txt: 'MAY' },
    { k: 'line', pts: [[-56.2, -34.9], [-55, -50], [-54.6, -58.2]], at: tr + 2.4, dur: 1.4 },
    { k: 'x', lon: -54.6, lat: -58.2, at: at('the ice turned', g[8]), txt: 'JUNE' },
    { k: 'line', pts: [[-57.8, -51.7], [-58.5, -55.5], [-58.2, -58.9]], at: at('the ice turned', g[8]) + 0.3, dur: 1.4 },
    { k: 'x', lon: -58.2, lat: -58.9, at: at('the ice turned', g[8]) + 1.6, txt: 'JULY' },
    { k: 'note', txt: 'ROUTES ILLUSTRATIVE', at: tr + 0.5 }] });
  const ft = at('the fourth try', g[8]), aug = at('on the 30th', g[8]);
  S(ft - 0.2, PH, { img: 'pardo.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.4, name: ['CAPTAIN LUIS PARDO', 'CHILEAN NAVY TUG YELCHO', at('luis pardo', g[8]) - 0.6, 3.0], credit: 'Pardo and the rescued men, 1916 · public domain' });
  S(aug - 0.2, MP, { v0: { lon: -56, lat: -58, span: 16 }, v1: { lon: -55.1, lat: -61.0, span: 4 }, items: [
    { k: 'line', pts: [[-57.5, -55.5], [-56.3, -59], [-55.1, -60.95]], at: aug, dur: 2.6, ship: 1 },
    { k: 'glow', lon: -55.1, lat: -61.1, r: 50, at: aug + 2.2, txt: 'YELCHO · 30 AUG 1916', pulse: 1 },
    { k: 'note', txt: 'ROUTE ILLUSTRATIVE', at: aug + 0.4 }] });
  const sh2 = at('shackleton shouted', g[8]), wl = at('we are all well', g[8]);
  S(sh2 - 0.2, PH, { img: 'yelcho.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, fx: (t) => { black(0.35 * prog(t, sh2, sh2 + 0.4)); typeText('"ARE YOU ALL WELL?"', at('are you all', g[8]), t, W / 2, H / 2 - 60, { size: 64, align: 'center', cps: 0.04 }); typeText('"WE ARE ALL WELL, BOSS."', wl, t, W / 2, H / 2 + 50, { size: 72, align: 'center', cps: 0.045, color: '#ffd9a8' }); }, credit: 'Frank Hurley, 1916 · public domain' });
  S(at('every one of the', g[8]) - 0.2, allHome, { img: 'eiparty.jpg', t0: at('every one of the', g[8]) + 0.2, credit: 'Background: Frank Hurley, 1916 · public domain' });
  S(at('they came home to', g[8]) - 0.2, warCard, { img: 'war.jpg', names: at('two of the men', g[8]), credit: 'Western Front, 1917 · Frank Hurley · State Library of NSW, public domain' });
  const lost = at('and the endurance stayed', g[8]);
  S(lost - 0.2, MP, { v0: { lon: -45, lat: -70, span: 40 }, v1: { lon: -52, lat: -68.8, span: 12 }, sea: 1, items: [
    { k: 'glow', lon: SANK[0], lat: SANK[1], r: 60, at: lost + 0.6, txt: 'LOST · 21 NOV 1915', pulse: 1 },
    { k: 'lab', txt: 'WEDDELL SEA', lon: -44, lat: -71.5, at: lost + 0.3, size: 40, sp: 18, w: 300, col: '#cfe0ea' }] });
  const mar = at('until march 2022', g[8]);
  S(mar - 0.2, wreck, {});
  S(at('an expedition found', g[8]) - 0.2, wreck, { full: 1, found: at('an expedition found', g[8]) + 0.3, off: at('four miles from', g[8]) });
  const rem = at('she was in remarkably', g[8]);
  S(rem - 0.2, PH, { img: 'sinking.jpg', s0: 1.05, s1: 1.12, fx0: 0.5, fy0: 0.4, dark: 0.2, labels: [['FOUND IN REMARKABLY GOOD CONDITION', rem + 0.5, 80, H - 170, 0, 28]], credit: 'The Endurance in 1915 · Frank Hurley · public domain' });
  const st2 = at('across her stern', g[8]);
  S(st2 - 0.2, wreck, { stern: true, light: st2, word: at('endurance', at('one word', g[8])) - 0.1 });
  S(gend(8) + 1.0, endCard, { xf: false });
  for (let i = 0; i < SH.length; i++) SH[i].push(i + 1 < SH.length ? SH[i + 1][0] : END);
}

// ---------- render ----------
const OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; const offx = OFF.getContext('2d');
function drawShot(i, t) { const [a, fn, o, b] = SH[i]; ctx.save(); fn(t, a, b, o); ctx.restore(); }
window.render = function (t) { ctx = ctx0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return 'base'; };   // replaced by doc01c.js
(async () => {
  makeGrain();
  const files = ['beset.jpg', 'camp.jpg', 'eiparty.jpg', 'launch.jpg', 'night.jpg', 'shack_hurley.jpg', 'shack_suit.jpg', 'stromness.jpg', 'stromness_bay.jpg', 'waving.jpg', 'sail.jpg', 'heeled.jpg', 'sinking.jpg', 'dogs.jpg', 'kennel.jpg', 'oceancamp.jpg', 'pressure.jpg', 'chippy.jpg', 'worsley.jpg', 'wild.jpg', 'hurley.jpg', 'eiboats.jpg', 'ice2.jpg', 'lead.jpg', 'hauling.jpg', 'allwell.jpg', 'pointwild.jpg', 'pardo.jpg', 'yelcho.jpg', 'war.jpg', 'antarctica.jpg'];
  await Promise.all(files.map(load));
  await Promise.all(Object.keys(window.SAT).map(n => new Promise(r => { const i = new Image(); i.onload = () => { IMG['sat_' + n] = i; r(); }; i.onerror = () => { console.error('sat ' + n); r(); }; i.src = 'img/' + window.SAT[n].img; })));
  await document.fonts.load('600 40px Oswald'); await document.fonts.load('300 40px Oswald'); await document.fonts.load('500 40px Oswald'); await document.fonts.load('400 40px "Courier Prime"'); await document.fonts.load('400 20px Inter');
  build();
  window.SHOTS_N = SH.length; window.SH_T = SH.map(s => +(s[0] + Math.min(2.2, (s[3] - s[0]) * 0.6)).toFixed(2));
  if (window.afterBuild) window.afterBuild();
  window.render(0); window.ready = true;
})();
