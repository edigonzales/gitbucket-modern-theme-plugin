// Extend only the navigation and content already rendered for this viewer.
(() => {
  const root = document.querySelector('.content.body');
  const tabs = root?.querySelector(':scope > ul.nav-tabs');
  const panel = tabs?.nextElementSibling;
  if (!panel?.matches('.container')) return;
  const links = [...tabs.querySelectorAll('li > a')];
  const current = tabs.querySelector('.active a');
  if (!current) return;
  const profile = root.dataset.profile;
  const page = profile || current.pathname.split('/dashboard/')[1]?.split('/')[0] || 'feed';
  const icons = profile ? {repos:'repo', feed:'pulse', members:'people', snippets:'code'} : {feed:'rss', repos:'repo', issues:'issue-opened', pulls:'git-pull-request'};
  if (!icons[page]) return;
  const el = (tag, cls, text = '') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  root.classList.add('gbp-dashboard');
  root.dataset.dashboard = page;
  const heading = el('div', 'gbp-dash-heading');
  if (!profile) heading.append(el('h1', '', 'Dashboard'));
  const bar = el('div', 'gbp-dash-bar');
  tabs.before(heading, bar);
  bar.append(tabs);
  current.setAttribute('aria-current', 'page');
  if (profile) {
    if (page === "feed") bar.after(heading);
    else heading.remove();
  }
  for (const a of links) {
    if (profile) {
      const tab = new URL(a.href).searchParams.get('tab');
      a.classList.add('gbp-dash-' + (tab === 'members' ? icons.members : tab === 'activity' ? icons.feed : tab === 'repositories' ? icons.repos : icons.snippets));
      continue;
    }
    const key = a.pathname.split('/dashboard/')[1]?.split('/')[0] || 'feed';
    a.classList.add('gbp-dash-' + (icons[key] || 'dot'));
  }
  if (links.length > 2) {
    // Keep the current destination and the feed visible on narrow screens.
    const more = el('details', 'gbp-dash-more');
    const summary = el('summary', '', 'More');
    summary.append(el('span', 'caret'));
    const nav = el('nav', 'gbp-dash-popup');
    nav.setAttribute('aria-label', profile ? 'More profile views' : 'More dashboard views');
    more.append(summary, nav);
    bar.append(more);
    const first = current === links[0] ? links[1] : links[0];
    for (const link of links) {
      if (link === current || link === first) continue;
      link.parentElement.classList.add('gbp-dash-extra');
      nav.append(link.cloneNode(true));
    }
    document.addEventListener('click', e => { if (!more.contains(e.target)) more.open = false; });
    more.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        more.open = false;
        summary.focus();
      }
    });
  }

  const repos = tabs.querySelector('a[href$="/dashboard/repos"]');
  const create = document.querySelector('.main-header a[href$="/new"]');
  function newRepo() {
    const a = el('a', 'btn btn-success btn-sm gbp-dash-repo', 'New');
    a.href = create.href;
    a.setAttribute('aria-label', 'New repository');
    return a;
  }
  const side = document.querySelector('.sidebar-menu:has(#filter-box)');
  const caption = side?.querySelector('.header');
  if (caption) {
    side.classList.add('gbp-dash-side');
    caption.textContent = 'Recent repositories';
    if (repos && create) caption.append(newRepo());
    side.querySelectorAll('.octicon-lock').forEach(i => i.classList.add('gbp-dash-lock'));
    if (repos) {
      const item = el('li', 'gbp-dash-all');
      const show = el('a', '', 'Show all');
      show.href = repos.href;
      item.append(show);
      side.append(item);
    }
  }
  const empty = el('p', 'gbp-dash-empty');
  empty.setAttribute('role', 'status');
  if (page === 'members') {
    const people = [];
    for (const row of panel.querySelectorAll(':scope > .block')) {
      const header = row.querySelector('.block-header');
      const link = header?.querySelector('a:not(:has(img))');
      if (!link) continue;
      // The manager marker is plain text after the user link in GitBucket 4.48.
      const marker = link.nextSibling;
      const manager = marker?.nodeType === Node.TEXT_NODE && marker.textContent.trim() === '(Manager)';
      if (manager) marker.remove();
      const role = manager ? 'Manager' : 'Member';
      header.append(el('span','gbp-role',role));
      row.classList.add('gbp-member');
      row.dataset.role = role;
      people.push({row, role, name:link.textContent.trim().toLowerCase()});
    }
    if (!people.length) return;
    const tools = el('div','gbp-dash-tools');
    const input = el('input','form-control');
    input.type = 'search';
    input.placeholder = 'Find a member…';
    input.setAttribute('aria-label','Find a member');
    tools.append(input);
    const roles = el('select','form-control');
    roles.setAttribute('aria-label','Member role');
    roles.add(new Option('All roles','all'));
    if (new Set(people.map(person => person.role)).size > 1) {
      roles.add(new Option('Managers','Manager'));
      roles.add(new Option('Members','Member'));
      tools.append(roles);
    }
    panel.prepend(tools);
    empty.textContent = 'No matching members';
    panel.append(empty);
    function filterMembers() {
      const query = input.value.trim().toLowerCase();
      for (const {row, name, role} of people) {
        row.hidden = !name.includes(query) || (roles.value !== 'all' && role !== roles.value);
      }
      empty.hidden = people.some(person => !person.row.hidden);
    }
    input.addEventListener('input',filterMembers);
    roles.addEventListener('change',filterMembers);
    filterMembers();
    return;
  }
  if (page === 'repos') {
    const owner = panel.querySelector('#owner-dropdown');
    if (!owner && !profile) return;
    const rows = [...panel.querySelectorAll(profile ? ':scope > .block:has(.repository-content)' : '.block[data-owner]')];
    const controls = el('div', 'gbp-dash-tools');
    const input = el('input', 'form-control');
    input.type = 'search';
    input.placeholder = 'Find a repository';
    input.setAttribute('aria-label', 'Filter repositories');
    let type;
    if (profile) {
      if (!rows.length) return;
      type = el('select','form-control');
      type.setAttribute('aria-label','Repository type');
      type.add(new Option('All types','all'));
      panel.prepend(controls);
      controls.append(input, type);
    } else {
      owner.before(controls);
      controls.append(input, owner);
    }
    if (!profile && create) controls.append(newRepo());
    for (const row of rows) {
      const icon = row.querySelector('.repository-icon');
      const title = row.querySelector('.block-header');
      if (!icon || !title) continue;
      const locked = row.querySelector('.octicon-lock');
      const fork = icon.querySelector('.octicon-repo-forked');
      if (profile) {
        row.classList.add('gbp-profile-repo', locked ? 'private' : 'public');
        if (fork) row.classList.add('fork');
      }
      icon.replaceChildren(el('span', 'gbp-dash-' + (fork ? 'repo-forked' : 'repo')));
      title.querySelector('.octicon-lock')?.remove();
      title.append(el('span', 'gbp-dash-visibility', locked ? 'Private' : 'Public'));
    }
    if (type) {
      for (const [key,label] of Object.entries({public:'Public',private:'Private',fork:'Forks'})) {
        if (rows.some(row => row.classList.contains(key))) type.add(new Option(label,key));
      }
      type.addEventListener('change',filter);
    }
    if (root.closest('.gbp-group-layout') && rows.length > 1) {
      const sort = el('select','form-control');
      sort.setAttribute('aria-label','Sort repositories');
      const entries = rows.map(row => {
        const time = row.querySelector('.muted [data-toggle=tooltip]');
        return {row, name:row.querySelector('.block-header a')?.textContent.trim() || '',
          updated:time?.getAttribute('data-original-title') || time?.title || ''};
      });
      const dated = entries.every(entry => /^\d{4}-\d{2}-\d{2} /.test(entry.updated));
      sort.add(dated ? new Option('Last updated','updated') : new Option('Default order','default'));
      sort.add(new Option('Name','name'));
      const collator = new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
      function reorder() {
        const ordered = entries.slice();
        if (sort.value === 'name') ordered.sort((a,b) => collator.compare(a.name,b.name));
        if (sort.value === 'updated') ordered.sort((a,b) => b.updated.localeCompare(a.updated));
        controls.after(...ordered.map(entry => entry.row));
        rows.splice(0,rows.length,...ordered.map(entry => entry.row));
        filter();
      }
      controls.append(sort);
      sort.addEventListener('change',reorder);
      reorder();
    }
    empty.textContent = 'No matching repositories';
    panel.append(empty);
    function filter() {
      const query = input.value.trim().toLowerCase();
      for (const row of rows) row.hidden = (type && type.value !== 'all' && !row.classList.contains(type.value)) || !row.textContent.toLowerCase().includes(query);
      // GitBucket independently toggles display for its owner dropdown.
      const last = rows.findLast(row => !row.hidden && row.style.display !== 'none');
      for (const row of rows) row.classList.toggle('gbp-dash-last', row === last);
      empty.hidden = !!last;
    }
    input.addEventListener('input', filter);
    owner?.addEventListener('click', () => queueMicrotask(filter));
    filter();
  }
  if (page !== 'feed') return;

  const filters = {all:'All activity', repos:'Repositories', git:'Branches and commits',
    issues:'Issues', pulls:'Pull requests', comments:'Comments'};
  const select = el('select', 'form-control');
  select.setAttribute('aria-label', 'Filter activity');
  for (const [key, label] of Object.entries(filters)) select.add(new Option(label, key));
  const tools = el('div', 'gbp-dash-tools');
  tools.append(select);
  const atom = panel.querySelector('a[href$=".atom"]:has(img[alt="activities"]), a[href$="/activities.atom"]');
  if (atom) {
    const holder = atom.parentElement;
    atom.className = 'btn btn-default gbp-dash-rss';
    atom.title = 'Atom feed';
    atom.setAttribute('aria-label', atom.title);
    atom.replaceChildren();
    tools.append(atom);
    if (holder.matches('.pull-right') && !holder.children.length) holder.remove();
  }
  heading.append(tools);

  // GitBucket 4.48 renders verbs as text between links. Match only the
  // beginning of the server message, never issue titles or commit bodies.
  const actions = [
    ['commented on pull request','comments','comment','pull request comments'],
    ['commented on issue','comments','comment','issue comments'],
    ['commented on commit','comments','comment','commit comments'],
    ['opened pull request','pulls','git-pull-request','pull requests opened'],
    ['reopened pull request','pulls','git-pull-request','pull requests reopened'],
    ['merged pull request','pulls','git-merge','pull requests merged'],
    ['closed pull request','pulls','git-pull-request-closed','pull requests closed'],
    ['opened issue','issues','issue-opened','issues opened'],
    ['reopened issue','issues','issue-opened','issues reopened'],
    ['closed issue','issues','issue-closed','issues closed'],
    ['created branch','git','git-branch','branches created'],
    ['deleted branch','git','trash','branch deletions'],
    ['pushed to','git','git-commit','pushes'],
    ['created tag','git','tag','tags created'],
    ['deleted tag','git','trash','tags deleted'],
    ['released','repos','tag','releases'],
    ['forked','repos','repo-forked'],
    ['created','repos','repo'], ['deleted','repos','trash'],
    ['edited','repos','repo'], ['renamed','repos','repo'], ['transferred','repos','repo']
  ];
  const groups = [];
  if (profile && !panel.querySelector(':scope > .block')) return;
  const base = profile ? current.pathname.slice(0, current.pathname.lastIndexOf('/') + 1) : current.pathname;
  for (const block of panel.querySelectorAll(':scope > .block')) {
    const time = block.querySelector('.muted.small');
    const line = time?.nextElementSibling;
    const avatar = line?.querySelector('a:has(img.avatar-mini)');
    const actor = avatar?.nextElementSibling;
    const verb = actor?.nextSibling?.textContent.trim() || '';
    const [action, type, glyph, plural] = actions.find(([a]) => verb === a || verb.startsWith(a + ' ')) || ['', 'other', 'dot'];
    const target = [...(line?.querySelectorAll('a') || [])].find(a =>
      a !== actor && a !== avatar && a.origin === location.origin && a.pathname.startsWith(base)
        && a.pathname.slice(base.length).includes('/'));
    const repo = target?.pathname.slice(base.length).split('/').slice(0,2).join('/');
    const key = plural && repo && actor?.pathname && JSON.stringify([action,actor.pathname,repo]);
    const previous = groups.at(-1);
    if (key && previous?.key === key && previous.blocks.at(-1).nextElementSibling === block) {
      previous.blocks.push(block);
    } else {
      groups.push({key,type,glyph,plural,repo,actor,avatar,time,blocks:[block]});
    }
    if (!actor?.matches('a') || !time) continue;
    const by = el('div', 'gbp-dash-by');
    by.append(actor, time);
    const icon = el('i', 'gbp-dash-' + glyph);
    icon.setAttribute('aria-hidden','true');
    line.prepend(icon);
    for (const link of line.querySelectorAll('a[href*="/tree/"],a[href*="/commit/"]')) link.classList.add('gbp-dash-ref');
    const text = [...line.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (action === 'deleted branch' && text?.nodeType === Node.TEXT_NODE) {
      const branch = text.textContent.trim().match(/^deleted branch (.+) at$/);
      if (branch) text.replaceWith('deleted branch ', el('code', 'gbp-dash-ref', branch[1]), ' at ');
    }
    block.classList.add('gbp-dash-event');
    line.before(avatar, by);
  }
  for (const group of groups) {
    const {blocks, actor, avatar, time, plural, repo, glyph} = group;
    group.node = blocks[0];
    if (blocks.length < 2) continue;
    const details = el('details', 'gbp-dash-group');
    const summary = el('summary', 'gbp-dash-event');
    const body = el('div', '');
    const by = el('div', 'gbp-dash-by');
    by.append(el('strong', '', actor.textContent), time.cloneNode(true));
    const message = el('div', '');
    message.append(el('i', 'gbp-dash-' + glyph), blocks.length + ' ' + plural + ' in ',
      el('strong', '', repo), el('span','gbp-dash-expand','Details'));
    body.append(avatar.querySelector('img').cloneNode(true), by, message);
    summary.append(body);
    blocks[0].before(details);
    details.append(summary, ...blocks);
    group.node = details;
  }
  panel.append(empty);
  function filter() {
    for (const group of groups) group.node.hidden = select.value !== 'all' && select.value !== group.type;
    empty.textContent = groups.some(g => !g.node.hidden) ? '' : 'No matching activity';
    empty.hidden = !empty.textContent;
  }
  select.addEventListener('change', filter);
  filter();
})();
