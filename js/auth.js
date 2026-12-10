'use strict';
/* Menedżerski Panel Zarządzania — logowanie hasłem: ekran logowania, konto, zmiana i reset hasła.
   Hasło każdej osoby zapisuje się w danych jako iterowany skrót SHA-256 (5000 iteracji) z solą; osoba bez własnego hasła używa hasła domyślnego (DEFAULT_PW).
   To bramka dostępu dla prototypu, a nie pełne zabezpieczenie: dane w bazie wspólnej są odczytywane przez przeglądarkę każdego, kto ma dostęp do panelu. */

const DEFAULT_PW = '1234';
const MIN_PW = 8;
const PW_ITERS = 5000;

const sha256 = (() => {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  return (str) => {
    const bytes = new TextEncoder().encode(str); const l = bytes.length;
    const total = ((l + 9 + 63) >> 6) << 6; const buf = new Uint8Array(total); buf.set(bytes); buf[l] = 0x80;
    const dv = new DataView(buf.buffer); dv.setUint32(total - 4, (l * 8) >>> 0); dv.setUint32(total - 8, Math.floor((l * 8) / 4294967296));
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]); const w = new Uint32Array(64);
    for (let o = 0; o < total; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3); const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    return Array.from(H, (x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  };
})();

/* ---------- hasła ---------- */
const pwRecord = (id) => ((id === 'boss' ? (S.meta.auth || {}).boss : (memberById(id) || {}).pw) || null);
const usesDefaultPw = (id) => !pwRecord(id);
/* Iterowane hashowanie: pierwsza runda to sha256(sól + hasło), kolejne to sha256(poprzedni skrót).
   Rekordy bez pola `it` to starszy format (jedno sha256) — nadal weryfikowane, ale nie migrowane automatycznie. */
function hashPw(s, pw, it) { let h = sha256(s + pw); const n = it || 1; for (let i = 1; i < n; i++) h = sha256(h); return h; }
function verifyPw(id, pw) {
  const r = pwRecord(id);
  if (!r) return pw === DEFAULT_PW;
  if (r.it) return hashPw(r.s, pw, r.it) === r.h;
  return sha256(r.s + pw) === r.h; // legacy: jednokrotny SHA-256, bez automatycznej zmiany hasła
}
function randomSalt() {
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const a = new Uint8Array(16); crypto.getRandomValues(a);
      return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { /* fallback poniżej */ }
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function makePw(pw) { const s = randomSalt(); return { s, h: hashPw(s, pw, PW_ITERS), it: PW_ITERS }; }
function storePw(id, rec) {
  if (id === 'boss') { S.meta.auth = S.meta.auth || { v: 1 }; if (rec) S.meta.auth.boss = rec; else delete S.meta.auth.boss; return true; }
  const m = memberById(id); if (!m) return false;
  if (rec) m.pw = rec; else delete m.pw;
  return true;
}

/* ---------- ekran logowania ---------- */
const login = { pick: null, err: '' };

/* Lockout po błędnych logowaniach: trwały (localStorage, klucz 'mpz:login-fails:v1',
   przez lsGet/lsSet ze store.js), liczony osobno dla każdej osoby: {fails, until} per id.
   5 błędów dla danej osoby -> blokada tej osoby na 30 s; błędy innych osób jej nie dotyczą. */
const LS_LOGIN_FAILS = 'mpz:login-fails:v1';
function loadLoginFails() { try { return JSON.parse(lsGet(LS_LOGIN_FAILS) || '{}') || {}; } catch (e) { return {}; } }
function saveLoginFails(m) { lsSet(LS_LOGIN_FAILS, JSON.stringify(m)); }
function loginFailState(id) { const m = loadLoginFails(); return m[id] || { fails: 0, until: 0 }; }
function recordLoginFail(id) {
  const m = loadLoginFails(); const st = m[id] || { fails: 0, until: 0 };
  st.fails = (st.fails || 0) + 1;
  if (st.fails >= 5) { st.fails = 0; st.until = Date.now() + 30000; }
  m[id] = st; saveLoginFails(m); return st;
}
function clearLoginFail(id) { const m = loadLoginFails(); if (m[id]) { delete m[id]; saveLoginFails(m); } }

function renderLogin() {
  const root = $('#login-root'); if (!root) return;
  const locked = !ui.auth;
  document.body.classList.toggle('locked', locked);
  const app = $('#app'); if (app) { if (locked) app.setAttribute('inert', ''); else app.removeAttribute('inert'); }
  if (!locked) { root.innerHTML = ''; return; }
  const who = login.pick ? memberById(login.pick) : null;
  const all = [BOSS, ...members()];
  const head = `<div class="login-brand"><span class="logo">${LOGO}</span><b>Menedżerski Panel Zarządzania</b></div>`;
  const wait = !P.ready ? '<p class="hint">Łączenie ze wspólną bazą zespołu…</p>' : '';
  const body = !who
    ? `<h1>Zaloguj się</h1><p class="hint">Wybierz osobę, a potem wpisz jej hasło. Każda osoba widzi w panelu swoje zadania, spotkania i prośby, a Szef cały projekt.</p>${wait}
       <div class="who-grid">${all.map((m) => { const off = m.id === 'boss' && !bossAllowed(); return `<button class="who ${m.id === 'boss' ? 'boss' : ''}" data-act="login-pick" data-id="${m.id}" ${off ? 'disabled' : ''}>${avatar(m.id, 'md')}<span><b>${esc(m.name)}</b><small>${m.id === 'boss' ? (off ? 'tylko właściciel i redaktorzy panelu' : 'cały projekt, decyzje, budżet, ryzyka') : esc(m.role || 'Członek zespołu')}</small></span></button>`; }).join('')}</div>`
    : `<button class="lnk back" data-act="login-back">${ico('chevl')} Inna osoba</button>
       <div class="login-who">${avatar(who.id, 'md')}<span><b>${esc(who.name)}</b><small>${who.id === 'boss' ? 'Szef' : esc(who.role || 'Członek zespołu')}</small></span></div>
       <label class="fld"><span>Hasło</span><input id="lg-pw" type="password" autocomplete="current-password" maxlength="100" data-enter="login-submit" aria-describedby="lg-err" ${!P.ready ? 'disabled' : ''}></label>
       <div class="login-err" id="lg-err" role="alert">${esc(login.err)}</div>
       ${wait}
       <div class="row gap pt">${btn('login-submit', 'Zaloguj', 'primary', !P.ready ? 'disabled' : '')}</div>`;
  root.innerHTML = `<div class="login-card">${head}${body}</div>`;
  if (who) setTimeout(() => { const i = $('#lg-pw'); if (i && !i.disabled) i.focus(); }, 30);
}
A['login-pick'] = (el) => { login.pick = el.dataset.id; login.err = ''; renderLogin(); };
A['login-back'] = () => { login.pick = null; login.err = ''; renderLogin(); };
function loginSubmit() {
  const id = login.pick; if (!id) return;
  const pw = ($('#lg-pw') || {}).value || '';
  const fail = (msg) => { login.err = msg; renderLogin(); const i = $('#lg-pw'); if (i) i.focus(); };
  if (!P.ready) { fail('Łączenie ze wspólną bazą. Spróbuj za chwilę.'); return; }
  const failState = loginFailState(id);
  if (Date.now() < failState.until) { fail(`Zbyt wiele błędnych prób. Spróbuj za ${Math.ceil((failState.until - Date.now()) / 1000)} s.`); return; }
  if (id === 'boss' && !bossAllowed()) { fail('Konto Szefa jest dostępne tylko dla właściciela i redaktorów panelu.'); return; }
  const wasDefault = usesDefaultPw(id);
  if (!verifyPw(id, pw)) {
    const st = recordLoginFail(id);
    if (st.until && Date.now() < st.until) fail('Zbyt wiele błędnych prób. Odczekaj 30 sekund.'); else fail('Nieprawidłowe hasło.');
    return;
  }
  clearLoginFail(id); login.err = ''; login.pick = null;
  ui.auth = id; setMe(id); renderLogin(); requestRender(); if (typeof szReset === 'function') szReset();
  toast(id === 'boss' ? 'Zalogowano jako Szef: widzisz cały projekt' : `Cześć, ${firstName(id)}! Widzisz swoje sprawy.`);
  if (wasDefault) {
    toast('Zmień hasło domyślne w menu konta');
    ui.focus = 'pw-old'; openModal(pwModalHTML, 'modal-form');
  }
}
A['login-submit'] = loginSubmit; K['login-submit'] = loginSubmit;

function logout() {
  ui.auth = ''; ui.me = 'boss'; ui.cardId = null; ui.meetingId = null; ui.navOpen = false; ui.view = 'overview';
  Object.assign(ui.tf, { q: '', status: '', member: '', due: '', label: '', phase: '', period: 'now', group: 'status' });
  saveUi(); closePop(); closeModal(); login.pick = null; login.err = '';
  renderLogin(); requestRender(); if (typeof szReset === 'function') szReset();
}
A.logout = logout;

/* po wczytaniu danych wspólnych: Szef tylko dla właściciela i redaktorów */
function ensureLogin() {
  if (P.admin === false && ui.auth === 'boss') { ui.auth = ''; ui.me = 'boss'; saveUi(); if (typeof szReset === 'function') szReset(); }
  renderLogin();
}

/* ---------- konto ---------- */
A['me-open'] = (el) => {
  if (pop.anchor === el) { closePop(); return; }
  openPop(el, () => {
    const who = memberById(ui.auth) || BOSS;
    return `<div class="pop-t">Konto</div>
      <div class="acct">${avatar(who.id, 'sm')}<span><b>${esc(who.name)}</b><small>${ui.auth === 'boss' ? 'Szef · widok całego projektu' : esc(who.role || 'Członek zespołu') + ' · widok osoby'}</small></span></div>
      <div class="menu pt"><button data-act="pw-open">${ico('lock')} Zmień hasło</button><button data-act="logout">${ico('x')} Wyloguj</button></div>`;
  }, { w: 320 });
};
/* Podgląd widoku pracownika (tylko Szef, tylko do odczytu): pokazuje panel tak, jak widzi go dana osoba. Nie loguje na jej konto i niczego nie zapisuje. */
function startPreview(id) {
  if (ui.auth !== 'boss' || !memberById(id) || id === 'boss') return;
  ui.previewSnap = JSON.stringify(S); setMe(id); closePop(); toast(`Podgląd widoku: ${memberById(id).name}. Tylko do odczytu.`);
}
function endPreview() { ui.previewSnap = null; setMe(ui.auth); closePop(); toast('Wróciłeś do widoku Szefa'); }
const isPreview = () => !!ui.auth && ui.me !== ui.auth;
A['preview-start'] = (el) => startPreview(el.dataset.id);
A['preview-end'] = endPreview;
/* w podglądzie nic nie jest zapisywane: zmiana jest cofana do stanu z chwili wejścia w podgląd */
function previewGuard() {
  if (!ui.previewSnap || !isPreview()) return false;
  try { S = JSON.parse(ui.previewSnap); } catch (e) { /* */ }
  toast('Podgląd jest tylko do odczytu. Zmiany nie zostały zapisane.'); if (typeof requestRender === 'function') requestRender(); return true;
}

/* ---------- zmiana i reset hasła ---------- */
function pwModalHTML() {
  return `<div class="modal-scroll"><header class="m-head"><h2 class="m-h2">Zmień hasło</h2><button class="icon-btn" data-act="close-modal" aria-label="Zamknij">${ico('x')}</button></header>
    <div class="m-body">
      <label class="fld"><span>Obecne hasło</span><input id="pw-old" type="password" autocomplete="current-password" maxlength="100" data-enter="pw-save"></label>
      <label class="fld"><span>Nowe hasło (min. ${MIN_PW} znaki)</span><input id="pw-new" type="password" autocomplete="new-password" maxlength="100" data-enter="pw-save"></label>
      <label class="fld"><span>Powtórz nowe hasło</span><input id="pw-new2" type="password" autocomplete="new-password" maxlength="100" data-enter="pw-save"></label>
      <div class="login-err" id="pw-err" role="alert"></div>
      <div class="m-foot">${btn('close-modal', 'Anuluj')}<span class="grow"></span>${btn('pw-save', `${ico('check')} Zapisz hasło`, 'primary')}</div>
    </div></div>`;
}
A['pw-open'] = () => { closePop(); ui.focus = 'pw-old'; openModal(pwModalHTML, 'modal-form'); };
function pwSave() {
  const v = (id) => ($('#' + id) || {}).value || '';
  const err = (m) => { const e = $('#pw-err'); if (e) e.textContent = m; };
  if (!verifyPw(ui.auth, v('pw-old'))) { err('Obecne hasło jest nieprawidłowe.'); return; }
  if (v('pw-new').length < MIN_PW) { err(`Nowe hasło musi mieć co najmniej ${MIN_PW} znaki.`); return; }
  if (v('pw-new') !== v('pw-new2')) { err('Nowe hasła nie są takie same.'); return; }
  if (P.readOnly) { err('Nie masz uprawnień do zapisu we wspólnej bazie, więc nie możesz zmienić hasła.'); return; }
  storePw(ui.auth, makePw(v('pw-new'))); closeModal(); commit(); toast('Hasło zostało zmienione');
}
A['pw-save'] = pwSave; K['pw-save'] = pwSave;

A['pw-reset'] = (el) => {
  const m = memberById(el.dataset.id); if (!m || !isBoss()) return;
  confirmPop(el, `Zresetować hasło osoby ${m.name} do hasła startowego? Osoba zmieni je po zalogowaniu w menu konta.`, 'Zresetuj', () => { storePw(m.id, null); commit(); toast(`Hasło osoby ${m.name} zostało zresetowane do hasła startowego`); });
};
