// Repository settings only. Keep the upstream links, form actions and validation handlers.
$(function () {
  const tabs = document.querySelector('.content.body > ul.nav-tabs:has(a[href*="/settings/"])');
  if (!tabs) return;
  const sections = {
    options: ['General', 'gear'],
    collaborators: ['Collaborators', 'people', 'Access'],
    deploykey: ['Deploy keys', 'key'],
    branches: ['Branches', 'git-branch', 'Code and automation'],
    issues: ['Issue fields', 'issue-opened'],
    hooks: ['Webhooks', 'webhook'],
    pages: ['Pages', 'browser'],
    danger: ['Danger Zone', 'alert', 'Administration']
  };
  const active = tabs.querySelector('.active a');
  if (!active) return;
  const key = active.pathname.split('/').pop();
  const layout = document.createElement('div');
  layout.className = 'gbp-rs';
  layout.dataset.section = key;
  layout.innerHTML = '<details><summary class="gbp-rs-gear">Repository settings <span class="gbp-rs-chevron-down"></span></summary><nav aria-label="Repository settings"></nav></details><section class="gbp-rs-content"></section>';
  const menu = layout.querySelector('details');
  const nav = menu.querySelector('nav');
  const content = layout.querySelector('section');
  const desktop = matchMedia('(min-width: 768px)');
  const resize = () => menu.open = desktop.matches;
  resize();
  desktop.addEventListener('change', resize);
  active.setAttribute('aria-current', 'page');
  for (const [id, [label, icon, group]] of Object.entries(sections)) {
    const link = tabs.querySelector('a[href$="/' + id + '"]');
    if (!link) continue;
    if (group) {
      const heading = document.createElement('strong');
      heading.textContent = group;
      nav.append(heading);
    }
    link.textContent = label;
    link.classList.add('gbp-rs-' + icon);
    nav.append(link);
  }
  // Include any plugin-contributed tabs without making assumptions about their routes.
  nav.append(...tabs.querySelectorAll('li > a'));
  tabs.before(layout);
  while (tabs.nextSibling) content.append(tabs.nextSibling);
  tabs.remove();
  const find = selector => content.querySelector(selector);
  const all = selector => content.querySelectorAll(selector);
  const title = document.createElement('h1');
  title.textContent = active.textContent;
  content.prepend(title);
  for (const h of all('.panel-heading')) {
    h.setAttribute('role', 'heading');
    h.setAttribute('aria-level', '2');
    if (h.textContent.trim() === title.textContent) h.hidden = true;
  }

  // Proxy the two native radio groups so GitBucket still decides which choices
  // are legal and when to enable the external URL fields.
  function access(name, external, label) {
    const radios = [...all('input[name="' + name + '"]')];
    const names = { DISABLE: 'Disabled', PRIVATE: 'Developers', PUBLIC: 'Developers and guests', ALL: 'All users' };
    if (!radios.some(r => r.checked) || radios.some(r => !names[r.value])) return;
    const group = radios[0].closest('fieldset');
    const select = document.createElement('select');
    select.id = 'gbp-' + name;
    select.className = 'form-control';
    select.setAttribute('aria-label', label + ' access');
    const hint = document.createElement('p');
    hint.id = select.id + '-hint';
    select.setAttribute('aria-describedby', hint.id);
    const caption = document.createElement('label');
    caption.htmlFor = select.id;
    caption.textContent = 'Access';
    group.prepend(caption, select, hint);
    for (const radio of radios) radio.closest('.radio').classList.add('gbp-rs-native');
    const url = find(external);
    function refresh() {
      const current = radios.find(r => r.checked);
      const isPrivate = find('[name=isPrivate]:checked')?.value === 'true';
      select.replaceChildren();
      for (const r of radios) {
        if (isPrivate && r.value === 'ALL') continue;
        const option = new Option(names[r.value], r.value);
        option.disabled = r.disabled;
        select.add(option);
      }
      select.value = current.value;
      select.disabled = current.disabled;
      hint.textContent = current.closest('label').textContent.trim();
      url.hidden = url.disabled;
      group.querySelector('label[for="' + url.id + '"]').hidden = url.disabled;
    }
    select.onchange = () => {
      radios.find(r => r.value === select.value).click();
      refresh();
    };
    for (const item of all('[name=isPrivate]')) item.addEventListener('change', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
  }

  if (key === 'options') {
    find('.panel-heading').hidden = true;
    find('label[for=description]').textContent = 'Description';
    find('[name=isPrivate]')?.closest('fieldset').insertAdjacentHTML('beforebegin', '<h2>Repository visibility</h2>');
    find('label[for=allowFork]')?.insertAdjacentHTML('beforebegin', '<h2>Repository features</h2>');
    access('issuesOption', '#externalIssuesUrl', 'Issues and pull requests');
    access('wikiOption', '#externalWikiUrl', 'Wiki');
    find('#defaultMergeOption').classList.add('form-control');
  }

  if (key === 'danger' && find('#gc-form')) {
    const gc = find('#gc-form');
    title.textContent = 'Maintenance';
    const panel = gc.closest('.panel');
    panel.before(gc);
    panel.querySelector('.panel-heading').hidden = false;
    gc.querySelector('.btn').value = 'Run garbage collection';
    gc.querySelector('.btn').className = 'btn btn-default';
    find('#newOwner').placeholder = 'New owner';
    find('#newOwner').ariaLabel = 'New owner';
    for (const field of all('fieldset > div')) {
      const description = document.createElement('p');
      description.textContent = field.firstChild.textContent.trim();
      field.firstChild.replaceWith(description);
    }
  }

  if (key === 'collaborators') {
    for (const list of all('ul.collaborator')) {
      const group = list.id === 'group-list';
      const input = list.parentElement.querySelector('input[type=text]');
      input.placeholder = input.ariaLabel = group ? 'Find a group' : 'Find a user';
      const avatars = () => {
        for (const link of list.querySelectorAll('li > a[target]:not(:has(img))')) {
          const img = document.createElement('img');
          img.alt = '';
          img.src = link.pathname + '/_avatar';
          link.prepend(img);
          link.parentElement.querySelector('.remove').textContent = 'Remove';
        }
      };
      new MutationObserver(avatars).observe(list, { childList: true });
      avatars();
    }
  }

  if (key === 'hooks') {
    const add = find('a[href$="/hooks/new"]');
    if (add) {
      add.classList.add('gbp-rs-plus');
      title.append(add);
      for (const link of all('td .btn')) link.ariaLabel = link.classList.contains('btn-danger') ? 'Delete webhook' : 'Edit webhook';
      for (const link of all('td > a.css-truncate')) link.classList.add('gbp-rs-webhook');
    } else if (find('#ctype')) {
      title.textContent = location.pathname.endsWith('/new') ? 'New webhook' : 'Edit webhook';
      find('.panel-heading').hidden = true;
    }
  }

  if (key === 'deploykey') {
    const list = find('.panel-body');
    for (const name of list.querySelectorAll('strong')) {
      name.classList.add('gbp-rs-key');
      const row = document.createElement('div');
      row.className = 'gbp-rs-key-row';
      name.before(row);
      while (row.nextSibling && row.nextSibling.nodeName !== 'HR') row.append(row.nextSibling);
      if (!row.querySelector('.label')) row.insertAdjacentHTML('beforeend', '<span class="badge">Read only</span>');
    }
    if (!list.querySelector('strong')) list.classList.add('gbp-rs-empty');
  }

  const guards = new WeakMap();
  window.addEventListener('beforeunload', event => {
    for (const form of all('form')) {
      if (guards.get(form)?.()) return warn(event);
    }
  });

  if (key === 'issues') {
    const button = find('#new-field-button');
    button.classList.add('gbp-rs-plus');
    title.append(button);
    const header = find('#field-row-header');
    const update = () => {
      const count = all('tr[id^="field-row-"]:not(#field-row-header)').length;
      header.cells[0].textContent = count + (count === 1 ? ' custom field' : ' custom fields');
      for (const field of all('[id^=edit-field-area-] form:not(.gbp-rs-fields)')) {
        field.classList.add('gbp-rs-fields');
        watch(field);
        for (const [prefix, label] of [['fieldName', 'Field name'], ['fieldType', 'Type'], ['constraints', 'Enum values']]) {
          const input = field.querySelector('[id^="' + prefix + '-"]');
          if (input) input.ariaLabel = label;
        }
      }
    };
    new MutationObserver(records => {
      if (records.some(r => !header.contains(r.target))) update();
    }).observe(content, { childList: true, subtree: true });
    update();
  }

  // Track values rather than clicks so reversing an edit clears the warning.
  // AJAX issue editors are removed after saving or cancelling.
  function warn(event) {
    event.preventDefault();
    event.returnValue = '';
  }
  function watch(form) {
    const snapshot = () => JSON.stringify([
      [...form.elements].filter(e => !['hidden', 'button', 'submit'].includes(e.type))
        .map(e => e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value),
      [...form.querySelectorAll('.role .active input')].map(e => [e.name, e.value])
    ]);
    let original = snapshot();
    guards.set(form, () => original !== snapshot());
    form.addEventListener('submit', event => {
      queueMicrotask(() => {
        if (!event.defaultPrevented) original = snapshot();
      });
    });
    const saved = find('#saved-info');
    if (saved) new MutationObserver(() => {
      if (!saved.hidden && saved.style.display !== 'none') original = snapshot();
    }).observe(saved, { attributes: true, attributeFilter: ['style'] });
  }
  for (const form of all('form[method=post], form[name=branchProtection]')) {
    if (form.name === 'branchProtection') {
      form.addEventListener('submit', () => { find('#saved-info').style.display = 'none'; });
    }
    watch(form);
  }
});
