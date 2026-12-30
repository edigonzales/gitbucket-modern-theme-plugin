// GitBucket shares one repository list template for issues and pull requests.
// Keep its original GET form, dropdowns, batch handlers, links, avatars
// and commit status controls.
(() => {
  const form = document.querySelector('#search-filter-form');
  const dashboard = document.querySelector('.gbp-dashboard');
  const type = dashboard?.dataset.dashboard || form?.querySelector('input[name=type]')?.value;
  if (type !== 'issues' && type !== 'pulls') return;
  const pulls = type === 'pulls';
  const noun = pulls ? 'pull requests' : 'issues';
  const itemPath = pulls ? /\/pull\/(\d+)$/ : /\/issues\/(\d+)$/;
  const states = dashboard?.querySelector('.nav-pills') || form?.previousElementSibling;
  const table = dashboard?.querySelector('.table-issues') || form?.nextElementSibling;
  const active = states?.querySelector('li.active > a');
  const filters = table?.querySelector('#table-issues-control');
  const head = filters?.closest('th');
  const all = head?.querySelector('input[type=checkbox]');
  const query = form?.querySelector('input[name=q]');
  const search = form?.querySelector('#search-btn');
  if (!states?.matches('.nav-pills') || !table?.matches('.table-issues') || !active || !head) return;
  if (!dashboard && (!query || !search || !all)) return;

  const params = new URL(active.href).searchParams;
  const state = params.get('state');
  if (state !== 'open' && state !== 'closed') return;
  const entries = [];
  for (const cell of table.querySelectorAll('tbody > tr > td')) {
    const title = cell.querySelector(':scope > a.issue-title');
    const id = title?.pathname.match(itemPath)?.[1];
    const aside = cell.querySelector(':scope > .pull-right:is(.small,.muted)');
    const meta = cell.querySelector(':scope > .muted.small');
    if (!title && table.tBodies[0].rows.length === 1) continue;
    if (!id || !aside || !meta || !(title.compareDocumentPosition(aside) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    entries.push({ cell, title, id, aside, meta });
  }

  function block(name, tag = 'div') {
    const el = document.createElement(tag);
    el.className = 'gbp-list-' + name;
    return el;
  }

  const index = block('index');
  index.dataset.type = type;
  if (dashboard) {
    table.before(index);
    index.append(table);
  } else {
    form.before(index);
    index.append(form, table);
    query.placeholder = 'Search ' + noun;
    query.setAttribute('aria-label', query.placeholder);
    search.setAttribute('aria-label', query.placeholder);
  }

  const bar = block('head');
  bar.append(...head.childNodes);
  head.append(bar);
  states.style.removeProperty('margin-bottom');
  if (dashboard) {
    const switches = dashboard.querySelector('.btn-group:has(a.switch)');
    bar.prepend(states);
    if (switches) states.after(switches);
    for (const a of states.querySelectorAll('a')) {
      const open = new URL(a.href).searchParams.get('state') === 'open';
      a.classList.add('gbp-dash-' + (pulls ? (open ? 'git-pull-request' : 'git-pull-request-closed') :
        (open ? 'issue-opened' : 'issue-closed')));
    }
  } else {
    all.after(states);
    all.setAttribute('aria-label', 'Select all ' + noun);
    if (!table.querySelector('tbody input[type=checkbox]')) {
      head.querySelector('#table-issues-batchedit')?.remove();
      all.remove();
    }
  }
  const empty = !entries.length && table.tBodies[0]?.querySelector('td');
  if (empty) {
    empty.classList.add('gbp-list-empty');
    // The active tab normalizes both the search field and dropdown filters.
    if (!dashboard && [...params.keys()].some(key => !['state', 'sort', 'direction', 'page'].includes(key))) {
      const clear = block('clear', 'a');
      clear.href = '?state=' + state;
      clear.textContent = 'Clear filters';
      empty.insertBefore(clear, empty.querySelector('a'));
    }
  }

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

  const closedPulls = new Map();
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
    else if (!pulls) status(icon, 'done', 'Closed');
    else {
      status(icon, 'unknown', 'Closed');
      if (!dashboard) closedPulls.set(Number(id), icon);
    }

    // Keep commit checks with the title. Only labels move to a separate
    // line when space is scarce. Unlabelled rows need no extra spacing.
    const main = block('main');
    const range = document.createRange();
    range.setStartBefore(title);
    range.setEndBefore(aside);
    main.append(range.extractContents());
    const labels = main.querySelectorAll(':scope > .label-color.small');
    if (labels.length) {
      const group = block('labels', 'span');
      group.append(...labels);
      main.append(group);
    }
    if (dashboard) {
      const repo = cell.querySelector(':scope > a');
      if (repo && repo !== title) {
        if (repo.nextSibling?.nodeType === Node.TEXT_NODE) repo.nextSibling.remove();
        repo.classList.add('gbp-dash-context');
        main.prepend(repo);
      }
      // This image formats the dashboard timestamp in UTC without a time zone.
      const stamp = meta.lastChild;
      const raw = stamp?.textContent.trim();
      if (stamp?.nodeType === Node.TEXT_NODE && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(raw)) {
        const iso = raw.replace(' ', 'T') + 'Z';
        const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000);
        const [unit, size] = [['year',31536000],['month',2592000],['day',86400],['hour',3600],['minute',60],['second',1]]
          .find(([, size]) => Math.abs(seconds) >= size || size === 1);
        const relative = document.createElement('time');
        relative.dateTime = iso;
        relative.title = raw + ' UTC';
        relative.textContent = new Intl.RelativeTimeFormat('en').format(Math.round(seconds / size), unit);
        stamp.replaceWith(' ',relative);
      }
    }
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
  if (closedPulls.size) {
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
          const icon = closedPulls.get(item.number);
          if (!icon || item.state !== 'closed' || typeof item.merged !== 'boolean') continue;
          if (item.merged) status(icon, 'merged', 'Merged');
          else status(icon, 'closed', 'Closed without merging');
        }
      }).catch(() => { /* Offline and HTML sign-in responses keep the neutral icon. */ });
  }
})();
