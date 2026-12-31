'use strict';
/* The tester checklist: one screen for any app that is still being tested. Optional. Copy it as it is.
   Part of the shared kit: never edit it inside an app. Needs "testing: true" in version.js, and a list for every version in checks.js.
   Marks stay on the device. An issue is sent only when feedback is turned on. Otherwise it is kept as a note here. */
self.Beta = (() => {
  const { ACTIONS, $, open, icon, store, row, esc, say, toast, queue, sendBox, sheet, whenClosed, MARK } = Kit;
  const on = () => APP.testing === true && !!APP.tests;
  const marks = () => store.get('beta') || {}, key = (version, id) => `${version}/${id}`, list = version => APP.tests?.[version] || [];
  const versions = () => (on() ? APP.notes.map(n => n.version).filter(v => list(v).length) : []);
  const plain = text => text.replace(/<\/?b>/g, '');
  let shown = null;

  function count(version) {
    const all = marks(), c = { good: 0, issue: 0, of: list(version).length };
    for (const [id] of list(version)) { const m = all[key(version, id)]; if (m) c[m.s]++; }
    return { ...c, left: c.of - c.good - c.issue };
  }
  const left = () => versions().reduce((n, v) => n + count(v).left, 0);
  const leftText = () => { const n = left(); return n ? `${n} left to try` : 'Everything has been tried. Thank you!'; };
  function tally(version) { const c = count(version); return c.good === c.of ? 'All good' : `${c.good} of ${c.of} good${c.issue ? `, ${c.issue} ${c.issue === 1 ? 'issue' : 'issues'}` : ''}`; }

  function item(version, [id, what, want]) {
    const m = marks()[key(version, id)] || {}, data = `data-v="${esc(version)}" data-i="${esc(id)}"`, name = `<span class="sr">: ${plain(what)}</span>`;
    const state = { good: 'Marked good.', issue: 'Issue noted.' }[m.s] || 'Not tested yet.';
    return `<li class="chk${m.s ? ` is-${esc(m.s)}` : ''}" id="chk-${esc(version)}-${esc(id)}" data-read="${esc(`${plain(what)} ${plain(want)} ${state}`)}"><p>${what}</p><p class="soft small">${want}</p>${m.s === 'issue' && m.said ? `<p class="small"><b>You reported:</b> ${esc(m.said)}</p>` : ''}
      <div class="pair"><button class="btn" type="button" ${MARK}="betagood" ${data} aria-pressed="${m.s === 'good'}">${icon('tick')}<span>${m.s === 'issue' ? 'Works now' : 'Looks good'}${name}</span></button><button class="btn" type="button" ${MARK}="betabad" ${data} aria-pressed="${m.s === 'issue'}">${icon('flag')}<span>${m.s === 'issue' ? 'Add more' : 'Issue'}${name}</span></button></div></li>`;
  }
  function block(version) {
    const note = APP.notes.find(n => n.version === version);
    return `<details name="beta" data-v="${esc(version)}" ${version === shown ? 'open' : ''}><summary><span class="grow">Version ${esc(version)}${version === APP.version ? ' <span class="fresh">Newest</span>' : ''}</span><small class="tally">${tally(version)}</small></summary><p class="soft small">${esc(note.main)}</p><ul class="chks">${list(version).map(c => item(version, c)).join('')}</ul></details>`;
  }
  function show(version, to) {
    const all = versions(); if (!all.length) return;
    shown = version || shown || all.find(v => count(v).left) || all[0];
    open('Tester checklist', `<p>Try each thing, then tap <b>Looks good</b> or <b>Issue</b>. Do as many as you like, in any order. Your marks are kept on this device.</p><p id="betaleft" class="ver">${leftText()}</p>${all.map(block).join('')}`, 'Done');
    for (const d of sheet.querySelectorAll('details[data-v]')) d.addEventListener('toggle', () => { if (d.open) shown = d.dataset.v; });
    if (to) document.getElementById(to)?.scrollIntoView({ block: 'center' });
  }
  function mark(version, id, m) {
    const all = marks(); if (m) all[key(version, id)] = m; else delete all[key(version, id)];
    if (!store.set('beta', all)) toast(Kit.CANT_SAVE);
  }

  ACTIONS.beta = () => show();
  ACTIONS.betanew = () => { $('#update').innerHTML = ''; show(APP.version); };
  ACTIONS.betagood = button => {
    const { v, i } = button.dataset, off = marks()[key(v, i)]?.s === 'good', el = document.getElementById(`chk-${v}-${i}`);
    mark(v, i, off ? null : { s: 'good', in: APP.version });
    el.outerHTML = item(v, list(v).find(c => c[0] === i)); // changes one item in place, so the list never jumps
    $(`details[data-v="${v}"] .tally`, sheet).textContent = tally(v); $('#betaleft').textContent = leftText();
    $(`[${MARK}=betagood]`, document.getElementById(`chk-${v}-${i}`)).focus({ preventScroll: true }); say(off ? 'Not tested yet' : 'Marked good');
  };
  ACTIONS.betabad = button => {
    const { v, i } = button.dataset, check = list(v).find(c => c[0] === i), back = () => show(v, `chk-${v}-${i}`), sends = !!APP.inbox;
    open('Report an issue', `<form id="bi"><p class="soft">Version ${esc(v)}</p><p>${check[1]}</p><p class="soft small">${check[2]}</p><label class="field">What happened?<textarea name="said" rows="4" maxlength="700" placeholder="What you saw, and what you expected"></textarea></label><p class="err" role="alert"></p><button class="btn main" type="submit">${sends ? 'Send the issue' : 'Save the issue'}</button><p class="soft small">${sends ? 'Sends this test, your words and the app’s version. No name or email.' + (APP.lastingNumber === false ? '' : ' It has the same random number as your other feedback.') : 'Feedback isn’t set up yet, so this stays on this device.'}</p></form>`, 'Back to the checklist');
    whenClosed(() => setTimeout(back));
    const form = $('#bi'), problem = $('.err', form);
    form.addEventListener('submit', async event => {
      event.preventDefault(); const said = form.elements.said.value.trim().slice(0, 700);
      if (!said) { problem.textContent = 'Write a few words about what happened.'; form.elements.said.focus(); return; }
      if (sends && !queue({ kind: 'Problem', comment: `Test for version ${v}: ${plain(check[1])}\nWhat happened: ${said}`.slice(0, 1000) })) { problem.textContent = Kit.CANT_SAVE; return; }
      mark(v, i, { s: 'issue', in: APP.version, said: said.slice(0, 200) });
      if (!sends) { back(); toast('Saved on this device.'); return; }
      Working.show('Sending the issue…'); const waiting = await sendBox(); back(); Working.done(waiting ? 'Saved. It will be sent later, by itself.' : 'Sent. Thank you for testing!');
    });
  };

  return {
    on, left,
    menu: () => (on() ? row('tick', 'Tester checklist', 'beta', left() ? `${left()} to try` : 'All tried') : ''),
    button: () => (on() && list(APP.version).length ? `<button class="btn" type="button" ${MARK}="betanew">What to test</button>` : '')
  };
})();
