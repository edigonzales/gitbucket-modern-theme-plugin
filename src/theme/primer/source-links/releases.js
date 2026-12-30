// GitBucket 4.48 mixes tags and published releases on each paginated list page.
// The detail view shares the same metadata and notes, with a separate action form.
(() => {
  const list = document.querySelector('.content.body > table.table-releases');
  const detail = document.querySelector('.content.body > .row:has(> .col-md-10 > .markdown-body > ul#attachedFiles)');
  if (!list && !detail) return;
  const rows = list ? [...list.tBodies[0].rows].map(row => row.cells[0]) : [detail];
  const entries = rows.map(row => {
    const refs = row.querySelector(':scope > .col-md-2');
    const notes = row.querySelector(':scope > .col-md-10 > .markdown-body');
    const assets = notes?.lastElementChild;
    const heading = notes?.querySelector(':scope > h3:first-child');
    const tag = refs?.querySelector('a.strong');
    if (!notes || !assets?.matches('ul') || (!tag && !heading)) return null;
    return { refs, notes, assets, heading, tag };
  });
  if (entries.some(entry => !entry)) return;

  function make(tag, name, text) {
    const el = document.createElement(tag);
    el.className = 'gbp-release-' + name;
    if (text) el.textContent = text;
    return el;
  }
  function copySha(id) {
    const copy = make('button', 'copy');
    copy.type = 'button';
    const feedback = done => {
      copy.classList.toggle('gbp-copied', done);
      copy.title = done ? 'SHA copied' : 'Copy full SHA';
      copy.setAttribute('aria-label', copy.title);
    };
    let timer;
    feedback(false);
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(id); }
      catch { window.prompt('Copy full SHA', id); return; }
      clearTimeout(timer);
      feedback(true);
      timer = setTimeout(() => feedback(false), 1800);
    });
    return copy;
  }

  const section = make('div', 'page');
  const bar = make('div', 'bar');
  const releases = document.querySelector('.sidebar-menu a[href$="/releases"]')?.pathname;
  if (!releases) return;
  if (list) {
    bar.append(make('h1', 'title', 'Releases'));
  } else {
    const back = make('a', 'back', 'Releases');
    back.href = releases;
    bar.append(back);
  }
  section.append(bar);
  if (!entries.length) {
    const empty = make('div', 'empty');
    empty.append(make('h2', 'message', "There aren’t any releases yet"),
      make('p', 'hint', 'Tags appear here as soon as they are pushed. A release can then be created from a tag.'));
    section.append(empty);
  }
  for (const entry of entries) {
    const { refs, notes, assets, heading, tag } = entry;
    const card = make('article', 'card');
    const top = make('header', 'header');
    const line = make('div', 'line');
    const title = make(list ? 'h2' : 'h1', 'name');
    const meta = make('div', 'meta');
    entry.card = card;
    entry.tagName = tag?.textContent.trim();
    line.append(title);
    if (heading) {
      const actions = heading.querySelector(':scope > .pull-right');
      if (actions) line.append(actions);
      title.append(...heading.childNodes);
      const author = heading.nextElementSibling;
      if (author?.matches('p.muted')) meta.append(author);
      heading.remove();
      if (tag) meta.append(tag);
    } else {
      card.classList.add('gbp-release-tag');
      title.append(tag);
      const create = notes.querySelector(':scope > .pull-right');
      if (create) line.append(create);
      const message = notes.firstElementChild;
      if (message?.matches('div')) {
        message.querySelectorAll('br').forEach(br => br.remove());
        if (message.textContent.trim() === entry.tagName) message.remove();
      }
    }
    const commit = refs?.querySelector('a.monospace');
    if (commit) {
      const group = make('span', 'commit');
      group.append(commit);
      const sha = commit.pathname.match(/\/commit\/([0-9a-f]{40})$/)?.[1];
      if (sha) group.append(copySha(sha));
      meta.append(group);
    }
    if (!heading && refs?.querySelector('span.muted')) meta.append(refs.querySelector('span.muted'));
    top.append(line, meta);
    card.append(top);
    assets.remove();
    if (notes.childElementCount || notes.textContent.trim()) card.append(notes);
    if (heading) {
      const downloads = make('details', 'downloads');
      const summary = make('summary', 'summary', 'Assets');
      summary.append(make('span', 'count badge', String(assets.children.length)));
      downloads.open = Boolean(detail);
      summary.addEventListener('click', () => { entry.touched = true; });
      assets.removeAttribute('style');
      downloads.append(summary, assets);
      card.append(downloads);
      entry.downloads = downloads;
      entry.title = title;
    } else {
      const archives = make('div', 'archives');
      archives.append(...assets.querySelectorAll('li > a'));
      card.append(archives);
    }
    entry.text = [title.textContent, entry.tagName].join(' ').toLowerCase();
    section.append(card);
  }
  if (list && entries.length) {
    const field = make('label', 'search');
    const search = document.createElement('input');
    search.className = 'form-control';
    search.type = 'search';
    search.placeholder = 'Find a release or tag on this page…';
    search.setAttribute('aria-label', search.placeholder);
    const status = make('div', 'status');
    status.setAttribute('role', 'status');
    search.addEventListener('input', () => {
      const term = search.value.trim().toLowerCase();
      for (const entry of entries) entry.card.hidden = !entry.text.includes(term);
      status.textContent = entries.every(entry => entry.card.hidden) ? 'No matching releases or tags on this page.' : '';
    });
    field.append(search);
    bar.append(field);
    section.append(status);
  }
  (list || detail).replaceWith(section);

  // Tag order and publication order can differ. Never guess the latest release.
  if (entries.some(entry => entry.heading)) {
    const endpoint = releases.replace(/\/([^/]+\/[^/]+\/releases)$/, '/api/v3/repos/$1/latest');
    fetch(endpoint, { mode: 'same-origin' })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data?.tag_name) return;
        const latest = entries.find(entry => entry.heading && entry.tagName === data.tag_name);
        if (!latest) return;
        latest.title.after(make('span', 'latest', 'Latest'));
        if (!latest.touched) latest.downloads.open = true;
      }).catch(() => { /* Keep the notes and download controls available offline. */ });
  }
})();
