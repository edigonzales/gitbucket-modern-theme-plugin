// Enhance GitBucket 4.48's branch table without replacing its permission checks,
// protected-branch indicators, CI widgets or delete confirmation handlers.
(() => {
  const table = document.querySelector('table.branches');
  if (!table?.tHead || !table.tBodies[0]) return;
  const rows = [...table.tBodies[0].rows];
  if (!rows.length || rows.some(row => !row.querySelector('.branch-details > a') ||
      !row.querySelector('.branch-a-b-count') || !row.querySelector('.branch-action'))) return;
  const element = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const base = rows.find(row => row.querySelector('.branch-a-b-count .badge'));
  const root = location.pathname.replace(/\/branches\/?$/, '');
  const ref = row => row.querySelector('.branch-details a[href]').pathname.slice(root.length + '/tree/'.length);
  const baseName = base?.querySelector('.branch-details > a').textContent.trim();
  const baseRef = base && ref(base);
  const pending = new Map();
  const header = element('div', 'gbp-branches-head');
  const title = element('h1', 'gbp-branches-title', 'Branches');
  const field = element('label', 'gbp-branch-search');
  const search = element('input', 'form-control');
  search.type = 'search';
  search.placeholder = 'Search branches…';
  search.setAttribute('aria-label', 'Search branches');
  field.append(search);
  header.append(title, field);
  table.before(header);
  const empty = element('div', 'gbp-branches-empty');
  empty.setAttribute('role', 'status');
  table.after(empty);
  table.classList.add('gbp-branches');
  table.setAttribute('aria-label', 'Branches');
  const headings = table.tHead.rows[0];
  headings.replaceChildren();
  for (const label of ['Branch', 'Updated', 'Behind', 'Ahead', 'Pull request']) {
    const th = element('th', '', label);
    th.scope = 'col';
    headings.append(th);
  }
  if (base) table.tBodies[0].prepend(base);

  function copyButton(name) {
    const button = element('button', 'gbp-copy-branch');
    button.type = 'button';
    let timer;
    function feedback(done) {
      button.classList.toggle('gbp-copied', done);
      button.title = done ? 'Branch name copied' : 'Copy branch name';
      button.setAttribute('aria-label', button.title);
    }
    feedback(false);
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(name); }
      catch { window.prompt('Copy branch name', name); return; }
      clearTimeout(timer);
      feedback(true);
      timer = setTimeout(() => feedback(false), 1800);
    });
    return button;
  }

  const entries = rows.map(row => {
    const details = row.querySelector('.branch-details');
    const link = details.querySelector(':scope > a');
    const name = link.textContent.trim();
    link.title = name;
    const group = element('div', 'gbp-branch-name');
    const shield = details.querySelector('.octicon-shield');
    details.prepend(group);
    group.append(link, copyButton(name));
    if (shield) group.append(shield);

    const updated = element('td', 'gbp-updated');
    const meta = details.querySelector('.branch-meta');
    const time = meta?.querySelector('[data-toggle=tooltip]');
    const author = meta?.querySelector('a.muted-link');
    if (meta) updated.append(meta);
    if (time && author && author.origin === location.origin) {
      const label = author.textContent.trim();
      const image = element('img', 'avatar');
      image.loading = 'lazy';
      image.src = author.pathname + '/_avatar';
      image.alt = '';
      image.addEventListener('error', () => image.remove());
      author.title = label;
      author.setAttribute('aria-label', label);
      author.replaceChildren(image, element('span', 'gbp-branch-author', label));
      meta.replaceChildren(author, time);
    }
    details.after(updated);
    const counts = row.querySelector('.branch-a-b-count');
    const [ahead, behind] = counts.querySelectorAll('.count-value');
    const actions = row.querySelector('.branch-action');
    const compare = actions.querySelector('a[href*="/compare/"]');
    if (compare) compare.classList.add('gbp-branch-compare');
    if (ahead && behind) {
      // The native widget puts Ahead first. Keep each number with its own label.
      const url = compare?.href || (baseRef && root + '/compare/' + baseRef + '...' + ref(row));
      const cells = [behind, ahead].map((value, i) => {
        const label = i ? 'Ahead' : 'Behind';
        const cell = element('td', 'branch-a-b-count gbp-' + label.toLowerCase());
        const counter = element(url ? 'a' : 'span', 'gbp-count');
        if (url) counter.href = url;
        const count = value.textContent.trim();
        counter.title = count + (count === '1' ? ' commit ' : ' commits ') + label.toLowerCase() + ' ' + (baseName || '');
        counter.setAttribute('aria-label', counter.title);
        counter.append(element('span', 'gbp-count-label', label), value);
        cell.append(counter);
        return cell;
      });
      counts.replaceWith(...cells);
    } else {
      counts.colSpan = 2;
      counts.classList.add('gbp-branch-default');
      if (!counts.querySelector('.badge')) counts.classList.add('gbp-no-count');
    }
    const state = actions.querySelector('a.label');
    const number = actions.querySelector('a[href*="/pull/"]:not(.label)');
    if (state && number && state.href === number.href) {
      const id = number.textContent.trim();
      const subject = number.title;
      const setState = text => {
        number.dataset.state = text.toLowerCase();
        number.title = text + ' ' + id + ' · ' + subject;
        number.setAttribute('aria-label', number.title);
      };
      number.classList.add('gbp-branch-pr');
      setState(state.textContent.trim());
      if (number.dataset.state === 'open') pending.set(Number(id.slice(1)), setState);
      state.remove();
    }
    const trash = actions.querySelector('.octicon-trashcan')?.closest('a');
    if (trash) {
      trash.setAttribute('aria-label', 'Delete branch ' + name);
      if (trash.classList.contains('disabled')) {
        trash.setAttribute('aria-disabled', 'true');
        trash.tabIndex = 0;
      }
    }
    return { row, name: name.toLowerCase() };
  });
  search.addEventListener('input', () => {
    const term = search.value.trim().toLowerCase();
    for (const entry of entries) entry.row.hidden = !entry.name.includes(term);
    empty.textContent = entries.every(entry => entry.row.hidden) ? 'No matching branches' : '';
  });

  // GitBucket renders draft requests as Open. Use the repository API only when needed.
  async function drafts() {
    const path = location.pathname.replace(/\/([^/]+\/[^/]+)\/branches\/?$/, '/api/v3/repos/$1/pulls');
    for (let page = 1; pending.size; page++) {
      const response = await fetch(path + '?state=open&per_page=100&page=' + page, { mode: 'same-origin' });
      if (!response.ok) return;
      const pulls = await response.json();
      if (!Array.isArray(pulls)) return;
      for (const pull of pulls) {
        if (pull.draft === true) pending.get(pull.number)?.('Draft');
        pending.delete(pull.number);
      }
      if (!pulls.length || !response.headers.get('Link')?.includes('rel="next"')) break;
    }
  }
  drafts().catch(() => { /* Keep GitBucket's original status when the API is unavailable. */ });
})();
