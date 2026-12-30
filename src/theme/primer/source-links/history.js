// Repository, file and pull request history use similar 4.48 tables. Validate the
// complete table before moving any links, tooltips or status widgets.
(() => {
  const comparison = document.querySelector('.gbp-compare-commits');
  if (comparison) {
    // Compare only supplies a group date, author, subject and SHA.
    const groups = [];
    for (const table of comparison.querySelectorAll(':scope > table')) {
      const heading = table.previousElementSibling;
      if (!heading?.matches('.muted')) return;
      const rows = [];
      for (const row of table.rows) {
        const [author, subject, link] = row.cells;
        const sha = link?.querySelector('a.monospace');
        const id = sha?.pathname.match(/\/commit\/([0-9a-f]{40})$/)?.[1];
        if (!id || !subject) return;
        rows.push({ author, subject, sha, id });
      }
      groups.push({ heading, rows });
    }
    if (!groups.length) return;
    const timeline = document.createElement('div');
    timeline.className = 'gbp-history';
    for (const { heading, rows } of groups) {
      const day = document.createElement('section');
      day.className = 'gbp-day';
      const title = document.createElement('h3');
      title.textContent = heading.textContent.trim();
      const list = document.createElement('ol');
      for (const { author, subject, sha, id } of rows) {
        const item = document.createElement('li');
        const message = document.createElement('div');
        const summary = document.createElement('div');
        summary.className = 'gbp-summary';
        const target = document.createElement(subject.querySelector('a') ? 'span' : 'a');
        target.className = 'gbp-subject';
        if (target.tagName === 'A') target.href = sha.href;
        subject.querySelector('.monospace')?.classList.remove('monospace');
        target.append(...subject.childNodes);
        summary.append(target);
        const meta = document.createElement('div');
        meta.className = 'gbp-byline';
        author.querySelector('.octicon-git-commit')?.remove();
        author.querySelector('img')?.classList.add('avatar');
        meta.append(...author.childNodes);
        message.append(summary, meta);
        item.append(message, commitTools(sha, id));
        list.append(item);
      }
      day.append(title, list);
      timeline.append(day);
    }
    comparison.replaceChildren(timeline);
    return;
  }
  const table = document.querySelector('.head + table.table-bordered, #pullreq-tab + .tab-content > table.table-bordered');
  if (!table?.rows.length) return;
  const entries = [];
  for (const row of table.rows) {
    const date = row.querySelector('th[rowspan]')?.textContent.trim();
    const actions = row.querySelector('td > .pull-right');
    const sha = actions?.querySelector('a.commit-message');
    const id = sha?.pathname.match(/\/commit\/([0-9a-f]{40})$/)?.[1];
    const browse = actions?.querySelector('a.button-link');
    const avatar = row.querySelector('.commit-avatar-image');
    const message = avatar?.nextElementSibling;
    const meta = message?.lastElementChild;
    if ((!date && !entries.length) || !id || !browse || !avatar?.firstElementChild ||
        !message?.querySelector(':scope > br') || meta?.tagName !== 'DIV') return;
    entries.push({ date, actions, sha, id, browse, avatar, message, meta });
  }

  const timeline = document.createElement('div');
  timeline.className = 'gbp-history';
  let list;
  for (const { date, actions, sha, id, browse, avatar, message, meta } of entries) {
    if (date) {
      const day = document.createElement('section');
      day.className = 'gbp-day';
      const heading = document.createElement('h3');
      const value = new Date(date + 'T00:00:00Z');
      heading.textContent = 'Commits on ' + (isNaN(value) ? date : value.toLocaleDateString('en-US',
        { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }));
      list = document.createElement('ol');
      list.dataset.date = date;
      day.append(heading, list);
      timeline.append(day);
    }

    const item = document.createElement('li');
    const summary = document.createElement('div');
    summary.className = 'gbp-summary';
    // PR summaries already link to the diff. Keep their target and any issue
    // references, and only create new links for plain text.
    const separator = message.querySelector(':scope > br');
    while (message.firstChild !== separator) {
      const node = message.firstChild;
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        const link = document.createElement('a');
        link.className = 'gbp-subject';
        link.href = sha.href;
        link.append(node);
        summary.append(link);
      } else {
        if (node.matches?.('a.commit-message') && node.href === sha.href) {
          node.classList.replace('commit-message', 'gbp-subject');
          node.classList.remove('strong');
        }
        summary.append(node);
      }
    }
    separator.replaceWith(summary);
    const description = message.querySelector('pre.commit-description');
    const omit = summary.querySelector('a.omit');
    if (description && omit) {
      const toggle = iconButton('gbp-expand', 'Toggle commit description');
      toggle.setAttribute('aria-controls', description.id);
      toggle.setAttribute('aria-expanded', 'false');
      description.style.removeProperty('display');
      description.hidden = true;
      toggle.addEventListener('click', () => {
        description.hidden = !description.hidden;
        toggle.setAttribute('aria-expanded', String(!description.hidden));
      });
      omit.replaceWith(toggle);
    }

    meta.classList.add('gbp-byline');
    meta.prepend(avatar.firstElementChild);
    // Only shorten the committer's timestamp when it repeats the group date.
    const stamps = meta.querySelectorAll(':scope > span.muted [data-toggle="tooltip"]');
    const stamp = stamps[stamps.length - 1];
    const timestamp = stamp?.title || stamp?.dataset.originalTitle;
    if (timestamp?.startsWith(list.dataset.date + ' ')) stamp.textContent = 'at ' + timestamp.slice(11, 16);

    const tools = commitTools(sha, id, browse);
    // Keep signature badges and tag links next to the author, even on phones.
    meta.append(...actions.querySelectorAll(':scope > span'));
    item.append(message, tools);
    list.append(item);
  }
  table.replaceWith(timeline);

  function commitTools(sha, id, browse) {
    const tools = document.createElement('div');
    tools.className = 'gbp-commit-tools';
    const copy = iconButton('gbp-copy-sha', 'Copy full SHA');
    let timer;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(id);
      } catch {
        window.prompt('Copy full SHA', id);
        return;
      }
      clearTimeout(timer);
      copied(true);
      timer = setTimeout(() => copied(false), 1800);
    });
    function copied(done) {
      copy.classList.toggle('gbp-copied', done);
      copy.title = done ? 'SHA copied' : 'Copy full SHA';
      copy.setAttribute('aria-label', copy.title);
    }
    sha.className = 'gbp-sha';
    sha.textContent = sha.textContent.trim();
    sha.title = id;
    tools.append(sha, copy);
    if (browse) {
      browse.className = 'gbp-browse';
      browse.title = 'Browse files at this commit';
      browse.setAttribute('aria-label', browse.title);
      browse.textContent = '';
      tools.append(browse);
    }
    return tools;
  }

  function iconButton(className, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.title = label;
    button.setAttribute('aria-label', label);
    return button;
  }
})();
