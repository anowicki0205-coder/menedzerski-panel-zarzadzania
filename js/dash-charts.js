'use strict';
/* Menedżerski Panel Zarządzania — dashboardy: wykresy (SVG i HTML, bez bibliotek).
   Zasady wizualne: cienkie słupki (maks. 24 px, zaokrąglony koniec 4 px), linie 2 px, przerwy 2 px między segmentami, siatka jak włosek,
   legenda przy ≥2 seriach, podpowiedź przy każdym znaczniku, tekst w kolorach tekstu (nie w kolorze serii), kolory serii w stałej kolejności (walidowanej pod kątem CVD). */

const DTHEMES = {
  brand: { name: 'Fiolet i róż', colors: ['#6a4ce2', '#ee7fac', '#008a17', '#00b894', '#f2a600', '#ec4647', '#257de0', '#f47230'] },
  vivid: { name: 'Żywy', colors: ['#6a4ce2', '#ec4647', '#f2a600', '#008a17', '#ee7fac', '#257de0', '#f47230', '#00b894'] },
  warm: { name: 'Ciepły', colors: ['#6a4ce2', '#f47230', '#00b894', '#f2a600', '#ec4647', '#257de0', '#ee7fac', '#008a17'] },
};
const DRAMP = ['#f1edfe', '#dcd2fb', '#c1b1f7', '#a28bf0', '#8366e8', '#6a4ce2', '#4e35b4', '#352385']; // sekwencyjna: jedna barwa, jasna → ciemna
const DOTHER = '#b9afd6';
const DSTATUS = { ok: '#0aac23', warn: '#fbb315', bad: '#dc3c3d' };
const dcCols = (theme) => (DTHEMES[theme] || DTHEMES.brand).colors;
const dcTip = (title, rows = []) => `data-tip="${esc(JSON.stringify({ t: title, r: rows }))}"`;
const dcSvg = (w, h, inner, label = '') => `<svg class="dc-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`;

/* stały indeks koloru dla encji (kolor podąża za encją, nie za rangą) */
function dcIndex(cfg, dimKey, label, pos) {
  if (label === 'Inne' || label === '_other') return -1;
  const src = DSRC[cfg.source]; const d = src && src.dims[dimKey];
  if (d && d.order) { const i = d.order().indexOf(label); if (i >= 0) return i; }
  if (dimKey === 'person' || dimKey === 'organizer' || dimKey === 'owner') { const i = members().findIndex((m) => m.name.split(' ')[0] === label); if (i >= 0) return i; }
  if (dimKey === 'area') { const i = ((mainBoard() || {}).labels || []).findIndex((l) => l.name === label); if (i >= 0) return i; }
  return pos;
}
const dcColor = (theme, idx) => (idx < 0 ? DOTHER : dcCols(theme)[idx % 8]);
/* znaczenie ma pierwszeństwo: „po terminie” i poziomy ryzyka noszą kolory statusów, reszta kolory serii w stałej kolejności */
function dcCol(cfg, dimKey, label, pos, theme) {
  const c0 = dcCols(theme)[0]; const light = '#b9a6f6';
  const sem = { 'Po terminie': DSTATUS.bad, 'Zamknięte': c0, 'W terminie': light, 'Odbyte': c0, 'Krytyczny': DSTATUS.bad, 'Wysoki': '#f18a59', 'Umiarkowany': DSTATUS.warn, 'Niski': DSTATUS.ok, 'Bieżące': c0, 'Historia': DOTHER };
  const semDim = ['late', 'level'].includes(dimKey) || (dimKey === 'period' && cfg.source === 'tasks') || (dimKey === 'status' && ['meetings', 'risks'].includes(cfg.source));
  if (semDim && sem[label]) return sem[label];
  if (semDim && label === 'Zaplanowane') return '#c9bbf8';
  return dcColor(theme, dcIndex(cfg, dimKey, label, pos));
}

function dcTicks(max) {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4; const mag = 10 ** Math.floor(Math.log10(raw)); let step = mag;
  for (const s of [1, 2, 2.5, 5, 10]) { if (s * mag >= raw) { step = s * mag; break; } }
  const out = []; for (let v = 0; v <= Math.ceil(max / step) * step + 1e-9; v += step) out.push(Math.round(v * 100) / 100); return out;
}
const dcLegend = (items) => `<ul class="dc-leg">${items.map((s) => `<li><i style="background:${s.c}"></i><span>${esc(s.label)}</span></li>`).join('')}</ul>`;
const dcLock = (t = 'Dane dostępne dla Szefa') => `<div class="dc-locked">${ico('lock')}<span>${esc(t)}</span></div>`;
const dcEmpty = (t = 'Brak danych dla wybranego zakresu') => `<div class="dc-empty">${ico('chart')}<span>${esc(t)}</span></div>`;

function dcSpline(pts) {
  const n = pts.length; if (!n) return ''; if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); const dx = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = x[i + 1] - x[i]; m[i] = (y[i + 1] - y[i]) / (dx[i] || 1); }
  const t = [m[0]]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2; t[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) { if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; } else { const a = t[i] / m[i], b = t[i + 1] / m[i]; const s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } } }
  let d = `M${x[0]},${y[0]}`; for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${x[i] + h},${y[i] + t[i] * h} ${x[i + 1] - h},${y[i + 1] - t[i + 1] * h} ${x[i + 1]},${y[i + 1]}`; } return d;
}
const rrTop = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h)); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
function dcSquarify(items, x, y, w, h) {
  const total = sum(items, (i) => i.value) || 1; const sc = (w * h) / total; const nodes = items.map((i) => ({ ...i, area: i.value * sc }));
  const out = []; let rect = { x, y, w, h }; let row = [];
  const worst = (r, side) => { const s = sum(r, (q) => q.area); const mx = Math.max(...r.map((q) => q.area)), mn = Math.min(...r.map((q) => q.area)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
  const lay = (r) => {
    const s = sum(r, (q) => q.area);
    if (rect.w >= rect.h) { const cw = s / rect.h; let cy = rect.y; r.forEach((q) => { const ch = q.area / cw; out.push({ ...q, x: rect.x, y: cy, w: cw, h: ch }); cy += ch; }); rect = { x: rect.x + cw, y: rect.y, w: rect.w - cw, h: rect.h }; }
    else { const rh = s / rect.w; let cx = rect.x; r.forEach((q) => { const rw = q.area / rh; out.push({ ...q, x: cx, y: rect.y, w: rw, h: rh }); cx += rw; }); rect = { x: rect.x, y: rect.y + rh, w: rect.w, h: rect.h - rh }; }
  };
  nodes.forEach((n) => { const side = Math.min(rect.w, rect.h); if (!row.length || worst(row.concat(n), side) <= worst(row, side)) row.push(n); else { lay(row); row = [n]; } });
  if (row.length) lay(row); return out;
}

/* ---------- rodzaje widżetów ---------- */
const DTYPES = {
  kpi: { label: 'Kafelek KPI', icon: 'gauge', desc: 'Jedna liczba, trend i zmiana', needs: 'metric', size: 'S', h: 0 },
  gauge: { label: 'Miernik', icon: 'target', desc: 'Wartość wobec celu', needs: 'gauge', size: 'S', h: 190 },
  column: { label: 'Słupki w czasie', icon: 'chart', desc: 'Miesiące, także w stosie', needs: 'query', size: 'L', h: 250 },
  line: { label: 'Linia / obszar', icon: 'trend', desc: 'Trend, także narastająco', needs: 'query', size: 'L', h: 250 },
  bar: { label: 'Ranking słupkowy', icon: 'list', desc: 'Pozycje od największej', needs: 'query', size: 'M', h: 0 },
  donut: { label: 'Pierścień', icon: 'pie', desc: 'Struktura całości', needs: 'query', size: 'M', h: 230 },
  treemap: { label: 'Mapa proporcji', icon: 'layers', desc: 'Pola proporcjonalne do wartości', needs: 'query', size: 'L', h: 260 },
  heat: { label: 'Kalendarz cieplny', icon: 'calendar', desc: 'Intensywność dzień po dniu', needs: 'heat', size: 'F', h: 0 },
  radar: { label: 'Radar zespołu', icon: 'users', desc: 'Profil obciążenia osób', needs: 'team', size: 'M', h: 300 },
  people: { label: 'Obciążenie osób', icon: 'user', desc: 'Zrobione, otwarte, po terminie', needs: 'team', size: 'M', h: 0 },
  matrix: { label: 'Macierz ryzyk', icon: 'shield', desc: 'Prawdopodobieństwo × wpływ', needs: 'risks', size: 'M', h: 300 },
  progress: { label: 'Postęp zleceń', icon: 'check', desc: 'Lista klientów z postępem', needs: 'clients', size: 'L', h: 0 },
};
const DSIZES = { S: 'Mały', M: 'Średni', L: 'Duży', F: 'Pełna szerokość' };

/* ---- kafelek KPI ---- */
function dcSpark(spark, labels, w, h, color, fillId, hero) {
  const n = spark.length; if (n < 2) return '';
  const mn = Math.min(...spark), mx = Math.max(...spark); const pad = 5; const rng = mx - mn || 1;
  const pts = spark.map((v, i) => [pad + (i / (n - 1)) * (w - 2 * pad - 4), h - pad - ((v - mn) / rng) * (h - 2 * pad)]);
  const d = dcSpline(pts); const last = pts[n - 1]; const ink = hero ? '#ffffff' : color;
  const hits = pts.map((p, i) => `<rect x="${p[0] - (w / n) / 2}" y="0" width="${w / n}" height="${h}" fill="transparent" ${dcTip(labels ? labels[i] : `Punkt ${i + 1}`, [[color, 'Wartość', fmtNum(spark[i])]])}/>`).join('');
  return dcSvg(w, h, `<defs><linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ink}" stop-opacity="${hero ? 0.28 : 0.16}"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${last[0]},${h}L${pts[0][0]},${h}Z" fill="url(#${fillId})"/><path class="dc-draw" pathLength="1" d="${d}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="${ink}" stroke="${hero ? '#c2308e' : 'var(--surface)'}" stroke-width="2"/>${hits}`, 'Trend');
}
const dcKvalSize = (txt, hero) => { const n = String(txt).length; const base = hero ? 54 : 42; return n <= 5 ? base : Math.max(26, Math.round(base * Math.min(1, 6.2 / n))); };
function dcKpi(cfg, c) {
  const m = dashMetric(cfg.metric); if (m.locked) return dcLock();
  const hero = !!(cfg.opts && cfg.opts.hero); const col = dcCols(c.theme)[0];
  const val = m.money ? money(m.value) : `${fmtNum(m.value)}${m.unit || ''}`;
  const delta = m.delta !== null && m.delta !== undefined && m.delta !== 0 ? (() => { const up = m.delta > 0; const good = (m.deltaGood === 'down') ? !up : up; return `<span class="dc-delta ${good ? 'good' : 'bad'}">${ico(up ? 'trendup' : 'trenddown')}${up ? '+' : '−'}${fmtNum(Math.abs(m.delta))}<small>vs poprz. miesiąc</small></span>`; })() : '';
  const status = m.status ? `<span class="dc-state ${m.status}">${ico(m.status === 'ok' ? 'check' : m.status === 'warn' ? 'info' : 'warn')}${m.status === 'ok' ? 'W normie' : m.status === 'warn' ? 'Uwaga' : 'Poza celem'}</span>` : '';
  const meter = !(m.spark && m.spark.length > 1) && m.meter ? `<div class="dc-kmeter ${m.meter.bad ? 'bad' : ''}"><i style="width:${clamp(m.meter.pct, 0, 100)}%"></i></div><small class="dc-kml">${esc(m.meter.label)}</small>` : '';
  const spark = m.spark && m.spark.length > 1 ? `<div class="dc-kspark">${dcSpark(m.spark, m.sparkLabels, Math.max(120, c.w - 4), 52, col, 'sg' + c.uid, hero)}</div>` : '';
  return `<div class="dc-kpi"><div class="dc-kval" style="font-size:${dcKvalSize(val, hero)}px" data-count="${m.value}" data-money="${m.money ? 1 : 0}" data-unit="${esc(m.unit || '')}">${esc(val)}</div><div class="dc-ksub">${esc(m.sub || '')}</div><div class="dc-krow">${delta}${status}</div>${spark}${meter}</div>`;
}

/* ---- miernik ---- */
function dcGauge(cfg, c) {
  const m = dashMetric(cfg.metric); if (m.locked) return dcLock(); if (!m.gauge) return dcEmpty('Ta metryka nie ma celu do pokazania na mierniku');
  const g = m.gauge; const w = c.w; const R = Math.max(40, Math.min(w / 2 - 16, c.h - 56)); const cx = w / 2, cy = R + 16; const sw = 14;
  const frac = clamp(m.value / (g.max || 1), 0, 1); const a = (f) => Math.PI * (1 - f); const pt = (f, r) => [cx + r * Math.cos(a(f)), cy - r * Math.sin(a(f))];
  const arc = (f0, f1, r) => { const [x0, y0] = pt(f0, r), [x1, y1] = pt(f1, r); return `M${x0},${y0}A${r},${r} 0 ${f1 - f0 > 0.5 ? 1 : 0} 1 ${x1},${y1}`; };
  const ok = g.mode === 'atmost' ? m.value <= g.target : m.value >= g.target; const near = g.mode === 'atmost' ? m.value <= g.target * 1.25 : m.value >= (g.warn !== undefined ? g.warn : g.target * 0.8);
  const st = m.status || (ok ? 'ok' : near ? 'warn' : 'bad'); const col = st === 'ok' ? dcCols(c.theme)[0] : DSTATUS[st];
  const tf = clamp(g.target / (g.max || 1), 0, 1); const [tx0, ty0] = pt(tf, R - sw / 2 - 4), [tx1, ty1] = pt(tf, R + sw / 2 + 4);
  const val = `${m.money ? money(m.value) : fmtNum(m.value)}${m.unit || ''}`;
  const lbl = { ok: ['check', 'W normie'], warn: ['info', 'Uwaga'], bad: ['warn', 'Poniżej celu'] }[st]; if (g.mode === 'atmost' && st === 'bad') lbl[1] = 'Powyżej celu';
  return `<div class="dc-gauge">${dcSvg(w, cy + 6, `<path d="${arc(0, 1, R)}" fill="none" stroke="var(--meter-bg)" stroke-width="${sw}" stroke-linecap="round"/>
    ${frac > 0 ? `<path class="dc-draw" pathLength="1" d="${arc(0, Math.max(frac, 0.004), R)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" ${dcTip(m.label, [[col, 'Wartość', val], ['#9a8fb8', 'Cel', `${fmtNum(g.target)}${m.unit || ''}`]])}/>` : ''}
    <line x1="${tx0}" y1="${ty0}" x2="${tx1}" y2="${ty1}" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>`, m.label)}
    <div class="dc-gcenter" style="top:${cy - R * 0.62}px"><b data-count="${m.value}" data-money="${m.money ? 1 : 0}" data-unit="${esc(m.unit || '')}">${esc(val)}</b><span>${esc(m.sub || '')}</span></div>
    <div class="dc-gfoot"><span class="dc-state ${st}">${ico(lbl[0])}${lbl[1]}</span><small>${esc(g.targetLabel || `cel ${g.mode === 'atmost' ? '≤' : '≥'} ${fmtNum(g.target)}${m.unit || ''}`)}</small></div></div>`;
}

/* ---- słupki w czasie / stos ---- */
function dcColumn(cfg, c) {
  const q = c.q; if (q.locked) return dcLock(); if (!q.cats.length) return dcEmpty();
  const w = c.w, h = c.h; const R = 8, T = 14, B = 26; const n = q.cats.length;
  const stack = q.series.length > 1; const totals = q.cats.map((_, i) => sum(q.series, (s) => s.values[i])); const ticks = dcTicks(Math.max(...totals, 1)); const top = ticks[ticks.length - 1];
  const L = 16 + Math.max(...ticks.map((t) => fmtCompact(t).length)) * 6.2; const pw = w - L - R, ph = h - T - B;
  const band = pw / n; const bw = Math.min(24, Math.max(4, band * 0.62)); const y = (v) => T + ph - (v / top) * ph;
  const cols = q.series.map((s, i) => dcCol(cfg, cfg.split, s.label, i, c.theme));
  const nowKey = todayStr().slice(0, 7); const every = band >= 34 ? 1 : band >= 20 ? 2 : Math.ceil(36 / band);
  const maxI = totals.indexOf(Math.max(...totals));
  let g = ticks.map((t) => `<line x1="${L}" x2="${w - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)" stroke-width="1"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" class="dc-ax">${esc(fmtCompact(t))}</text>`).join('');
  q.cats.forEach((cat, i) => {
    const cx = L + band * i + band / 2; const x0 = cx - bw / 2; let acc = 0;
    if (q.dim.kind === 'time' && cat.key === nowKey) g += `<rect x="${L + band * i}" y="${T}" width="${band}" height="${ph}" fill="var(--accent-soft)" rx="6"/>`;
    const tipRows = q.series.map((s, k) => [cols[k], stack ? s.label : q.ms.label, q.ms.fmt(s.values[i])]); if (stack) tipRows.push(['#9a8fb8', 'Razem', q.ms.fmt(totals[i])]);
    let segs = ''; const lastNonZero = (() => { for (let k = q.series.length - 1; k >= 0; k--) if (q.series[k].values[i] > 0) return k; return -1; })();
    q.series.forEach((s, k) => {
      const v = s.values[i]; if (!(v > 0)) return; const y1 = y(acc + v), y0 = y(acc); const gap = k < lastNonZero ? 2 : 0; const hh = Math.max(1, y0 - y1 - gap); const yt = y1 + gap;
      segs += `<path class="dc-grow" style="--i:${i}" d="${k === lastNonZero ? rrTop(x0, yt, bw, hh, 4) : `M${x0},${yt}h${bw}v${hh}h-${bw}Z`}" fill="${cols[k]}"/>`; acc += v;
    });
    g += `<g class="dc-hit">${segs}<rect x="${L + band * i}" y="${T}" width="${band}" height="${ph}" fill="transparent" ${dcTip(cat.label, tipRows)}/></g>`;
    if ((i === maxI || i === n - 1) && totals[i] > 0) g += `<text x="${cx}" y="${y(totals[i]) - 6}" text-anchor="middle" class="dc-val">${esc(fmtCompact(totals[i]))}</text>`;
    if (i % every === 0) g += `<text x="${cx}" y="${h - 8}" text-anchor="middle" class="dc-ax ${cat.key === nowKey ? 'now' : ''}">${esc(cat.label)}</text>`;
  });
  g += `<line x1="${L}" x2="${w - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--axis)" stroke-width="1"/>`;
  return `<div class="dc-chart">${dcSvg(w, h, g, cfg.title)}${stack ? dcLegend(q.series.map((s, k) => ({ c: cols[k], label: s.label }))) : ''}</div>`;
}

/* ---- linia / obszar ---- */
function dcLine(cfg, c) {
  const q = c.q; if (q.locked) return dcLock(); if (q.cats.length < 2) return dcEmpty('Do wykresu liniowego potrzeba co najmniej dwóch punktów w czasie');
  const w = c.w, h = c.h; const R = 56, T = 14, B = 26; const n = q.cats.length;
  const maxV = Math.max(...q.series.map((s) => Math.max(...s.values)), 1); const ticks = dcTicks(maxV); const top = ticks[ticks.length - 1];
  const L = 16 + Math.max(...ticks.map((t) => fmtCompact(t).length)) * 6.2; const pw = w - L - R, ph = h - T - B;
  const x = (i) => L + (i / (n - 1)) * pw; const y = (v) => T + ph - (v / top) * ph; const multi = q.series.length > 1;
  const cols = q.series.map((s, i) => dcCol(cfg, cfg.split, s.label, i, c.theme)); const every = Math.ceil(46 / (pw / (n - 1)));
  let g = `<defs>${q.series.map((s, k) => `<linearGradient id="la${c.uid}${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cols[k]}" stop-opacity="0.2"/><stop offset="1" stop-color="${cols[k]}" stop-opacity="0"/></linearGradient>`).join('')}</defs>`;
  g += ticks.map((t) => `<line x1="${L}" x2="${w - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" class="dc-ax">${esc(fmtCompact(t))}</text>`).join('');
  g += q.cats.map((cat, i) => (i % every === 0 ? `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="dc-ax">${esc(cat.label)}</text>` : '')).join('');
  q.series.forEach((s, k) => {
    const pts = s.values.map((v, i) => [x(i), y(v)]); const d = dcSpline(pts);
    if (!multi) g += `<path d="${d}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#la${c.uid}${k})"/>`;
    g += `<path class="dc-draw" pathLength="1" d="${d}" fill="none" stroke="${cols[k]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    const [lx, ly] = pts[n - 1]; g += `<circle cx="${lx}" cy="${ly}" r="4" fill="${cols[k]}" stroke="var(--surface)" stroke-width="2"/>`;
    if (q.series.length <= 3) g += `<text x="${lx + 9}" y="${ly + 4}" class="dc-val">${esc(fmtCompact(s.values[n - 1]))}</text>`;
  });
  q.cats.forEach((cat, i) => {
    const bw = pw / (n - 1); const x0 = clamp(x(i) - bw / 2, L, w - R); const x1 = clamp(x(i) + bw / 2, L, w - R);
    const rows = q.series.map((s, k) => [cols[k], multi ? s.label : q.ms.label, q.ms.fmt(s.values[i])]);
    g += `<g class="dc-hit"><line class="dc-cross" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${T + ph}"/>${q.series.map((s, k) => `<circle class="dc-hdot" cx="${x(i)}" cy="${y(s.values[i])}" r="4" fill="${cols[k]}" stroke="var(--surface)" stroke-width="2"/>`).join('')}<rect x="${x0}" y="${T}" width="${Math.max(2, x1 - x0)}" height="${ph}" fill="transparent" ${dcTip(cat.label, rows)}/></g>`;
  });
  return `<div class="dc-chart">${dcSvg(w, h, g, cfg.title)}${multi ? dcLegend(q.series.map((s, k) => ({ c: cols[k], label: s.label }))) : ''}</div>`;
}

/* ---- ranking słupkowy (HTML) ---- */
function dcBar(cfg, c) {
  const q = c.q; if (q.locked) return dcLock(); if (!q.cats.length) return dcEmpty();
  const lim = Number(cfg.limit) || 8; const idx = q.cats.map((_, i) => i); const totals = q.cats.map((_, i) => sum(q.series, (s) => s.values[i]));
  const order = q.dim.kind === 'time' ? idx : idx.slice().sort((a, b) => totals[b] - totals[a]); const shown = order.slice(0, lim); const max = Math.max(...shown.map((i) => totals[i]), 1);
  const stack = q.series.length > 1; const cols = q.series.map((s, i) => dcCol(cfg, cfg.split, s.label, i, c.theme));
  const rows = shown.map((i, r) => {
    const cat = q.cats[i]; const tipRows = q.series.map((s, k) => [cols[k], stack ? s.label : q.ms.label, q.ms.fmt(s.values[i])]); if (stack) tipRows.push(['#9a8fb8', 'Razem', q.ms.fmt(totals[i])]);
    const col = stack ? null : dcCol(cfg, cfg.groupBy, cat.label, i, c.theme); const bar = q.series.map((s, k) => (s.values[i] > 0 ? `<i class="dc-seg" style="width:calc((100% - 56px) * ${(s.values[i] / max).toFixed(4)});background:${stack ? cols[k] : col};--i:${r}"></i>` : '')).join('');
    return `<li ${dcTip(cat.label, tipRows)}><span class="dc-bl" title="${esc(cat.label)}">${esc(cat.label)}</span><span class="dc-bt">${bar}<b>${esc(q.ms.fmt(totals[i]))}</b></span></li>`;
  }).join('');
  return `<div class="dc-bars"><ul class="dc-rows">${rows}</ul>${stack ? dcLegend(q.series.map((s, k) => ({ c: cols[k], label: s.label }))) : ''}${order.length > lim ? `<small class="dc-more">+ ${order.length - lim} kolejnych pozycji w tabeli</small>` : ''}</div>`;
}

/* ---- pierścień ---- */
const dcRingFont = (txt, inner) => Math.max(14, Math.min(28, Math.floor(inner / (String(txt).length * 0.6))));
function dcDonut(cfg, c) {
  const q = c.q; if (q.locked) return dcLock(); const vals = q.cats.map((cat, i) => ({ label: cat.label, key: cat.key, v: q.series.reduce((a, s) => a + s.values[i], 0), i })).filter((x) => x.v > 0);
  if (!vals.length) return dcEmpty();
  const total = sum(vals, (x) => x.v); const side = c.w >= 440; const size = Math.max(150, Math.min(c.h - 8, side ? c.w * 0.46 : Math.min(c.w - 20, 196), 230)); const R = size / 2 - 12, sw = Math.max(14, Math.min(22, R * 0.28)); const cx = size / 2, cy = size / 2;
  const cols = vals.map((x, k) => dcCol(cfg, cfg.groupBy, x.label, k, c.theme)); const gap = vals.length > 1 ? 2.5 / R : 0;
  let a0 = -Math.PI / 2; let arcs = '';
  vals.forEach((x, k) => {
    const span = (x.v / total) * Math.PI * 2; const s = a0 + gap / 2, e = a0 + span - gap / 2; a0 += span; if (e <= s) return;
    const p = (a) => [cx + R * Math.cos(a), cy + R * Math.sin(a)]; const [x0, y0] = p(s), [x1, y1] = vals.length === 1 ? p(s + 6.2831) : p(e);
    arcs += `<path class="dc-slice" d="M${x0},${y0}A${R},${R} 0 ${e - s > Math.PI ? 1 : 0} 1 ${x1},${y1}" fill="none" stroke="${cols[k]}" stroke-width="${sw}" stroke-linecap="butt" ${dcTip(x.label, [[cols[k], q.ms.label, q.ms.fmt(x.v)], ['#9a8fb8', 'Udział', `${Math.round((x.v / total) * 100)}%`]])}/>`;
  });
  const leg = `<ul class="dc-dleg">${vals.map((x, k) => `<li ${dcTip(x.label, [[cols[k], q.ms.label, q.ms.fmt(x.v)]])}><i style="background:${cols[k]}"></i><span>${esc(x.label)}</span><b>${esc(q.ms.fmt(x.v))}</b><small>${Math.round((x.v / total) * 100)}%</small></li>`).join('')}</ul>`;
  return `<div class="dc-donut ${side ? 'side' : ''}"><div class="dc-ring" style="width:${size}px;height:${size}px">${dcSvg(size, size, arcs, cfg.title)}<div class="dc-rc"><b style="font-size:${dcRingFont(q.ms.agg === 'avg' ? q.ms.fmt(q.total) : q.ms.fmt(total), size - 2 * sw - 14)}px">${esc(q.ms.agg === 'avg' ? q.ms.fmt(q.total) : q.ms.fmt(total))}</b><span>${esc(q.ms.agg === 'count' ? 'razem' : q.ms.agg === 'avg' ? 'średnio' : 'suma')}</span></div></div>${leg}</div>`;
}

/* ---- mapa proporcji ---- */
function dcTreemap(cfg, c) {
  const q = c.q; if (q.locked) return dcLock(); const items = q.cats.map((cat, i) => ({ label: cat.label, value: sum(q.series, (s) => s.values[i]), i })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  if (!items.length) return dcEmpty();
  const w = c.w, h = c.h; const tot = sum(items, (x) => x.value); const rects = dcSquarify(items, 0, 0, w, h); let g = '';
  rects.forEach((r, k) => {
    const col = dcCol(cfg, cfg.groupBy, r.label, r.i, c.theme); const gx = r.x + 1, gy = r.y + 1, gw = Math.max(1, r.w - 2), gh = Math.max(1, r.h - 2);
    const fits = gw > 58 && gh > 34; const dark = ['#f2a600', '#00b894', '#ee7fac'].includes(col); const ink = dark ? '#1a1030' : '#ffffff'; const nm = r.label.length * 6.4 > gw - 16 ? r.label.slice(0, Math.max(3, Math.floor((gw - 16) / 6.4) - 1)) + '…' : r.label;
    g += `<g class="dc-hit"><rect class="dc-tile" style="--i:${k}" x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="4" fill="${col}" ${dcTip(r.label, [[col, q.ms.label, q.ms.fmt(r.value)], ['#9a8fb8', 'Udział', `${Math.round((r.value / tot) * 100)}%`]])}/>${fits ? `<text x="${gx + 8}" y="${gy + 18}" class="dc-tl" fill="${ink}">${esc(nm)}</text>${gh > 52 ? `<text x="${gx + 8}" y="${gy + 34}" class="dc-tv" fill="${ink}">${esc(q.ms.fmt(r.value))}</text>` : ''}` : ''}</g>`;
  });
  return `<div class="dc-chart">${dcSvg(w, h, g, cfg.title)}</div>`;
}

/* ---- kalendarz cieplny ---- */
function dcHeat(cfg, c) {
  const src = DSRC[cfg.source]; if (!src || (src.boss && !isBoss())) return dcLock();
  const rows = src.rows(rangeBounds(ui.dashRange || 'all')).filter((r) => r.day); if (!rows.length) return dcEmpty();
  const field = (src.measures[cfg.measure] || {}).field; const byDay = new Map(); rows.forEach((r) => byDay.set(r.day, (byDay.get(r.day) || 0) + (field ? Number(r[field]) || 0 : 1)));
  const days = [...byDay.keys()].sort(); let first = days[0], last = days[days.length - 1];
  const maxWeeks = Math.max(8, Math.floor((c.w - 40) / 9)); first = addDays(first, -dowIdx(first)); if (diffDays(last, first) / 7 > maxWeeks) first = addDays(addDays(last, -dowIdx(last)), -(maxWeeks - 1) * 7);
  const weeks = Math.floor(diffDays(last, first) / 7) + 1; const cell = clamp(Math.floor((c.w - 44) / weeks) - 2, 7, 18); const step = cell + 2; const mx = Math.max(...byDay.values(), 1);
  const col = (v) => (v <= 0 ? '#f3effb' : DRAMP[1 + Math.min(6, Math.floor((v / mx) * 6.999))]); const today = todayStr(); const L = 30, T = 18;
  let g = ['pn', 'śr', 'pt'].map((d, i) => `<text x="${L - 8}" y="${T + i * 2 * step + cell - 1}" text-anchor="end" class="dc-ax">${d}</text>`).join(''); let lastM = '';
  for (let wk = 0; wk < weeks; wk++) {
    const mon = addDays(first, wk * 7); const ym = mon.slice(0, 7); if (ym !== lastM && mon.slice(8) <= '07' || (wk === 0 && ym !== lastM)) { g += `<text x="${L + wk * step}" y="12" class="dc-ax">${esc(monthLbl(ym))}</text>`; lastM = ym; }
    for (let d = 0; d < 7; d++) { const day = addDays(mon, d); if (day > last || day < first) continue; const v = byDay.get(day) || 0; const label = `${DOW_LONG[d]}, ${fmtLong(day)}`;
      g += `<rect class="dc-cell ${day === today ? 'today' : ''}" x="${L + wk * step}" y="${T + d * step}" width="${cell}" height="${cell}" rx="${cell > 10 ? 3 : 2}" fill="${col(v)}" ${dcTip(label, [[v > 0 ? DRAMP[5] : '#d9d1ee', (src.measures[cfg.measure] || {}).label || 'Liczba', fmtNum(v)]])}/>`; }
  }
  const h = T + 7 * step + 4; const leg = `<div class="dc-hleg"><span>mniej</span>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<i style="background:${k === 0 ? '#f3effb' : DRAMP[k + 1 > 7 ? 7 : k + 1]}"></i>`).join('')}<span>więcej</span></div>`;
  return `<div class="dc-chart">${dcSvg(L + weeks * step + 6, h, g, cfg.title)}${leg}</div>`;
}

/* ---- radar zespołu ---- */
const DRADAR = [['open', 'Otwarte'], ['overdue', 'Po terminie'], ['done', 'Zakończone'], ['meetings', 'Spotkania'], ['risks', 'Ryzyka'], ['decisions', 'Prośby']];
function dcRadar(cfg, c) {
  if (!isBoss()) return dcLock(); const team = teamRows(); if (!team.length) return dcEmpty();
  const R = Math.max(40, Math.min(c.w / 2 - 74, c.h / 2 - 34)); const cx = c.w / 2, cy = c.h / 2 - 6; const n = DRADAR.length; const mx = DRADAR.map(([k]) => Math.max(...team.map((t) => t[k]), 1));
  const ang = (i) => -Math.PI / 2 + (i / n) * Math.PI * 2; const P = (i, f) => [cx + R * f * Math.cos(ang(i)), cy + R * f * Math.sin(ang(i))];
  let g = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${DRADAR.map((_, i) => P(i, f).join(',')).join(' ')}" fill="none" stroke="var(--grid)"/>`).join('');
  g += DRADAR.map(([k, lab], i) => { const [x, y] = P(i, 1.0); const [lx, ly] = P(i, 1.18); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--grid)"/><text x="${lx}" y="${ly + 4}" text-anchor="${Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end'}" class="dc-ax">${esc(lab)}</text>`; }).join('');
  const cols = team.map((t, i) => dcColor(c.theme, i));
  team.forEach((t, k) => {
    const pts = DRADAR.map(([key], i) => P(i, t[key] / mx[i])); g += `<polygon class="dc-poly" points="${pts.map((p) => p.join(',')).join(' ')}" fill="${cols[k]}" fill-opacity="0.1" stroke="${cols[k]}" stroke-width="2" stroke-linejoin="round"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${cols[k]}" stroke="var(--surface)" stroke-width="2"/><circle cx="${p[0]}" cy="${p[1]}" r="12" fill="transparent" ${dcTip(t.name, [[cols[k], DRADAR[i][1], String(t[DRADAR[i][0]])]])}/>`; });
  });
  return `<div class="dc-chart">${dcSvg(c.w, c.h, g, cfg.title)}${dcLegend(team.map((t, k) => ({ c: cols[k], label: t.first })))}</div>`;
}

/* ---- obciążenie osób ---- */
function dcPeople(cfg, c) {
  if (!isBoss()) return dcLock(); const team = teamRows().sort((a, b) => b.open - a.open); if (!team.length) return dcEmpty();
  const max = Math.max(...team.map((t) => t.open + t.done), 1); const cols = dcCols(c.theme);
  return `<div class="dc-people"><ul class="dc-prow">${team.map((t) => `<li><span class="dc-pav">${avatar(t.id, 'sm')}</span><div class="dc-pmid"><div class="dc-ptop"><b>${esc(t.first)}</b><small>${esc(t.role)}</small>${t.overdue ? `<span class="dc-state bad">${ico('warn')}${t.overdue}</span>` : ''}</div>
    <span class="dc-pb" ${dcTip(t.name, [[cols[0], 'Zakończone', String(t.done)], [cols[1], 'Otwarte w terminie', String(t.open - t.overdue)], [DSTATUS.bad, 'Po terminie', String(t.overdue)]])}>${[[t.done, cols[0]], [t.open - t.overdue, cols[1]], [t.overdue, DSTATUS.bad]].map(([v, cl], k) => (v > 0 ? `<i class="dc-seg" style="width:calc(100% * ${(v / max).toFixed(4)});background:${cl};--i:${k}"></i>` : '')).join('')}</span></div>
    <span class="dc-pv"><b>${t.open}</b><small>otwarte</small></span></li>`).join('')}</ul>${dcLegend([{ c: cols[0], label: 'Zakończone' }, { c: cols[1], label: 'Otwarte w terminie' }, { c: DSTATUS.bad, label: 'Po terminie' }])}</div>`;
}

/* ---- macierz ryzyk ---- */
function dcMatrix(cfg, c) {
  const risks = risksSorted().filter((r) => r.status !== 'closed' && (isBoss() ? dHasPerson(r.owners) : (r.owners || []).includes(ui.me))); if (!risks.length) return dcEmpty('Brak otwartych ryzyk');
  const w = c.w, h = c.h; const L = 34, B = 30, T = 6, R = 6; const cw = (w - L - R) / 5, ch = (h - T - B) / 5; const lv = { crit: DSTATUS.bad, high: '#f18a59', mod: DSTATUS.warn, low: DSTATUS.ok };
  let g = ''; for (let p = 1; p <= 5; p++) for (let wv = 1; wv <= 5; wv++) { const s = p * wv; const tint = s >= 15 ? 0.2 : s >= 10 ? 0.14 : s >= 5 ? 0.09 : 0.05; g += `<rect x="${L + (wv - 1) * cw + 1}" y="${T + (5 - p) * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="6" fill="${lv[riskLevel(s)]}" fill-opacity="${tint}"/>`; }
  for (let i = 1; i <= 5; i++) g += `<text x="${L + (i - 0.5) * cw}" y="${h - 12}" text-anchor="middle" class="dc-ax">${i}</text><text x="${L - 10}" y="${T + (5 - i + 0.5) * ch + 4}" text-anchor="end" class="dc-ax">${i}</text>`;
  g += `<text x="${L + (w - L - R) / 2}" y="${h - 0}" text-anchor="middle" class="dc-ax cap">wpływ →</text><text transform="translate(8 ${T + (5 * ch) / 2}) rotate(-90)" text-anchor="middle" class="dc-ax cap">prawdopodobieństwo →</text>`;
  const cellMap = {}; risks.forEach((r) => { const k = r.p + '-' + r.w; (cellMap[k] = cellMap[k] || []).push(r); });
  Object.values(cellMap).forEach((arr) => arr.forEach((r, i) => {
    const per = Math.min(arr.length, 2); const col = i % 2, row = Math.floor(i / 2); const rad = Math.min(cw, ch) / 2 - 7 > 15 ? 15 : Math.max(9, Math.min(cw, ch) / 2 - 7);
    const x = L + (r.w - 1) * cw + cw / 2 + (arr.length > 1 ? (col - (per - 1) / 2) * (rad * 2 + 2) : 0); const y = T + (5 - r.p) * ch + ch / 2 + (arr.length > 2 ? (row - 0.5) * (rad * 2 + 2) : 0); const s = r.p * r.w; const colr = lv[riskLevel(s)]; const dark = riskLevel(s) === 'mod';
    g += `<g class="dc-hit"><circle class="dc-bub" cx="${x}" cy="${y}" r="${rad}" fill="${colr}" stroke="var(--surface)" stroke-width="2" ${dcTip(`${r.code} ${r.title}`, [[colr, 'Ocena', `${s} (${RISK_LABEL[riskLevel(s)]})`], ['#9a8fb8', 'Właściciel', (r.owners || []).map(firstName).join(', ') || '—']])}/><text x="${x}" y="${y + 4}" text-anchor="middle" class="dc-mt" fill="${dark ? '#1a1030' : '#fff'}">${esc(r.code)}</text></g>`;
  }));
  const leg = `<ul class="dc-leg">${[['crit', 'warn'], ['high', 'warn'], ['mod', 'info'], ['low', 'check']].map(([k, ic]) => `<li><i style="background:${lv[k]}"></i><span>${RISK_LABEL[k]}</span></li>`).join('')}</ul>`;
  return `<div class="dc-chart">${dcSvg(w, h, g, cfg.title)}${leg}</div>`;
}

/* ---- postęp zleceń klientów ---- */
function dcProgress(cfg, c) {
  const rows = clientsRows(rangeBounds(ui.dashRange || 'all')).sort((a, b) => (a.due || '').localeCompare(b.due || '') || a.title.localeCompare(b.title, 'pl')); if (!rows.length) return dcEmpty();
  const cols = dcCols(c.theme); const two = c.w > 760;
  return `<div class="dc-prog ${two ? 'two' : ''}"><ul class="dc-crow">${rows.map((r, i) => { const stc = r.late === 'Po terminie' ? ['bad', 'warn', 'Po terminie'] : r.late === 'Zamknięte' ? ['ok', 'check', 'Zrobione'] : ['', 'clock', fmtShort(r.due)];
    return `<li ${dcTip(r.title, [[cols[0], 'Postęp', `${r.progress}%`], [cols[1], 'Wizyty', `${r.visitsDone}/${r.visitsTotal}`], ['#9a8fb8', 'Termin', r.due ? fmtLong(r.due) : '—']])}><span class="dc-cn">${esc(r.title)}</span><span class="dc-cbar"><i class="dc-seg" style="width:${r.progress}%;background:${r.late === 'Po terminie' ? DSTATUS.bad : cols[0]};--i:${i % 12}"></i></span><span class="dc-cp">${r.progress}%</span><span class="dc-state ${stc[0]}">${ico(stc[1])}${esc(stc[2])}</span></li>`; }).join('')}</ul></div>`;
}

const DRENDER = { kpi: dcKpi, gauge: dcGauge, column: dcColumn, line: dcLine, bar: dcBar, donut: dcDonut, treemap: dcTreemap, heat: dcHeat, radar: dcRadar, people: dcPeople, matrix: dcMatrix, progress: dcProgress };

/* ---------- widok tabelaryczny (zawsze dostępny) ---------- */
function dcTable(cfg) {
  const t = DTYPES[cfg.type]; const th = (a) => `<tr>${a.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>`; const td = (a) => `<tr>${a.map((x, i) => `<td${i ? ' class="num"' : ''}>${esc(x)}</td>`).join('')}</tr>`;
  let head = [], body = [];
  if (t.needs === 'query') {
    const q = dashQuery(cfg); if (q.locked) return dcLock(); head = [(q.dim || {}).label || 'Kategoria', ...q.series.map((s) => (q.series.length > 1 ? s.label : q.ms.label))];
    body = q.cats.map((c, i) => [c.label, ...q.series.map((s) => q.ms.fmt(s.values[i]))]);
  } else if (t.needs === 'metric' || t.needs === 'gauge') { const m = dashMetric(cfg.metric); if (m.locked) return dcLock(); head = ['Metryka', 'Wartość', 'Opis']; body = [[m.label, `${m.money ? money(m.value) : fmtNum(m.value)}${m.unit || ''}`, m.sub || '']]; }
  else if (t.needs === 'team') { if (!isBoss()) return dcLock(); head = ['Osoba', ...DRADAR.map((d) => d[1])]; body = teamRows().map((r) => [r.name, ...DRADAR.map(([k]) => String(r[k]))]); }
  else if (t.needs === 'risks') { head = ['Ryzyko', 'Ocena', 'Poziom', 'Właściciel']; body = risksRows().filter((r) => r.status === 'Otwarte').map((r) => [r.title, String(r.score), r.level, r.owner.join(', ')]); }
  else if (t.needs === 'clients') { head = ['Klient', 'Termin', 'Postęp', 'Wizyty', 'Stan']; body = clientsRows(rangeBounds(ui.dashRange || 'all')).map((r) => [r.title, r.due || '—', `${r.progress}%`, `${r.visitsDone}/${r.visitsTotal}`, r.late]); }
  else if (t.needs === 'heat') { const src = DSRC[cfg.source]; const by = new Map(); (src ? src.rows(rangeBounds(ui.dashRange || 'all')) : []).forEach((r) => { if (r.day) by.set(r.day, (by.get(r.day) || 0) + 1); }); head = ['Dzień', 'Liczba']; body = [...by.entries()].sort().map(([d, v]) => [fmtLong(d), String(v)]); }
  if (!body.length) return dcEmpty();
  return `<div class="dc-tablewrap"><table class="dc-table"><thead>${th(head)}</thead><tbody>${body.map(td).join('')}</tbody></table></div>`;
}
