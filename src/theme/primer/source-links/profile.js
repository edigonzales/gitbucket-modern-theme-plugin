// GitBucket renders a user panel and the permitted tabs on all profile routes.
(() => {
  const root = document.querySelector('.content.body');
  const tabs = root?.querySelector(':scope > ul.nav-tabs');
  const side = document.querySelector('.main-sidebar .sidebar');
  const identity = side?.querySelector('.user-panel');
  const info = identity?.querySelector('.info');
  const handle = info?.querySelector('p');
  const repo = tabs?.querySelector('a[href$="?tab=repositories"]');
  const activity = tabs?.querySelector('a[href$="?tab=activity"]');
  const snippets = tabs?.querySelector('a[href$="/_profile"]');
  const active = tabs?.querySelector('.active a');
  const members = tabs?.querySelector('a[href$="?tab=members"]');
  if (!repo || !handle || !active) return;
  const view = active === members ? 'members' : active === repo ? 'repos' : active === activity ? 'feed' : active === snippets ? 'snippets' : null;
  if (!view) return;

  const layout = document.createElement('div');
  layout.className = 'gbp-profile-layout';
  root.before(layout);
  const card = document.createElement(members ? 'header' : 'aside');
  card.className = members ? 'gbp-org' : 'gbp-person';
  if (members) layout.classList.add('gbp-group-layout');
  card.append(...side.childNodes);
  layout.append(card, root);
  document.body.classList.add('gbp-profile-page');
  document.querySelector('.main-header .sidebar-toggle')?.remove();
  const name = document.createElement('h1');
  handle.remove();
  name.textContent = info.textContent.trim() || handle.textContent;
  info.replaceChildren(name);
  if (name.textContent !== handle.textContent) info.append(handle);
  const edit = tabs.querySelector(members ? 'a[href$="/_editgroup"]' : 'a[href$="/_edit"]');
  if (edit) {
    const item = edit.closest('li');
    identity.nextElementSibling.after(edit);
    item.remove();
  }
  const groups = card.querySelector('.sidebar-menu');
  if (groups) groups.className = 'gbp-person-groups';
  const details = identity.nextElementSibling;
  details.removeAttribute('style');
  for (const p of details.querySelectorAll('p')) p.removeAttribute('style');
  details.querySelector('.octicon-home')?.classList.replace('octicon-home', 'octicon-link');
  details.querySelector('.octicon-clock')?.classList.replace('octicon-clock', 'octicon-calendar');

  if (members) {
    const date = details.querySelector('.octicon-calendar')?.nextSibling;
    if (date?.nodeType === Node.TEXT_NODE) date.textContent = date.textContent.replace('Joined on', 'Created on');
    const avatar = identity.querySelector('.image');
    if (avatar) card.prepend(avatar);
    card.prepend(name);
    if (info.contains(handle)) name.append(handle);
    identity.remove();
    details.className = 'gbp-org-details';
  }
  root.dataset.profile = view;
  const panel = document.createElement('div');
  panel.className = 'container';
  while (tabs.nextSibling) panel.append(tabs.nextSibling);
  root.append(panel);
  const rows = panel.querySelectorAll(':scope > .block .repository-content');
  if (view === 'repos' || view === 'members') {
    const count = document.createElement('span');
    count.className = 'gbp-profile-count';
    count.textContent = view === 'members' ? panel.querySelectorAll(':scope > .block').length : rows.length;
    active.append(count);
  }
  for (const node of [...panel.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && /^No (repositories|snippets|activity)/i.test(node.textContent.trim())) {
      const message = document.createElement('p');
      message.className = 'gbp-dash-empty';
      message.textContent = node.textContent.trim();
      node.replaceWith(message);
    }
  }
  if (view !== 'snippets') return;
  for (const row of rows) {
    const icon = row.previousElementSibling?.querySelector('.octicon-gist');
    if (icon) icon.className = 'gbp-dash-file-code';
    const link = row.querySelector('.block-header a');
    if (!link || link.origin !== location.origin || !link.pathname.startsWith(active.pathname.replace(/_profile\/?$/, ''))) continue;
    const pre = document.createElement('pre');
    pre.className = 'prettyprint gbp-preview';
    pre.hidden = true;
    row.append(pre);
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      observer.disconnect();
      preview(link, pre).catch(() => pre.remove());
    });
    observer.observe(row);
  }

  // Read only the first code block from the same-origin detail page.
  // Never mount the returned HTML or run its scripts.
  async function preview(link, pre) {
    const response = await fetch(link.href, {mode:'same-origin', redirect:'error'});
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return;
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const source = template.content.querySelector('pre.prettyprint.blob')?.textContent;
    if (!source) return;
    const lines = source.slice(0, 2400).split('\n', 6).join('\n');
    pre.textContent = lines + (source.trimEnd().length > lines.length ? '\n…' : '');
    if (window.prettyPrintOne) {
      const language = link.textContent.trim().split('.').pop().toLowerCase();
      pre.innerHTML = window.prettyPrintOne(pre.innerHTML, language);
    }
    pre.hidden = false;
  }
})();
