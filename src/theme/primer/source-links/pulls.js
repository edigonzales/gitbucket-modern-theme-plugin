// Enhance the repository PR list only. Keep the original GET form, dropdowns,
// batch handlers, links, avatars and commit status controls.
(() => {
  const form = document.querySelector('#search-filter-form:has(input[name=type][value=pulls])');
  const states = form?.previousElementSibling;
  const table = form?.nextElementSibling;
  const active = states?.querySelector('li.active > a');
  const filters = table?.querySelector('#table-issues-control');
  const head = filters?.closest('th');
  const all = head?.querySelector('input[type=checkbox]');
  const query = form?.querySelector('input[name=q]');
  const search = form?.querySelector('#search-btn');
  if (!query || !search || !states?.matches('.nav-pills') || !table?.matches('.table-issues') || !active || !all) return;

  const state = new URL(active.href).searchParams.get('state');
  if (state !== 'open' && state !== 'closed') return;
  const entries = [];
  for (const cell of table.querySelectorAll('tbody > tr > td')) {
    const title = cell.querySelector(':scope > a.issue-title');
    const id = title?.pathname.match(/\/pull\/(\d+)$/)?.[1];
    const aside = cell.querySelector(':scope > .pull-right.small');
    const meta = cell.querySelector(':scope > .muted.small');
    if (!title && table.tBodies[0].rows.length === 1) continue;
    if (!id || !aside || !meta || !(title.compareDocumentPosition(aside) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    entries.push({ cell, title, id, aside, meta });
  }

  function block(name, tag = 'div') {
    const el = document.createElement(tag);
    el.className = 'gbp-pr-' + name;
    return el;
  }

  const index = block('index');
  form.before(index);
  index.append(form, table);
  query.placeholder = 'Search pull requests';
  query.setAttribute('aria-label', query.placeholder);
  search.setAttribute('aria-label', query.placeholder);

  const bar = block('head');
  bar.append(...head.childNodes);
  head.append(bar);
  states.style.removeProperty('margin-bottom');
  all.after(states);
  all.setAttribute('aria-label', 'Select all pull requests');
  if (!table.querySelector('tbody input[type=checkbox]')) {
    // Without any checkboxes, GitBucket's initial change event never hides the batch controls.
    head.querySelector('#table-issues-batchedit')?.remove();
    all.remove();
  }
  if (!entries.length) table.tBodies[0].querySelector('td')?.classList.add('gbp-pr-empty');

  // A disclosure around the original controls lets Bootstrap keep its own
  // filter menus and jQuery's show/hide logic for bulk editing.
  const more = block('more', 'button');
  more.type = 'button';
  more.title = 'Filters and sorting';
  more.setAttribute('aria-label', more.title);
  more.setAttribute('aria-controls', filters.id);
  more.setAttribute('aria-expanded', 'false');
  const tray = block('filters');
  filters.before(more, tray);
  tray.append(filters);
  const open = () => more.getAttribute('aria-expanded') === 'true';
  more.addEventListener('click', () => more.setAttribute('aria-expanded', !open()));
  bar.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open() && !tray.querySelector('.open') && more.offsetWidth) {
      more.setAttribute('aria-expanded', 'false');
      more.focus();
    }
  });

  const icons = new Map();
  function status(icon, kind, label) {
    icon.dataset.state = kind;
    icon.title = label;
    icon.setAttribute('aria-label', label);
  }

  for (const { cell, title, id, aside, meta } of entries) {
    const row = block('row');
    const check = cell.querySelector(':scope > input[type=checkbox]');
    if (check) row.append(check);
    const icon = block('status', 'span');
    icon.setAttribute('role', 'img');
    if (state === 'open') status(icon, 'open', 'Open');
    else status(icon, 'unknown', 'Closed');
    icons.set(Number(id), icon);

    // Keep labels and any commit checks in the same flow as the title.
    const main = block('main');
    const range = document.createRange();
    range.setStartBefore(title);
    range.setEndBefore(aside);
    main.append(range.extractContents());
    const time = meta.querySelector(':scope > span[data-toggle=tooltip]');
    const author = meta.querySelector(':scope > a.username');
    if (time && author && time.nextElementSibling === author) {
      const byline = document.createRange();
      byline.setStart(meta, 0);
      byline.setEndAfter(author);
      byline.deleteContents();
      meta.prepend('#' + id + ' · ', author, ' opened ', time);
    }
    row.append(icon, main, meta, aside);
    cell.append(row);
  }

  // GitBucket 4.48 omits merge information in listparts. Request at most
  // one page, using the active tab's normalized filters and current page.
  // Keep unmatched rows neutral if API pagination or permissions differ.
  if (state === 'closed' && icons.size) {
    const url = new URL(form.action);
    url.pathname = url.pathname.replace(/\/([^/]+\/[^/]+\/pulls)$/, '/api/v3/repos/$1');
    url.search = active.search;
    const page = new URLSearchParams(location.search).get('page');
    if (page) url.searchParams.set('page', page);
    fetch(url, { mode: 'same-origin', headers: { Accept: 'application/json' } })
      .then(response => response.ok ? response.json() : null)
      .then(items => {
        if (!Array.isArray(items)) return;
        for (const item of items) {
          const icon = icons.get(item.number);
          if (!icon || item.state !== 'closed' || typeof item.merged !== 'boolean') continue;
          if (item.merged) status(icon, 'merged', 'Merged');
          else status(icon, 'closed', 'Closed without merging');
        }
      }).catch(() => { /* Offline and HTML sign-in responses keep the neutral icon. */ });
  }
})();
