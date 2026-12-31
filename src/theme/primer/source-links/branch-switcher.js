// Run after GitBucket's branch filter and the tree toolbar have initialised.
$(function () {
  const group = document.querySelector('#branch-control-input')?.closest('.btn-group');
  const original = group?.querySelector('ul.dropdown-menu');
  const trigger = group?.querySelector('button.dropdown-toggle');
  const repo = document.querySelector('.headbar a.strong')?.pathname.replace(/\/$/, '');
  if (!original || !trigger || !repo || !window.HTMLDialogElement) return;

  const panel = document.createElement('dialog');
  panel.className = 'gbp-ref-panel';
  panel.id = 'gbp-ref-panel';
  panel.setAttribute('aria-labelledby','gbp-ref-title');
  panel.innerHTML = `
    <header><strong id="gbp-ref-title">Switch branches/tags</strong>
      <button type="button" class="gbp-ref-x" aria-label="Close"></button></header>
    <div class="gbp-ref-filter">
      <i class="gbp-ref-search" aria-hidden="true"></i>
      <input class="form-control" autocomplete="off" spellcheck="false" autofocus>
      <button type="button" class="gbp-ref-x" aria-label="Clear search" hidden></button>
    </div>
    <div role="tablist" aria-label="Reference type">
      <button type="button" role="tab" id="branch-control-tab-branches" aria-controls="gbp-ref-list">Branches</button>
      <button type="button" role="tab" id="branch-control-tab-tags" aria-controls="gbp-ref-list">Tags</button>
    </div>
    <div id="gbp-ref-list" role="tabpanel">
      <div class="gbp-ref-empty" role="status"></div>
    </div>
    <footer><a></a></footer>`;
  const input = panel.querySelector('input');
  const clear = panel.querySelector('.gbp-ref-filter button');
  const list = panel.querySelector('#gbp-ref-list');
  const empty = list.querySelector('.gbp-ref-empty');
  const footer = panel.querySelector('footer a');
  const tabs = [...panel.querySelectorAll('[role=tab]')];
  const form = original.querySelector('#create-branch form');
  const entries = [];
  for (const link of original.querySelectorAll('li:is(.branch-control-item-branch,.branch-control-item-tag) > a[href]')) {
    const tag = link.parentElement.classList.contains('branch-control-item-tag');
    const name = link.textContent.trim();
    const current = !!link.querySelector('.octicon-check');
    link.className = 'gbp-ref-row';
    link.innerHTML = '<i aria-hidden="true"></i><span></span>';
    link.querySelector('span').textContent = name;
    if (current) {
      link.setAttribute('aria-current','page');
      link.querySelector('i').className = 'gbp-ref-check';
    }
    entries.push({link, name, tag, current});
    list.append(link);
  }
  const current = entries.find(item => item.current);
  const currentName = (trigger.querySelector('.strong') || trigger).textContent.trim();
  const kind = current?.tag ? 'tag' : current ? 'git-branch' : 'git-commit';
  const glyph = document.createElement('i');
  glyph.className = 'gbp-ref-' + kind;
  glyph.setAttribute('aria-hidden','true');
  trigger.querySelector('.muted')?.remove();
  trigger.prepend(glyph);
  trigger.removeAttribute('data-toggle');
  trigger.setAttribute('aria-label','Switch branches or tags, current ref ' + currentName);
  trigger.setAttribute('aria-controls',panel.id);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-expanded','false');
  group.classList.add('gbp-ref-trigger');

  // Keep the server's POST target, source branch and any hidden fields.
  if (form) {
    const create = document.createElement('button');
    create.type = 'submit';
    create.className = 'gbp-ref-row';
    create.innerHTML = '<i class="gbp-ref-plus" aria-hidden="true"></i><span>Create branch: <strong></strong><small>from <code></code></small></span>';
    create.querySelector('code').textContent = form.elements.namedItem('from').value;
    form.replaceChildren(...form.querySelectorAll('input[type=hidden]'),create);
    list.append(form);
    form.addEventListener('submit', event => {
      if (form.hidden || event.submitter !== create) event.preventDefault();
    });
  }
  original.remove();
  document.body.append(panel);

  let tags = false;
  function filter() {
    const value = input.value.trim();
    const query = value.toLowerCase();
    clear.hidden = !input.value;
    let matches = 0;
    for (const entry of entries) {
      entry.link.hidden = entry.tag !== tags || !entry.name.toLowerCase().includes(query);
      if (!entry.link.hidden) matches++;
    }
    if (form) {
      form.hidden = tags || !value || entries.some(e => !e.tag && e.name === value);
      form.elements.namedItem('new').value = form.hidden ? '' : value;
      form.querySelector('strong').textContent = value;
    }
    empty.hidden = matches > 0 || !!(form && !form.hidden);
    empty.textContent = query ? (tags ? 'No matching tags' : 'No matching branches') : (tags ? 'No tags yet' : 'No branches yet');
    list.scrollTop = 0;
  }
  function selectTab(showTags) {
    tags = showTags;
    const active = tabs[Number(tags)];
    for (const tab of tabs) {
      tab.classList.toggle('active', tab === active);
      tab.tabIndex = tab === active ? 0 : -1;
      tab.setAttribute('aria-selected', String(tab === active));
    }
    list.setAttribute('aria-labelledby',active.id);
    input.placeholder = tags ? 'Find a tag…' : form ? 'Find or create a branch…' : 'Find a branch…';
    input.setAttribute('aria-label',input.placeholder);
    input.value = '';
    footer.href = repo + (tags ? '/releases' : '/branches');
    footer.className = tags ? 'gbp-ref-release' : 'gbp-ref-git-branch';
    footer.textContent = tags ? 'View all releases' : 'View all branches';
    filter();
  }
  input.oninput = filter;
  clear.onclick = () => { input.value = ''; filter(); input.focus(); };
  tabs.forEach((tab,i) => {
    tab.onclick = () => { selectTab(i === 1); input.focus(); };
    tab.onkeydown = e => {
      if (['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        selectTab(!tags);
        tabs[Number(tags)].focus();
      }
    };
  });
  panel.onkeydown = e => {
    if (e.isComposing) return;
    if (e.target === input && e.key === 'Enter') {
      e.preventDefault();
      list.querySelector('a:not([hidden])')?.click();
    }
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const rows = [...list.querySelectorAll('a:not([hidden]), form:not([hidden]) button')];
    if (!rows.length) return;
    const i = rows.indexOf(e.target);
    const next = e.key === 'ArrowDown' ? (i + 1) % rows.length : i <= 0 ? rows.length - 1 : i - 1;
    rows[next].focus();
  };

  // Only ask for repository metadata once, never on a search keystroke.
  let requested = false;
  async function markDefault() {
    const parts = repo.match(/^(.*)\/([^/]+\/[^/]+)$/);
    if (requested || !parts) return;
    requested = true;
    try {
      const response = await fetch(parts[1] + '/api/v3/repos/' + parts[2]);
      if (!response.ok) return;
      const data = await response.json();
      const item = entries.find(e => !e.tag && e.name === data.default_branch);
      if (!item) return;
      const badge = document.createElement('small');
      badge.textContent = 'Default';
      item.link.append(badge);
      if (!list.contains(document.activeElement)) list.insertBefore(item.link,empty.nextSibling);
    } catch { /* Keep the original order if the API is unavailable. */ }
  }

  const mobile = matchMedia('(max-width:767px)');
  let opener;
  function position() {
    if (!panel.open) return;
    if (mobile.matches) {
      const height = window.visualViewport?.height || innerHeight;
      const top = window.visualViewport?.offsetTop || 0;
      panel.style.setProperty('--ref-top', (top + height / 2) + 'px');
      panel.style.setProperty('--ref-height', height + 'px');
      return;
    }
    const rect = trigger.getBoundingClientRect();
    panel.style.left = Math.max(12,Math.min(rect.left,innerWidth - panel.offsetWidth - 12)) + 'px';
    panel.style.top = Math.max(12,Math.min(rect.bottom + 6,innerHeight - panel.offsetHeight - 12)) + 'px';
  }
  const resize = new ResizeObserver(position);
  resize.observe(panel);
  function open(button, showTags) {
    opener = button;
    selectTab(showTags);
    if (!panel.open) {
      if (mobile.matches) panel.showModal();
      else panel.show();
    }
    trigger.setAttribute('aria-expanded','true');
    position();
    input.focus();
    markDefault();
  }
  trigger.onclick = () => panel.open ? panel.close() : open(trigger,!!current?.tag);
  for (const count of group.parentElement.querySelectorAll('.gbp-tree-count')) {
    count.onclick = () => open(count,count.dataset.refTab === 'tag');
  }
  panel.querySelector('header button').onclick = () => panel.close();
  panel.onclose = () => {
    trigger.setAttribute('aria-expanded','false');
    if (!panel.open) opener?.focus({preventScroll:true});
  };
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); panel.close(); }
  });
  document.addEventListener('pointerdown', e => {
    if (!panel.open || trigger.contains(e.target) || e.target.closest('.gbp-tree-count')) return;
    const rect = panel.getBoundingClientRect();
    if (!panel.contains(e.target) || e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom) {
      if (!mobile.matches) opener = null;
      panel.close();
    }
  });
  mobile.onchange = () => { if (panel.open) panel.close(); };
  window.visualViewport?.addEventListener('resize',position);
  window.visualViewport?.addEventListener('scroll',position);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position);
});
