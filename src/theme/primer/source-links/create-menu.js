// Shared by the header and repository menus.
function bindPrimerDialog({host, trigger, panel, close, modal = false}, onOpen) {
  const mobile = matchMedia('(max-width:767px)');
  function dismiss(focus = true) {
    panel.close();
    trigger.setAttribute('aria-expanded','false');
    if (focus) trigger.focus({preventScroll:true});
  }
  function open(last = false) {
    if (modal || mobile.matches) panel.showModal();
    else panel.show();
    trigger.setAttribute('aria-expanded','true');
    onOpen(last);
  }
  trigger.onclick = () => panel.open ? dismiss() : open();
  close.onclick = () => dismiss();
  host.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel.open) { e.preventDefault(); dismiss(); }
  });
  panel.oncancel = () => dismiss();
  // Close a modal after the backdrop click so pointerdown cannot steal restored focus.
  document.addEventListener(modal ? 'click' : 'pointerdown', e => {
    if (!panel.open || trigger.contains(e.target)) return;
    const r = panel.getBoundingClientRect();
    if (!panel.contains(e.target) || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss(modal || mobile.matches);
  });
  host.addEventListener('focusout', e => {
    if (panel.open && !modal && !mobile.matches && e.relatedTarget && !host.contains(e.relatedTarget)) dismiss(false);
  });
  if (!modal) mobile.onchange = () => { if (panel.open) dismiss(); };
  return {open, dismiss, mobile};
}

function bindPrimerActions({host, trigger, panel, close, list}, onOpen = () => {}) {
  const items = () => [...list.querySelectorAll('[role=menuitem]')];
  function focusItem(index) {
    items().forEach((a,i) => a.tabIndex = i === index ? 0 : -1);
    items()[index]?.focus();
  }
  function position() {
    if (!panel.open || mobile.matches) return;
    const rect = trigger.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 14;
    const above = rect.top - 14;
    const flip = below < panel.scrollHeight + 2 && above > below;
    panel.style.maxHeight = Math.max(0,flip ? above : below) + 'px';
    const left = Math.max(8,Math.min(rect.right - panel.offsetWidth,document.documentElement.clientWidth - panel.offsetWidth - 8));
    panel.style.left = left + 'px';
    panel.style.top = (flip ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6) + 'px';
  }
  const {open, mobile} = bindPrimerDialog({host,trigger,panel,close}, last => {
    onOpen(last);
    position();
    focusItem(last ? items().length - 1 : 0);
  });
  function updateMode() {
    trigger.setAttribute('aria-haspopup',mobile.matches ? 'dialog' : 'menu');
    panel.removeAttribute('style');
  }
  updateMode();
  mobile.addEventListener('change',updateMode);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,{passive:true});
  trigger.onkeydown = e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    open(e.key === 'ArrowUp');
  };
  list.onkeydown = e => {
    const i = items().indexOf(document.activeElement);
    const n = items().length;
    const next = {ArrowDown:(i+1)%n, ArrowUp:(i+n-1)%n, Home:0, End:n-1}[e.key];
    if (typeof next === 'number') {
      e.preventDefault();
      focusItem(next);
    } else if (e.key === ' ' && i >= 0) {
      e.preventDefault();
      items()[i].click();
    }
  };
  return {position,focusItem};
}

$(function () {
  const header = document.querySelector('.main-header');
  const host = header?.querySelector('.navbar-custom-menu .octicon-plus')?.closest('li');
  const group = host?.querySelector('a[href$="/groups/new"]');
  if (!group || !window.HTMLDialogElement) return;
  const base = group.pathname.slice(0,-'/groups/new'.length);
  const native = (container,path) => [...container.querySelectorAll('a[href]')].find(a =>
    a.origin === location.origin && a.pathname === path);
  const repo = document.querySelector('.headbar .head > a.strong')?.pathname;
  const create = native(host,base + '/new');
  const snippet = native(header,base + '/gist');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'gbp-create-trigger';
  trigger.title = 'Create new…';
  trigger.setAttribute('aria-label','Create new…');
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls','gbp-create-panel');
  trigger.innerHTML = '<i class="gbp-create-plus" aria-hidden="true"></i><i class="gbp-create-triangle-down" aria-hidden="true"></i>';
  const panel = document.createElement('dialog');
  panel.id = 'gbp-create-panel';
  panel.setAttribute('aria-label','Create new');
  panel.innerHTML = `
    <header><strong>Create new</strong><button type="button" aria-label="Close"><i class="gbp-create-x" aria-hidden="true"></i></button></header>
    <div role="menu" aria-label="Create new"></div>`;
  const list = panel.querySelector('[role=menu]');
  const close = panel.querySelector('button');
  function section() {
    const block = document.createElement('div');
    block.setAttribute('role','group');
    list.append(block);
    return block;
  }
  function action(block,href,icon,label) {
    const a = document.createElement('a');
    a.href = href;
    a.tabIndex = -1;
    a.setAttribute('role','menuitem');
    const glyph = document.createElement('i');
    glyph.className = 'gbp-create-' + icon;
    glyph.setAttribute('aria-hidden','true');
    a.append(glyph,label);
    block.append(a);
  }
  const context = section();
  if (create) {
    const repositories = section();
    action(repositories,create.href,'repo','New repository');
    action(repositories,create.pathname + '?init=import','repo-clone','Import repository');
  }
  const other = section();
  if (snippet) action(other,snippet.pathname + '/_new','file-code','New snippet');
  action(other,group.href,'organization','New group');
  host.className = 'gbp-create';
  host.replaceChildren(trigger,panel);

  // Use the server's actual creation links, including its permissions and quick-compare option.
  const sidebar = document.querySelector('.main-sidebar .sidebar-menu');
  const sources = [];
  if (repo && sidebar && native(sidebar,repo + '/issues')) {
    sources.push(['/issues','/issues/new','issue-opened','New issue']);
    if (native(sidebar,repo + '/pulls') && native(sidebar,repo + '/branches'))
      sources.push(['/pulls','/compare','git-pull-request','New pull request']);
  }
  async function resolve([path,target,icon,label]) {
    const page = repo + path;
    let content = document;
    if (location.pathname !== page) {
      const response = await fetch(page,{redirect:'error',signal:AbortSignal.timeout(6000)});
      if (!response.ok) throw Error('Unavailable');
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      content = template.content;
    }
    const link = [...content.querySelectorAll('#search-filter-form a.btn-success[href]')].find(a =>
      a.getAttribute('href').split('?')[0] === repo + target);
    return link && [link.getAttribute('href'),icon,label];
  }
  let pending = false;
  let loaded = !sources.length;
  async function loadContext() {
    if (loaded || pending) return;
    pending = true;
    const results = await Promise.allSettled(sources.map(resolve));
    pending = false;
    loaded = results.every(r => r.status === 'fulfilled');
    const focus = context.contains(document.activeElement);
    context.replaceChildren();
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) action(context,...result.value);
    }
    if (!loaded) context.append('Repository actions unavailable. Reopen to retry.');
    controls.position();
    if (panel.open && focus) controls.focusItem(0);
  }
  const controls = bindPrimerActions({host,trigger,panel,close,list}, () => {
    if (loaded) return;
    const loading = document.createElement('span');
    loading.setAttribute('role','menuitem');
    loading.setAttribute('aria-disabled','true');
    loading.textContent = 'Checking repository actions…';
    context.replaceChildren(loading);
    loadContext();
  });
  trigger.addEventListener('pointerenter',loadContext);
  trigger.addEventListener('focus',loadContext);
});
