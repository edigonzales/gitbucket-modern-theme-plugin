// Keep repository colours. Choose the higher-contrast foreground using sRGB luminance.
(() => {
  function contrast(badge) {
    const rgb = badge.style.backgroundColor.match(/\d+/g);
    if (!rgb || rgb.length !== 3) return;
    const [r, g, b] = rgb.map(value => {
      const c = Number(value) / 255;
      return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    });
    badge.style.color = .2126 * r + .7152 * g + .0722 * b > .179 ? 'black' : 'white';
  }

  const header = document.querySelector('#label-row-header');
  if (!header) {
    const badges = '.table-issues .label-color.small, .label-list .issue-label';
    document.querySelectorAll(badges).forEach(contrast);
    for (const list of document.querySelectorAll('.label-list')) {
      new MutationObserver(() => list.querySelectorAll('.issue-label').forEach(contrast))
        .observe(list, { childList: true, subtree: true });
    }
    return;
  }
  const table = header.closest('table');
  const body = table.tBodies[0];
  const create = document.querySelector('#new-label-table');
  const button = document.querySelector('#new-label-button');
  const head = document.createElement('div');
  head.className = 'gbp-label-head';
  head.innerHTML = `
    <h1 class="gbp-label-title">Labels</h1>
    <label class="gbp-label-search"><input type="search" class="form-control" placeholder="Search labels…" aria-label="Search labels"></label>`;
  create.before(head);
  if (button) {
    const wrapper = button.parentElement;
    head.append(button);
    wrapper.remove();
  }
  table.classList.add('gbp-label-table');
  header.cells[0].innerHTML = `
    <div class="gbp-label-bar">
      <span aria-live="polite"></span>
      <label class="gbp-label-sort">Sort
        <select aria-label="Sort labels">
          <option value="name">Name A–Z</option>
          <option value="-name">Name Z–A</option>
          <option value="-issues">Most open issues</option>
          <option value="issues">Fewest open issues</option>
        </select>
      </label>
    </div>`;
  const total = header.querySelector('span');
  const search = head.querySelector('input');
  const sort = header.querySelector('select');
  const empty = body.querySelector('tr:not([id])') || body.insertRow();
  empty.classList.add('gbp-label-empty');
  const message = empty.cells[0] || empty.insertCell();
  const byName = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

  function decorate(row) {
    const link = row.querySelector('a[id^="label-row-content-"]');
    const badge = link.querySelector('span');
    badge.querySelector('i')?.remove();
    badge.textContent = badge.textContent.trim();
    badge.className = 'gbp-label-pill';
    contrast(badge);
    const old = row.querySelector('.muted');
    const count = parseInt(old.textContent, 10);
    const issues = document.createElement('a');
    issues.className = 'gbp-label-count';
    issues.href = link.href;
    issues.textContent = count;
    issues.title = count + (count === 1 ? ' open issue' : ' open issues');
    issues.setAttribute('aria-label', issues.title + ' · ' + badge.textContent);
    old.replaceWith(issues);
    row.dataset.name = badge.textContent;
    row.dataset.issues = count;
    for (const action of row.querySelectorAll('a[onclick]')) {
      const verb = action.textContent.trim();
      action.className = 'gbp-label-' + verb.toLowerCase();
      action.title = verb + ' ' + badge.textContent;
      action.setAttribute('aria-label', action.title);
    }
  }

  function refresh() {
    const rows = [...table.querySelectorAll('tr[id^="label-row-"]')].filter(row => row !== header);
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const row of rows) {
      if (!row.dataset.name) decorate(row);
      row.hidden = !row.dataset.name.toLowerCase().includes(query) && !row.querySelector('form');
      if (!row.hidden) shown++;
    }
    rows.sort((a, b) => {
      const names = byName.compare(a.dataset.name, b.dataset.name);
      if (sort.value.endsWith('name')) return sort.value === 'name' ? names : -names;
      const diff = a.dataset.issues - b.dataset.issues;
      return (sort.value === 'issues' ? diff : -diff) || names;
    });
    // GitBucket appends new rows to thead. Move only out-of-order rows to preserve focus.
    rows.forEach((row, i) => {
      if (body.rows[i] !== row) body.insertBefore(row, body.rows[i] || null);
    });
    total.textContent = (query ? shown + ' of ' : '') + rows.length + (rows.length === 1 ? ' label' : ' labels');
    message.textContent = rows.length ? 'No matching labels.' : 'No labels yet.';
    empty.hidden = shown > 0;
  }

  function editor(form) {
    form.classList.add('gbp-label-form');
    const name = form.querySelector('[id^="labelName-"]');
    const color = form.querySelector('[id^="labelColor-"]');
    const picker = color.parentElement;
    const swatch = picker.querySelector('.input-group-addon');
    swatch.setAttribute('role', 'button');
    swatch.setAttribute('aria-label', 'Choose color');
    swatch.tabIndex = 0;
    swatch.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        swatch.click();
      }
    });
    const error = form.querySelector('.error');
    const submit = form.querySelector('.btn-success');
    const preview = document.createElement('span');
    preview.className = 'gbp-label-pill';
    const random = document.createElement('button');
    random.type = 'button';
    random.className = 'btn btn-default gbp-label-random';
    random.title = 'Generate random color';
    random.setAttribute('aria-label', random.title);
    function field(input, title, control) {
      const group = document.createElement('div');
      const label = document.createElement('label');
      label.htmlFor = input.id;
      label.textContent = title;
      control.before(group);
      group.append(label, control);
      return group;
    }
    const nameField = field(name, 'Label name', name);
    const colorField = field(color, 'Color', picker);
    colorField.append(random);
    form.prepend(preview);
    error.setAttribute('role', 'alert');
    nameField.append(error);
    const valid = () => /^#[0-9a-f]{6}$/i.test(color.value);
    function update() {
      preview.textContent = name.value.trim() || 'Label preview';
      preview.style.backgroundColor = valid() ? color.value : '#888888';
      swatch.querySelector('i').style.backgroundColor = preview.style.backgroundColor;
      contrast(preview);
      error.textContent = '';
    }
    name.addEventListener('input', update);
    color.addEventListener('input', update);
    $(picker).on('changeColor', update);
    random.addEventListener('click', () => {
      $(picker).colorpicker('setValue', '#' + Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0'));
      update();
    });
    submit.addEventListener('click', event => {
      if (valid()) {
        nameField.append(error);
        return;
      }
      event.stopImmediatePropagation();
      event.preventDefault();
      colorField.append(error);
      error.textContent = 'Use a color like #0969da.';
      color.focus();
    }, true);
    name.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        submit.click();
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      submit.click();
    });
    update();
    name.focus();
  }

  search.addEventListener('input', refresh);
  sort.addEventListener('change', refresh);
  const observer = new MutationObserver(records => {
    if (!records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
      node.matches?.('tr[id^="label-row-"], div[id^="edit-label-area-"]')))) return;
    for (const form of document.querySelectorAll('[id^="edit-label-area-"] form:not(.gbp-label-form)')) editor(form);
    refresh();
  });
  for (const target of [table, create]) observer.observe(target, { childList: true, subtree: true });
  refresh();
})();
