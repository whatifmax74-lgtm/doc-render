// doc01b (DOC03 Stone of Scone): the full episode. Chapters P1-P8 + ending, keyed to narration words (window.WORDS from words.js).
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
function ILL_label(t, a) { label('ILLUSTRATION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 }); }
// ---------- DOC03 illustrations (ink silhouettes, labelled ILLUSTRATION / RECONSTRUCTION) ----------
function RECON_label(t, a) { label('RECONSTRUCTION', 80, 80, prog(t, a + 0.3, a + 0.8), { size: 24 }); }
const INK = '#07090c';
// slow whole-scene drift used by every illustration
function drift(t, a, b, s0 = 1.0, s1 = 1.08, cx = W / 2, cy = H / 2) {
  const s = lerp(s0, s1, ease(prog(t, a, b)));
  ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
}
// night sky + abbey silhouette + lane with a gas lamp
function nightBase(t, o = {}) {
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a12'); g.addColorStop(0.6, '#1a2433'); g.addColorStop(1, '#0d1118');
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(220,230,255,${0.15 + 0.35 * rnd(i + 40) * (0.6 + 0.4 * Math.sin(t * 2 + i))})`; ctx.fillRect(rnd(i) * W, rnd(i + 9) * 380, 2, 2); }
  // abbey: two west towers with pinnacles, long nave roof, buttresses
  ctx.fillStyle = '#0b0f16';
  const base = 700;
  ctx.fillRect(-100, base - 260, 1500, 260);                          // nave wall
  ctx.beginPath(); ctx.moveTo(-100, base - 260); ctx.lineTo(650, base - 380); ctx.lineTo(1400, base - 260); ctx.fill();   // roof
  for (const tx of [1330, 1600]) {                                    // towers
    ctx.fillRect(tx, base - 560, 170, 560);
    for (let p = 0; p < 4; p++) { const px = tx + 8 + p * 50; ctx.beginPath(); ctx.moveTo(px, base - 560); ctx.lineTo(px + 15, base - 640); ctx.lineTo(px + 30, base - 560); ctx.fill(); }
  }
  ctx.fillRect(1480, base - 330, 140, 330);
  for (let i = 0; i < 9; i++) { const x = 40 + i * 150; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + 20, base - 300); ctx.lineTo(x + 40, base); ctx.fill(); }
  // pointed windows, faint
  ctx.fillStyle = 'rgba(70,90,120,0.22)';
  for (let i = 0; i < 8; i++) { const x = 90 + i * 150; ctx.beginPath(); ctx.moveTo(x, base - 60); ctx.lineTo(x, base - 170); ctx.quadraticCurveTo(x + 22, base - 215, x + 44, base - 170); ctx.lineTo(x + 44, base - 60); ctx.fill(); }
  // ground / lane
  g = ctx.createLinearGradient(0, base, 0, H); g.addColorStop(0, '#151a22'); g.addColorStop(1, '#05070a'); ctx.fillStyle = g; ctx.fillRect(-300, base, W + 600, H - base + 300);
  ctx.strokeStyle = 'rgba(120,140,170,0.07)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const y = base + 10 + i * i * 2.2; ctx.beginPath(); ctx.moveTo(-300, y); ctx.lineTo(W + 300, y); ctx.stroke(); }
  // gas lamp
  if (o.lamp !== false) {
    const lx = o.lampX || 1200;
    ctx.fillStyle = INK; ctx.fillRect(lx - 5, base - 250, 10, 300); ctx.fillRect(lx - 18, base - 280, 36, 34);
    glow(lx, base - 262, 120, 0.55 + 0.05 * Math.sin(t * 7), 0);
    const lg = ctx.createRadialGradient(lx, base + 40, 10, lx, base + 40, 420); lg.addColorStop(0, 'rgba(255,190,110,0.16)'); lg.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(lx - 450, base - 300, 900, 800);
  }
  return base;
}
// a small 1940s saloon, side view
function car(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(-230, -20); ctx.quadraticCurveTo(-232, -78, -170, -86);   // rear
  ctx.lineTo(-120, -92); ctx.quadraticCurveTo(-80, -170, 10, -172); ctx.quadraticCurveTo(80, -170, 115, -98);   // roof
  ctx.lineTo(195, -86); ctx.quadraticCurveTo(240, -70, 240, -20); ctx.lineTo(240, 0); ctx.lineTo(-230, 0); ctx.fill();
  // windows
  ctx.fillStyle = o.lit ? 'rgba(255,200,130,0.22)' : 'rgba(90,110,140,0.25)';
  ctx.beginPath(); ctx.moveTo(-100, -96); ctx.quadraticCurveTo(-70, -156, -5, -158); ctx.lineTo(-5, -96); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(8, -158); ctx.quadraticCurveTo(70, -154, 98, -100); ctx.fill();
  // people inside
  ctx.fillStyle = INK;
  if (o.one) { ctx.beginPath(); ctx.arc(30, -120, 17, 0, 7); ctx.fill(); }
  else if (o.heads) { const k = o.kiss || 0; ctx.beginPath(); ctx.arc(lerp(-40, -14, k), -118, 17, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(lerp(60, 26, k), -120, 18, 0, 7); ctx.fill(); }
  if (o.coat) { ctx.fillStyle = 'rgba(60,46,32,0.95)'; ctx.beginPath(); ctx.ellipse(-66, -104, 26, 10, 0, 0, 7); ctx.fill(); }
  // wheels
  ctx.fillStyle = '#020304'; for (const wx of [-140, 150]) { ctx.beginPath(); ctx.arc(wx, 0, 40, 0, 7); ctx.fill(); ctx.fillStyle = '#2a3038'; ctx.beginPath(); ctx.arc(wx, 0, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#020304'; }
  ctx.restore();
}
// standing / walking figure; o.helmet for a 1950 London policeman, o.carry for a man carrying a block
function figure(x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  const st = o.step || 0;
  ctx.beginPath(); ctx.arc(0, -168, 18, 0, 7); ctx.fill();
  if (o.helmet) { ctx.beginPath(); ctx.moveTo(-17, -170); ctx.quadraticCurveTo(-14, -214, 0, -218); ctx.quadraticCurveTo(14, -214, 17, -170); ctx.fill(); ctx.fillRect(-22, -172, 44, 6); }
  ctx.beginPath(); ctx.roundRect(-26, -150, 52, o.helmet ? 112 : 92, 16); ctx.fill();
  ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-9, -60); ctx.lineTo(-9 + st * 18, 0); ctx.moveTo(9, -60); ctx.lineTo(9 - st * 18, 0); ctx.stroke();
  if (o.carry) { ctx.fillStyle = '#6e3a2a'; ctx.fillRect(-40, -150, 80, 52); ctx.fillStyle = INK; }
  if (o.torch) { ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(20, -132); ctx.lineTo(48, -110); ctx.stroke(); }
  ctx.restore();
}
function torchBeam(x, y, ang, a, len = 900, spread = 0.2) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, 0, x, y, len); g.addColorStop(0, `rgba(255,236,190,${0.42 * a})`); g.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, len, ang - spread, ang + spread); ctx.closePath(); ctx.fill(); ctx.restore();
}
// the lane behind the abbey: car, Kay waiting, runner, policeman, drive-off
function lane(t, a, b, o) {
  ctx.save(); drift(t, a, b, 1.0, 1.07, 900, 640);
  const base = nightBase(t, { lampX: 1150 });
  const drv = o.drive ? ease(prog(t, o.drive, o.drive + 3.2)) : 0;
  const cx = (o.carX || 1350) + drv * 1100;
  const kiss = o.kiss ? ease(prog(t, o.kiss, o.kiss + 0.6)) : 0;
  car(cx, base + 150, 1.0, { one: o.one, heads: o.heads !== false, kiss, coat: o.coat && t > o.coat, lit: false });
  if (o.run) {   // a man runs from the abbey door to the car with the small piece
    const k = prog(t, o.run, o.run + 2.6);
    if (k > 0 && k < 1) figure(lerp(520, cx - 260, k), base + 150, 0.95, { carry: true, step: Math.sin(t * 14) });
  }
  if (o.cop) {   // policeman walks in from the left with a torch
    const k = ease(prog(t, o.cop, o.cop + 3.0)), px = lerp(-120, o.copTo || 640, k);
    torchBeam(px + 46, base + 40, -0.08 + 0.12 * Math.sin(t * 1.3), prog(t, o.cop, o.cop + 0.6), 1100, 0.16);
    figure(px, base + 160, 1.05, { helmet: true, torch: true, step: k < 1 ? Math.sin(t * 6) : 0 });
  }
  ctx.restore();
  ILL_label(t, a);
  if (o.cap) for (const [s, t0, y] of o.cap) typeText(s, t0, t, 80, y || 140, { size: 44 });
  black(1 - prog(t, a, a + 0.3));
}
// abbey floor plan, blueprint look: hiding spot, watchman, the door
function plan(t, a, b, o) {
  let g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0c2238'); g.addColorStop(1, '#06121f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(140,190,230,0.10)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.save(); drift(t, a, b, 1.0, 1.06);
  const k = easeOut(prog(t, a + 0.1, a + 1.6));
  ctx.strokeStyle = `rgba(210,232,250,${0.85 * k})`; ctx.lineWidth = 4;
  ctx.strokeRect(260, 470, 1000, 170);          // nave
  ctx.strokeRect(1260, 330, 230, 450);          // transepts
  ctx.strokeRect(1490, 450, 260, 210);          // quire / chapel
  ctx.beginPath(); ctx.arc(1750, 555, 105, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.setLineDash([6, 10]); ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(330 + i * 110, 505, 6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(330 + i * 110, 605, 6, 0, 7); ctx.stroke(); } ctx.setLineDash([]);
  const L = (s, x, y, t0) => text(s, x, y, { size: 24, spacing: 6, weight: 400, alpha: prog(t, t0, t0 + 0.5) * 0.9, color: '#cfe6f8', align: 'center' });
  L('NAVE', 760, 565, a + 1.0); L("POETS' CORNER", 1375, 820, a + 1.3); L('CORONATION CHAIR', 1620, 430, a + 1.6);
  // poets' corner door marker
  ctx.fillStyle = ACC; ctx.fillRect(1440, 772, 40, 10);
  // chair marker
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(1605, 540, 30, 30);
  if (o.hide) { const r = prog(t, o.hide, o.hide + 0.4); glow(1300, 720, 40, r, t); if (o.path) { ctx.save(); ctx.strokeStyle = `rgba(255,106,26,${prog(t, o.path, o.path + 0.4)})`; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(1300, 720); ctx.lineTo(1300 + 160 * prog(t, o.path, o.path + 1.5), 720 + 57 * prog(t, o.path, o.path + 1.5)); ctx.stroke(); ctx.restore(); } }
  if (o.watch) { const r = prog(t, o.watch, o.watch + 0.4); const ang = lerp(2.6, 3.4, prog(t, o.watch, o.watch + 1.6)); torchBeam(1600, 760, ang, r, 520, 0.22); }
  ctx.restore();
  RECON_label(t, a);
  if (o.cap) for (const [s, t0, y] of o.cap) typeText(s, t0, t, 80, y || H - 110, { size: 44 });
  if (o.stamp) { const r = prog(t, o.stamp[1], o.stamp[1] + 0.25); if (r > 0) stamp(o.stamp[0], W / 2, H / 2 + 220, -0.1, r, 80); }
  black(1 - prog(t, a, a + 0.3));
}
// the stone on a coat on the abbey floor; it cracks in two
function stoneScene(t, a, b, o) {
  ctx.fillStyle = '#07080a'; ctx.fillRect(0, 0, W, H);
  ctx.save(); drift(t, a, b, 1.0, 1.1, W / 2, 620);
  // tiled floor in perspective
  for (let r = 0; r < 12; r++) for (let c = -10; c < 11; c++) {
    const y0 = 420 + r * r * 5.2 + r * 18, y1 = 420 + (r + 1) * (r + 1) * 5.2 + (r + 1) * 18, sp0 = 60 + r * 22, sp1 = 60 + (r + 1) * 22;
    ctx.fillStyle = (r + c) % 2 ? '#1a1c20' : '#24272c';
    ctx.beginPath(); ctx.moveTo(W / 2 + c * sp0, y0); ctx.lineTo(W / 2 + (c + 1) * sp0, y0); ctx.lineTo(W / 2 + (c + 1) * sp1, y1); ctx.lineTo(W / 2 + c * sp1, y1); ctx.fill();
  }
  const tg = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 700); tg.addColorStop(0, 'rgba(255,220,170,0.10)'); tg.addColorStop(1, 'rgba(0,0,0,0.75)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, H);
  // coat
  ctx.fillStyle = '#3d3024'; ctx.beginPath(); ctx.moveTo(620, 640); ctx.lineTo(1300, 610); ctx.lineTo(1380, 800); ctx.lineTo(560, 820); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a2119'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(600, 700); ctx.lineTo(430, 640); ctx.moveTo(1330, 680); ctx.lineTo(1500, 610); ctx.stroke();
  // the stone (splits at o.crack)
  const sp = o.crack ? easeOut(prog(t, o.crack, o.crack + 0.5)) : 0;
  const lift = o.lift ? ease(prog(t, o.lift, o.lift + 1.4)) : 0;
  const drawBlock = (x, y, w, h, side) => {
    ctx.fillStyle = '#8a4a33'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#a65c40'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y - 46); ctx.lineTo(x + w + 40, y - 46); ctx.lineTo(x + w, y); ctx.fill();
    ctx.fillStyle = '#6b3726'; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + 40, y - 46); ctx.lineTo(x + w + 40, y + h - 46); ctx.lineTo(x + w, y + h); ctx.fill();
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(30,12,6,${0.15 * rnd(i + side * 50)})`; ctx.fillRect(x + rnd(i + 3 + side) * w, y + rnd(i + 7 + side) * h, 3, 3); }
  };
  ctx.save(); ctx.translate(-sp * 40, 0); drawBlock(700, 560, 330, 150, 0);
  ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(690, 640, 22, 0, 7); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(sp * 60, -lift * 260); drawBlock(1030, 560, 200, 150, 1);
  ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(1272, 620, 22, 0, 7); ctx.stroke(); ctx.restore();
  if (o.ring) glow(1272 + sp * 60, 620 - lift * 260, 40, prog(t, o.ring, o.ring + 0.4) * (1 - prog(t, o.crack || 1e9, (o.crack || 1e9) + 0.8)), t);
  if (o.crack && t > o.crack) { const f = prog(t, o.crack, o.crack + 0.25); ctx.strokeStyle = `rgba(255,240,210,${0.9 * (1 - prog(t, o.crack + 0.3, o.crack + 1.2))})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1032, 515); ctx.lineTo(1022, 560 + 60 * f); ctx.lineTo(1040, 620 + 90 * f); ctx.stroke(); flash(0.25 * (1 - prog(t, o.crack, o.crack + 0.3))); }
  ctx.restore();
  ILL_label(t, a);
  if (o.cap) for (const [s, t0, y] of o.cap) typeText(s, t0, t, 80, y || 140, { size: 44 });
  if (o.big) bigNum(o.big[0], o.big[1], o.big[2], t, { size: 150, y: 330 });
  if (o.note) text(o.note[0], 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.75 * prog(t, o.note[1], o.note[1] + 0.5), shadow: 6 });
  black(1 - prog(t, a, a + 0.3));
}
// four silhouettes on a cork board, labels appear one by one
function lineup(t, a, b, o) {
  bg('cork', 'brightness(0.5)');
  ctx.save(); drift(t, a, b, 1.0, 1.05);
  const P = o.people, n = P.length, cw = 300, ch = 360, gap = 70, x0 = W / 2 - (n * cw + (n - 1) * gap) / 2;
  const pos = [];
  P.forEach(([nm, sub, t0, later, laterAt], i) => {
    const r = prog(t, t0, t0 + 0.45); if (r <= 0) return;
    const x = x0 + i * (cw + gap), y = 230 + (i % 2) * 36, rot = (rnd(i + 5) - 0.5) * 0.07, sc = lerp(1.2, 1, easeOut(r));
    pos.push([x + cw / 2, y + 10]);
    ctx.save(); ctx.globalAlpha = r; ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-cw / 2, -ch / 2);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10; ctx.fillStyle = '#efe9dc'; ctx.fillRect(-16, -16, cw + 32, ch + 150); ctx.restore();
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#4b5866'); g.addColorStop(1, '#1d242c'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#0a0d10'; ctx.beginPath(); ctx.arc(cw / 2, ch * 0.38, 62, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cw / 2 - 120, ch); ctx.quadraticCurveTo(cw / 2 - 110, ch * 0.58, cw / 2, ch * 0.57); ctx.quadraticCurveTo(cw / 2 + 110, ch * 0.58, cw / 2 + 120, ch); ctx.fill();
    text('?', cw / 2, ch * 0.44, { size: 70, weight: 600, align: 'center', color: 'rgba(255,255,255,0.13)' });
    text(nm, cw / 2, ch + 50, { size: 32, weight: 600, spacing: 3, align: 'center', color: '#1d1a15' });
    text(sub, cw / 2, ch + 86, { size: 21, weight: 400, spacing: 4, align: 'center', color: '#b3261e' });
    if (later && laterAt) text(later, cw / 2, ch + 118, { size: 19, weight: 400, spacing: 3, align: 'center', color: '#3a342b', alpha: prog(t, laterAt, laterAt + 0.5) });
    ctx.restore(); pin(x + cw / 2, y - 4);
  });
  if (o.string && pos.length > 1) { ctx.save(); ctx.strokeStyle = 'rgba(200,30,25,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...pos[0]); for (const p of pos.slice(1)) ctx.lineTo(...p); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  ILL_label(t, a);
  text('NO FREE PHOTOS OF THE FOUR EXIST · SILHOUETTES', 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.7 * prog(t, a + 0.5, a + 1.0), shadow: 6 });
}
// a document on a desk: title, typed lines, optional stamp
function docCard(t, a, b, o) {
  bg('desk', 'brightness(0.72)');
  ctx.save(); drift(t, a, b, 1.0, 1.06); ctx.translate(W / 2, H / 2 - 10); ctx.rotate(o.rot || -0.02);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 50; ctx.drawImage(TEX.paper, -560, -360, 1120, 720); ctx.restore();
  const ink = '#221d16';
  if (o.head) text(o.head, 0, -250, { size: o.headSize || 46, weight: 600, spacing: 8, align: 'center', color: ink, alpha: prog(t, a + 0.2, a + 0.7) });
  if (o.sub) text(o.sub, 0, -200, { size: 24, font: 'Courier Prime', weight: 400, spacing: 3, align: 'center', color: '#5a4f40', alpha: prog(t, a + 0.4, a + 0.9) });
  ctx.fillStyle = 'rgba(34,29,22,0.5)'; ctx.fillRect(-420, -170, 840, 2);
  (o.lines || []).forEach(([s, t0, sz], i) => typeText(s, t0, t, -440, -100 + i * 62, { size: sz || 34, color: ink, cps: 0.035 }));
  if (o.filler) { ctx.fillStyle = 'rgba(34,29,22,0.22)'; for (let l = 0; l < 6; l++) ctx.fillRect(-440, 120 + l * 30, 880 - (l % 3) * 140, 8); }
  ctx.restore();
  if (o.recon !== false) RECON_label(t, a);
  if (o.stamp) { const r = prog(t, o.stamp[1], o.stamp[1] + 0.25); if (r > 0) { const sc = lerp(1.7, 1, easeOut(r)); ctx.save(); ctx.translate(W / 2 + 220, H / 2 + 150); ctx.scale(sc, sc); ctx.translate(-(W / 2 + 220), -(H / 2 + 150)); stamp(o.stamp[0], W / 2 + 220, H / 2 + 150, -0.12, r, 84); ctx.restore(); } }
  if (o.credit) credit(o.credit, fadeIO(t, a + 0.2, b - 0.1));
}
// pitch dark; a key glints on the floor
function keysScene(t, a, b, o) {
  if (o.bgImg) photo(IMG[o.bgImg], lerp(1.05, 1.12, prog(t, a, b)), 0.5, 0.5, 'saturate(0.2) brightness(0.34) contrast(1.15)'); else black(1);
  ctx.save(); drift(t, a, b, 1.0, 1.08);
  ctx.strokeStyle = 'rgba(232,180,90,0.55)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(760, 900); ctx.lineTo(760, 330); ctx.quadraticCurveTo(960, 160, 1160, 330); ctx.lineTo(1160, 900); ctx.stroke();   // gothic door outline
  if (o.feel) for (let i = 0; i < 2; i++) { const k = prog(t, o.feel + i * 1.1, o.feel + i * 1.1 + 1.2); if (k > 0 && k < 1) { ctx.fillStyle = `rgba(20,24,30,${0.9})`; ctx.beginPath(); ctx.ellipse(lerp(600, 1250, i ? 1 - k : k), 905, 60, 18, 0, 0, 7); ctx.fill(); } }
  if (o.found && t > o.found) {
    const r = prog(t, o.found, o.found + 0.3); glow(1010, 920, 70, r * (0.6 + 0.4 * Math.sin(t * 6)), 0);
    ctx.save(); ctx.translate(1010, 920); ctx.rotate(-0.3); ctx.fillStyle = `rgba(220,200,140,${r})`; ctx.beginPath(); ctx.arc(-34, 0, 16, 0, 7); ctx.fill(); ctx.fillRect(-20, -4, 60, 8); ctx.fillRect(28, 0, 6, 12); ctx.fillRect(38, 0, 6, 9); ctx.restore();
  }
  ctx.restore();
  ILL_label(t, a);
  if (o.cap) for (const [s, t0, y, sz] of o.cap) typeText(s, t0, t, W / 2, y || H / 2, { size: sz || 64, align: 'center', cps: 0.04 });
}
// a frosty field at night; travellers' camp on the spot; men lift the stone
function fieldScene(t, a, b, o) {
  ctx.save(); drift(t, a, b, 1.0, 1.07, W / 2, 700);
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05080d'); g.addColorStop(0.55, '#1c2733'); g.addColorStop(0.56, '#2a3542'); g.addColorStop(1, '#0b0f14');
  ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  for (let i = 0; i < 50; i++) { ctx.fillStyle = `rgba(220,230,255,${0.2 + 0.3 * rnd(i + 70)})`; ctx.fillRect(rnd(i + 2) * W, rnd(i + 19) * 420, 2, 2); }
  ctx.fillStyle = '#0a0e13'; ctx.beginPath(); ctx.moveTo(-200, 610); for (let x = -200; x <= W + 200; x += 40) ctx.lineTo(x, 600 - 40 * Math.sin(x * 0.003) - 18 * Math.sin(x * 0.011)); ctx.lineTo(W + 200, 640); ctx.lineTo(-200, 640); ctx.fill();
  for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(210,225,240,${0.05 + 0.12 * rnd(i)})`; ctx.fillRect(rnd(i + 5) * W, 640 + rnd(i + 8) * 440, 3, 1); }   // frost
  if (o.camp) {
    const r = prog(t, o.camp, o.camp + 0.6); ctx.globalAlpha = r;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(1080, 560, 360, 150, 30); ctx.fill(); ctx.fillRect(1100, 700, 40, 30); ctx.fillRect(1380, 700, 40, 30);   // caravan
    ctx.beginPath(); ctx.moveTo(760, 720); ctx.lineTo(880, 590); ctx.lineTo(1000, 720); ctx.fill();   // tent
    glow(960, 760, 70, 0.8 + 0.2 * Math.sin(t * 9), 0); ctx.fillStyle = 'rgba(255,170,80,0.85)'; ctx.beginPath(); ctx.moveTo(945, 775); ctx.lineTo(960, 738 + 6 * Math.sin(t * 11)); ctx.lineTo(975, 775); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (o.lift) {
    const k = ease(prog(t, o.lift, o.lift + 2.2));
    ctx.fillStyle = '#7a4030'; ctx.fillRect(560, 820 - k * 60, 150, 70);
    for (let i = 0; i < 4; i++) figure(520 + i * 70 + (i > 1 ? 70 : 0), 900, 0.9, { step: 0 });
  }
  ctx.restore();
  ILL_label(t, a);
  if (o.cap) for (const [s, t0, y] of o.cap) typeText(s, t0, t, 80, y || 140, { size: 44 });
  if (o.big) bigNum(o.big[0], o.big[1], o.big[2], t, { size: 140, y: 330 });
  black(1 - prog(t, a, a + 0.3));
}
// stacked newspaper pages with headlines (reconstruction)
function headlines(t, a, b, o) {
  bg('desk', 'brightness(0.6)');
  ctx.save(); drift(t, a, b, 1.0, 1.07);
  (o.heads || []).forEach(([s, t0], i) => {
    const r = prog(t, t0, t0 + 0.35); if (r <= 0) return;
    const sc = lerp(1.5, 1, easeOut(r)), x = W / 2 + (i - 1) * 300, y = H / 2 + (i % 2 ? 40 : -30), rot = (rnd(i + 11) - 0.5) * 0.18;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, r * 3);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.drawImage(TEX.paper, -420, -300, 840, 600); ctx.restore();
    text('LONDON · DECEMBER 1950', 0, -240, { size: 20, font: 'Courier Prime', weight: 400, spacing: 4, align: 'center', color: '#4a4034' });
    ctx.fillStyle = 'rgba(30,25,18,0.8)'; ctx.fillRect(-380, -220, 760, 3);
    const words = s.split(' '), lines = []; let cur = ''; for (const w of words) { if (tw(cur + ' ' + w, { size: 74, weight: 600 }) > 720 && cur) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } lines.push(cur);
    lines.forEach((l, j) => text(l, 0, -130 + j * 84, { size: 74, weight: 600, align: 'center', color: '#1a1611' }));
    ctx.fillStyle = 'rgba(34,29,22,0.25)'; for (let l = 0; l < 7; l++) ctx.fillRect(-380 + (l % 2) * 390, 90 + Math.floor(l / 2) * 34, 370, 9);
    ctx.restore();
  });
  ctx.restore();
  RECON_label(t, a);
  text('HEADLINES RECONSTRUCTED FOR ILLUSTRATION', 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.7 * prog(t, a + 0.5, a + 1.0), shadow: 6 });
}
// two halves joined with a metal dowel
function dowel(t, a, b, o) {
  bg('desk', 'brightness(0.55)');
  ctx.save(); drift(t, a, b, 1.0, 1.06);
  const j = ease(prog(t, o.join || a + 1, (o.join || a + 1) + 1.6));
  const gap = lerp(260, 0, j);
  const blk = (x, w) => { ctx.fillStyle = '#8a4a33'; ctx.fillRect(x, 430, w, 230); ctx.fillStyle = '#a65c40'; ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x + 50, 370); ctx.lineTo(x + w + 50, 370); ctx.lineTo(x + w, 430); ctx.fill(); };
  blk(420 - gap / 2, 620); blk(1040 + gap / 2, 380);
  ctx.save(); ctx.strokeStyle = '#c9cdd2'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(200,220,255,0.7)'; ctx.shadowBlur = 16 * (1 - j);
  ctx.beginPath(); ctx.moveTo(960 - 120 - gap / 2 * 0.2, 545); ctx.lineTo(960 + 120 + gap / 2 * 0.2, 545); ctx.stroke(); ctx.restore();
  if (j < 1) { ctx.save(); ctx.setLineDash([8, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(840 - gap / 2, 520, 240 + gap, 50); ctx.restore(); }
  ctx.restore();
  ILL_label(t, a);
  if (o.lab) label(o.lab, 80, H - 170, prog(t, o.labAt || a + 0.5, (o.labAt || a + 0.5) + 0.5), { size: 30 });
  text('METAL DOWELS · DETAIL ILLUSTRATIVE', 80, H - 60, { size: 22, spacing: 6, weight: 300, alpha: 0.7 * prog(t, a + 0.5, a + 1.0), shadow: 6 });
}
// an ink drawing of the coronation chair; o.empty shows the stone slot empty
function chairIll(t, a, b, o) {
  let g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); g.addColorStop(0, '#2a2218'); g.addColorStop(1, '#050403'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); drift(t, a, b, 1.0, 1.08, W / 2, 600);
  ctx.strokeStyle = '#d9c59a'; ctx.lineWidth = 6; ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.moveTo(760, 980); ctx.lineTo(760, 360); ctx.lineTo(960, 120); ctx.lineTo(1160, 360); ctx.lineTo(1160, 980); ctx.closePath(); ctx.fill(); ctx.stroke();   // back with gable
  ctx.fillRect(700, 560, 520, 60); ctx.strokeRect(700, 560, 520, 60);                         // seat
  ctx.strokeRect(720, 620, 480, 210);                                                         // slot box
  for (const lx of [700, 1160]) { ctx.fillRect(lx, 400, 60, 580); ctx.strokeRect(lx, 400, 60, 580); }
  ctx.beginPath(); ctx.moveTo(960, 170); ctx.lineTo(960, 520); ctx.moveTo(840, 300); ctx.lineTo(1080, 300); ctx.stroke();
  for (const lx of [700, 1180]) { ctx.beginPath(); ctx.arc(lx + 20, 1000, 36, 0, 7); ctx.fill(); ctx.stroke(); }   // lions (simplified)
  if (!o.empty || t < o.empty) { ctx.fillStyle = '#8a4a33'; ctx.fillRect(740, 650, 440, 160); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.strokeRect(740, 650, 440, 160); }
  else { const r = prog(t, o.empty, o.empty + 0.6); ctx.fillStyle = `rgba(0,0,0,${0.9 * r})`; ctx.fillRect(740, 650, 440, 160); ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = `rgba(255,106,26,${r})`; ctx.lineWidth = 4; ctx.strokeRect(740, 650, 440, 160); ctx.restore(); }
  ctx.restore();
  ILL_label(t, a);
  if (o.lab) label(o.lab, 80, H - 170, prog(t, a + 0.5, a + 1.0), { size: 30 });
  if (o.big) bigNum(o.big[0], o.big[1], o.big[2], t, { size: 130, y: 250 });
  if (o.cap) for (const [s, t0, y] of o.cap) typeText(s, t0, t, 80, y || 140, { size: 44 });
}
function titleCard(t, a, b) {
  black(1);
  const al = prog(t, a + 0.4, a + 1.6) * (1 - prog(t, b - 0.9, b - 0.1));
  const s = lerp(1.04, 1, ease(prog(t, a + 0.4, b)));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
  text('THE STONE OF DESTINY', W / 2, H / 2 - 4, { size: 120, weight: 600, spacing: 22, align: 'center', alpha: al });
  const lw = 620 * easeOut(prog(t, a + 0.9, a + 2.2));
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = ACC; ctx.fillRect(W / 2 - lw / 2, H / 2 + 26, lw, 3); ctx.restore();
  text('WESTMINSTER ABBEY  ·  CHRISTMAS 1950', W / 2, H / 2 + 96, { size: 38, weight: 300, spacing: 18, align: 'center', alpha: al * prog(t, a + 1.2, a + 2.2), color: '#d9d3c7' });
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

// ---------- DOC03 episode settings ----------
window.EP_PLACE = 'WESTMINSTER';
window.EP_YEAR_DEFAULT = '1950';
window.EP_YEAR = { 'abbey_night.jpg': 'TODAY', 'abbey_night2.jpg': 'TODAY', 'abbey_north.jpg': 'c.1800s', 'poets1.jpg': 'TODAY', 'poets2.jpg': 'TODAY', 'chair_photo.jpg': 'c.1900', 'chair_engr.jpg': 'ENGRAVING', 'chair_1911.jpg': '1911', 'chair_railton.jpg': '1894', 'chair_geo.jpg': 'TODAY', 'coron1937.jpg': '1937', 'nave_railton.jpg': '1894', 'nave.jpg': 'TODAY', 'scone_replica.jpg': 'REPLICA', 'moot_chapel.jpg': 'SCONE', 'edward1.jpg': 'EDWARD I', 'glasgow_uni.jpg': 'GLASGOW', 'mitchell.jpg': 'GLASGOW', 'anglia.jpg': '1948', 'anglia2.jpg': '1948', 'rochester.jpg': 'KENT', 'arb_nave.jpg': 'ARBROATH', 'arb_west.jpg': 'ARBROATH', 'arb_roundo.jpg': 'ARBROATH', 'arb_choir.jpg': 'ARBROATH', 'declaration.jpg': '1320', 'forfar.jpg': 'FORFAR', 'coldstream.jpg': '1996', 'edin_castle.jpg': '1996', 'perth_stone.jpg': '2024' };
const ABBEY = [-0.1275, 51.4994], OKR = [-0.072, 51.482], SCONE = [-3.4458, 56.4256], PERTH = [-3.437, 56.396], ARB = [-2.5857, 56.5617], FORF = [-2.889, 56.643];
const GLA = [-4.252, 55.864], LON = [-0.1276, 51.507], ROCH = [0.505, 51.388], BHAM = [-1.89, 52.48], EDI = [-3.2008, 55.9486], BON = [-3.89, 55.999];
const BORDER = [[-3.06, 54.98], [-2.85, 55.05], [-2.6, 55.15], [-2.3, 55.32], [-2.2, 55.5], [-2.03, 55.79]];
const vLonW = { lon: -0.11, lat: 51.5, span: 0.16 }, vLonN = { lon: -0.1275, lat: 51.4994, span: 0.035 };
const vUK = { lon: -3.0, lat: 54.4, span: 11.5 }, vScot = { lon: -3.6, lat: 56.3, span: 4.6 }, vTay = { lon: -3.0, lat: 56.5, span: 1.3 }, vSE = { lon: -0.7, lat: 51.9, span: 3.6 };
const CR = {
  abbey_night: 'Westminster Abbey at night · Photo: livvy-, CC BY 2.5', abbey_night2: 'Westminster Abbey by night · Photo: Bex Walton, CC BY 4.0',
  abbey_north: 'North front of Westminster Abbey · Yale Center for British Art, CC0', poets1: "Poets' Corner · Photo: 14GTR, CC BY-SA 4.0", poets2: "Poets' Corner · Photo: 14GTR, CC BY-SA 4.0",
  chair_photo: 'The Coronation Chair with the Stone · Cornell University Library, no known restrictions', chair_engr: 'Coronation Chair and Stone of Scone · engraving, public domain',
  chair_1911: 'Coronation Chairs, 1911 · Benjamin Stone (presumed), public domain', chair_railton: 'The Coronation Chair · Herbert Railton, 1894, public domain', chair_geo: 'The Coronation Chair · Photo: Robert Lamb, CC BY-SA 2.0',
  coron1937: 'Westminster Abbey arranged for the 1937 coronation · W. B. E. Ranken, public domain', nave_railton: 'The nave · Herbert Railton, 1894, public domain', nave: 'The nave of Westminster Abbey · Photo: Robert Lamb, CC BY-SA 2.0',
  scone_replica: 'Replica of the Stone at Scone Palace · Photo: Aaron Bradley, CC BY-SA 2.0', moot_chapel: 'Moot Hill, Scone · Photo: Colin Park, CC BY-SA 2.0', edward1: 'Edward I · engraving by John Chapman, public domain',
  glasgow_uni: 'University of Glasgow, Gilmorehill · Photo: James Allan, CC BY-SA 2.0', mitchell: 'The Mitchell Library, Glasgow · Photo: Stinglehammer, CC BY-SA 4.0',
  anglia: 'A 1948 Ford Anglia · Photo: GTHO, CC BY-SA 3.0', anglia2: 'A 1948 Ford Anglia · Photo: Sicnag, CC BY 2.0', rochester: 'Countryside near Rochester, Kent · Photo: Marathon, CC BY-SA 2.0',
  arb_nave: 'Arbroath Abbey, the nave · Photo: Tom Parnell, CC BY-SA 4.0', arb_west: 'Arbroath Abbey · Photo: Tom Parnell, CC BY-SA 4.0', arb_roundo: 'Arbroath Abbey · Photo: Ronniedeas, CC BY-SA 4.0', arb_choir: 'Arbroath Abbey · Photo: Tom Parnell, CC BY-SA 4.0',
  declaration: 'Declaration of Arbroath, 1320 · National Records of Scotland, public domain', forfar: 'Forfar today · Photo: Scott Cormie, CC BY-SA 2.0', coldstream: 'Coldstream Bridge · Photo: Roger Lombard, CC BY-SA 2.0',
  edin_castle: 'Edinburgh Castle · Photo: Stephencdickson, CC BY-SA 4.0', perth_stone: 'Stone of Destiny gallery, Perth Museum · Photo: Sahaib, CC BY 4.0' };
const ph = (img, o = {}) => Object.assign({ img: img + '.jpg', s0: 1.03, s1: 1.1, fx0: 0.5, fy0: 0.5, credit: CR[img] }, o);
const NIGHT = 'saturate(0.45) brightness(0.62) contrast(1.12) hue-rotate(-8deg)';

// ---------- the shot list ----------
const SH = [];
const S = (a, fn, o = {}) => SH.push([a, fn, o]);
const P0 = [];
function build() {
  window.NOPUNCH = [titleCard, endCard, lineup, docCard, headlines];
  const card = (n, title, img) => (t, a, b) => chapterCard(n, title, t, a, b, img);
  const g = {}; for (let i = 1; i <= 8; i++) g[i] = gs('g' + i);
  const gend = i => g[i] + G['g' + i].dur;

  // ===== P0 cold open
  const four = at('it is four');
  S(0, MP, { v0: vLonW, v1: vLonN, z0: 0.6, z1: 7.0, bright: 0.55, items: [
    { k: 'lab', txt: 'RIVER THAMES', lon: -0.085, lat: 51.506, at: 1.0, size: 28, sp: 12, w: 300, col: '#cfe0ea', until: 4.4 },
    { k: 'glow', lon: ABBEY[0], lat: ABBEY[1], r: 60, at: 2.6, txt: 'WESTMINSTER ABBEY', pulse: 1 }],
    fx: (t) => { typeText('LONDON · 25 DEC 1950 · 4:00 AM', four + 0.2, t, 80, H - 90, { size: 40, alpha: 1 - prog(t, 7.2, 7.8) }); black(1 - prog(t, 0, 1.0)); } });
  const dl = at('in a dark lane');
  S(dl - 0.3, lane, { one: true, cap: [['A LANE BEHIND THE ABBEY', dl + 0.4]] });
  const ins = at('inside the abbey');
  S(ins - 0.3, PH, ph('poets1', { s1: 1.12, fx0: 0.45, fx1: 0.55, filter: NIGHT, labels: [["POETS' CORNER · WESTMINSTER ABBEY", ins + 0.5, 80, H - 170, 0, 28]] }));
  const wg = at('it weighs about');
  S(wg - 0.3, PH, ph('chair_photo', { fy0: 0.62, fy1: 0.7, s1: 1.14, dark: 0.15, fx: (t) => bigNum('≈150 KG', 'RED SANDSTONE', at('150 kilos') - 0.1, t, { size: 160, y: 330, dim: 0.35 }) }));
  const kg = at('kings have been');
  S(kg - 0.3, PH, ph('coron1937', { fx: (t) => bigNum('650 YEARS', 'OF CORONATIONS', at('650 years') - 0.1, t, { size: 150, y: 600, dim: 0.4 }) }));
  const cop = at('then a policeman');
  S(cop - 0.3, lane, { one: true, cop: cop, copTo: 700, cap: [['A POLICEMAN', cop + 0.6, H - 100]] });
  const wh = at('what happened next');
  S(wh - 0.3, MP, { v0: vUK, v1: { lon: -2.6, lat: 55.3, span: 5.5 }, z1: 4.6, items: [
    { k: 'lab', txt: 'ENGLAND', lon: -1.6, lat: 53.0, at: wh, size: 40, sp: 18, w: 300 },
    { k: 'lab', txt: 'SCOTLAND', lon: -4.2, lat: 56.6, at: wh + 0.4, size: 40, sp: 18, w: 300 },
    { k: 'line', pts: BORDER, at: at('close the border') - 0.2, dur: 1.4, col: '#ff3a2a' },
    { k: 'stamp', txt: 'BORDER CLOSED', at: at('close the border') + 1.2, dy: -230, until: at('scotland yard') + 0.6 }] });
  const sy = at('scotland yard');
  S(sy - 0.2, headlines, { heads: [['STONE OF SCONE STOLEN FROM ABBEY', sy], ['SCOTLAND YARD ON THE HUNT', sy + 0.9]] });
  const en = at('and end four');
  S(en - 0.3, PH, ph('arb_nave', { s1: 1.12, fy0: 0.55, filter: 'saturate(0.55) brightness(0.8)', labels: [['ARBROATH ABBEY · TODAY', at('four months') + 0.2, 80, H - 170, 0, 28]],
    fx: (t) => { const r = prog(t, at('scottish flag') - 0.2, at('scottish flag') + 0.6); if (r > 0) saltire(W - 330, 150, 1, r); } }));
  S(at('scottish flag') + 1.3, titleCard, { xf: false });

  // ===== 1 · A STOLEN STONE
  S(53.0, card(1, 'A STOLEN STONE', 'scone_replica'), { xf: false });
  S(g[1] - 0.1, MP, { v0: vScot, v1: vTay, z0: 0.6, z1: 6.5, items: [
    { k: 'pin', txt: 'PERTH', lon: PERTH[0], lat: PERTH[1], at: at('town of perth', g[1]) },
    { k: 'glow', lon: SCONE[0], lat: SCONE[1], r: 60, at: at('scone abbey', g[1]), txt: 'SCONE', pulse: 1, ty: -50 },
    { k: 'lab', txt: 'SCOTLAND', lon: -4.3, lat: 56.9, at: g[1] + 0.5, size: 44, sp: 22, w: 300, until: at('town of perth', g[1]) }] });
  const cen = at('for centuries the', g[1]);
  S(cen - 0.2, PH, ph('moot_chapel', { labels: [['MOOT HILL, SCONE · WHERE SCOTLAND CROWNED ITS KINGS', cen + 0.5, 80, H - 170, 0, 26]] }));
  const pb = at('on a plain block', g[1]);
  S(pb - 0.2, PH, ph('scone_replica', { s1: 1.14, labels: [['A REPLICA OF THE STONE AT SCONE PALACE', pb + 0.5, 80, H - 170, 0, 28]], fx: (t) => typeText('THE STONE OF DESTINY', at('it became known', g[1]) + 0.6, t, 80, 140, { size: 56 }) }));
  const lg = at('legends grew', g[1]);
  S(lg - 0.2, docCard, { head: 'THE LEGENDS', sub: 'NOT HISTORY', lines: [["JACOB'S PILLOW, FROM THE BIBLE?", at('jacob', g[1])], ['IT ROARED FOR THE TRUE KING?', at('others said', g[1])]], stamp: ['LEGEND', at('sat on it', g[1]) + 0.2] });
  const e1 = at('then in 1296', g[1]);
  S(e1 - 0.2, PH, ph('edward1', { fy0: 0.3, s1: 1.12, dark: 0.35, name: ['EDWARD I', 'KING OF ENGLAND, 1272 – 1307', at('king edward', g[1]) + 0.3, 3.0], fx: (t) => typeText('1296', e1 + 0.3, t, W - 280, 140, { size: 72 }) }));
  const ts = at('and took the stone', g[1]);
  S(ts - 0.2, MP, { v0: { lon: -2.2, lat: 54.2, span: 9 }, v1: vUK, items: [
    { k: 'glow', lon: SCONE[0], lat: SCONE[1], r: 50, at: ts, txt: 'SCONE' },
    { k: 'line', pts: arc(SCONE, LON, 30, 0.12), at: ts + 0.4, dur: 2.4 },
    { k: 'glow', lon: LON[0], lat: LON[1], r: 60, at: ts + 2.6, txt: 'WESTMINSTER', pulse: 1 },
    { k: 'lab', txt: 'A PRIZE OF WAR · 1296', lon: 0.3, lat: 55.2, at: at('prize of war', g[1]), size: 34 }] });
  const hb = at('he had it built', g[1]);
  S(hb - 0.2, FR, { img: 'chair_engr.jpg', mw: 0.42, mh: 0.8, labels: [["KING EDWARD'S CHAIR · STONE BELOW THE SEAT", hb + 0.6, 80, H - 170, 0, 26]], credit: CR.chair_engr });
  const nx = at('for the next six', g[1]);
  S(nx - 0.2, PH, ph('chair_1911', { fx: (t) => bigNum('650 YEARS', 'OF CORONATIONS OVER A SCOTTISH STONE', nx + 0.6, t, { size: 140, y: 620, dim: 0.4, subSize: 30 }) }));
  const tr = at('in 1328', g[1]);
  S(tr - 0.2, docCard, { head: 'TREATY OF NORTHAMPTON', sub: '1328', lines: [['ENGLAND AGREES TO RETURN THE STONE', tr + 0.8]], filler: 1, stamp: ['NEVER RETURNED', at('it never went', g[1])] });

  // ===== 2 · THE PLAN
  S(gend(1) + 0.4, card(2, 'THE PLAN', 'glasgow_uni'), { xf: false });
  S(g[2] - 0.1, PH, ph('glasgow_uni', { fy0: 0.35, labels: [['UNIVERSITY OF GLASGOW', g[2] + 0.5, 80, H - 170, 0, 28]], fx: (t) => typeText('HOME RULE?', at('their own parliament', g[2]), t, 80, 140, { size: 60 }) }));
  const ih = at('law student at', g[2]) - 0.8;
  S(ih - 0.2, lineup, { people: [['IAN HAMILTON', '25 · LAW STUDENT', ih + 0.1]] });
  const rd = at('he read everything', g[2]);
  S(rd - 0.2, PH, ph('mitchell', { labels: [['THE MITCHELL LIBRARY, GLASGOW', rd + 0.5, 80, H - 170, 0, 28]], fx: (t) => typeText('ALMOST EVERY BOOK ON THE STONE', at('borrowed almost', g[2]), t, 80, 140, { size: 46 }) }));
  const rc = at('he recruited three', g[2]);
  S(rc - 0.2, lineup, { string: 1, people: [['IAN HAMILTON', '25 · LAW STUDENT', rc], ['GAVIN VERNON', 'ENGINEERING STUDENT', at('gavin vernon', g[2])], ['ALAN STUART', 'STUDENT', at('alan', g[2])], ['KAY MATHESON', '22 · THE DRIVER', at('and kay', g[2])]] });
  const bk = at('they were backed', g[2]);
  S(bk - 0.2, PH, ph('anglia', { fy0: 0.55, labels: [['A FORD ANGLIA OF THE LATE 1940s', bk + 0.4, 80, H - 170, 0, 28]], fx: (t) => bigNum('2 CARS', '', at('two old ford', g[2]), t, { size: 140, y: 300, dim: 0.25 }) }));
  S(at('they set off', g[2]) - 0.2, MP, { v0: vUK, v1: { lon: -2.2, lat: 53.6, span: 9.5 }, items: [
    { k: 'glow', lon: GLA[0], lat: GLA[1], r: 50, at: at('they set off', g[2]), txt: 'GLASGOW' },
    { k: 'line', pts: arc(GLA, LON, 30, -0.1), at: at('they set off', g[2]) + 0.3, dur: 2.2, ship: 1 },
    { k: 'glow', lon: LON[0], lat: LON[1], r: 60, at: at('they set off', g[2]) + 2.3, txt: 'LONDON', pulse: 1 },
    { k: 'lab', txt: '≈400 MILES BY ROAD', lon: 0.6, lat: 54.5, at: at('they set off', g[2]) + 1.4, size: 34 }] });

  // ===== 3 · LOCKED IN
  S(gend(2) + 0.4, card(3, 'LOCKED IN', 'abbey_north'), { xf: false });
  S(g[3] - 0.1, PH, ph('abbey_north', { dark: 0.3, labels: [['WESTMINSTER ABBEY', g[3] + 0.5, 80, H - 170, 0, 28]], fx: (t) => typeText('CHRISTMAS EVE · 24 DEC 1950', at('the first plan', g[3]), t, 80, 140, { size: 44 }) }));
  const sl = at('ian would slip', g[3]);
  S(sl - 0.2, plan, { hide: sl + 0.4, path: at('open a door', g[3]) });
  const nw = at('but a night', g[3]);
  S(nw - 0.2, plan, { hide: nw - 5, watch: nw + 0.3, cap: [['"LOCKED IN BY ACCIDENT."', at('ian said', g[3]) + 0.3]], stamp: ['PLAN A: FAILED', at('showed him out', g[3])] });
  const nn = at('so the next', g[3]);
  S(nn - 0.2, PH, ph('abbey_night2', { fy0: 0.35, fy1: 0.45, s1: 1.12, fx: (t) => typeText('THE NEXT NIGHT', nn + 0.4, t, 80, 140, { size: 48 }) }));

  // ===== 4 · CHRISTMAS MORNING
  S(gend(3) + 0.4, card(4, 'CHRISTMAS MORNING', 'abbey_night2'), { xf: false });
  S(g[4] - 0.1, lane, { one: true, cap: [['25 DEC 1950 · 4:00 AM', g[4] + 0.3]] });
  const fo = at('the three men', g[4]);
  S(fo - 0.2, PH, ph('poets2', { filter: NIGHT, shake: at('heard all over', g[4]), labels: [["THE POETS' CORNER DOOR", fo + 0.6, 80, H - 170, 0, 28]] }));
  const id = at('inside in the', g[4]);
  S(id - 0.2, PH, ph('chair_geo', { s1: 1.16, fy0: 0.5, fy1: 0.62, filter: 'saturate(0.65) brightness(1.05) contrast(1.05)', labels: [['THE STONE SAT IN A SLOT BELOW THE SEAT', id + 0.5, 80, H - 170, 0, 28]] }));
  const ld = at('and laid it', g[4]);
  S(ld - 0.2, stoneScene, { ring: at('iron rings', g[4]) - 0.3, crack: at('broke in two', g[4]) - 0.15, cap: [['IT BROKE IN TWO', at('broke in two', g[4]) + 0.4]], note: ['SOME THINK A 1914 SUFFRAGETTE BOMB HAD ALREADY WEAKENED IT', at('broke in two', g[4]) + 1.0] });
  const nt = at('there was no', g[4]);
  S(nt - 0.2, stoneScene, { crack: nt - 5, lift: at('grabbed the smaller', g[4]), big: ['≈40 KG', 'THE SMALLER PIECE', at('40 kilos', g[4])] });

  // ===== 5 · THE POLICEMAN
  S(gend(4) + 0.4, card(5, 'THE POLICEMAN', 'nave'), { xf: false });
  S(g[5] - 0.1, lane, { one: true, run: g[5] + 0.1, cop: at('a policeman', g[5]) - 0.2, copTo: 420 });
  const pc = at('she pulled the', g[5]);
  S(pc - 0.2, lane, { heads: true, coat: at('threw a coat', g[5]), kiss: at('they pretended', g[5]), cop: pc - 10, copTo: 420, cap: [['≈40 KG UNDER A COAT', at('threw a coat', g[5]) + 0.4, H - 100]] });
  const pw = at('the policeman walked', g[5]);
  S(pw - 0.2, lane, { heads: true, kiss: pw - 10, cop: pw - 10, copTo: 860, cap: [['"JUST DRIVEN DOWN FROM SCOTLAND."', at('they told him', g[5]) + 0.4, 200], ['"COULDN\'T FIND A HOTEL."', at('couldnt find', g[5]), 260], ['"MOVE ALONG."', at('move along', g[5]) - 0.2, 320]] });
  const dw = at('they drove away', g[5]);
  S(dw - 0.2, lane, { heads: true, coat: dw - 10, drive: dw + 0.2, cop: dw - 10, copTo: 860 });

  // ===== 6 · THE KEYS
  S(gend(5) + 0.4, card(6, 'THE KEYS', 'nave'), { xf: false });
  S(g[6] - 0.1, PH, ph('nave_railton', { filter: 'brightness(0.6) contrast(1.15)', labels: [['THE LARGER PIECE WAS STILL INSIDE', g[6] + 0.5, 80, H - 170, 0, 28]] }));
  const wb = at('ian walked back', g[6]);
  S(wb - 0.2, PH, ph('anglia2', { fy0: 0.55, fy1: 0.5, filter: NIGHT, labels: [['A FORD ANGLIA, LIKE THEIR SECOND CAR', wb + 0.4, 80, H - 170, 0, 28]], fx: (t) => { typeText('THE CAR KEYS?', at('found the keys', g[6]), t, 80, 150, { size: 60 }); const r = prog(t, at('or gone', g[6]) + 0.1, at('or gone', g[6]) + 0.5); if (r > 0) text('GONE', W - 120, 230, { size: 150, weight: 700, align: 'right', alpha: r, color: '#ff3a2a', shadow: 24 }); } }));
  const fo6 = at('they had fallen', g[6]);
  S(fo6 - 0.2, keysScene, { bgImg: 'nave_railton.jpg', cap: [['NO KEYS', fo6 + 0.1, H / 2 - 120, 90], ['FALLEN OUT OF HIS COAT', at('his coat', g[6]), H / 2 + 260, 40]] });
  const pb6 = at('pitch black', g[6]);
  S(pb6 - 1.0, PH, ph('nave', { filter: 'saturate(0.2) brightness(0.3) contrast(1.2)', s1: 1.14, fx: (t) => typeText('BACK INTO THE PITCH-BLACK ABBEY', pb6 - 0.4, t, 80, 150, { size: 54 }) }));
  S(at('felt a round', g[6]) - 0.3, keysScene, { bgImg: 'nave_railton.jpg', feel: at('felt a round', g[6]), found: at('stepping on', g[6]) + 0.2, cap: [['FOUND: BY THE DOOR', at('stepping on', g[6]) + 0.6, H / 2 - 120, 70]] });
  S(at('alone he heaved', g[6]) - 0.2, MP, { v0: vLonN, v1: vLonW, bright: 0.8, items: [
    { k: 'glow', lon: ABBEY[0], lat: ABBEY[1], r: 50, at: at('alone he heaved', g[6]), txt: 'ABBEY' },
    { k: 'line', pts: [ABBEY, [-0.118, 51.494], [-0.1, 51.489], OKR, [-0.05, 51.475]], at: at('drove off', g[6]), dur: 3.0, ship: 1 },
    { k: 'lab', txt: 'OLD KENT ROAD', lon: OKR[0] + 0.012, lat: OKR[1] + 0.006, at: at('old kent', g[6]) - 0.2, size: 30 },
    { k: 'note', txt: 'ROUTE ILLUSTRATIVE', at: at('drove off', g[6]) }],
    fx: (t) => typeText('DAWN · CHRISTMAS DAY', at('sun came up', g[6]) - 0.3, t, 80, 140, { size: 44 }) });
  const bu = at('they buried it', g[6]);
  S(bu - 0.2, PH, ph('rochester', { labels: [['COUNTRYSIDE NEAR ROCHESTER, KENT · TODAY', bu + 0.5, 80, H - 170, 0, 28]] }));
  S(at('kays piece', g[6]) - 0.2, MP, { v0: vSE, v1: { lon: -0.8, lat: 51.95, span: 4.4 }, items: [
    { k: 'glow', lon: ROCH[0], lat: ROCH[1], r: 50, at: at('kays piece', g[6]) - 0.2, txt: 'NEAR ROCHESTER · BIG PIECE BURIED', pulse: 1, ty: -60 },
    { k: 'glow', lon: BHAM[0], lat: BHAM[1], r: 50, at: at('birmingham', g[6]) - 0.4, txt: 'BIRMINGHAM · SMALL PIECE IN A GARAGE', pulse: 1 },
    { k: 'note', txt: 'POSITIONS APPROXIMATE', at: at('kays piece', g[6]) }] });

  // ===== 7 · THE HUNT
  S(gend(6) + 0.4, card(7, 'THE HUNT', 'chair_1911'), { xf: false });
  S(g[7] - 0.1, chairIll, { empty: at('an empty throne', g[7]), lab: 'CHRISTMAS MORNING · AN EMPTY THRONE' });
  const nws = at('it was news', g[7]);
  S(nws - 0.2, headlines, { heads: [['CORONATION STONE STOLEN', nws + 0.1]] });
  const bd = at('the border between', g[7]);
  S(bd - 0.2, MP, { v0: { lon: -2.6, lat: 55.3, span: 5.5 }, v1: { lon: -2.5, lat: 55.35, span: 4.2 }, items: [
    { k: 'line', pts: BORDER, at: bd + 0.2, dur: 1.4, col: '#ff3a2a' },
    { k: 'lab', txt: 'ENGLAND', lon: -1.9, lat: 54.6, at: bd, size: 36, sp: 16, w: 300 }, { k: 'lab', txt: 'SCOTLAND', lon: -3.6, lat: 55.9, at: bd + 0.2, size: 36, sp: 16, w: 300 },
    { k: 'stamp', txt: 'BORDER CLOSED', sub: 'REPORTEDLY THE FIRST TIME IN 400 YEARS', at: at('closed', bd) + 0.1, dy: -200 }] });
  S(at('scotland yard sent', g[7]) - 0.2, headlines, { heads: [['CORONATION STONE STOLEN', 0.01], ['BORDER WATCHED', 0.01], ['SCOTLAND YARD SENDS MEN NORTH', at('scotland yard sent', g[7]) + 0.2]] });
  const ny = at('on new years', g[7]);
  S(ny - 0.2, fieldScene, { cap: [['31 DEC 1950 · NEAR ROCHESTER', ny + 0.3]], camp: at('found a group', g[7]) + 0.2 });
  S(at('they talked them', g[7]) - 0.2, fieldScene, { camp: 0.01, lift: at('helping lift', g[7]) - 0.3 });
  const tw = at('within two weeks', g[7]);
  S(tw - 0.2, MP, { v0: vUK, v1: { lon: -3.6, lat: 55.2, span: 7 }, items: [
    { k: 'glow', lon: ROCH[0], lat: ROCH[1], r: 40, at: tw, txt: 'KENT' }, { k: 'glow', lon: BHAM[0], lat: BHAM[1], r: 40, at: tw + 0.2, txt: 'BIRMINGHAM' },
    { k: 'line', pts: arc(ROCH, GLA, 30, 0.1), at: tw + 0.4, dur: 2.2 }, { k: 'line', pts: arc(BHAM, GLA, 24, 0.1), at: tw + 0.7, dur: 2.0 },
    { k: 'glow', lon: GLA[0], lat: GLA[1], r: 60, at: tw + 2.4, txt: 'GLASGOW', pulse: 1 }] });
  const sm = at('a glasgow stone', g[7]);
  S(sm - 0.2, dowel, { join: at('joined them', g[7]), lab: 'ROBERT GRAY · GLASGOW STONEMASON', labAt: at('robert gray', g[7]) });
  const pq = at('when the police', g[7]);
  S(pq - 0.2, docCard, { head: 'POLICE INTERVIEW', sub: 'KAY MATHESON', lines: [['Q: WHERE IS THE STONE?', pq + 0.6], ['A: "IT\'S IN A PEAT BOG."', at('peat bog', g[7]) - 0.6]], stamp: ['NOT TRUE', at('peat bog', g[7]) + 0.8] });

  // ===== 8 · THE ALTAR + ending
  S(gend(7) + 0.4, card(8, 'THE ALTAR', 'arb_west'), { xf: false });
  S(g[8] - 0.1, MP, { v0: vScot, v1: { lon: -2.65, lat: 56.57, span: 0.9 }, z0: 0.4, z1: 6.0, items: [
    { k: 'pin', txt: 'FORFAR', lon: FORF[0], lat: FORF[1], at: g[8] + 2.0 },
    { k: 'glow', lon: ARB[0], lat: ARB[1], r: 60, at: at('three young men', g[8]) + 1.2, txt: 'ARBROATH ABBEY', pulse: 1 }],
    fx: (t) => typeText('11 APRIL 1951', at('on the 11th', g[8]) + 0.2, t, 80, H - 90, { size: 44 }) });
  const tm = at('this was where', g[8]);
  S(tm - 0.2, FR, { img: 'declaration.jpg', mw: 0.5, mh: 0.78, labels: [['THE DECLARATION OF ARBROATH · 1320', tm + 0.5, 80, H - 170, 0, 28]], credit: CR.declaration });
  const cs = at('they carried the stone', g[8]);
  S(cs - 0.2, PH, ph('arb_nave', { s1: 1.14, fy0: 0.6, fy1: 0.5, labels: [['THE OLD NAVE · WHERE THE HIGH ALTAR STOOD', cs + 0.6, 80, H - 170, 0, 26]], fx: (t) => { const r = prog(t, at('scottish flag', g[8]) - 0.2, at('scottish flag', g[8]) + 0.6); if (r > 0) saltire(W - 330, 150, 1, r); } }));
  const cu = at('said they did it', g[8]) - 0.4;
  S(cu - 0.2, PH, ph('arb_choir', { dark: 0.3, fx: (t) => { black(0.5 * prog(t, cu, cu + 0.5)); typeText('"THEY CARRIED THE STONE IN A REVERENT MANNER,', cu + 0.4, t, W / 2, H / 2 - 40, { size: 46, align: 'center', cps: 0.03 }); typeText('THEIR HEADS WERE UNCOVERED."', at('heads uncovered', g[8]) - 0.6, t, W / 2, H / 2 + 30, { size: 46, align: 'center', cps: 0.03 }); text('CUSTODIAN JAMES WISHART · MANCHESTER GUARDIAN, 12 APRIL 1951', W / 2, H / 2 + 110, { size: 24, spacing: 6, weight: 400, align: 'center', alpha: prog(t, at('heads uncovered', g[8]) + 0.6, at('heads uncovered', g[8]) + 1.2), color: ACC, shadow: 8 }); } }));
  const lt = at('on top was', g[8]);
  S(lt - 0.2, docCard, { head: 'A LETTER TO KING GEORGE VI', headSize: 40, sub: 'LEFT ON THE STONE, UNSIGNED', lines: [['THEY "INTENDED NO INDIGNITY', lt + 0.8, 40], ['OR INJURY" TO THE KING', at('no harm', g[8]) - 0.6, 40]], credit: 'Words: as reported in the Manchester Guardian, 12 April 1951' });
  const tn = at('that night the', g[8]);
  S(tn - 0.2, PH, ph('forfar', { filter: NIGHT, labels: [['FORFAR · TODAY', tn + 0.4, 80, H - 170, 0, 28]], fx: (t) => typeText('A LOCKED POLICE CELL', at('locked police', g[8]), t, 80, 140, { size: 52 }) }));
  const nb = at('nobody was ever', g[8]);
  S(nb - 0.2, docCard, { recon: false, head: 'HOUSE OF COMMONS · 19 APRIL 1951', headSize: 40, sub: 'THE ATTORNEY-GENERAL, SIR HARTLEY SHAWCROSS', lines: [['"...VULGAR ACTS OF VANDALISM..."', at('vulgar', g[8]) - 0.2, 36], ['"I DO NOT THINK, HOWEVER, THAT THE PUBLIC', at('decided a trial', g[8]), 28], ['INTEREST REQUIRES ... CRIMINAL PROCEEDINGS."', at('decided a trial', g[8]) + 1.4, 28]], stamp: ['NO CHARGES', at('public interest', g[8]) + 0.6], credit: 'Words: Hansard, House of Commons, 19 April 1951' });
  const ihl = at('ian hamilton became', g[8]);
  S(ihl - 0.2, lineup, { string: 1, people: [['IAN HAMILTON', 'THE MASTERMIND', ihl - 1, 'LAWYER (KC) · DIED 2022, AGED 97', at('famous lawyer', g[8])], ['GAVIN VERNON', 'ENGINEER', ihl - 1, 'MOVED TO CANADA · DIED 2004', ihl + 0.5], ['ALAN STUART', 'BUSINESSMAN', ihl - 1, 'GLASGOW · DIED 2019', ihl + 0.8], ['KAY MATHESON', 'THE DRIVER', ihl - 1, 'TEACHER · DIED 2013', at('became a teacher', g[8])]] });
  const sw = at('the stone went', g[8]);
  S(sw - 0.2, PH, ph('coldstream', { labels: [['COLDSTREAM BRIDGE · THE STONE CROSSED HERE, 15 NOV 1996', at('in 1996', g[8]), 80, H - 170, 0, 26]], fx: (t) => bigNum('700 YEARS', 'THEN BACK TO SCOTLAND', at('700 years', g[8]), t, { size: 140, y: 330, dim: 0.3 }) }));
  const kt = at('kay was there', g[8]);
  S(kt - 0.2, PH, ph('edin_castle', { labels: [['EDINBURGH CASTLE · ST ANDREW\'S DAY, 30 NOV 1996', kt + 0.3, 80, H - 170, 0, 26]] }));
  const td = at('today it sits', g[8]);
  S(td - 0.2, MP, { v0: { lon: -3.3, lat: 56.15, span: 1.6 }, v1: { lon: -3.42, lat: 56.4, span: 0.9 }, items: [
    { k: 'pin', txt: 'EDINBURGH', lon: EDI[0], lat: EDI[1], at: td },
    { k: 'line', pts: arc(EDI, PERTH, 20, 0.15), at: td + 0.3, dur: 2.0 },
    { k: 'glow', lon: PERTH[0], lat: PERTH[1], r: 50, at: td + 2.0, txt: 'PERTH MUSEUM', pulse: 1, ty: 70 },
    { k: 'glow', lon: SCONE[0], lat: SCONE[1], r: 40, at: at('where it started', g[8]) - 0.4, txt: 'SCONE · WHERE IT STARTED', ty: -50 }] });
  const sp = at('but some people', g[8]);
  S(sp - 0.2, PH, ph('perth_stone', { fy0: 0.3, fy1: 0.33, s1: 1.1, labels: [['THE STONE OF DESTINY GALLERY · PERTH MUSEUM', sp + 0.4, 80, H - 170, 0, 28]], fx: (t) => { const r = prog(t, at('was a copy', g[8]), at('was a copy', g[8]) + 0.5); if (r > 0) text('RUMOUR: A COPY?', W - 100, 170, { size: 72, weight: 600, align: 'right', alpha: r, color: '#ff3a2a', shadow: 20 }); } }));
  const ap = at('as ian hamilton', g[8]);
  S(ap - 0.2, PH, ph('abbey_night2', { dark: 0.3, s1: 1.08, fx: (t) => { typeText('"TO DO SOMETHING FOR YOUR COUNTRY', at('to do something', g[8]), t, W / 2, H / 2 - 40, { size: 52, align: 'center', cps: 0.035 }); typeText('THAT SPILLS NOT A DROP OF BLOOD..."', at('not a drop', g[8]) - 0.8, t, W / 2, H / 2 + 34, { size: 52, align: 'center', cps: 0.035 }); text('IAN HAMILTON', W / 2, H / 2 + 110, { size: 28, spacing: 10, weight: 400, align: 'center', alpha: prog(t, at('proud of', g[8]), at('proud of', g[8]) + 0.6), color: ACC, shadow: 8 }); } }));
  S(gend(8) + 1.0, endCard, { xf: false });
  for (let i = 0; i < SH.length; i++) SH[i].push(i + 1 < SH.length ? SH[i + 1][0] : END);
}
// small Saltire (St Andrew's flag)
function saltire(x, y, s, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.04);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 20; ctx.fillStyle = '#005eb8'; ctx.fillRect(0, 0, 240, 150); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(240, 150); ctx.moveTo(240, 0); ctx.lineTo(0, 150); ctx.stroke();
  ctx.restore();
}

// ---------- render ----------
const OFF = document.createElement('canvas'); OFF.width = W; OFF.height = H; const offx = OFF.getContext('2d');
function drawShot(i, t) { const [a, fn, o, b] = SH[i]; ctx.save(); fn(t, a, b, o); ctx.restore(); }
window.render = function (t) { ctx = ctx0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return 'base'; };   // replaced by doc01c.js
(async () => {
  makeGrain();
  const files = ["abbey_night2.jpg", "abbey_north.jpg", "anglia.jpg", "anglia2.jpg", "arb_choir.jpg", "arb_nave.jpg", "arb_west.jpg", "chair_1911.jpg", "chair_engr.jpg", "chair_geo.jpg", "chair_photo.jpg", "coldstream.jpg", "coron1937.jpg", "declaration.jpg", "edin_castle.jpg", "edward1.jpg", "forfar.jpg", "glasgow_uni.jpg", "mitchell.jpg", "moot_chapel.jpg", "nave.jpg", "nave_railton.jpg", "perth_stone.jpg", "poets1.jpg", "poets2.jpg", "rochester.jpg", "scone_replica.jpg"];
  await Promise.all(files.map(load));
  await Promise.all(Object.keys(window.SAT).map(n => new Promise(r => { const i = new Image(); i.onload = () => { IMG['sat_' + n] = i; r(); }; i.onerror = () => { console.error('sat ' + n); r(); }; i.src = 'img/' + window.SAT[n].img; })));
  await document.fonts.load('600 40px Oswald'); await document.fonts.load('300 40px Oswald'); await document.fonts.load('500 40px Oswald'); await document.fonts.load('400 40px "Courier Prime"'); await document.fonts.load('400 20px Inter');
  build();
  window.SHOTS_N = SH.length; window.SH_T = SH.map(s => +(s[0] + Math.min(2.2, (s[3] - s[0]) * 0.6)).toFixed(2));
  if (window.afterBuild) window.afterBuild();
  window.render(0); window.ready = true;
})();
