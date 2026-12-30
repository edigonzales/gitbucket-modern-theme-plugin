// The list and detail templates share a milestone row. Keep GitBucket's links,
// rendered Markdown, state filters, permission checks and delete confirmation.
(() => {
  const detail = /\/milestone\/\d+\/?$/.test(location.pathname);
  const table = document.querySelector('.content.body > table.table-issues');
  const body = table?.tBodies[0];
  if (!body || (detail ? !table.querySelector('.milestone-title') : !table.querySelector('.button-link'))) return;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  table.classList.add('gbp-ms');
  const rows = [...body.rows];
  const header = el('div', 'gbp-ms-top');
  const heading = el(detail ? 'a' : 'h1', 'gbp-ms-heading', 'Milestones');
  header.append(heading);
  table.before(header);
  const create = document.querySelector('.content.body > .pull-right > a[href$="/milestones/new"]');
  if (create) {
    const wrapper = create.parentElement;
    header.append(create);
    wrapper.remove();
  }

  function states(container) {
    container.classList.add('gbp-ms-states');
    for (const link of container.querySelectorAll('a')) {
      const parts = link.textContent.trim().match(/^(\d+)\s+(Open|Closed)$/);
      if (parts) link.replaceChildren(parts[2], el('span', 'badge', parts[1]));
      if (link.matches('.selected, .active > a')) link.setAttribute('aria-current', 'page');
    }
  }

  function actions(menu, title) {
    if (!menu?.querySelector('a')) return;
    const group = el('div', 'dropdown gbp-ms-actions');
    const trigger = el('button', 'dropdown-toggle gbp-ms-more');
    trigger.type = 'button';
    trigger.dataset.toggle = 'dropdown';
    trigger.setAttribute('aria-label', 'Actions for ' + title);
    trigger.setAttribute('aria-expanded', 'false');
    const items = el('ul', 'dropdown-menu pull-right');
    for (const link of menu.querySelectorAll('a')) {
      if (link.pathname.endsWith('/open')) link.textContent = 'Reopen';
      const item = document.createElement('li');
      item.append(link);
      items.append(item);
    }
    group.append(trigger, items);
    return group;
  }

  for (const row of rows) {
    const cell = row.cells[0];
    const card = cell.querySelector('.milestone.row');
    if (!card) {
      cell.classList.add('gbp-ms-empty');
      const link = cell.querySelector('a');
      const closed = table.querySelector('a.selected[href$="closed"]');
      cell.replaceChildren(el('strong', '', closed ? 'No closed milestones' : 'No open milestones'));
      if (link && !closed) cell.append(link);
      continue;
    }
    const title = card.querySelector('.milestone-title');
    const date = title.nextElementSibling;
    const due = date.textContent.match(/\d{4}-\d{2}-\d{2}/)?.[0];
    const closed = date.textContent.trim().startsWith('Closed');
    if (due && !closed) row.dataset.due = due;
    date.classList.add('gbp-ms-date');
    if (closed) date.classList.add('gbp-ms-closed');
    if (date.querySelector('.milestone-alert, .octicon-alert')) {
      date.classList.add('gbp-ms-late');
      if (due) date.textContent = 'Overdue · ' + due;
      else date.querySelector('.octicon-alert')?.remove();
    }
    const desc = cell.querySelector(':scope > .milestone-description');
    if (desc) title.parentElement.append(desc);
    const track = card.querySelector('.progress');
    const bar = track.querySelector('[role=progressbar]');
    bar.setAttribute('aria-label', title.textContent.trim() + ' completion');
    row.dataset.percent = bar.getAttribute('aria-valuenow');
    const stats = track.nextElementSibling.firstElementChild;
    const numbers = stats.textContent.match(/\d+/g);
    if (numbers?.length === 3) {
      stats.className = 'gbp-ms-stats';
      stats.replaceChildren();
      ['complete', 'open', 'closed'].forEach((state, index) => {
        const value = el(index ? 'a' : 'span', '');
        if (index) value.href = (detail ? location.pathname : title.pathname) + '?state=' + state;
        value.append(el('b', '', numbers[index] + (index ? '' : '%')), ' ' + state);
        stats.append(value);
      });
    }
    const menu = card.querySelector('.milestone-menu');
    const group = actions(menu, title.textContent.trim());
    if (group) card.append(group);
    menu?.remove();
    if (detail) {
      heading.href = location.pathname.replace(/\/milestone\/\d+\/?$/, '/issues/milestones') + (closed ? '?state=closed' : '');
      title.replaceWith(el('h1', 'milestone-title', title.textContent));
    }
  }

  if (detail) {
    table.classList.add('gbp-ms-detail');
    const tabs = table.nextElementSibling;
    if (!tabs?.matches('.nav-pills')) return;
    states(tabs);
    const issues = tabs.nextElementSibling;
    if (!issues?.matches('table.table-issues')) return;
    issues.classList.add('gbp-ms-issues');
    const th = issues.querySelector('thead th');
    if (th) {
      const controls = el('div', 'gbp-ms-bar');
      controls.append(...th.childNodes);
      controls.append(tabs);
      th.append(controls);
      if (!issues.querySelector('tbody input[type=checkbox]')) {
        controls.querySelector('input[type=checkbox]')?.remove();
        controls.querySelector('#table-issues-batchedit')?.remove();
      }
    }
    return;
  }

  const th = table.tHead.rows[0].cells[0];
  const toolbar = el('div', 'gbp-ms-bar');
  const links = el('div', '');
  links.append(...th.querySelectorAll('a.button-link'));
  states(links);
  toolbar.append(links);
  th.replaceChildren(toolbar);
  if (rows.length < 2) return;
  const sort = el('select', 'gbp-ms-sort');
  sort.setAttribute('aria-label', 'Sort milestones');
  sort.add(new Option('Sort', ''));
  if (rows.some(row => row.dataset.due)) {
    sort.add(new Option('Due date ↑', 'due'));
    sort.add(new Option('Due date ↓', '-due'));
  }
  sort.add(new Option('Most complete', '-percent'));
  sort.add(new Option('Least complete', 'percent'));
  sort.addEventListener('change', () => {
    const order = sort.value.startsWith('-') ? -1 : 1;
    const sorted = [...rows];
    if (sort.value) sorted.sort((a, b) => {
      if (sort.value.endsWith('percent')) return order * (a.dataset.percent - b.dataset.percent);
      const x = a.dataset.due, y = b.dataset.due;
      return x && y ? order * x.localeCompare(y) : Number(!x) - Number(!y);
    });
    body.append(...sorted);
  });
  toolbar.append(sort);
})();
