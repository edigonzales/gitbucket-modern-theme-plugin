$(function () {
  const host = document.querySelector('#editor');
  const editor = host?.env?.editor;
  const submit = document.querySelector('#commitButton');
  const form = submit?.form;
  const name = form?.querySelector('#newFileName');
  const panel = submit?.closest('.issue-comment-box');
  if (!editor || !name || !panel || !window.HTMLDialogElement) return;

  const get = id => form.querySelector('#' + id);
  const bar = get('btn-code').closest('nav');
  const theme = get('theme');
  const message = get('message');
  const cancel = panel.querySelector('a.btn');
  if (!bar || !theme || !message || !cancel) return;
  form.classList.add('gbp-file-edit');
  setupPrimerAce(host, editor);
  // GitBucket persists explicit Ace themes. Use its built-in textmate as
  // the base for automatic colours without storing a fictitious Ace module.
  const key = 'gitbucket:editor:theme';
  theme.prepend(new Option('Primer (system)', 'auto'));
  function palette() {
    const auto = theme.value === 'auto';
    host.classList.toggle('gbp-ace', auto);
    if (auto) {
      localStorage.removeItem(key);
      editor.setTheme('ace/theme/textmate');
    }
  }
  if (!localStorage.getItem(key)) theme.value = 'auto';
  palette();
  theme.addEventListener('change', event => {
    if (theme.value === 'auto') event.stopImmediatePropagation();
    palette();
  }, true);

  const tools = document.createElement('div');
  tools.className = 'gbp-file-tools';
  tools.innerHTML = `
    <div class="gbp-file-tabs"></div>
    <div class="gbp-file-format"></div>
    <button type="button" class="btn btn-default gbp-file-gear" aria-label="Editor settings" aria-expanded="false"></button>
    <div class="gbp-file-options" hidden></div>`;
  const [tabs, format, gear, options] = tools.children;
  const edit = get('btn-code');
  const preview = get('btn-preview');
  edit.value = 'Edit';
  tabs.append(edit, preview);
  function selectTab(active) {
    for (const tab of [edit, preview]) {
      tab.setAttribute('aria-pressed', String(active === tab));
      tab.classList.toggle('active', active === tab);
    }
  }
  for (const tab of [edit, preview]) tab.onclick = () => selectTab(tab);
  selectTab(edit);
  const indent = document.createElement('select');
  indent.className = 'form-control';
  indent.setAttribute('aria-label', 'Indentation');
  indent.add(new Option('Spaces', 'spaces'));
  indent.add(new Option('Tabs', 'tabs'));
  indent.value = editor.session.getUseSoftTabs() ? 'spaces' : 'tabs';
  indent.onchange = () => editor.session.setUseSoftTabs(indent.value === 'spaces');
  const size = document.createElement('select');
  size.className = 'form-control';
  size.setAttribute('aria-label', 'Tab size');
  for (const n of new Set([2, 4, 8, editor.session.getTabSize()])) size.add(new Option(n, n));
  size.value = editor.session.getTabSize();
  size.onchange = () => editor.session.setTabSize(Number(size.value));
  format.append(indent, size, get('wrap'));
  for (const control of [get('aceKeyboardSelect'), theme]) {
    const label = document.createElement('label');
    label.append(control.getAttribute('aria-label'), control);
    options.append(label);
  }
  const narrow = matchMedia('(max-width: 767px)');
  function layout() {
    if (narrow.matches) options.prepend(format);
    else gear.before(format);
  }
  narrow.addEventListener('change', layout);
  layout();
  function settings(open) {
    options.hidden = !open;
    gear.setAttribute('aria-expanded', String(open));
  }
  gear.onclick = () => settings(options.hidden);
  document.addEventListener('click', e => {
    if (!options.contains(e.target) && !gear.contains(e.target)) settings(false);
  });
  tools.onkeydown = e => {
    if (e.key === 'Escape') { settings(false); gear.focus(); }
  };
  tools.append(get('markdown-toolbar'));
  bar.replaceWith(tools);

  const original = name.value;
  const initial = editor.getValue();
  const path = form.action.endsWith('/update') && !editor.getReadOnly()
    ? setupEditorPath({form, name, editor, initial, submit, preview, edit}) : null;
  const open = setupCommitDialog({
    form, submit, panel, message, cancel,
    suggest: path?.suggest ?? (() => (form.action.endsWith('/create') ? 'Create ' : 'Update ') + name.value),
    dirty: () => (path ? path.changed() : name.value !== original) || editor.getValue() !== initial,
    prepare: () => { get('content').value = editor.getValue(); }
  });
  name.required = true;
  name.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); open.click(); }
  };
});

// Keep GitBucket's filename input for Ace and its native preview. Submit both
// paths relative to the repository root so one update can cross directories.
function setupEditorPath({form, name, editor, initial, submit, preview, edit}) {
  const get = id => form.querySelector('#' + id);
  const head = name.parentElement;
  const root = head.querySelector('a');
  const folder = get('path');
  const start = folder.value;
  const leaf = name.value;
  const join = (dir, file) => dir ? dir + '/' + file : file;
  const source = join(start, leaf);
  let dir = start;
  let full = false;
  let target = source;
  const field = document.createElement('input');
  field.type = 'hidden';
  field.name = name.name;
  name.removeAttribute('name');
  field.value = source;
  name.after(field);
  get('oldFileName').value = source;
  folder.value = '';

  const crumbs = document.createElement('span');
  crumbs.className = 'gbp-folders';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'btn btn-default gbp-path-toggle';
  toggle.title = 'Edit repository path';
  toggle.setAttribute('aria-label', toggle.title);
  toggle.setAttribute('aria-pressed', 'false');
  const row = document.createElement('div');
  row.className = 'gbp-path-input';
  const error = document.createElement('div');
  error.id = 'gbp-path-error';
  error.setAttribute('role', 'status');
  name.setAttribute('aria-describedby', error.id);
  name.autocomplete = 'off';
  name.spellcheck = false;
  const parents = document.createRange();
  parents.setStartAfter(root);
  parents.setEndBefore(name);
  parents.deleteContents();
  name.before(crumbs, row);
  row.append(name, toggle);
  head.after(error);

  const summary = document.createElement('div');
  summary.className = 'gbp-path-summary';
  get('preview').before(summary);
  const confirm = summary.cloneNode();
  form.querySelector('.issue-comment-box .panel-body').prepend(confirm);
  const warning = document.createElement('div');
  warning.className = 'gbp-path-warning';
  error.after(warning);

  function change() {
    const parts = target.split('/');
    const file = parts.pop();
    const to = parts.join('/');
    const moved = start !== to;
    const renamed = leaf !== file;
    if (!moved) return renamed ? ['Renamed', 'Rename ' + leaf + ' to ' + file] : ['', 'Update ' + leaf];
    return renamed ? ['Moved and renamed', 'Move ' + source + ' to ' + target]
      : ['Moved', 'Move ' + leaf + ' to ' + (to ? to + '/' : 'repository root')];
  }

  function showCounts() {
    const table = get('preview').querySelector('table.diff');
    const heading = summary.querySelector('strong');
    if (!heading || !table) return;
    const added = Number(table.getAttribute('add'));
    const removed = Number(table.getAttribute('del'));
    if (added || removed) heading.textContent = change()[0] + '  +' + added + '  −' + removed;
  }
  new MutationObserver(showCounts).observe(get('preview'), {childList:true, subtree:true});

  function describe() {
    const [title] = change();
    const text = editor.getValue();
    const addsNewline = text && !text.endsWith('\n');
    const note = addsNewline ? 'GitBucket will add a final newline when committing this file.' :
      text === initial && !/^\s/.test(text) && !/\s\s$/.test(text) ? 'No content changes' : '';
    warning.textContent = title && addsNewline ? note : '';
    for (const box of [summary, confirm]) {
      box.replaceChildren();
      if (!title) continue;
      const heading = document.createElement('strong');
      heading.textContent = title;
      const path = document.createElement('code');
      path.textContent = source + ' → ' + target;
      box.append(heading, path);
      if (note) {
        const status = document.createElement('span');
        status.textContent = note;
        if (addsNewline) status.className = 'gbp-path-warning';
        box.append(status);
      }
    }
    summary.hidden = preview.getAttribute('aria-pressed') !== 'true';
    warning.hidden = !summary.hidden;
    if (!summary.hidden) showCounts();
  }
  edit.addEventListener('click', describe);
  preview.addEventListener('click', describe);

  // Only list directories on the immutable commit the server also checks
  // during submission. Never fetch the contents of a candidate destination.
  const repo = new URL(form.action).pathname.match(/^(.*)\/([^/]+\/[^/]+)\/update$/);
  const listings = new Map();
  async function conflict(parts) {
    let path = '';
    for (const part of parts) {
      if (!listings.has(path)) {
        const url = repo[1] + '/api/v3/repos/' + repo[2] + '/contents' + path + '?ref=' + encodeURIComponent(get('commit').value);
        listings.set(path, fetch(url).then(async response => {
          const entries = await response.json();
          if (!response.ok || !Array.isArray(entries)) throw Error('No directory listing');
          return entries;
        }).catch(error => { listings.delete(path); throw error; }));
      }
      const entry = (await listings.get(path)).find(item => item.name === part);
      if (!entry) return '';
      path += '/' + encodeURIComponent(part);
      if (entry.type !== 'dir') return 'This path is already used by a file.';
    }
    return 'This path is already used by a directory.';
  }
  let problem = '';
  function validate(message) {
    problem = message;
    name.setCustomValidity(message);
    error.textContent = message;
    name.setAttribute('aria-invalid', String(Boolean(message)));
    sync();
  }
  function sync() {
    const text = editor.getValue();
    const disabled = Boolean(problem) || !text || (target === source && text === initial);
    if (submit.disabled !== disabled) submit.disabled = disabled;
  }
  // GitBucket's filename watcher compares the leaf only, even on a move.
  const watch = new MutationObserver(sync);
  watch.observe(submit, {attributes:true, attributeFilter:['disabled']});
  editor.on('change', () => { sync(); if (target !== source) describe(); });

  function update() {
    const value = name.value;
    target = full ? value : join(dir, value);
    field.value = target;
    name.style.setProperty('--path-size', Math.max(15, value.length + 5) + 'ch');
    crumbs.textContent = full || !dir ? '/' : '/ ' + dir.split('/').join(' / ') + ' /';
    describe();
    const parts = target.split('/');
    if (parts.some(s => !s || s !== s.trim() || /^\.{1,2}$|^\.git$|[\\\x00-\x1f\x7f]/i.test(s))) {
      return validate('Enter a valid repository path ending with a filename.');
    }
    if (target === source) return validate('');
    const requested = target;
    validate('Checking destination…');
    conflict(parts).then(msg => {
      if (target === requested) validate(msg);
    }).catch(() => {
      if (target === requested) validate('Cannot verify the destination. Check the path and try again.');
    });
  }

  function split(value, caret) {
    while (value.startsWith('../') && dir) {
      dir = dir.split('/').slice(0,-1).join('/');
      value = value.slice(3);
      caret -= 3;
    }
    const end = caret > 0 ? value.lastIndexOf('/', caret - 1) : -1;
    if (end >= 0 && !value.startsWith('../') && !value.startsWith('/')) {
      dir = join(dir, value.slice(0,end));
      value = value.slice(end + 1);
      caret -= end + 1;
    }
    name.value = value;
    name.setSelectionRange(Math.max(0,caret), Math.max(0,caret));
  }
  name.addEventListener('input', e => {
    if (!full && !e.isComposing && name.value.includes('/')) split(name.value, name.selectionStart);
    update();
  });
  name.addEventListener('paste', e => {
    const path = e.clipboardData.getData('text/plain');
    if (full || !path.includes('/') || path.startsWith('../')) return;
    e.preventDefault();
    dir = '';
    split(path, path.length);
    update();
  });
  name.addEventListener('keydown', e => {
    if (full || !dir || e.key !== 'Backspace' || name.selectionStart || name.selectionEnd) return;
    e.preventDefault();
    const parts = dir.split('/');
    const parent = parts.pop();
    dir = parts.join('/');
    name.value = parent + '/' + name.value;
    name.setSelectionRange(parent.length,parent.length);
    update();
  });
  toggle.onclick = () => {
    full = !full;
    toggle.setAttribute('aria-pressed', String(full));
    name.setAttribute('aria-label', full ? 'Repository path' : 'New file name');
    name.value = target;
    dir = '';
    if (!full) split(target, target.length);
    update();
    name.focus();
    name.select();
  };
  update();
  return {suggest: () => change()[1], changed: () => target !== source};
}
