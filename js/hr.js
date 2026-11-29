'use strict';
/* Menedżerski Panel Zarządzania — Kadry i urlopy (dane fikcyjne): przegląd, urlopy, tryb pracy, wynagrodzenie, umowa i rozwój.
   Osoba z zespołu widzi tylko swoje dane kadrowe; Szef dodatkowo zespół, wnioski do zatwierdzenia, kalendarz nieobecności i koszty płac. */

let hrForm = { type: 'vac', from: '', to: '', note: '', deputy: '' };
const HR_TABS = [['overview', 'Przegląd', 'user'], ['leave', 'Urlopy', 'sun'], ['office', 'Tryb pracy', 'door'], ['pay', 'Wynagrodzenie', 'coin'], ['docs', 'Umowa i rozwój', 'briefcase']];
const hrWhoNow = () => (isBoss() ? ui.hrWho || '' : ui.me);
const hrMine = (who) => who === ui.me;
const hrModeChip = (m, short) => { const w = WORK_MODES[m] || ['—', '#b9afd6', 'info']; return `<span class="hr-chip" style="--c:${w[1]}">${ico(w[2])}${short ? '' : esc(w[0])}</span>`; };
const hrFmtRange = (a, b) => (a === b ? fmtShort(a) : `${fmtShort(a)} – ${fmtShort(b)}`);
const hrPendingAll = () => hrReqs().filter((r) => r.status === 'pending').sort((a, b) => a.from.localeCompare(b.from));
function hrAbsentOn(date) { return hrIds().filter((id) => ['off', 'sick'].includes(hrStatusOn(id, date))); }

/* ---------- widok główny ---------- */
function renderHrView() {
  ensureHr(); if (!S.meta.hr) return '<div class="sheet"><div class="empty-note">Brak danych kadrowych.</div></div>';
  const who = hrWhoNow(); if (!who) return hrTeamHTML();
  const tab = ui.hrTab || 'overview'; const p = hrP(who);
  const body = { overview: hrOverviewHTML, leave: hrLeaveHTML, office: hrOfficeHTML, pay: hrPayHTML, docs: hrDocsHTML }[tab](who);
  const back = isBoss() ? `<button class="btn sm" data-act="hr-back">${ico('chevl')} Zespół</button>` : '';
  return `<div class="hr">
    <header class="hr-head">${back}<span class="hr-av">${avatar(who, 'md')}</span><div class="hr-hn"><h2>${esc(hrName(who))}${hrMine(who) ? ' <small class="tag">to Ty</small>' : ''}</h2><p>${esc(p.pos)} · ${esc(p.dept)}</p></div>
      ${isBoss() && !hrMine(who) ? `<span class="hr-conf">${ico('lock')} Dane poufne</span>` : ''}</header>
    <nav class="hr-tabs" role="tablist">${HR_TABS.map(([k, t, ic]) => `<button class="hr-tab ${tab === k ? 'on' : ''}" data-act="hr-tab" data-t="${k}" role="tab" aria-selected="${tab === k}">${ico(ic)}<span>${t}</span></button>`).join('')}</nav>
    ${body}</div>`;
}
A['hr-tab'] = (el) => { ui.hrTab = el.dataset.t; requestRender({ only: 'main' }); };
A['hr-who'] = (el) => { ui.hrWho = el.dataset.id; ui.hrTab = el.dataset.t || 'overview'; requestRender({ only: 'main' }); };
A['hr-back'] = () => { ui.hrWho = ''; ui.hrTab = 'overview'; requestRender({ only: 'main' }); };

/* ---------- pierścień salda urlopu ---------- */
function hrRing(b) {
  const size = 168, R = 66, sw = 16, cx = size / 2, cy = size / 2; const parts = [[b.used, '#6a4ce2'], [b.planned, '#b9a6f6'], [b.pending, '#f2a600']].filter((x) => x[0] > 0); const total = Math.max(b.total, b.used + b.planned + b.pending, 1);
  let a0 = -Math.PI / 2; let arcs = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#ece6f8" stroke-width="${sw}"/>`;
  parts.forEach(([v, col]) => { const span = (v / total) * Math.PI * 2; const g = 0.03; const s = a0 + g, e = a0 + span - g; a0 += span; if (e <= s) return; const p = (a) => [cx + R * Math.cos(a), cy + R * Math.sin(a)]; const [x0, y0] = p(s), [x1, y1] = p(e); arcs += `<path d="M${x0},${y0}A${R},${R} 0 ${e - s > Math.PI ? 1 : 0} 1 ${x1},${y1}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`; });
  return `<div class="hr-ring"><svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Saldo urlopu: zostaje ${b.left} z ${b.total} dni">${arcs}</svg><div class="hr-ringc"><b>${b.left}</b><span>${plural(b.left, 'dzień', 'dni', 'dni')} zostaje</span></div></div>`;
}
const hrBalanceLegend = (b) => `<ul class="hr-leg"><li><i style="background:#ece6f8;box-shadow:inset 0 0 0 1px #cdc3e6"></i><span>Przysługuje w ${todayStr().slice(0, 4)}</span><b>${b.total}</b><small>w tym zaległy ${b.carried}</small></li><li><i style="background:#6a4ce2"></i><span>Wykorzystano</span><b>${b.used}</b></li><li><i style="background:#b9a6f6"></i><span>Zaplanowano (zatwierdzone)</span><b>${b.planned}</b></li><li><i style="background:#f2a600"></i><span>Oczekuje na decyzję</span><b>${b.pending}</b></li><li class="sum"><span>Zostaje po zatwierdzeniu wniosków</span><b class="${b.leftAfterPending < 0 ? 'bad' : ''}">${b.leftAfterPending}</b></li></ul>`;

/* ---------- Przegląd ---------- */
function hrPresenceBoard(date) {
  const boss = isBoss();
  const rows = hrIds().map((id) => { const s = hrStatusOn(id, date); const absent = s === 'off' || s === 'sick'; const shown = absent && !boss ? 'off' : s; return `<li><span class="hr-pa">${avatar(id, 'sm')}</span><span class="hr-pn"><b>${esc(hrName(id))}</b><small>${esc(hrP(id).pos)}</small></span>${s === 'weekend' || s === 'hol' ? '<span class="muted">—</span>' : hrModeChip(shown === 'off' && !boss ? 'off' : shown)}</li>`; }).join('');
  return `<ul class="hr-pres">${rows}</ul>`;
}
function hrOverviewHTML(who) {
  const p = hrP(who), b = hrBalance(who), t = todayStr(); const st = hrStatusOn(who, t); const up = hrReqsOf(who).filter((r) => hrActive(r) && r.to >= t).sort((a, c) => a.from.localeCompare(c.from));
  const stTxt = st === 'weekend' ? 'Weekend' : st === 'hol' ? 'Święto' : (WORK_MODES[st] || ['—'])[0]; let nd = t; while (!isWorkday(nd)) nd = addDays(nd, 1); const date = ui.hrDay || nd;
  const week = Array.from({ length: 5 }, (_, i) => { const d = addDays(addDays(t, -dowIdx(t)), i); return `<div class="hr-wd ${d === t ? 'today' : ''}"><small>${DOW[i]} ${parseYmd(d).getDate()}</small>${hrModeChip(hrStatusOn(who, d) === 'weekend' ? 'hol' : hrStatusOn(who, d))}</div>`; }).join('');
  const slip = hrPayslips(who)[0];
  return `<div class="page-grid">
    <div class="tiles">
      <div class="tile"><span class="tile-t">Pozostało dni urlopu</span><b class="tile-v">${b.left}</b><small>z ${b.total} w ${t.slice(0, 4)}</small></div>
      <div class="tile"><span class="tile-t">Urlop na żądanie</span><b class="tile-v">${b.demand}<small class="of"> / ${b.demandLimit}</small></b><small>limit roczny</small></div>
      <div class="tile"><span class="tile-t">Dziś</span><b class="tile-v sm">${esc(stTxt)}</b><small>${esc(fmtDow(t))}, ${esc(fmtShort(t))}</small></div>
      <div class="tile"><span class="tile-t">Następna wypłata</span><b class="tile-v sm">${esc(fmtShort(hrNextPay()))}</b><small>${slip ? `ostatnio netto ${esc(zl(slip.net))}` : 'brak listy płac'}</small></div>
      <div class="tile"><span class="tile-t">Staż w firmie</span><b class="tile-v sm">${esc(hrSeniority(who))}</b><small>od ${esc(fmtLong(p.hired))}</small></div></div>
    <div class="cols-2">
      <section class="panel"><h2 class="ph">${ico('sun')}Saldo urlopu</h2><div class="hr-bal">${hrRing(b)}${hrBalanceLegend(b)}</div>
        ${hrMine(who) ? `<div class="row gap pt">${btn('hr-tab', `${ico('plus')} Złóż wniosek urlopowy`, 'primary sm', 'data-t="leave"')}</div>` : ''}</section>
      <section class="panel"><h2 class="ph">${ico('calendar')}Najbliższe nieobecności</h2>${up.length ? `<ul class="hr-up">${up.slice(0, 5).map((r) => `<li><span class="hr-dot" style="background:${(LEAVE_TYPES[r.type] || {}).color}"></span><span><b>${esc((LEAVE_TYPES[r.type] || {}).label || r.type)}</b><small>${esc(hrFmtRange(r.from, r.to))} · ${r.days} ${plural(r.days, 'dzień roboczy', 'dni robocze', 'dni roboczych')}</small></span><span class="tag tag-${(LEAVE_STATUS[r.status] || ['', ''])[1]}">${esc(LEAVE_STATUS[r.status][0])}</span></li>`).join('')}</ul>` : '<p class="muted">Brak zaplanowanych nieobecności.</p>'}</section></div>
    <div class="cols-2">
      <section class="panel"><h2 class="ph">${ico('door')}Mój tydzień</h2><div class="hr-week">${week}</div><p class="hint">Polityka: minimum ${HR_MIN_OFFICE} dni w biurze w tygodniu. Zmienisz je w zakładce „Tryb pracy”.</p></section>
      <section class="panel"><h2 class="ph">${ico('users')}Kto gdzie pracuje <span class="hr-dnav"><button class="icon-btn sm" data-act="hr-day" data-d="-1" aria-label="Poprzedni dzień">${ico('chevl')}</button><b>${esc(fmtDow(date))}, ${esc(fmtShort(date))}</b><button class="icon-btn sm" data-act="hr-day" data-d="1" aria-label="Następny dzień">${ico('chevr')}</button></span></h2>${hrPresenceBoard(date)}${!isBoss() ? '<p class="hint">Widzisz tylko tryb pracy, bez rodzaju nieobecności.</p>' : ''}</section></div>
  </div>`;
}
A['hr-day'] = (el) => { let d = ui.hrDay || todayStr(); d = addDays(d, Number(el.dataset.d)); while (dowIdx(d) >= 5) d = addDays(d, Number(el.dataset.d)); ui.hrDay = d; requestRender({ only: 'main' }); };

/* ---------- Urlopy ---------- */
function hrFormCalc(who) {
  const f = hrForm; const meta = LEAVE_TYPES[f.type]; const t = todayStr(); const out = { days: 0, err: '', info: '', conflicts: [] };
  if (!f.from || !f.to) { out.info = 'Wybierz daty urlopu.'; return out; }
  if (f.to < f.from) { out.err = 'Data zakończenia jest wcześniejsza niż rozpoczęcia.'; return out; }
  out.days = workdaysBetween(f.from, f.to); if (!out.days) { out.err = 'W wybranym okresie nie ma dni roboczych.'; return out; }
  const b = hrBalance(who, Number(f.from.slice(0, 4)));
  if (f.from < t && !['sick', 'demand', 'care'].includes(f.type)) out.err = 'Urlop z datą wsteczną można zgłosić tylko jako L4, urlop na żądanie lub opiekę nad dzieckiem.';
  else if (hrReqsOf(who).some((r) => hrActive(r) && r.from <= f.to && r.to >= f.from)) out.err = 'W tym terminie masz już inny wniosek.';
  else if (meta.balance && out.days > b.leftAfterPending) out.err = `Brakuje dni urlopu: wniosek ${out.days}, dostępne ${Math.max(0, b.leftAfterPending)}.`;
  else if (f.type === 'demand' && b.demand + out.days > b.demandLimit) out.err = `Limit urlopu na żądanie to ${b.demandLimit} dni w roku (wykorzystano ${b.demand}).`;
  else if (f.type === 'care' && out.days > 2) out.err = 'Opieka nad dzieckiem (art. 188 KP) to maksymalnie 2 dni w roku.';
  if (meta.balance && !out.err) out.info = `Po zatwierdzeniu zostanie ${b.leftAfterPending - out.days} z ${b.total} dni.`;
  else if (!out.err) out.info = meta.label + ' nie pomniejsza puli urlopu wypoczynkowego.';
  out.conflicts = hrIds().filter((id) => id !== who && hrReqsOf(id).some((r) => r.status === 'approved' && r.from <= f.to && r.to >= f.from)).map(hrFirst);
  return out;
}
function hrLeaveHTML(who) {
  const mine = hrMine(who); const b = hrBalance(who); const reqs = hrReqsOf(who); const calc = hrFormCalc(who); const f = hrForm;
  const form = mine ? `<section class="panel hr-form"><h2 class="ph">${ico('plus')}Nowy wniosek</h2>
    <label class="fld"><span>Rodzaj</span><select data-chg="hr-f" data-f="type">${Object.entries(LEAVE_TYPES).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    <div class="form-grid two"><label class="fld"><span>Od</span><input type="date" value="${f.from}" data-chg="hr-f" data-f="from"></label><label class="fld"><span>Do</span><input type="date" value="${f.to}" min="${f.from}" data-chg="hr-f" data-f="to"></label></div>
    <label class="fld"><span>Zastępstwo (opcjonalnie)</span><select data-chg="hr-f" data-f="deputy"><option value="">— brak —</option>${hrIds().filter((id) => id !== who && id !== 'boss').map((id) => `<option value="${id}" ${f.deputy === id ? 'selected' : ''}>${esc(hrName(id))}</option>`).join('')}</select></label>
    <label class="fld"><span>Uwagi (opcjonalnie)</span><textarea rows="2" data-inp="hr-note" placeholder="np. wyjazd rodzinny">${esc(f.note)}</textarea></label>
    <div class="hr-calc ${calc.err ? 'bad' : calc.days ? 'ok' : ''}">${calc.err ? `${ico('warn')}<span>${esc(calc.err)}</span>` : `${ico(calc.days ? 'check' : 'info')}<span><b>${calc.days ? `${calc.days} ${plural(calc.days, 'dzień roboczy', 'dni robocze', 'dni roboczych')}` : ''}</b> ${esc(calc.info)}</span>`}</div>
    ${calc.conflicts.length && !calc.err ? `<p class="hint">W tym czasie nieobecni będą też: ${esc(calc.conflicts.join(', '))}.</p>` : ''}
    <div class="row gap pt">${btn('hr-send', `${ico('send')} Wyślij wniosek`, 'primary', calc.err || !calc.days ? 'disabled' : '')}</div>
    <p class="hint">${isBoss() ? 'Jako Szef zatwierdzasz własne wnioski od razu (w tej symulacji zatwierdza zarząd).' : 'Wniosek trafi do Szefa, a o decyzji zobaczysz informację na tej stronie.'}</p></section>` : '';
  const tbl = `<section class="panel ${mine ? '' : 'wide'}"><h2 class="ph">${ico('list')}Wnioski i nieobecności <span class="count">${reqs.length}</span></h2>${reqs.length ? `<div class="tbl-wrap"><table class="tbl hr-tbl"><thead><tr><th>Rodzaj</th><th>Termin</th><th>Dni</th><th>Status</th><th>Szczegóły</th><th></th></tr></thead><tbody>${reqs.map((r) => {
    const m = LEAVE_TYPES[r.type] || {}; const s = LEAVE_STATUS[r.status] || ['', ''];
    return `<tr><td><span class="hr-dot" style="background:${m.color}"></span>${esc(m.label || r.type)}</td><td>${esc(hrFmtRange(r.from, r.to))} <small class="muted">${r.from.slice(0, 4)}</small></td><td>${r.days}</td><td><span class="tag tag-${s[1]}">${esc(s[0])}</span></td><td><small class="muted">${esc(r.note || '')}${r.decisionNote ? ` · ${esc(r.decisionNote)}` : ''}${r.deputy ? ` · zastępuje: ${esc(hrFirst(r.deputy))}` : ''}</small></td><td>${mine && (r.status === 'pending' || (r.status === 'approved' && r.from > todayStr())) ? btn('hr-cancel', 'Anuluj', 'sm', `data-id="${r.id}"`) : ''}</td></tr>`;
  }).join('')}</tbody></table></div>` : '<p class="muted">Brak wniosków.</p>'}</section>`;
  const sum = `<section class="panel"><h2 class="ph">${ico('sun')}Saldo urlopu</h2><div class="hr-bal">${hrRing(b)}${hrBalanceLegend(b)}</div><p class="hint">Dodatkowo w ${todayStr().slice(0, 4)}: L4 ${b.sick} ${plural(b.sick, 'dzień', 'dni', 'dni')}, inne nieobecności ${b.other}.</p></section>`;
  return `<div class="page-grid cols-2">${mine ? `<div class="hr-col">${form}${sum}</div>${tbl}` : `${sum}${tbl}`}</div>`;
}
C['hr-f'] = (el) => { hrForm[el.dataset.f] = el.value; if (el.dataset.f === 'from' && (!hrForm.to || hrForm.to < hrForm.from)) hrForm.to = hrForm.from; requestRender({ only: 'main' }); };
I['hr-note'] = (el) => { hrForm.note = el.value; };
function hrSubmitLeave(who, f) {
  ensureHr(); const meta = LEAVE_TYPES[f.type]; if (!meta) return { ok: false, err: 'Nieznany rodzaj nieobecności.' };
  const saved = hrForm; hrForm = { ...f }; const c = hrFormCalc(who); hrForm = saved;
  if (c.err || !c.days) return { ok: false, err: c.err || 'Wybierz daty.' };
  const auto = who === 'boss'; const t = todayStr();
  const r = { id: uid('r'), who, type: f.type, from: f.from, to: f.to, days: c.days, status: auto ? 'approved' : 'pending', note: (f.note || '').trim(), created: t, decidedAt: auto ? t : '', decisionNote: auto ? 'Zatwierdza zarząd' : '', deputy: f.deputy || '' };
  S.meta.hr.reqs.push(r); commit(); return { ok: true, req: r, conflicts: c.conflicts };
}
A['hr-send'] = () => { const who = ui.me; const r = hrSubmitLeave(who, hrForm); if (!r.ok) { toast(r.err); return; } hrForm = { type: 'vac', from: '', to: '', note: '', deputy: '' }; toast(r.req.status === 'approved' ? 'Wniosek zatwierdzony' : 'Wniosek wysłany do Szefa'); requestRender({ only: 'main' }); };
A['hr-cancel'] = (el) => { const r = hrReqs().find((x) => x.id === el.dataset.id); if (!r || r.who !== ui.me) return; confirmPop(el, `Anulować wniosek (${hrFmtRange(r.from, r.to)})?`, 'Anuluj wniosek', () => { r.status = 'cancelled'; r.decidedAt = todayStr(); commit(); toast('Wniosek anulowany'); }); };

/* ---------- Tryb pracy ---------- */
function hrOfficeHTML(who) {
  const mine = hrMine(who); const ym = ui.hrMonth || todayStr().slice(0, 7); const [y, mo] = ym.split('-').map(Number); const t = todayStr();
  const first = `${ym}-01`; const start = addDays(first, -dowIdx(first)); const last = ymd(new Date(y, mo, 0)); const weeks = []; for (let d = start; d <= last; d = addDays(d, 7)) weeks.push(d);
  const pat = (S.meta.hr.pattern || {})[who] || hrP(who).pattern;
  const grid = weeks.map((mon) => {
    let off = 0, avail = 0; const cells = Array.from({ length: 5 }, (_, i) => {
      const d = addDays(mon, i); const inM = d.slice(0, 7) === ym; const s = hrStatusOn(who, d); if (s !== 'hol' && s !== 'off' && s !== 'sick') avail++; if (s === 'office') off++;
      const edit = mine && inM && d >= t && s !== 'hol' && s !== 'off' && s !== 'sick'; const custom = ((S.meta.hr.over || {})[d] || {})[who];
      return `<${edit ? 'button data-act="hr-cycle" data-d="' + d + '"' : 'div'} class="hr-cell ${inM ? '' : 'out'} ${d === t ? 'today' : ''} ${edit ? 'edit' : ''} m-${s}" ${edit ? `title="Kliknij, aby zmienić tryb pracy w tym dniu"` : ''}><small>${parseYmd(d).getDate()}</small>${inM ? hrModeChip(s) : ''}${custom && inM ? '<i class="hr-pin" title="Wyjątek od schematu tygodnia"></i>' : ''}</${edit ? 'button' : 'div'}>`;
    }).join('');
    const ok = avail === 0 || off >= Math.min(HR_MIN_OFFICE, avail); return `<div class="hr-row">${cells}<span class="hr-wk ${ok ? 'ok' : 'warn'}" title="Dni w biurze w tym tygodniu">${ico(ok ? 'check' : 'warn')}<b>${off}</b><small>biuro</small></span></div>`;
  }).join('');
  return `<div class="page-grid cols-2">
    <section class="panel"><h2 class="ph">${ico('repeat')}Schemat tygodnia</h2><p class="hint">Domyślny tryb pracy w kolejne dni tygodnia. Pojedyncze dni zmienisz w kalendarzu obok.</p>
      <div class="hr-pat">${DOW.slice(0, 5).map((d, i) => `<label class="fld"><span>${d}</span>${mine ? `<select data-chg="hr-pat" data-i="${i}">${['office', 'remote', 'field'].map((m) => `<option value="${m}" ${pat[i] === m ? 'selected' : ''}>${WORK_MODES[m][0]}</option>`).join('')}</select>` : hrModeChip(pat[i])}</label>`).join('')}</div>
      <p class="hint">Polityka: minimum ${HR_MIN_OFFICE} dni w biurze w tygodniu (dni teren i urlop nie liczą się do limitu).</p>
      <ul class="hr-key">${['office', 'remote', 'field', 'off', 'sick', 'hol'].map((m) => `<li>${hrModeChip(m)}</li>`).join('')}</ul></section>
    <section class="panel"><h2 class="ph">${ico('calendar')}${esc(MONTHS[mo - 1])} ${y}<span class="hr-dnav"><button class="icon-btn sm" data-act="hr-month" data-d="-1" aria-label="Poprzedni miesiąc">${ico('chevl')}</button><button class="icon-btn sm" data-act="hr-month" data-d="1" aria-label="Następny miesiąc">${ico('chevr')}</button></span></h2>
      <div class="hr-cal"><div class="hr-cal-h">${DOW.slice(0, 5).map((d) => `<span>${d}</span>`).join('')}<span>tydz.</span></div>${grid}</div>${mine ? '<p class="hint">Kliknij dzień, aby przełączać: schemat → biuro → zdalnie → teren → schemat.</p>' : ''}</section></div>`;
}
A['hr-month'] = (el) => { const ym = ui.hrMonth || todayStr().slice(0, 7); let [y, m] = ym.split('-').map(Number); m += Number(el.dataset.d); if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ui.hrMonth = `${y}-${String(m).padStart(2, '0')}`; requestRender({ only: 'main' }); };
C['hr-pat'] = (el) => { const who = ui.me; const h = S.meta.hr; h.pattern = h.pattern || {}; h.pattern[who] = (h.pattern[who] || hrP(who).pattern).slice(); h.pattern[who][Number(el.dataset.i)] = el.value; commit({ only: 'main' }); toast('Zapisano schemat tygodnia'); };
A['hr-cycle'] = (el) => {
  const d = el.dataset.d; const who = ui.me; const h = S.meta.hr; h.over = h.over || {}; const cur = (h.over[d] || {})[who]; const next = { undefined: 'office', office: 'remote', remote: 'field', field: undefined }[String(cur)];
  const base = (h.pattern[who] || hrP(who).pattern)[dowIdx(d)]; h.over[d] = h.over[d] || {};
  if (next === undefined || next === base) delete h.over[d][who]; else h.over[d][who] = next; if (!Object.keys(h.over[d]).length) delete h.over[d]; commit({ only: 'main' });
};

/* ---------- Wynagrodzenie ---------- */
function hrPayHTML(who) {
  const p = hrP(who); const slips = hrPayslips(who); const cur = hrCalc(p.base + sum(p.allow, (a) => a[1])); const pos = clamp((p.base - p.band[0]) / (p.band[1] - p.band[0]), 0, 1); const bonusYear = Math.round((p.base * p.bonusPct) / 100);
  const maxNet = Math.max(...slips.map((s) => s.gross), 1);
  return `<div class="page-grid">
    <div class="tiles"><div class="tile"><span class="tile-t">Brutto miesięcznie</span><b class="tile-v sm">${esc(zl(p.base + sum(p.allow, (a) => a[1])))}</b><small>podstawa + dodatki</small></div>
      <div class="tile"><span class="tile-t">Netto (orientacyjnie)</span><b class="tile-v sm">${esc(zl(cur.net))}</b><small>po składkach, podatku i PPK</small></div>
      <div class="tile"><span class="tile-t">Premia roczna (cel)</span><b class="tile-v sm">${p.bonusPct}%</b><small>ok. ${esc(zl(bonusYear))} brutto, wypłata kwartalnie</small></div>
      <div class="tile"><span class="tile-t">Następna wypłata</span><b class="tile-v sm">${esc(fmtLong(hrNextPay()))}</b><small>koniec miesiąca</small></div></div>
    <div class="cols-2">
      <section class="panel"><h2 class="ph">${ico('coin')}Skład wynagrodzenia</h2>
        <table class="tbl hr-mini"><tbody><tr><td>Wynagrodzenie zasadnicze</td><td class="num">${esc(zl(p.base))}</td></tr>${p.allow.map(([n, v]) => `<tr><td>${esc(n)}</td><td class="num">${esc(zl(v))}</td></tr>`).join('')}<tr class="sum"><td>Brutto</td><td class="num">${esc(zl(cur.gross))}</td></tr><tr><td>Składki ZUS pracownika</td><td class="num">−${esc(zl(cur.zus))}</td></tr><tr><td>Składka zdrowotna</td><td class="num">−${esc(zl(cur.health))}</td></tr><tr><td>Zaliczka na podatek</td><td class="num">−${esc(zl(cur.pit))}</td></tr><tr><td>PPK (2% pracownika)</td><td class="num">−${esc(zl(cur.ppk))}</td></tr><tr class="sum"><td>Netto</td><td class="num">${esc(zl(cur.net))}</td></tr></tbody></table>
        <p class="hint">Wyliczenie uproszczone, tylko poglądowe. Dane fikcyjne.</p></section>
      <section class="panel"><h2 class="ph">${ico('trend')}Widełki i ścieżka rozwoju</h2><p>Grupa stanowisk <b>${esc(p.grade)}</b> · widełki ${esc(zl(p.band[0]))} – ${esc(zl(p.band[1]))}</p>
        <div class="hr-band"><i style="left:${(pos * 100).toFixed(1)}%"></i><span style="width:${(pos * 100).toFixed(1)}%"></span></div><div class="hr-band-l"><small>min</small><small>Twoja podstawa: ${Math.round(pos * 100)}% widełek</small><small>max</small></div>
        <h3 class="sev-h">Benefity</h3><ul class="hr-ben">${p.benefits.map((x) => `<li>${ico('check')}${esc(x)}</li>`).join('')}</ul></section></div>
    <section class="panel"><h2 class="ph">${ico('file')}Paski wypłat <span class="count">${slips.length}</span></h2><div class="hr-bars">${slips.slice().reverse().map((s) => `<div class="hr-bar" title="${esc(monthTitle(s.ym))}: netto ${esc(zl(s.net))}"><i style="height:${Math.max(6, (s.net / maxNet) * 100)}%"></i><small>${MON_SHORT[Number(s.ym.slice(5, 7)) - 1]}</small></div>`).join('')}</div>
      <div class="tbl-wrap"><table class="tbl hr-tbl"><thead><tr><th>Miesiąc</th><th>Wypłacono</th><th>Brutto</th><th>Premia</th><th>Potrącenia</th><th>Netto</th><th></th></tr></thead><tbody>${slips.map((s) => `<tr><td>${esc(monthTitle(s.ym))}</td><td>${esc(fmtShort(s.paid))}</td><td class="num">${esc(zl(s.gross))}</td><td class="num">${s.bonus ? esc(zl(s.bonus)) : '—'}</td><td class="num">${esc(zl(s.zus + s.health + s.pit + s.ppk))}</td><td class="num"><b>${esc(zl(s.net))}</b></td><td>${btn('hr-slip', `${ico('download')} Pobierz`, 'sm', `data-id="${who}" data-ym="${s.ym}"`)}</td></tr>`).join('')}</tbody></table></div></section></div>`;
}
async function hrDownload(name, text, mime) {
  let done = false;
  try { const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; if (dl) { await dl.save({ filename: name, data: text }); done = true; toast('Zapisano pasek wypłaty'); } } catch (e) { if (e && e.code === 'declined') return; }
  if (!done) { try { const url = URL.createObjectURL(new Blob([text], { type: mime })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Pobrano pasek wypłaty'); } catch (e) { toast('Nie udało się pobrać paska'); } }
}
A['hr-slip'] = (el) => {
  const who = el.dataset.id; if (!(hrMine(who) || isBoss())) return; const s = hrPayslips(who).find((x) => x.ym === el.dataset.ym); if (!s) return; const p = hrP(who);
  const row = (a, b) => `<tr><td>${esc(a)}</td><td style="text-align:right">${esc(b)}</td></tr>`;
  const html = `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Pasek wypłaty ${esc(s.ym)}</title><style>body{font:14px system-ui,sans-serif;max-width:520px;margin:30px auto;color:#222}h1{font-size:20px}table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #eee}.s td{font-weight:700;border-top:2px solid #6a4ce2}small{color:#777}</style><h1>Pasek wypłaty: ${esc(monthTitle(s.ym))}</h1><p>${esc(hrName(who))}<br><small>${esc(p.pos)} · ${esc(p.dept)}<br>Wypłacono: ${esc(fmtLong(s.paid))}</small></p><table>${row('Wynagrodzenie zasadnicze', zl(s.base))}${s.allow ? row('Dodatki', zl(s.allow)) : ''}${s.bonus ? row('Premia kwartalna', zl(s.bonus)) : ''}${s.sickCut ? row('Potrącenie za chorobowe', '−' + zl(s.sickCut)) : ''}<tr class="s"><td>Brutto</td><td style="text-align:right">${esc(zl(s.gross))}</td></tr>${row('Składki ZUS', '−' + zl(s.zus))}${row('Składka zdrowotna', '−' + zl(s.health))}${row('Zaliczka na podatek', '−' + zl(s.pit))}${row('PPK (2%)', '−' + zl(s.ppk))}<tr class="s"><td>Netto</td><td style="text-align:right">${esc(zl(s.net))}</td></tr></table><p><small>Dokument demonstracyjny z fikcyjnymi danymi, bez wartości prawnej.</small></p></html>`;
  hrDownload(`pasek-${s.ym}-${who}.html`, html, 'text/html');
};

/* ---------- Umowa i rozwój ---------- */
function hrDocsHTML(who) {
  const p = hrP(who); const t = todayStr(); const bhp = addDays(p.hired, 365 * 3 + 40); const med = addDays(t, 140 + (who.length * 9)); const chip = (d) => { const left = diffDays(d, t); return `<span class="tag tag-${left < 30 ? 'warn' : 'ok'}">ważne do ${esc(fmtShort(d))}${left < 30 ? ' (wkrótce)' : ''}</span>`; };
  const bhpD = (() => { let d = p.hired; while (d < t) d = addDays(d, 365 * 3); return d; })();
  const trainings = [['Szkolenie okresowe BHP', '2026-01-21', 0, 'Zakończone'], ['Warsztat: komunikacja w zespole', '2026-06-09', Math.round(p.trainUsed * 0.45), 'Zakończone'], ['Konferencja branżowa', '2026-10-27', Math.round(p.trainUsed * 0.55), 'Zakończone'], ['Szkolenie z analizy danych', '2027-01-14', 900, 'Zaplanowane']].filter((x) => p.trainUsed > 0 || x[0].includes('BHP'));
  const goals = [['Zrealizować badanie jesienne w 21 sieciach', 72], ['Raporty dla klientów w terminie ≥ 95%', 58], ['Rozwój kompetencji: mentoring dla nowej osoby', 40]];
  return `<div class="page-grid cols-2">
    <section class="panel"><h2 class="ph">${ico('briefcase')}Umowa i stanowisko</h2><dl class="facts"><div><dt>Stanowisko</dt><dd>${esc(p.pos)}</dd></div><div><dt>Dział</dt><dd>${esc(p.dept)}</dd></div><div><dt>Przełożony</dt><dd>${esc(p.manager)}</dd></div><div><dt>Rodzaj umowy</dt><dd>${esc(p.contract)}</dd></div><div><dt>Wymiar etatu</dt><dd>1/1</dd></div><div><dt>Zatrudniony od</dt><dd>${esc(fmtLong(p.hired))} (${esc(hrSeniority(who))})</dd></div><div><dt>Miejsce pracy</dt><dd>${esc(p.loc)}</dd></div><div><dt>Okres wypowiedzenia</dt><dd>${p.contract.includes('określony') ? '2 tygodnie' : '3 miesiące'}</dd></div></dl></section>
    <section class="panel"><h2 class="ph">${ico('file')}Dokumenty i badania</h2><ul class="hr-docs"><li><span>Badania lekarskie (okresowe)</span>${chip(med)}</li><li><span>Szkolenie BHP</span>${chip(bhpD)}</li><li><span>Umowa o pracę</span><span class="tag tag-ok">podpisana</span></li><li><span>Oświadczenie o poufności (NDA)</span><span class="tag tag-ok">podpisane</span></li><li><span>Zgoda na przetwarzanie danych (RODO)</span><span class="tag tag-ok">aktualna</span></li></ul><p class="hint">Dokumenty fikcyjne, bez plików do pobrania.</p></section>
    <section class="panel"><h2 class="ph">${ico('target')}Cele i ocena okresowa</h2><div class="hr-rate"><b>${p.rating.toFixed(1)}</b><span>/ 5<small>ostatnia ocena roczna (grudzień 2025)</small></span></div><ul class="hr-goals">${goals.map(([g, v]) => `<li><span>${esc(g)}</span>${meter(v)}<small>${v}%</small></li>`).join('')}</ul><p class="hint">Następna rozmowa oceniająca: 10 grudnia 2026.</p></section>
    <section class="panel"><h2 class="ph">${ico('star')}Szkolenia i budżet rozwojowy</h2><div class="hr-budget"><b>${esc(zl(p.trainUsed))}</b><span>wykorzystano z ${esc(zl(p.train))} w ${t.slice(0, 4)}</span></div>${meter(Math.min(100, (p.trainUsed / p.train) * 100))}<ul class="hr-train">${trainings.map(([n, d, c, st]) => `<li><span><b>${esc(n)}</b><small>${esc(fmtLong(d))}${c ? ' · ' + esc(zl(c)) : ''}</small></span><span class="tag tag-${st === 'Zakończone' ? 'ok' : 'acc'}">${st}</span></li>`).join('')}</ul></section></div>`;
}

/* ---------- Szef: zespół, wnioski, nieobecności, płace ---------- */
function hrConflictsOf(r) {
  const others = hrIds().filter((id) => id !== r.who && hrReqsOf(id).some((x) => x.status === 'approved' && x.from <= r.to && x.to >= r.from)).map(hrFirst);
  const meets = Object.values(S.meetings).filter((m) => m.date >= r.from && m.date <= r.to && (m.participants || []).includes(r.who) && !/stand-up|1:1/i.test(m.title)).sort((a, b) => a.date.localeCompare(b.date));
  const tasks = allTasks().filter((c) => !isCardClosed(c) && c.due && c.due >= r.from && c.due <= r.to && (c.members || []).includes(r.who) && taskPeriod(c) !== 'future');
  return { others, meets, tasks };
}
function hrTeamHTML() {
  const t = todayStr(); const pend = hrPendingAll(); const absent = hrAbsentOn(t); const ym = t.slice(0, 7);
  const monthDays = sum(hrIds(), (id) => hrReqsOf(id).filter((r) => r.status === 'approved' && r.from.slice(0, 7) <= ym && r.to.slice(0, 7) >= ym && r.type !== 'sick').reduce((a, r) => a + workdaysBetween(r.from < `${ym}-01` ? `${ym}-01` : r.from, r.to > `${ym}-31` ? `${ym}-31` : r.to), 0));
  const avgUsed = Math.round(sum(hrIds(), (id) => { const b = hrBalance(id); return ((b.used + b.planned) / b.total) * 100; }) / hrIds().length);
  const reqCards = pend.length ? pend.map((r) => { const m = LEAVE_TYPES[r.type] || {}; const b = hrBalance(r.who); const c = hrConflictsOf(r);
    return `<li class="hr-req"><div class="hr-req-h"><span>${avatar(r.who, 'sm')}</span><div><b>${esc(hrName(r.who))}</b><small>${esc(m.label)} · ${esc(hrFmtRange(r.from, r.to))} · ${r.days} ${plural(r.days, 'dzień roboczy', 'dni robocze', 'dni roboczych')}</small></div><span class="tag tag-acc">złożono ${esc(fmtShort(r.created))}</span></div>
      ${r.note ? `<p class="hr-note">${esc(r.note)}${r.deputy ? ` · zastępstwo: ${esc(hrFirst(r.deputy))}` : ''}</p>` : ''}
      <ul class="hr-facts"><li>${ico('sun')}Po zatwierdzeniu zostanie <b>${b.leftAfterPending}</b> z ${b.total} dni urlopu</li>${c.others.length ? `<li class="warn">${ico('warn')}W tym czasie nieobecni: ${esc(c.others.join(', '))}</li>` : ''}${c.meets.length ? `<li class="warn">${ico('calendar')}Spotkania w tym czasie: ${esc(c.meets.slice(0, 2).map((x) => `${x.title} (${fmtShort(x.date)})`).join('; '))}${c.meets.length > 2 ? ` i ${c.meets.length - 2} więcej` : ''}</li>` : ''}${c.tasks.length ? `<li class="warn">${ico('clock')}Terminy zadań: ${esc(c.tasks.slice(0, 2).map((x) => x.title.replace(/\s+—.*$/, '')).join('; '))}${c.tasks.length > 2 ? ` i ${c.tasks.length - 2} więcej` : ''}</li>` : ''}</ul>
      <div class="row gap wrap"><input class="hr-dn" id="hr-note-${r.id}" placeholder="Uwagi do decyzji (wymagane przy odrzuceniu)" maxlength="160" aria-label="Uwagi do decyzji">${btn('hr-approve', `${ico('check')} Zatwierdzam`, 'primary sm', `data-id="${r.id}"`)}${btn('hr-reject', 'Odrzucam', 'sm danger', `data-id="${r.id}"`)}</div></li>`; }).join('') : '';
  /* oś nieobecności: 6 tygodni od bieżącego poniedziałku */
  const gs = addDays(t, -dowIdx(t)); const days = Array.from({ length: 42 }, (_, i) => addDays(gs, i));
  const gantt = `<div class="hr-gantt" style="--n:42"><div class="hr-gh"><span></span>${days.map((d) => `<i class="${dowIdx(d) >= 5 ? 'we' : ''} ${d === t ? 'today' : ''}">${dowIdx(d) === 0 ? `<b>${parseYmd(d).getDate()}</b><small>${MON_SHORT[parseYmd(d).getMonth()]}</small>` : ''}</i>`).join('')}</div>${hrIds().map((id) => `<div class="hr-gr"><span><b>${esc(hrFirst(id))}</b></span>${days.map((d) => { const s = hrStatusOn(id, d); const pe = hrReqsOf(id).some((r) => r.status === 'pending' && r.from <= d && r.to >= d); return `<i class="${dowIdx(d) >= 5 ? 'we' : ''} ${d === t ? 'today' : ''} ${s === 'off' ? 'off' : s === 'sick' ? 'sick' : s === 'hol' ? 'hol' : ''} ${pe ? 'pend' : ''}" title="${esc(hrName(id) + ', ' + fmtShort(d) + ': ' + (pe ? 'wniosek oczekuje' : (WORK_MODES[s] || ['—'])[0]))}"></i>`; }).join('')}</div>`).join('')}</div><ul class="legend inline"><li><i style="background:#ee7fac"></i>urlop</li><li><i style="background:#dc3c3d"></i>L4</li><li><i style="background:repeating-linear-gradient(135deg,#f2a600 0 3px,#fff 3px 6px)"></i>wniosek czeka</li><li><i style="background:#d9d1ee"></i>święto</li></ul>`;
  const upcoming = hrReqs().filter((r) => r.status === 'approved' && r.to >= t).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 8);
  const rows = hrIds().map((id) => { const p = hrP(id); const b = hrBalance(id); const s = hrStatusOn(id, t); return `<tr class="trow" data-act="hr-who" data-id="${id}" tabindex="0" data-enter="hr-who"><td><div class="ct-in">${avatar(id, 'sm')}<span class="t-text">${esc(hrName(id))}</span></div></td><td>${esc(p.pos)}</td><td>${esc(hrSeniority(id))}</td><td>${b.left} / ${b.total}</td><td>${s === 'weekend' || s === 'hol' ? '<span class="muted">—</span>' : hrModeChip(s)}</td><td class="num">${esc(zl(p.base + sum(p.allow, (a) => a[1])))}</td></tr>`; }).join('');
  const totalGross = sum(hrIds(), (id) => { const p = hrP(id); return p.base + sum(p.allow, (a) => a[1]); }); const maxG = Math.max(...hrIds().map((id) => hrP(id).base + sum(hrP(id).allow, (a) => a[1])), 1);
  return `<div class="hr"><div class="page-grid">
    <div class="tiles"><div class="tile ${pend.length ? 'acc' : ''}"><span class="tile-t">Wnioski do zatwierdzenia</span><b class="tile-v">${pend.length}</b><small>${pend.length ? 'czekają na Twoją decyzję' : 'brak oczekujących'}</small></div>
      <div class="tile"><span class="tile-t">Dziś nieobecni</span><b class="tile-v">${absent.length}</b><small>${absent.length ? esc(absent.map(hrFirst).join(', ')) : 'cały zespół w pracy'}</small></div>
      <div class="tile"><span class="tile-t">Dni urlopu w tym miesiącu</span><b class="tile-v">${monthDays}</b><small>suma w zespole</small></div>
      <div class="tile"><span class="tile-t">Wykorzystanie urlopów</span><b class="tile-v">${avgUsed}%</b><small>średnio wg puli rocznej</small></div></div>
    ${pend.length ? `<section class="panel"><h2 class="ph">${ico('gavel')}Wnioski urlopowe do zatwierdzenia <span class="count">${pend.length}</span></h2><ul class="hr-reqs">${reqCards}</ul></section>` : ''}
    <section class="panel"><h2 class="ph">${ico('calendar')}Kalendarz nieobecności zespołu <small>6 tygodni</small></h2>${gantt}<ul class="hr-uplist">${upcoming.map((r) => `<li><span class="hr-dot" style="background:${(LEAVE_TYPES[r.type] || {}).color}"></span><b>${esc(hrFirst(r.who))}</b> ${esc(hrFmtRange(r.from, r.to))} <small>${esc((LEAVE_TYPES[r.type] || {}).label)}</small></li>`).join('')}</ul></section>
    <section class="panel"><h2 class="ph">${ico('users')}Zespół <small>kliknij osobę, aby zobaczyć kartę kadrową</small></h2><div class="tbl-wrap"><table class="tbl hr-tbl"><thead><tr><th>Osoba</th><th>Stanowisko</th><th>Staż</th><th>Urlop (zostaje / pula)</th><th>Dziś</th><th>Brutto / mies.</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="row gap pt">${btn('hr-who', `${ico('user')} Moje dane kadrowe`, 'sm', 'data-id="boss"')}</div></section>
    <section class="panel"><h2 class="ph">${ico('coin')}Koszty płac <small>dane poufne</small></h2><ul class="hr-pay">${hrIds().map((id) => { const g = hrP(id).base + sum(hrP(id).allow, (a) => a[1]); return `<li><span>${esc(hrFirst(id))}</span><span class="hr-pbar"><i style="width:${(g / maxG) * 100}%"></i></span><b>${esc(zl(g))}</b></li>`; }).join('')}</ul><p class="hr-total">Razem brutto miesięcznie: <b>${esc(zl(totalGross))}</b> · koszt pracodawcy ok. <b>${esc(zl(totalGross * 1.2048))}</b></p></section>
  </div></div>`;
}
K['hr-who'] = (el) => A['hr-who'](el);
function hrDecide(id, status) {
  const r = hrReqs().find((x) => x.id === id); if (!r || r.status !== 'pending' || !isBoss()) return; const note = (($(`#hr-note-${id}`) || {}).value || '').trim();
  if (status === 'rejected' && !note) { const i = $(`#hr-note-${id}`); if (i) i.focus(); toast('Dodaj krótkie uzasadnienie odrzucenia.'); return; }
  if (status === 'approved' && LEAVE_TYPES[r.type].balance && hrBalance(r.who, Number(r.from.slice(0, 4))).leftAfterPending < 0) { toast('Pracownik nie ma wystarczającej liczby dni urlopu.'); return; }
  Object.assign(r, { status, decidedAt: todayStr(), decisionNote: note }); commit(); toast(`${hrName(r.who)}: wniosek ${status === 'approved' ? 'zatwierdzony' : 'odrzucony'}`);
}
A['hr-approve'] = (el) => hrDecide(el.dataset.id, 'approved'); A['hr-reject'] = (el) => hrDecide(el.dataset.id, 'rejected');
