// Keep repository colours. Choose the higher-contrast foreground using sRGB luminance.
(() => {
  function contrast(badge) {
    const rgb = badge.style.backgroundColor.match(/\d+/g);
    if (!rgb || rgb.length !== 3) return;
    // Preserve the stored value for the picker, submitted data and colour dots.
    const bug = badge.textContent.trim().toLowerCase() === 'bug';
    badge.classList.toggle('gbp-bug-red', bug && rgb.join(',') === '252,41,41');
    if (bug) {
      badge.style.color = 'white';
      return;
    }
    const [r, g, b] = rgb.map(value => {
      const c = Number(value) / 255;
      return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    });
    badge.style.color = .2126 * r + .7152 * g + .0722 * b > .179 ? 'black' : 'white';
  }

  const priorities = document.querySelector('#priorities-table');
  if (priorities) {
    enhancePriorities(priorities);
    return;
  }
  const header = document.querySelector('#label-row-header');
  if (!header) {
    priorityOptions();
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
    actions(row, link, badge.textContent);
  }

  function actions(row, link, name) {
    const old = row.querySelector('.muted');
    const count = parseInt(old.textContent, 10);
    const issues = document.createElement('a');
    issues.className = 'gbp-label-count';
    issues.href = link.href;
    issues.textContent = count;
    issues.title = count + (count === 1 ? ' open issue' : ' open issues');
    issues.setAttribute('aria-label', issues.title + ' · ' + name);
    old.replaceWith(issues);
    row.dataset.name = name;
    row.dataset.issues = count;
    for (const action of row.querySelectorAll('a[onclick^=edit], a[onclick^=delete]')) {
      const verb = action.textContent.trim();
      action.className = 'gbp-label-' + verb.toLowerCase();
      action.title = verb + ' ' + name;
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

  function editor(form, priority = false) {
    form.classList.add('gbp-label-form');
    const name = form.querySelector('[id^="labelName-"], [id^="priorityName-"]');
    const color = form.querySelector('[id^="labelColor-"], [id^="priorityColor-"]');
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
    const nameField = field(name, priority ? 'Priority name' : 'Label name', name);
    const colorField = field(color, 'Color', picker);
    const description = form.querySelector('[id^="description-"]');
    const descriptionField = description && field(description, 'Description', description);
    if (descriptionField) {
      descriptionField.className = 'gbp-description';
      description.addEventListener('input', () => { error.textContent = ''; });
    }
    colorField.append(random);
    form.prepend(preview);
    error.setAttribute('role', 'alert');
    nameField.append(error);
    const valid = () => /^#[0-9a-f]{6}$/i.test(color.value);
    function update() {
      preview.textContent = name.value.trim() || (priority ? 'Priority preview' : 'Label preview');
      preview.style.backgroundColor = valid() ? color.value : '#888888';
      swatch.querySelector('i').style.backgroundColor = preview.style.backgroundColor;
      if (priority) tint(preview, preview.style.backgroundColor);
      else contrast(preview);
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
      if (!valid()) {
        colorField.append(error);
        error.textContent = 'Use a color like #0969da.';
        color.focus();
      } else if (description && description.value.length > 255) {
        descriptionField.append(error);
        error.textContent = 'Description cannot be longer than 255 characters.';
        description.focus();
      } else {
        nameField.append(error);
        return;
      }
      event.stopImmediatePropagation();
      event.preventDefault();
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
  function tint(element, color) {
    element.classList.add('gbp-priority');
    element.style.setProperty('--priority-color', color);
  }

  function priorityOptions() {
    const refresh = () => {
      for (const badge of document.querySelectorAll('.issue-priority')) {
        if (badge.style.backgroundColor) tint(badge, badge.style.backgroundColor);
      }
    };
    refresh();
    const sidebar = document.querySelector('#label-priority');
    if (sidebar) new MutationObserver(refresh).observe(sidebar, { childList: true, subtree: true });
    // Keep the menu link, checkmark, native data attributes and searchable text.
    for (const link of document.querySelectorAll('.dropdown-menu a:is(.toggle-priority,.priority,[href*="priority="])')) {
      const dot = link.querySelector('.label, .label-color');
      if (!dot?.style.backgroundColor || !link.textContent.trim()) continue;
      const option = document.createElement('span');
      option.textContent = link.textContent.trim();
      tint(option, dot.style.backgroundColor);
      for (const node of [...link.childNodes]) if (node.nodeType === Node.TEXT_NODE) node.remove();
      dot.replaceWith(option);
    }
  }

  function enhancePriorities(table) {
    // GitBucket 4.48 calls the removed jQuery size() in both the delete and
    // count callbacks. Restore just this alias on the priorities page.
    if (!$.fn.size) $.fn.size = function () { return this.length; };
    const create = document.querySelector('#new-priority-table');
    const body = table.tBodies[0];
    const head = document.createElement('div');
    head.className = 'gbp-label-head';
    head.innerHTML = '<h1 class="gbp-priority-title">Priorities</h1><span class="sr-only" role="status"></span>';
    create.before(head);
    const button = document.querySelector('#new-priority-button');
    if (button) {
      const wrapper = button.parentElement;
      head.append(button);
      wrapper.remove();
    }
    table.classList.add('gbp-label-table');
    const status = head.querySelector('[role=status]');
    const counter = table.tHead.rows[0].cells[0];
    const empty = document.querySelector('#priority-no-priorities');
    empty?.classList.add('gbp-label-empty');

    function move(row, handle, direction) {
      const rows = [...body.querySelectorAll('tr.priority-row')];
      const index = rows.indexOf(row) + direction;
      const target = rows[index];
      if (!target || !$(body).hasClass('ui-sortable')) return;
      if (direction < 0) target.before(row);
      else target.after(row);
      handle.focus();
      // Use the same save handler and CSRF setup as GitBucket's mouse sort.
      $(body).sortable('option', 'update').call(body);
      status.textContent = row.dataset.name + ', position ' + (index + 1) + ' of ' + rows.length;
    }

    function setup(row) {
      const link = row.querySelector('[id^="priority-row-content-"]');
      const badge = link.querySelector('span');
      badge.querySelector('i')?.remove();
      badge.textContent = badge.textContent.trim();
      tint(badge, badge.style.backgroundColor);
      actions(row, link, badge.textContent);
      const handle = row.querySelector('.priority-sort-handle');
      if (handle) {
        handle.tabIndex = 0;
        handle.setAttribute('role', 'group');
        handle.title = 'Move ' + row.dataset.name + ' with ↑ or ↓';
        handle.setAttribute('aria-label', handle.title);
        handle.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown');
        handle.addEventListener('keydown', event => {
          if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          if (!event.repeat) move(row, handle, event.key === 'ArrowUp' ? -1 : 1);
        });
      }
      const star = row.querySelector('.priority-default');
      if (star) {
        const text = document.createElement('span');
        text.textContent = 'Default';
        if (star.matches('a')) {
          star.append(text);
          const sync = () => {
            const selected = star.classList.contains('priority-default-selected');
            star.setAttribute('aria-pressed', String(selected));
            star.setAttribute('aria-label', 'Default priority · ' + row.dataset.name);
          };
          star.setAttribute('role', 'button');
          star.addEventListener('keydown', event => {
            if (event.key === ' ') {
              event.preventDefault();
              star.click();
            }
          });
          sync();
          new MutationObserver(sync).observe(star, { attributes: true, attributeFilter: ['class'] });
        } else {
          text.className = 'gbp-default';
          star.replaceWith(text);
        }
      }
    }

    function update() {
      const rows = body.querySelectorAll('tr.priority-row:not(.ui-sortable-placeholder)');
      for (const row of rows) if (!row.dataset.name) setup(row);
      for (const form of document.querySelectorAll('[id^="edit-priority-area-"] form:not(.gbp-label-form)')) editor(form, true);
      counter.textContent = rows.length + (rows.length === 1 ? ' priority' : ' priorities');
      if (empty) empty.hidden = rows.length > 0;
    }
    const observer = new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
        node.matches?.('tr.priority-row, div[id^="edit-priority-area-"]')))) update();
    });
    for (const target of [body, create]) observer.observe(target, { childList: true, subtree: true });
    update();
  }
})();
