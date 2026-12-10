'use strict';
/* Menedżerski Panel Zarządzania — kod QR (generator bez zależności, tryb bajtowy, korekcja błędów M, wersje 1–15) i karta „Otwórz na telefonie” w menu bocznym */

const QR_ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24]; // poziom M, wersje 1..15
const QR_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];
const QR_PAGES_URL = 'https://anowicki0205-coder.github.io/menedzerski-panel-zarzadzania/';
const MPZ_ARTIFACT_URL = ''; // wstawiany przy publikacji artefaktu (adres, pod którym panel otwiera się w Claude)

function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const rawModules = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = (v) => Math.floor(rawModules(v) / 8) - QR_ECC_PER_BLOCK[v] * QR_BLOCKS[v];
  let ver = 1; for (; ver <= 15; ver++) { const ccBits = ver <= 9 ? 8 : 16; if (4 + ccBits + bytes.length * 8 <= dataCw(ver) * 8) break; }
  if (ver > 15) throw new Error('Za długi adres do kodu QR');
  const size = ver * 4 + 17;

  /* dane: tryb bajtowy, terminator, dopełnienie */
  const bits = []; const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  const cap = dataCw(ver) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  /* Reed–Solomon w GF(256) */
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const divisor = (d) => { const r = new Array(d).fill(0); r[d - 1] = 1; let root = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = mul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  const remainder = (dat, div) => { const r = new Array(div.length).fill(0); dat.forEach((b) => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; };
  const nb = QR_BLOCKS[ver], ecc = QR_ECC_PER_BLOCK[ver], raw = Math.floor(rawModules(ver) / 8), shortN = nb - (raw % nb), shortLen = Math.floor(raw / nb);
  const div = divisor(ecc); const blocks = []; for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + shortLen - ecc + (i < shortN ? 0 : 1)); k += dat.length; const e = remainder(dat, div); if (i < shortN) dat.push(0); blocks.push(dat.concat(e)); }
  const all = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecc || j >= shortN) all.push(b[i]); });

  /* macierz modułów i obszary funkcyjne */
  const mod = Array.from({ length: size }, () => new Array(size).fill(false)); const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const setF = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const na = ver === 1 ? 0 : Math.floor(ver / 7) + 2; const pos = []; if (na) { const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2; pos.push(6); for (let p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p); }
  for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
  const putFormat = (t, mask, mark) => {
    const set = (x, y, d) => { t[y][x] = d; if (mark) fn[y][x] = true; }; const d0 = (0 << 3) | mask; let r = d0; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const bts = ((d0 << 10) | r) ^ 0x5412; const g = (i) => ((bts >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true);
  };
  putFormat(mod, 0, true);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (ver << 12) | r; for (let i = 0; i < 18; i++) { const c = ((b >>> i) & 1) !== 0; const a = size - 11 + (i % 3), q = Math.floor(i / 3); setF(a, q, c); setF(q, a, c); } }

  /* dane w układzie zygzakowatym */
  let bi = 0; for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j; const up = ((right + 1) & 2) === 0; const y = up ? size - 1 - vert : vert; if (!fn[y][x] && bi < all.length * 8) { mod[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; } } }

  /* maska o najmniejszej karze */
  const masks = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const penalty = (m) => {
    let p = 0; const run = (get) => { for (let a = 0; a < size; a++) { let n = 1; for (let b = 1; b < size; b++) { if (get(a, b) === get(a, b - 1)) { n++; if (n === 5) p += 3; else if (n > 5) p++; } else n = 1; } } };
    run((a, b) => m[a][b]); run((a, b) => m[b][a]);
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]; const rpat = pat.slice().reverse();
    const has = (get, a, b, pt) => pt.every((v, k) => (get(a, b + k) ? 1 : 0) === v);
    for (let a = 0; a < size; a++) for (let b = 0; b <= size - 11; b++) { if (has((r, c) => m[r][c], a, b, pat) || has((r, c) => m[r][c], a, b, rpat)) p += 40; if (has((r, c) => m[c][r], a, b, pat) || has((r, c) => m[c][r], a, b, rpat)) p += 40; }
    let dark = 0; m.forEach((row) => row.forEach((v) => { if (v) dark++; })); p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10; return p;
  };
  let bestP = Infinity, bestM = null;
  for (let k = 0; k < 8; k++) {
    const m = mod.map((row, y) => row.map((v, x) => (!fn[y][x] && masks[k](x, y) ? !v : v))); putFormat(m, k, false);
    const sc = penalty(m); if (sc < bestP) { bestP = sc; bestM = m; }
  }
  return bestM;
}

/* SVG z modułami (jeden element path, brzegi ostre) */
function qrSvg(text, { margin = 2, fg = '#2a1647', bg = '#ffffff', label = 'Kod QR z adresem panelu' } = {}) {
  const m = qrMatrix(text); const n = m.length + margin * 2; let d = '';
  m.forEach((row, y) => { let x = 0; while (x < row.length) { if (row[x]) { let w = 1; while (x + w < row.length && row[x + w]) w++; d += `M${x + margin},${y + margin}h${w}v1h-${w}z`; x += w; } else x++; } });
  return `<svg class="qr-svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

/* ---------- karta „Otwórz na telefonie” ---------- */
/* kod QR nie może prowadzić byle gdzie: dozwolone są tylko adresy, pod którymi
   naprawdę działa ten panel (GitHub Pages, artefakt Claude) oraz domena,
   z której panel został właśnie otwarty. Dowolny inny adres wpisany przez
   Szefa jest ignorowany — w przeciwnym razie QR mógłby prowadzić np. na
   stronę podszywającą się pod panel i wyłudzać hasło. */
const QR_ALLOWED_HOSTS = ['anowicki0205-coder.github.io', 'claude.ai', 'www.claude.ai'];
function qrUrlAllowed(u) {
  try {
    const p = new URL(u);
    if (p.protocol !== 'https:') return false;
    if (QR_ALLOWED_HOSTS.includes(p.host)) return true;
    try { if (p.host === location.host) return true; } catch (e) { /* */ }
    return false;
  } catch (e) { return false; }
}
function panelUrl() {
  const cfg = (S.meta && S.meta.share && S.meta.share.url) || ''; if (cfg && qrUrlAllowed(cfg)) return cfg;
  if (MPZ_ARTIFACT_URL && qrUrlAllowed(MPZ_ARTIFACT_URL)) return MPZ_ARTIFACT_URL;
  try { if (/^https?:/.test(location.href) && window.top === window) return location.href.split('#')[0]; } catch (e) { /* strona w ramce */ }
  return QR_PAGES_URL;
}
const urlHost = (u) => { try { return new URL(u).host; } catch (e) { return u; } };
function qrCardHTML() {
  let svg = ''; const u = panelUrl(); try { svg = qrSvg(u); } catch (e) { return ''; }
  return `<button class="sb-qr" data-act="qr-open" aria-label="Pokaż duży kod QR, żeby otworzyć panel na telefonie"><span class="sb-qr-img">${svg}</span><span class="sb-qr-t"><b>Otwórz na telefonie</b><small>Zeskanuj aparatem</small><em>${esc(urlHost(u))}</em></span></button>`;
}
A['qr-open'] = (el) => {
  if (pop.anchor === el) { closePop(); return; }
  openPop(el, () => {
    const u = panelUrl(); const custom = !!((S.meta.share || {}).url); let svg = ''; try { svg = qrSvg(u); } catch (e) { svg = '<p class="hint">Adres jest za długi na kod QR.</p>'; }
    return `<div class="pop-t">Otwórz panel na telefonie</div><div class="qr-big">${svg}</div><p class="hint">Otwórz aparat w telefonie i skieruj go na kod. Zalogujesz się tym samym hasłem co tutaj.</p>
      <label class="fld"><span>Adres panelu</span><input id="qr-url" value="${esc(u)}" ${isBoss() ? '' : 'readonly'} data-enter="qr-save" aria-label="Adres panelu"></label>
      <div class="row gap wrap pt">${btn('qr-copy', `${ico('copy')} Kopiuj adres`, 'sm')}${isBoss() ? btn('qr-save', 'Zapisz adres', 'sm primary') : ''}${isBoss() && custom ? btn('qr-reset', 'Adres automatyczny', 'sm') : ''}</div>
      ${isBoss() ? '<p class="hint">Jako Szef możesz wpisać inny adres (np. link do panelu w Claude), a kod QR zmieni się u wszystkich.</p>' : ''}`;
  }, { w: 320 });
};
A['qr-copy'] = async () => { const i = $('#qr-url'); const ok = await copyText(i ? i.value : panelUrl()); toast(ok ? 'Skopiowano adres panelu' : 'Nie udało się skopiować adresu'); };
function qrSave() {
  if (!isBoss() || P.readOnly) return; const v = (($('#qr-url') || {}).value || '').trim();
  if (!/^https:\/\/\S+$/.test(v)) { toast('Podaj pełny adres zaczynający się od https://'); return; }
  if (!qrUrlAllowed(v)) { toast('Ten adres nie jest dozwolony: kod QR może prowadzić tylko do panelu na GitHub Pages, do artefaktu Claude albo do domeny, z której panel jest otwarty.'); return; }
  S.meta.share = { url: v }; commit(); refreshPop(); toast('Zapisano adres panelu');
}
A['qr-save'] = qrSave; K['qr-save'] = qrSave;
A['qr-reset'] = () => { if (!isBoss() || P.readOnly) return; delete S.meta.share; commit(); refreshPop(); toast('Przywrócono adres automatyczny'); };
