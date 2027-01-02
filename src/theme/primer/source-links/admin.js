// Keep GitBucket's controls, validation and action handlers on their original forms.
$(function () {
  const side = document.querySelector('.main-sidebar .sidebar-menu');
  const content = document.querySelector('.content.body');
  if (!side || !content) return;
  const find = s => content.querySelector(s);
  const all = s => [...content.querySelectorAll(s)];
  function el(tag, text = '', cls = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = cls;
    return node;
  }
  const sections = {
    users: ['User management', 'people', 'General'],
    system: ['System settings', 'gear'],
    plugins: ['Plugins', 'plug'],
    interlis: ['INTERLIS', 'package', 'Integrations'],
    data: ['Data export / import', 'database', 'Maintenance'],
    dbviewer: ['Database viewer', 'terminal']
  };
  const [page, ...rest] = location.pathname.split('/admin/').pop().split('/').filter(Boolean);
  // Some group submissions render the account list under the form URL.
  const action = find('#includeGroups') ? undefined : rest.at(-1);
  if (page === 'users' && action && !find('form > .row')) return;
  if (!sections[page]) return;
  const shell = el('div', '', 'gbp-rs gbp-account gbp-admin');
  shell.dataset.page = page;
  content.before(shell);
  shell.append(content);
  content.classList.add('gbp-rs-content');
  const header = el('header', '', 'gbp-admin-server');
  header.append(el('b', 'Site administration'), el('small', 'GitBucket @GITBUCKET_VERSION@'));
  const menu = el('details');
  const summary = el('summary');
  summary.append(el('span', sections[page][0], 'gbp-admin-' + sections[page][1]), el('i', '', 'gbp-account-chevron-down'));
  const nav = el('nav');
  nav.setAttribute('aria-label', 'Site administration');
  menu.append(summary, nav);
  side.classList.add('gbp-account-menu', 'gbp-admin-menu');
  for (const [key, [name, icon, group]] of Object.entries(sections)) {
    const a = side.querySelector('a[href$="/admin/' + key + '"]');
    if (!a) continue;
    if (group) {
      side.append(el('li', group, 'gbp-account-group'));
      nav.append(el('strong', group));
    }
    a.parentElement.classList.toggle('active', key === page);
    if (key === page) a.setAttribute('aria-current', 'page');
    a.replaceChildren(el('i', '', 'menu-icon gbp-admin-' + icon), el('span', name));
    side.append(a.parentElement);
    nav.append(a.cloneNode(true));
  }
  for (const a of side.querySelectorAll('a:not(:has(.menu-icon[class*="gbp-admin-"]))')) nav.append(a.cloneNode(true));
  const title = el('h1', sections[page][0]);
  content.prepend(header, menu);
  if (page !== 'interlis') menu.after(title);

  function search(label, filter) {
    const input = el('input', '', 'form-control');
    input.type = 'search';
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => filter(input.value.trim().toLowerCase()));
    return input;
  }
  function watchForm(form) {
    let dirty = false;
    const mark = () => { dirty = true; };
    form.addEventListener('input', mark);
    form.addEventListener('change', mark);
    form.addEventListener('click', e => {
      if (e.target.closest('#addMember, .remove, .is_manager')) mark();
    });
    if (find('#avatar')) new MutationObserver(mark).observe(find('#avatar'), {childList:true});
    function warn(e) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    }
    window.addEventListener('beforeunload', warn);
    form.addEventListener('submit', e => queueMicrotask(() => {
      if (!e.defaultPrevented) window.removeEventListener('beforeunload', warn);
    }));
  }

  if (page === 'system') {
    const table = find('#tab-system table');
    find('#settings-tab a[href="#system"]').textContent = 'General';
    table.before(el('h2', 'Instance information'));
    const warning = table.querySelector('td.danger p + p');
    if (warning) {
      warning.parentElement.classList.remove('danger');
      primerBanner(warning,'warning');
      table.after(warning);
    }
    for (const [name, caption] of [
      ['baseUrl','Instance defaults'], ['skinName','Appearance'],
      ['basicBehavior.allowAccountRegistration','Registration and access'],
      ['basicBehavior.repositoryOperation.create','Repository permissions'],
      ['upload.maxFileSize','Performance and limits']
    ]) {
      const field = find('[name="' + name + '"]')?.closest('#tab-system > fieldset, #tab-system > .form-group');
      field?.previousElementSibling?.before(el('h2', caption));
    }
    find('[name=skinName]')?.closest('.form-group')?.before(el('p',
      'The Docker image sets the Primer theme. Skin and custom CSS settings cannot override it.', 'muted'));
    for (const label of all('#tab-integrations > label')) label.classList.add('gbp-admin-section');
    for (const field of all('#tab-authentication > fieldset')) field.classList.add('gbp-admin-section');
    watchForm(find('#settings-tab').closest('form'));
  }

  if (page === 'users' && !action) {
    const actions = find('.pull-right');
    title.append(actions);
    const add = actions.querySelector('a');
    add.classList.replace('btn-default','btn-success');
    const filters = el('div', '', 'gbp-admin-filters');
    const table = find('table');
    table.before(filters);
    const rows = all('table tr');
    const empty = el('p', 'No matching accounts', 'gbp-rs-empty');
    table.after(empty);
    filters.append(search('Find a user or group', value => {
      for (const row of rows) row.hidden = !row.textContent.toLowerCase().includes(value);
      empty.hidden = rows.some(row => !row.hidden);
    }), ...all('label:has(#includeRemoved), label:has(#includeGroups)'));
    empty.hidden = rows.length > 0;
    for (const cell of all('table td')) {
      const name = cell.querySelector('.strong')?.parentElement;
      if (!name) continue;
      name.classList.add('gbp-admin-name');
      for (const n of [...name.childNodes]) {
        if (n.nodeType !== Node.TEXT_NODE) continue;
        const role = n.textContent.match(/-\s*(Administrator|Group|Normal)\s*$/);
        if (role) {
          n.textContent = n.textContent.slice(0, role.index);
          n.after(el('span', role[1], 'badge'));
        }
      }
      if (cell.style.backgroundColor && !name.querySelector('.strong a')) {
        name.append(el('span', 'Disabled', 'badge'));
      }
      const dates = cell.lastElementChild;
      dates.classList.add('gbp-admin-dates');
      for (const label of [...dates.querySelectorAll('span.muted')]) {
        const value = label.nextSibling;
        if (value?.nodeType !== Node.TEXT_NODE) continue;
        const date = el('span', '', 'gbp-admin-date');
        label.before(date);
        date.append(label, value.textContent.trim() ? value : ' —');
      }
      cell.querySelector('.pull-right a')?.classList.add('btn','btn-default','btn-sm');
    }
  }

  if (page === 'users' && action) {
    const form = find('form');
    title.textContent = { _newuser:'New user', _newgroup:'New group', _edituser:'Edit user', _editgroup:'Edit group' }[action] || 'User management';
    const row = find('.row');
    for (const label of all('fieldset > label.strong, #extraMailAddresses > .strong')) {
      if (!label.childElementCount) label.textContent = label.textContent.trim().replace(/\s*:$/, '');
    }
    const picture = find('#avatar')?.closest('fieldset');
    if (picture) {
      row.append(picture);
      const picker = find('#clickable');
      if (picker) {
        const account = find('#userName, #groupName');
        if (account?.readOnly && account.value) {
          const preview = el('img');
          preview.src = location.pathname.split('/admin/')[0] + '/' + encodeURIComponent(account.value) + '/_avatar';
          preview.alt = '';
          picker.replaceChildren(preview, el('span','Edit'));
          picker.setAttribute('aria-label','Upload profile picture');
        }
        picker.setAttribute('role', 'button');
        picker.tabIndex = 0;
        picker.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            picker.click();
          }
        });
      }
    }
    const roles = find('[name=isAdmin]')?.closest('fieldset');
    if (roles) {
      row.firstElementChild.append(el('h2', 'Permissions'), roles);
    }
    const password = find('#password');
    if (password && action === '_edituser') {
      const fold = el('details', '', 'gbp-account-fold');
      fold.append(el('summary', 'Change password', 'gbp-account-chevron-down'), password.closest('fieldset'));
      row.firstElementChild.append(fold);
      password.autocomplete = 'new-password';
      const error = find('#error-password');
      new MutationObserver(() => { if (error.textContent.trim()) fold.open = true; })
        .observe(error, {childList:true, subtree:true});
    }
    const disable = find('label[for=removed]');
    if (disable) {
      const box = el('div', '', 'gbp-admin-danger');
      row.after(box);
      box.append(disable);
      if (find('#error-removed')) box.append(find('#error-removed'));
      if (find('#delete')) box.append(find('#delete'));
    }
    const list = find('#member-list');
    if (list) {
      const avatars = () => {
        for (const a of list.querySelectorAll('li > a:not(.remove)')) {
          if (a.previousElementSibling?.matches('img') || !a.pathname.startsWith('/') || a.origin !== location.origin) continue;
          const img = el('img');
          img.alt = '';
          img.src = a.pathname + '/_avatar';
          a.before(img);
        }
      };
      avatars();
      new MutationObserver(avatars).observe(list, {childList:true});
    }
    watchForm(form);
  }

  if (page === 'plugins') {
    title.append(find('form[action$="/_reload"]'));
    find('.system-settings-title')?.remove();
    find(':scope > ul')?.remove();
    for (const panel of all('.panel')) {
      const heading = panel.querySelector('.panel-heading');
      const [id, version] = panel.querySelectorAll('.row span');
      if (!heading || !id || !version) continue;
      const badge = el('span', version.textContent.trim(), 'badge');
      heading.append(badge);
      version.closest('.row').hidden = true;
      if (heading.id === 'source-links') {
        const info = el('span', 'Bundled', 'badge');
        info.title = 'Included in the Docker image';
        heading.append(info);
        const remove = heading.querySelector('.uninstall-plugin');
        if (remove) remove.disabled = true;
      }
    }
  }

  if (page === 'data') {
    const boxes = all('input[name=tableNames]');
    if (boxes.length) {
      const list = el('div', '', 'gbp-tables');
      const bar = el('div', '', 'gbp-admin-filters');
      const count = el('output');
      function update() {
        count.textContent = boxes.filter(b => b.checked).length + ' of ' + boxes.length + ' selected';
      }
      const filter = search('Find a table', value => {
        for (const box of boxes) box.closest('.checkbox').hidden = !box.value.toLowerCase().includes(value);
      });
      const form = boxes[0].form;
      form.before(bar);
      bar.append(filter, count);
      boxes[0].closest('.checkbox').before(list);
      for (const box of boxes) list.append(box.closest('.checkbox'));
      list.addEventListener('change', update);
      for (const checked of [true,false]) {
        const button = el('button', checked ? 'Select all' : 'Clear selection', 'btn btn-default btn-sm');
        button.type = 'button';
        button.onclick = () => {
          for (const box of boxes) box.checked = checked;
          update();
        };
        bar.append(button);
      }
      update();
    }
    find('#import-form')?.before(primerBanner(el('p', 'Importing data can overwrite existing records. Back up your database first.'),'warning'));
  }

  if (page === 'dbviewer') {
    const tree = find('#table-tree');
    const pane = tree.parentElement;
    const toggle = el('button', 'Tables', 'btn btn-default gbp-admin-table');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', tree.id);
    title.append(toggle);
    const show = visible => {
      pane.hidden = !visible;
      toggle.setAttribute('aria-expanded', String(visible));
    };
    const phone = matchMedia('(max-width: 767px)');
    show(!phone.matches);
    phone.addEventListener('change', () => show(!phone.matches));
    toggle.onclick = () => show(pane.hidden);
    const filter = search('Find a table', value => {
      for (const item of tree.querySelectorAll(':scope > ul > li')) {
        item.hidden = !item.querySelector('a').textContent.toLowerCase().includes(value);
      }
    });
    tree.before(filter);
    $(tree).on('redraw.jstree ready.jstree', () => filter.dispatchEvent(new Event('input')));
    // The native ready handler sets Monokai immediately before initialising jsTree.
    $(tree).one('ready.jstree', () => {
      const editor = window.ace?.edit('editor');
      if (!editor) return;
      editor.setShowPrintMargin(false);
      editor.renderer.setScrollMargin(8, 8);
      const dark = matchMedia('(prefers-color-scheme: dark)');
      const adapt = () => editor.setTheme('ace/theme/' + (dark.matches ? 'tomorrow_night' : 'github'));
      adapt();
      dark.addEventListener('change', adapt);
      new ResizeObserver(() => editor.resize()).observe(find('#editor'));
    });
  }
});
