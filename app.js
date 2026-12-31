'use strict';
/* The starter app: a simple list. Replace this file with your own app, and keep the pieces you need.
   Each part marked "Optional" can be removed on its own. See "What is optional" in docs/architecture.md. */
{
  const { $, esc, ACTIONS, open, allSafe, close, ask, row, toast, say, icon, store, talkBtn } = Kit; // the shared kit. See docs/kit.md
  const data = Data.create(Model, { appVersion: APP.version });
  const main = $('#app');
  const voting = !!APP.inbox && typeof Vote === 'object'; // Optional: voting needs vote.js and a feedback address
  let loaded = data.load(), state = loaded.state;

  // Builds page parts from plain text. What people type is always added this way, never as HTML.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) if (name in node) node[name] = value; else node.setAttribute(name, value);
    node.append(...children);
    return node;
  }
  const things = n => `${n} ${n === 1 ? 'thing' : 'things'}`;
  const when = at => new Date(at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

  function save() {
    if (data.save(state)) return true;
    if (data.locked === 'newer') toast('This app was updated in another window. Reload this one, so nothing is lost.');
    else toast('This device wouldn’t save that. Save a backup file from the menu, and check that private browsing is off.');
    return false;
  }

  /* ---------- Screens ---------- */
  // A picture for feedback covers everything, except parts marked data-safe. Mark only the app's own fixed words, never anything people type.
  const header = () => `<header class="top" data-safe><b>${esc(APP.name)}</b>${talkBtn()}<button type="button" data-do="help" aria-label="Help">${icon('help')}</button><button type="button" data-do="menu" aria-label="Menu">${icon('more')}</button></header>`;

  function draw() {
    if (!state) { drawTrouble(); return; }
    main.innerHTML = `${header()}<main id="main"><div class="titled"><h1 tabindex="-1" data-safe>My list</h1><button class="rd" type="button" data-do="read" aria-label="Read this screen aloud">${icon('aloud')}</button></div>
      <form id="add"><label class="sr" for="new">Add to the list</label><input id="new" maxlength="${Model.LONGEST}" placeholder="Add to the list" autocomplete="off" enterkeyhint="done"><button class="btn main" type="submit" data-safe>Add</button></form>
      <p id="left" class="soft"></p><ul id="items"></ul></main>`;
    $('#add').addEventListener('submit', add);
    drawItems();
  }

  function drawItems() {
    const list = $('#items'), left = state.items.filter(i => !i.done).length;
    $('#left').textContent = !state.items.length ? 'Nothing here yet. Add the first thing above.' : left ? `${things(left)} left to do` : 'All done!';
    list.replaceChildren(...state.items.map(item => {
      const box = el('input', { type: 'checkbox', checked: item.done });
      box.addEventListener('change', () => { item.done = box.checked; save(); drawItems(); $(`[data-item="${item.id}"] input`)?.focus(); });
      const remove = el('button', { type: 'button', className: 'bin', 'aria-label': `Delete ${item.text}` });
      remove.innerHTML = icon('bin');
      remove.addEventListener('click', () => ask('Delete this?', item.text, 'Delete', () => { state.items = state.items.filter(i => i !== item); save(); drawItems(); $('h1').focus(); toast('Deleted.'); }, { danger: true }));
      return el('li', { 'data-item': item.id, 'data-read': `${item.text}. ${item.done ? 'Done.' : ''}` }, el('label', {}, box, el('span', { textContent: item.text })), remove);
    }));
  }

  function add(event) {
    event.preventDefault();
    const field = $('#new'), text = Model.clean(field.value);
    if (!text) { say('Type something first.'); field.focus(); return; }
    if (state.items.length >= Model.MOST) { toast('The list is full. Delete something first.'); return; }
    state.items.push(Model.newItem(text));
    if (save()) field.value = ''; else state.items.pop();
    drawItems(); field.focus();
  }

  /* ---------- When saved information can't be used ---------- */
  // The original is still on the device, and saving is off, so nothing here can harm it.
  function drawTrouble() {
    const newer = loaded.status === 'newer', blocked = loaded.status === 'unavailable';
    const [title, text] = newer ? ['This app needs an update', 'Your list was saved by a newer version. It’s safe, and this version won’t change it.']
      : blocked ? ['This browser won’t let the app save', 'Private browsing or a browser setting is blocking it. Turn that off, then open the app again.']
        : ['Your list needs attention', 'The app couldn’t read what’s saved here. It hasn’t been changed or deleted.'];
    main.innerHTML = `${header()}<main id="main" class="trouble" data-safe><h1 tabindex="-1">${title}</h1><p>${text}</p>
      ${newer ? '<button class="btn main" type="button" data-do="check">Check for an update</button>' : ''}
      ${blocked ? '' : '<button class="btn" type="button" data-do="saveraw">Save a copy of what’s here</button>'}
      ${newer || blocked ? '' : `<button class="btn main" type="button" data-do="backups">Bring back a backup</button><button class="btn" type="button" data-do="setaside">Start a new list</button>`}</main>`;
  }
  ACTIONS.saveraw = () => { Kit.saveFile(data.raw() ?? '', fileName('saved-as-is'), 'text/plain'); toast('Saved. Keep that file in case it’s needed.'); };
  ACTIONS.setaside = () => ask('Start a new list?', 'What’s saved now is kept on this device as an earlier copy.', 'Start a new list', () => put(Model.fresh(), 'set-aside', 'You have a new list.'));

  /* ---------- Backup ---------- */
  const fileName = word => { const d = new Date(); return `${APP.id}-${word}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; };

  function put(next, why, done) {
    try { state = data.replace(next, why); loaded = { status: 'ok', state }; close(); draw(); $('h1').focus(); toast(done); } catch (error) { close(); Working.fail(error.message); }
  }

  ACTIONS.backups = () => {
    const kept = data.copies(), WHY = { upgrade: 'before an update', restore: 'before a backup was brought back', 'set-aside': 'when a new list was started' };
    open('Backup', `<p>Your list is only on this device. Save a backup file now and then, and before you change phones.</p>
      ${state ? '<button class="btn main" type="button" data-do="backup">Save a backup file</button>' : ''}
      <label class="btn filel">Bring back a backup file<input id="pick" type="file" accept=".json,application/json"></label>
      ${kept.length ? `<h3>Earlier copies on this device</h3><ul class="copies" data-private>${kept.map(c => `<li><span>${esc(when(c.at))}, ${WHY[c.why] || 'saved copy'}</span><button class="btn" type="button" data-do="bringback" data-key="${esc(c.key)}">Bring back<span class="sr"> the copy from ${esc(when(c.at))}</span></button></li>`).join('')}</ul>` : ''}
      <button class="btn bad" type="button" data-do="erase">Erase everything</button>`);
    allSafe();
    $('#pick').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      try {
        if (file.size > 40 * 1024 * 1024) throw new Data.DataError('large', 'That file is too large to be a backup from this app.');
        const found = data.readBackup(await file.text()), made = Date.parse(found.made);
        ask('Bring back this backup?', `It has ${things(found.state.items.length)}${made ? `, saved ${when(made)}` : ''}. ${state ? `It replaces the ${things(state.items.length)} here now. ` : ''}A copy of what’s here now is kept first.`, 'Bring it back', () => put(found.state, 'restore', 'Your backup is back.'));
      } catch (error) { event.target.value = ''; Working.fail(error instanceof Data.DataError ? error.message : 'That file couldn’t be opened.'); }
    });
  };
  ACTIONS.backup = () => { Kit.saveFile(data.backup(state), fileName('backup')); close(); toast('Backup file made. Check your downloads.'); };
  ACTIONS.bringback = button => {
    try {
      const found = data.readCopy(button.dataset.key);
      ask('Bring back this copy?', `It has ${things(found.items.length)}. A copy of what’s here now is kept first.`, 'Bring it back', () => put(found, 'restore', 'Your earlier copy is back.'));
    } catch (error) { Working.fail(error.message); }
  };
  ACTIONS.erase = () => ask('Erase everything?', 'Your list and its earlier copies on this device will be gone. This can’t be undone unless you saved a backup file.', 'Erase everything', () => { state = data.eraseEverything(); loaded = { status: 'new', state }; draw(); toast('Everything was erased.'); }, { danger: true });

  /* ---------- Menu ---------- */
  ACTIONS.menu = () => { open('Menu', `<div class="menu">${self.Beta?.menu() ?? ''}${APP.looks ? row('look', 'Colors and text size', 'look') : ''}${row('save', 'Backup', 'backups')}${row('talk', 'Feedback', 'feedback')}${voting ? Vote.mark(row('talk', 'Vote on ideas', 'vote')) : ''}${APP.share ? row('share', 'Share', 'share') : ''}${row('phone', 'Put it on your phone', 'install')}${row('news', 'What’s new', 'news')}${APP.more ? row('apps', 'More of our apps', 'apps') : ''}${row('lock', 'Privacy', 'privacy')}${row('info', 'About this app', 'credits')}</div>`); allSafe(); };

  ACTIONS.privacy = () => { open('Privacy', `<p>Your list, settings and earlier copies stay on this device. There is no account, no advertising and no tracking.</p><p>${APP.inbox ? 'If you send feedback, it includes your stars, your comment, the app’s version and, if you leave the box checked, the screen you were on. A picture of the screen goes only if you tick its box, with your words covered. Feedback never includes your list, a name or an email.' + (APP.lastingNumber === false ? '' : ' A random number shows which messages came from the same device.') + (voting ? ` ${Vote.privacy}` : '') : 'Nothing you enter is sent anywhere.'}</p><p>Like any website, the company that hosts the app’s files can see that a device asked for them.</p><p>Clearing the browser’s data erases your list, so save a backup file now and then.</p>`); allSafe(); };

  /* ---------- Help and the first-use walkthrough ---------- */
  const HELP = [
    ['Add and check off', ['Type in <b>Add to the list</b> and tap <b>Add</b>. Tap an item to check it off, and tap it again to undo that.', 'The bin deletes an item. It asks first.']],
    ['Keep your list safe', ['Your list is only on this device. Tap <b>Menu</b>, then <b>Backup</b>, to save a backup file.', 'The app keeps up to three earlier copies by itself: before an update changes how the list is saved, and before a backup is brought back.']],
    ['Use it without a signal', ['After you’ve opened the app once with a signal, it works without one.']],
    ['Updates', ['A message shows when an update is ready. Nothing changes while the app is open unless you tap <b>Update now</b>.', 'If you choose <b>Later</b>, the update may finish after you close the app. The app then says which version you have.']],
    ['The Back button', ['Your phone’s Back button closes what’s open. If you typed something there, it asks first. On the main screen, press it twice to leave.']],
    ...(APP.inbox ? [['Feedback', ['Tap the speech bubble on any screen. It opens on top, so you don’t lose your place.']]] : []),
    ...(voting ? [Vote.topic('Open <b>Menu</b>, then <b>Vote on ideas</b>.')] : []),
    ['Colors, text size and read aloud', ['Tap <b>Menu</b>, then <b>Colors and text size</b>. For light and dark, <b>System</b> follows your phone.', 'The letter A with sound waves reads the screen to you. It only shows if your device has its own voice.']],
    ...(self.Beta?.on() ? [['Testing', ['This app is still being tested. Tap <b>Menu</b>, then <b>Tester checklist</b>, to see what to try.']]] : [])
  ];
  ACTIONS.help = () => { Kit.help(HELP, row('walk', 'Show me around', 'walk')); allSafe(); };

  const STEPS = [
    ['Welcome', 'This is a simple list. It takes about a minute to look around.'],
    ['Add and check off', 'Type something at the top and tap Add. Tap an item when it’s done.'],
    ['It stays with you', 'Your list is kept on this device and works without a signal. Save a backup file from the menu now and then.'],
    ['Need a hand?', 'The question mark opens Help. The three dots open the menu.']
  ];
  function walk(n) {
    const last = n === STEPS.length - 1;
    open(STEPS[n][0], `<p class="soft small">Step ${n + 1} of ${STEPS.length}</p><p>${STEPS[n][1]}</p>${last ? '' : `<button class="btn main" type="button" data-do="walkto" data-n="${n + 1}">Next</button>`}${n ? `<button class="btn" type="button" data-do="walkto" data-n="${n - 1}">Back</button>` : ''}`, last ? 'Start' : 'Skip');
    allSafe(); Kit.whenClosed(() => store.set('walked', true));
  }
  ACTIONS.walk = () => walk(0);
  ACTIONS.walkto = button => walk(Number(button.dataset.n));

  /* ---------- Start ---------- */
  // Words about the app, never the person, that can go with feedback.
  APP.context = () => (state ? 'Screen: My list' : 'Screen: My list needs attention');

  // Another window changed the list. Show the newest one, so an old copy is never saved over it.
  addEventListener('storage', event => {
    if (event.key !== data.KEY && event.key !== null) return;
    loaded = data.load(); state = loaded.state;
    if (state && $('#items')) drawItems(); else draw(); // keeps anything half typed
  });

  draw();
  // The phone's Back button. This app has one screen, so back() has nowhere to go. An app with more goes back one, or pauses a game.
  if (typeof Back === 'object') Back.start({ back: () => false, depth: () => 1 });
  Kit.startUpdates();
  if (loaded.status === 'upgraded') toast('Your list was updated for this version. A copy from before is in Backup.');
  if (state && !store.get('walked')) walk(0);
  // Asks the browser not to clear this app's information when space runs low. It may say no.
  navigator.storage?.persist?.().catch(() => {});
}
