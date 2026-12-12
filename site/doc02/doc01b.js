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
window.EP_YEAR = { 'stromness.jpg': 'TODAY', 'stromness_bay.jpg': 'TODAY', 'shack_suit.jpg': '1914', 'night.jpg': '1915', 'beset.jpg': '1915', 'eiparty.jpg': '1916', 'shack_hurley.jpg': '1916', 'waving.jpg': '1916', 'camp.jpg': '1916', 'launch.jpg': '1916' };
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
function endCard(t, a, b) { titleCard(t, a, b); }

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
  for (let i = 0; i < SH.length; i++) SH[i].push(i + 1 < SH.length ? SH[i + 1][0] : Math.min(END, 55.0));
}

// ---------- render ----------
const OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; const offx = OFF.getContext('2d');
function drawShot(i, t) { const [a, fn, o, b] = SH[i]; ctx.save(); fn(t, a, b, o); ctx.restore(); }
window.render = function (t) { ctx = ctx0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return 'base'; };   // replaced by doc01c.js
(async () => {
  makeGrain();
  const files = ['beset.jpg', 'camp.jpg', 'eiparty.jpg', 'launch.jpg', 'night.jpg', 'shack_hurley.jpg', 'shack_suit.jpg', 'stromness.jpg', 'stromness_bay.jpg', 'waving.jpg'];
  await Promise.all(files.map(load));
  await Promise.all(Object.keys(window.SAT).map(n => new Promise(r => { const i = new Image(); i.onload = () => { IMG['sat_' + n] = i; r(); }; i.onerror = () => { console.error('sat ' + n); r(); }; i.src = 'img/' + window.SAT[n].img; })));
  await document.fonts.load('600 40px Oswald'); await document.fonts.load('300 40px Oswald'); await document.fonts.load('500 40px Oswald'); await document.fonts.load('400 40px "Courier Prime"'); await document.fonts.load('400 20px Inter');
  build();
  window.SHOTS_N = SH.length; window.SH_T = SH.map(s => +(s[0] + Math.min(2.2, (s[3] - s[0]) * 0.6)).toFixed(2));
  if (window.afterBuild) window.afterBuild();
  window.render(0); window.ready = true;
})();
