// Personal and group settings share the shell, picture uploader and webhook views.
$(function () {
  const sidebar = document.querySelector('.main-sidebar .sidebar-menu');
  const content = document.querySelector('.content.body');
  if (!content) return;
  const creating = !!content.querySelector('form[action$="/groups/new"] #groupName');
  const profile = sidebar?.querySelector('a[href$="/_edit"],a[href$="/_editgroup"]');
  if (!profile && !creating) return;
  const group = creating || profile.pathname.endsWith('/_editgroup');
  const base = creating ? location.pathname.replace(/groups\/new\/?$/, '') : profile.pathname.replace(/\/_edit(group)?$/, '');
  const key = creating ? 'new' : location.pathname.slice(base.length + 2).split('/')[0];
  const page = key === 'personalToken' ? 'application' : key;
  const sections = group ? {
    new: ['Create group','organization'],
    editgroup: ['Profile','organization'],
    hooks: ['Service Hooks','webhook']
  } : {
    edit: ['Profile', 'person'],
    notifications: ['Notifications', 'bell'],
    preferences: ['Syntax highlighting', 'code'],
    ssh: ['SSH keys', 'key', 'Access'],
    gpg: ['GPG keys', 'key', 'Access'],
    application: ['Personal access tokens', 'passkey-fill', 'Access'],
    hooks: ['Webhooks', 'webhook', 'Integrations'],
    danger_zone: ['Danger Zone', 'alert', 'Account']
  };
  if (!sections[page]) return;
  const find = selector => content.querySelector(selector);
  if (!group) {
    const tabs = find('ul.nav-tabs:has(a[href$="/_danger_zone"])');
    const danger = tabs?.querySelector('a[href$="/_danger_zone"]') || document.createElement('a');
    danger.href = base + '/_danger_zone';
    const item = document.createElement('li');
    item.className = 'menu-item-hover';
    item.append(danger);
    tabs?.remove();
    sidebar.append(item);
  }
  sidebar?.classList.add('gbp-account-menu');
  const mobile = document.createElement('details');
  mobile.innerHTML = '<summary><span></span><i class="gbp-account-chevron-down"></i></summary><nav aria-label="Personal settings"></nav>';
  mobile.querySelector('span').className = 'gbp-account-' + sections[page][1];
  mobile.querySelector('span').textContent = sections[page][0];
  const nav = mobile.querySelector('nav');
  if (group) nav.setAttribute('aria-label','Group settings');
  let lastGroup;
  for (const [id, [label, icon, group]] of Object.entries(sections)) {
    const a = sidebar?.querySelector('a[href$="/_' + id + '"]');
    if (!a) continue;
    if (group && group !== lastGroup) {
      lastGroup = group;
      const heading = document.createElement('li');
      heading.className = 'gbp-account-group';
      heading.textContent = group;
      sidebar.append(heading);
      const caption = document.createElement('strong');
      caption.textContent = group;
      nav.append(caption);
    }
    a.parentElement.classList.toggle('active', page === id);
    if (page === id) a.setAttribute('aria-current', 'page');
    a.innerHTML = '<i class="menu-icon gbp-account-' + icon + '" aria-hidden="true"></i><span></span>';
    a.querySelector('span').textContent = label;
    sidebar.append(a.parentElement);
    nav.append(a.cloneNode(true));
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'gbp-rs gbp-account';
  if (group) wrapper.classList.add('gbp-group-settings');
  wrapper.dataset.section = page === 'danger_zone' ? 'danger' : page;
  content.before(wrapper);
  wrapper.append(content);
  content.classList.add('gbp-rs-content');
  const head = document.createElement('header');
  head.innerHTML = '<img alt=""><div><b></b> <span></span><small>Personal account</small></div><a class="btn btn-default">View profile</a>';
  const avatar = group ? base + '/_avatar' : document.querySelector('.main-header img.avatar-mini')?.src || base + '/_avatar';
  if (!creating) head.querySelector('img').src = avatar;
  if (group) {
    head.querySelector('small').textContent = 'Group settings';
    head.querySelector('a').textContent = 'View group';
  }
  head.querySelector('a').href = base;
  const username = decodeURIComponent(base.split('/').pop());
  const fullName = find('#fullName')?.value;
  head.querySelector('b').textContent = fullName || username;
  if (fullName && fullName !== username) head.querySelector('span').textContent = '(' + username + ')';
  const title = document.createElement('h1');
  title.textContent = sections[page][0];
  if (creating) content.prepend(title);
  else content.prepend(head, mobile, title);
  const first = find('.panel-heading');
  if (first) first.hidden = true;

  function revealOnError(box) {
    new MutationObserver(() => {
      if ([...box.querySelectorAll('.error')].some(e => e.textContent.trim())) box.open = true;
    }).observe(box, { childList: true, subtree: true, characterData: true });
  }

  function picture() {
    const box = find('#avatar');
    if (!box || !window.Dropzone) return;
    const current = box.querySelector('img') || document.createElement('img');
    current.alt = '';
    if (creating) current.hidden = true;
    else current.src = avatar;
    box.prepend(current);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-default gbp-account-pencil';
    button.textContent = creating ? 'Upload' : 'Edit';
    box.after(button);
    const original = find('#clickable');
    const clear = find('[name=clearImage]');
    const fileId = find('[name=fileId]');
    // The native uploader removes its trigger after success, and is missing
    // entirely for existing pictures. Use one persistent Dropzone for both.
    original?.dropzone?.destroy();
    original?.remove();
    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    button.after(status);
    const save = find('#save, #form [type=submit]');
    const upload = new Dropzone(button, {
      url: base.slice(0, base.lastIndexOf('/')) + '/upload/image',
      acceptedFiles: 'image/*', parallelUploads: 1, createImageThumbnails: false,
      previewsContainer: false
    });
    let preview;
    upload.on('sending', () => {
      save.disabled = true;
      button.disabled = true;
      status.textContent = 'Uploading…';
    });
    upload.on('success', (file, id) => {
      fileId.value = id;
      current.hidden = false;
      button.textContent = 'Edit';
      if (clear) clear.checked = false;
      if (preview) URL.revokeObjectURL(preview);
      preview = URL.createObjectURL(file);
      current.src = preview;
      status.textContent = creating ? 'Picture ready.' : 'Save changes to apply the new picture.';
    });
    upload.on('error', () => status.textContent = 'Upload failed. Choose another image.');
    upload.on('complete', () => {
      save.disabled = false;
      button.disabled = false;
    });
    clear?.addEventListener('change', () => {
      if (clear.checked) {
        fileId.value = '';
        current.src = avatar;
        status.textContent = '';
      }
      current.hidden = clear.checked;
    });
  }

  if (group && page !== 'hooks' && find('#member-list')) {
    primerGroupForm(content, base, creating, title);
    picture();
  }
  if (page === 'edit' && find('#fullName')) {
    const row = find('#fullName').closest('.row');
    row.classList.add('gbp-account-profile');
    const field = id => find('#' + id)?.closest('fieldset');
    for (const [id, label] of Object.entries({
      fullName: 'Full name', description: 'Bio', url: 'URL', mailAddress: 'Primary email',
      password: 'New password', avatar: 'Profile picture'
    })) {
      const target = find('label[for="' + id + '"]');
      if (target) target.textContent = label;
    }
    field('url').before(field('description'));
    row.insertAdjacentHTML('afterend', '<h2>Email addresses</h2>');
    row.nextElementSibling.after(field('mailAddress'), find('#extraMailAddresses'));
    find('#extraMailAddresses .strong').textContent = 'Additional email';
    if (field('password')) {
      const fold = document.createElement('details');
      fold.className = 'gbp-account-fold';
      fold.innerHTML = '<summary class="gbp-account-chevron-down">Change password</summary>';
      fold.append(field('password'));
      fold.querySelector('#password').autocomplete = 'new-password';
      find('#extraMailAddresses').after(fold);
      fold.insertAdjacentHTML('beforebegin', '<h2>Account security</h2>');
      revealOnError(fold);
    }
    find('#save').value = 'Save changes';
    picture();
  }

  if (['ssh','gpg','application'].includes(page)) {
    const form = find('form');
    const list = find('.panel-body');
    if (list && !list.querySelector('strong, .alert, a')) list.classList.add('gbp-rs-empty');
    for (const name of list.querySelectorAll('strong')) {
      const row = document.createElement('div');
      row.className = 'gbp-rs-key-row';
      name.before(row);
      name.classList.add(page === 'application' ? 'gbp-account-passkey-fill' : 'gbp-account-key');
      while (row.nextSibling && row.nextSibling.nodeName !== 'HR') row.append(row.nextSibling);
    }
    if (form) {
      const fold = document.createElement('details');
      fold.className = 'gbp-account-fold';
      fold.innerHTML = '<summary class="btn btn-success gbp-rs-plus"></summary>';
      const heading = form.querySelector('.panel-heading');
      fold.querySelector('summary').textContent = heading.textContent.trim();
      heading.hidden = true;
      form.before(fold);
      fold.append(form);
      revealOnError(fold);
    }
  }

  if (page === 'hooks') {
    primerWebhookSettings(content, title);
    if (group) {
      const table = find('.panel-body > table');
      if (table && !table.rows.length && !find('#ctype')) table.insertAdjacentHTML('afterend','<div class="gbp-rs-empty">No webhooks configured.</div>');
      const token = find('#token');
      if (token?.placeholder) {
        const hint = document.createElement('p');
        hint.id = 'gbp-token-hint';
        hint.className = 'help-block';
        hint.textContent = token.placeholder;
        token.removeAttribute('placeholder');
        token.setAttribute('aria-describedby',hint.id);
        token.after(hint);
      }
      const submit = find('form [type=submit]');
      if (submit && find('#ctype')) {
        const cancel = document.createElement('a');
        cancel.href = base + '/_hooks';
        cancel.className = 'btn btn-default';
        cancel.textContent = 'Cancel';
        submit.parentElement.classList.add('gbp-group-actions');
        submit.after(cancel);
      }
    }
  }
  if (page === 'notifications' && find('#disable')) {
    const label = find('#disable').closest('label');
    const hint = label.querySelector('.muted');
    hint.textContent = 'Stop all notification emails from GitBucket.';
    label.replaceChildren(find('#disable'), ' Disable email notifications', hint);
  }
  if (page === 'preferences' && find('#highlighterTheme')) {
    find('option[value="github-v2"]').textContent = 'GitHub v2 (automatic light/dark)';
    const row = find('#highlighterTheme').closest('.row');
    row.classList.add('gbp-account-preview');
    row.after(row.querySelector('[type=submit]'));
  }
  if (page === 'danger_zone') {
    const submit = find('#delete-form [type=submit]');
    submit?.parentElement.insertBefore(document.createElement('br'), submit);
  }

  // Exclude unnamed controls (including Dropzone's picker). Remember the
  // uploaded file ID, but never store drafts or secrets outside the form.
  for (const form of content.querySelectorAll('form[method=post]')) {
    const members = form.querySelector('#members')?.value;
    const selected = new Map([...form.querySelectorAll('select')].map(e => [e, e.value]));
    const changed = () => [...form.elements].some(e => {
      if (!e.name || e.disabled) return false;
      if (e.id === 'members') return e.value !== members;
      if (e.name === 'fileId') return !!e.value;
      if (e.type === 'checkbox') return e.checked !== e.defaultChecked;
      if (e.tagName === 'SELECT') return selected.get(e) !== e.value;
      return e.value !== e.defaultValue;
    });
    function protect(e) {
      if (changed()) {
        e.preventDefault();
        e.returnValue = '';
      }
    }
    window.addEventListener('beforeunload', protect);
    form.addEventListener('submit', e => queueMicrotask(() => {
      if (!e.defaultPrevented) window.removeEventListener('beforeunload', protect);
    }));
  }
});
