$(function () {
  const host = document.querySelector('#editor');
  const editor = host?.env?.editor;
  const submit = document.querySelector('#commitButton');
  const form = submit?.form;
  const name = form?.querySelector('#newFileName');
  const panel = submit?.closest('.issue-comment-box');
  if (!editor || !name || !panel || !window.HTMLDialogElement) return;

  const get = id => form.querySelector('#' + id);
  const head = name.closest('.head');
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

  const actions = document.createElement('div');
  actions.className = 'gbp-file-actions';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'btn btn-success';
  open.textContent = 'Commit changes…';
  open.setAttribute('aria-haspopup', 'dialog');
  cancel.textContent = 'Cancel changes';
  actions.append(cancel, open);
  head.append(actions);
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'gbp-commit-title');
  dialog.innerHTML = '<h3 id="gbp-commit-title">Commit changes</h3>';
  panel.before(dialog);
  dialog.append(panel);
  panel.querySelector('label[for=message]').textContent = 'Commit message';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn-default';
  close.textContent = 'Cancel';
  close.onclick = () => dialog.close();
  dialog.onclose = () => open.focus();
  submit.before(close);
  const sync = () => { open.disabled = submit.disabled; };
  new MutationObserver(sync).observe(submit, { attributes:true, attributeFilter:['disabled'] });
  sync();
  let suggestion = '';
  open.onclick = () => {
    if (!name.value.trim()) { name.focus(); name.reportValidity(); return; }
    if (!message.value || message.value === suggestion) {
      suggestion = (form.action.endsWith('/create') ? 'Create ' : 'Update ') + name.value;
      message.value = suggestion;
    }
    dialog.showModal();
    message.focus();
    message.select();
  };
  name.required = true;
  name.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); open.click(); }
  };
  const original = name.value;
  const initial = editor.getValue();
  function warn(event) {
    if (name.value !== original || editor.getValue() !== initial) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', warn);
  form.addEventListener('submit', e => {
    if (!dialog.open) { e.preventDefault(); open.click(); return; }
    get('content').value = editor.getValue();
    if (!e.defaultPrevented) window.removeEventListener('beforeunload', warn);
  });
});
