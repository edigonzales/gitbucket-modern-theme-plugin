// GitBucket 4.48 renders individual PR diffs asynchronously, including when
// whitespace settings change. Leave its controls, links and handlers intact.
(() => {
  const tab = document.querySelector('#pullreq-tab + .tab-content, .gbp-compare-files');
  const list = tab?.querySelector('#commit-file-list');
  const toggle = tab?.querySelector('#toggle-file-list');
  const controls = tab?.querySelector(':scope > .pull-right:has(#btn-unified)');
  const files = tab?.querySelectorAll(':scope > table.diff-outside');
  if (!list || !toggle || !controls || !files.length) return;

  const bar = element('div', 'gbp-files-bar');
  const total = element('span', 'gbp-files-total');
  const chevron = element('span', 'gbp-list-chevron');
  const prefix = toggle.previousSibling;
  if (prefix?.nodeType === Node.TEXT_NODE && prefix.textContent.trim() === 'Showing') prefix.remove();
  controls.before(bar);
  controls.className = 'gbp-files-actions';
  controls.style.removeProperty('margin-bottom');
  bar.append(toggle, total, controls);
  toggle.append(chevron);
  toggle.setAttribute('aria-controls', list.id);
  toggle.setAttribute('role', 'button');
  toggle.addEventListener('keydown', onSpace);
  const expanded = () => toggle.setAttribute('aria-expanded', list.style.display !== 'none');
  expanded();
  new MutationObserver(expanded).observe(list, { attributes: true, attributeFilter: ['style'] });

  function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function onSpace(event) {
    if (event.key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  }

  function copyButton(path) {
    const button = element('button', 'gbp-copy-path');
    button.type = 'button';
    let timer;
    function feedback(done) {
      button.title = done ? 'Path copied' : 'Copy file path';
      button.setAttribute('aria-label', button.title);
      button.classList.toggle('gbp-copied', done);
    }
    feedback(false);
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(path);
        feedback(true);
        clearTimeout(timer);
        timer = setTimeout(() => feedback(false), 1800);
      } catch {
        window.prompt('Copy file path', path);
      }
    });
    return button;
  }

  function fileHeader(file) {
    const header = file.querySelector('th.box-header');
    const link = header?.querySelector('.file-hash');
    const path = file.getAttribute('filename');
    if (!link || !path) return;
    header.classList.add('gbp-file-head');
    link.title = path;
    link.after(copyButton(path));
    // The original Bootstrap transition can drop a second toggle while the
    // separate icon handler still runs. Keep one synchronous state per file.
    const icon = header.querySelector('.rotate[data-toggle="collapse"]');
    const rows = file.querySelectorAll(':scope > tbody > tr.collapse');
    if (icon && rows.length === 1 && icon.dataset.target === '.diff-collapse-' + file.dataset.diffId) {
      const button = element('button', 'gbp-toggle-diff');
      button.type = 'button';
      button.setAttribute('aria-label', 'Toggle diff for ' + path);
      const row = rows[0];
      button.setAttribute('aria-expanded', row.classList.contains('in'));
      button.addEventListener('click', () => {
        button.setAttribute('aria-expanded', row.classList.toggle('in'));
      });
      icon.replaceWith(button);
    }
    const actions = header.querySelector('.pull-right');
    if (!actions) return;
    const menu = element('details', 'gbp-file-options');
    const trigger = element('summary', 'gbp-file-more');
    trigger.title = 'File options';
    trigger.setAttribute('aria-label', 'File options for ' + path);
    actions.className = 'gbp-file-menu';
    const view = actions.querySelector('a.btn');
    if (view) {
      view.className = 'gbp-view-file';
      if (view.textContent.trim() === 'View') view.textContent = 'View file';
    }
    menu.append(trigger, actions);
    header.append(menu);
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = tab.querySelector('.gbp-file-options[open]');
    if (menu) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    for (const menu of tab.querySelectorAll('.gbp-file-options[open]')) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });

  function segments(bar, add, del) {
    const used = Math.min(5, add + del);
    let green = Math.round(used * add / (add + del || 1));
    if (add && del) green = Math.max(1, Math.min(used - 1, green));
    bar.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const color = i < green ? 'text-diff-added' : i < used ? 'text-diff-deleted' : '';
      bar.append(element('span', color));
    }
    bar.setAttribute('aria-hidden', 'true');
  }

  const counts = new Map();
  function summary() {
    if (counts.size !== files.length || list.children.length !== files.length) {
      total.replaceChildren();
      return;
    }
    let add = 0, del = 0;
    for (const pair of counts.values()) {
      add += pair.add;
      del += pair.del;
    }
    const blocks = element('span', 'diffstat-bar');
    segments(blocks, add, del);
    total.replaceChildren(element('span', 'text-diff-added', '+' + add),
      element('span', 'text-diff-deleted', '−' + del), blocks);
  }

  // Only describe a visible run with contiguous line numbers on both sides.
  // An empty final skip row has no following range.
  function ranges(table) {
    for (const marker of table.querySelectorAll('td.skip')) {
      if (!['', '...'].includes(marker.textContent.trim())) continue;
      const old = [], next = [];
      for (let row = marker.parentElement.nextElementSibling; row && !row.querySelector('td.skip'); row = row.nextElementSibling) {
        if (row.classList.contains('not-diff')) continue;
        for (const cell of row.querySelectorAll('th.line-num[line-number]')) {
          const side = cell.classList.contains('oldline') ? old : next;
          side.push(Number(cell.getAttribute('line-number')));
        }
      }
      if ([old, next].every(nums => nums.length && nums.every((n, i) => n === nums[0] + i))) {
        marker.textContent = '@@ -' + old[0] + ',' + old.length + ' +' + next[0] + ',' + next.length + ' @@';
      }
    }
  }

  function refresh(container) {
    const file = container.closest('table.diff-outside');
    const table = container.querySelector('table.diff[add][del]');
    counts.delete(file);
    if (!table) return;
    const add = Number(table.getAttribute('add')), del = Number(table.getAttribute('del'));
    if (!Number.isSafeInteger(add) || !Number.isSafeInteger(del) || add < 0 || del < 0) return;
    counts.set(file, { add, del });
    ranges(table);
    const entry = list.querySelector('[data-diff-id="' + CSS.escape(file.dataset.diffId) + '"]');
    for (const parent of [file.querySelector('th.box-header'), entry]) {
      const bar = parent?.querySelector('.diffstat-bar');
      if (bar) segments(bar, add, del);
    }
  }
  const observer = new MutationObserver(records => {
    for (const container of new Set(records.map(record => record.target))) refresh(container);
    summary();
  });
  for (const file of files) {
    fileHeader(file);
    const container = file.querySelector('.diffText');
    if (!container) continue;
    refresh(container);
    observer.observe(container, { childList: true });
  }
  summary();
})();
