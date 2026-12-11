'use strict';
/* Menedżerski Panel Zarządzania — Zespół, Karta projektu */

function renderTeamView() {
  const st = taskStats(); const avg = sum(st.byMember, (x) => x.open) / Math.max(1, st.byMember.length);
  const maxOpen = Math.max(1, ...st.byMember.map((x) => x.open));
  const cards = st.byMember.map((x) => {
    const m = x.m; const mine = sortBy(st.open.filter((c) => (c.members || []).includes(m.id)), (c) => (c.due || '9999') + norm(c.title));
    const load = x.open > avg * 1.25 ? ['high', 'Wysokie obciążenie'] : x.open < avg * 0.75 ? ['low', 'Niskie obciążenie'] : ['mid', 'Typowe obciążenie'];
    const risksOwned = risksSorted().filter((r) => r.status !== 'closed' && (r.owners || []).includes(m.id));
    return `<section class="panel person">
      <header class="person-h">${avatar(m.id)}<div class="grow"><h3>${esc(m.name)}</h3><small class="muted">${esc(m.role || '')}</small><small class="muted block">${ico('lock')} ${usesDefaultPw(m.id) ? 'hasło domyślne' : 'hasło własne'}</small></div><span class="load load-${load[0]}">${load[1]}</span></header>
      <div class="p-stats"><div><b>${x.open}</b><small>otwarte</small></div><div class="${x.overdue ? 'bad' : ''}"><b>${x.overdue}</b><small>po terminie</small></div><div><b>${x.done}</b><small>zakończone</small></div><div><b>${risksOwned.length}</b><small>${plural(risksOwned.length, 'ryzyko', 'ryzyka', 'ryzyk')}</small></div></div>
      ${meter((x.open / maxOpen) * 100, x.overdue ? 'bad' : '')}
      <ul class="p-tasks">${mine.slice(0, 6).map((c) => `<li><button data-act="open-card" data-card="${c.id}"><span class="t-text">${esc(c.title)}</span><span class="pt-r">${c.due ? `<span class="due due-${dueState(c)}">${ico('clock')}${fmtShort(c.due)}</span>` : ''}<span class="dot tone-${cardTone(c)}" title="${esc((S.lists[c.listId] || {}).title || '')}"></span></span></button></li>`).join('') || '<li class="muted">Brak otwartych zadań.</li>'}${mine.length > 6 ? `<li><button class="lnk" data-act="person-tasks" data-id="${m.id}">Pokaż wszystkie ${mine.length}</button></li>` : ''}</ul>
      <div class="row gap pt">${btn('new-task', `${ico('plus')} Zleć zadanie`, 'sm', `data-member="${m.id}"`)}${btn('person-tasks', 'Wszystkie zadania', 'sm', `data-id="${m.id}"`)}${btn('pw-reset', 'Reset hasła', 'sm', `data-id="${m.id}"`)}</div>
      <div class="row gap pt"><button class="btn sm wide-btn" data-act="preview-start" data-id="${m.id}" title="Zobacz panel tak, jak widzi go ${esc(m.name.split(' ')[0])}. Tylko do odczytu, bez logowania na jej konto.">${ico('eye')} Zobacz widok osoby (tylko odczyt)</button></div></section>`;
  }).join('');
  const orphans = st.open.filter((c) => !(c.members || []).length);
  const bossTasks = sortBy(st.open.filter((c) => (c.members || []).includes('boss')), (c) => (c.due || '9999') + norm(c.title));
  const bossPanel = `<section class="panel"><h2 class="ph">${avatar('boss', 'xs')}Szef: zadania nadzorcze <span class="count">${bossTasks.length}</span><button class="lnk right" data-act="person-tasks" data-id="boss">Wszystkie ${ico('arrow')}</button></h2>
    <p class="hint">Kontrola pracy zespołu i decyzje kierownicze. Terminy tych zadań i rozmowy 1:1 z każdą osobą widać w harmonogramie.</p>
    <ul class="p-tasks wide">${bossTasks.map((c) => `<li><button data-act="open-card" data-card="${c.id}"><span class="t-text">${esc(c.title)}${c.series ? ` <small class="muted">↻ ${esc(c.series.label || '')}</small>` : ''}</span><span class="pt-r">${c.due ? `<span class="due due-${dueState(c)}">${ico('clock')}${fmtShort(c.due)}</span>` : ''}<span class="dot tone-${cardTone(c)}" title="${esc((S.lists[c.listId] || {}).title || '')}"></span></span></button></li>`).join('') || '<li class="muted">Brak otwartych zadań nadzorczych.</li>'}</ul></section>`;
  return `<div class="page-grid"><div class="lead-row"><p class="lead">Obciążenie liczone jest z otwartych zadań. Kryterium wiarygodnego statusu wymaga, żeby każde aktywne zadanie miało właściciela. Przycisk „Zobacz widok osoby” pokazuje panel tak, jak widzi go dana osoba (tylko do odczytu, bez logowania na jej konto).</p>${btn('member-add-open', `${ico('userplus')} Dodaj osobę`, 'sm')}</div>
    <div class="people">${cards}</div>
    ${bossPanel}
    ${orphans.length ? `<section class="panel"><h2 class="ph">${ico('warn')}Zadania bez właściciela <span class="count">${orphans.length}</span></h2><ul class="p-tasks wide">${orphans.map((c) => `<li><button data-act="open-card" data-card="${c.id}"><span class="t-text">${esc(c.title)}</span><span class="pt-r">${c.due ? `<span class="due due-${dueState(c)}">${ico('clock')}${fmtShort(c.due)}</span>` : ''}<span class="tag tag-warn">przypisz</span></span></button></li>`).join('')}</ul></section>` : ''}</div>`;
}
A['person-tasks'] = (el) => { Object.assign(ui.tf, { q: '', status: '', member: el.dataset.id, due: '', label: '', phase: '', period: 'now', group: 'status' }); closePop(); setView('tasks'); };

/* Wymagania MVP (Etap 4): lista z D.meta.requirements. Status „Zatwierdzone”
   nadaje dopiero decyzja Szefa na karcie „Zakres MVP i kryteria odbioru”
   (widok Do decyzji); do tego czasu wszystko jest „Do zatwierdzenia”. */
const REQ_PRIO = { Must: 'Musi', Should: 'Powinno', Could: 'Może', 'Won’t': 'Nie będzie' };
function requirementsHTML() {
  const req = S.meta.requirements || { rows: [] };
  const rows = req.rows || [];
  if (!rows.length) return '';
  const approved = rows.filter((r) => r.status === 'approved').length;
  return `<section class="panel wide"><h2 class="ph">${ico('list')}Wymagania MVP <span class="count">${approved}/${rows.length} zatwierdzonych</span></h2>
    <p class="hint">${esc(req.note || '')}</p>
    <table class="tbl"><thead><tr><th>Wymaganie</th><th>Priorytet (MoSCoW)</th><th>Kryteria akceptacji</th><th>Status</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td><b>${esc(r.title)}</b></td><td><span class="tag">${esc(r.priority)} · ${esc(REQ_PRIO[r.priority] || r.priority)}</span></td><td>${esc(r.acceptance || '')}</td><td>${r.status === 'approved' ? '<span class="tag tag-ok">Zatwierdzone</span>' : '<span class="tag tag-warn">Do zatwierdzenia</span>'}</td></tr>`).join('')}
    </tbody></table>
    <div class="row gap pt">${btn('goto-view', `${ico('gavel')} Decyzja o zatwierdzeniu zakresu`, 'sm', 'data-v="decisions"')}</div></section>`;
}

function renderProjectView() {
  const pj = project(); const b = mainBoard();
  const brief = briefCards(); const costs = costCards();
  const lst = (arr) => `<ul class="ticks">${arr.map((t, i) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<div class="page-grid cols-2">
    <section class="panel wide"><h2 class="ph">${esc(pj.title || pj.name || PROJECT_NAME)}</h2>
      <p class="proj-goal">${esc(pj.goal || '')}</p>
      <dl class="facts">${(pj.facts || []).map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}<div><dt>Osoby</dt><dd>${members().map((m) => esc(m.name)).join(', ')}</dd></div></dl></section>
    <section class="panel"><h2 class="ph">${ico('check')}Zakres MVP</h2>${lst(pj.scopeIn || [])}</section>
    <section class="panel"><h2 class="ph">${ico('x')}Poza MVP</h2>${lst(pj.scopeOut || [])}</section>
    ${requirementsHTML()}
    <section class="panel wide"><h2 class="ph">Założenia projektu</h2>
      <div class="brief">${brief.map((c) => `<button class="brief-c" data-act="open-card" data-card="${c.id}"><b>${esc(c.title)}</b>${c.desc ? `<div class="rich">${rich(c.desc)}</div>` : ''}${(c.attachments || []).length ? `<small class="muted">${ico('clip')} ${c.attachments.map((a) => esc(a.name) + (a.url ? '' : ' (brak pliku)')).join(', ')}</small>` : ''}</button>`).join('')}</div></section>
    ${costs.length ? `<section class="panel wide"><h2 class="ph">Dokumenty kosztorysu</h2><div class="brief">${costs.map((c) => `<button class="brief-c" data-act="open-card" data-card="${c.id}"><b>${esc(c.title)}</b>${c.desc ? `<div class="rich">${rich(c.desc)}</div>` : ''}${(c.attachments || []).length ? `<small class="muted">${ico('clip')} ${c.attachments.map((a) => esc(a.name) + (a.url ? '' : ' (brak pliku)')).join(', ')}</small>` : ''}</button>`).join('')}</div></section>` : ''}
  </div>`;
}
