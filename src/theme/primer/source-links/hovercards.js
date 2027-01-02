// Classify canonical internal links only. Keep ordinary clicks and page navigation native.
const primerPreviewTarget = (() => {
  const logo = document.querySelector('.main-header a.logo');
  if (!logo) return () => null;
  const base = logo.pathname.replace(/\/$/,'');
  const blocked = '.gbp-hc,nav,.main-header,form:not(:has(.table-issues)),.dropdown-menu,.nav,.btn,dialog,[role=menu],pre,code,.ace_editor,[contenteditable=true],interlis-viewer,.markdown-anchor-link,.issue-comment-count';
  const reserved = /^(admin|api|assets|dashboard|gist|groups|issues|new|notifications|pulls|register|reset|search|settings|signin|signout|wiki)$/i;
  function target(node) {
    const link = node.closest?.('a[href]');
    if (!link && node.matches?.('img.avatar-mini[data-toggle=tooltip]') && !node.closest(blocked)) {
      const avatar = new URL(node.src);
      const owner = node.alt.slice(1);
      if (avatar.origin === location.origin && /^[a-z0-9][\w.-]*$/i.test(owner) && !reserved.test(owner)
          && avatar.pathname === base+'/'+owner+'/_avatar' && location.pathname !== base+'/'+owner) {
        return {link:node,key:owner,owner,url:base+'/'+owner};
      }
    }
    if (!link || link.origin !== location.origin || !link.pathname.startsWith(base+'/') ||
        !link.getAttribute('href')?.trim() || link.search || link.hasAttribute('download') || link.matches('[data-toggle],[role=button]') ||
        (link.closest(blocked) && !link.closest('.gbp-dash-side .repo-link')) ||
        link.pathname.replace(/\/$/,'') === location.pathname.replace(/\/$/,'')) return;
    const key = link.pathname.slice(base.length+1).replace(/\/$/,'');
    const match = key.match(/^([a-z\d][\w.-]*)(?:\/([\w.-]+)(?:\/(issues|pull)\/(\d+))?)?$/i);
    if (!match || reserved.test(match[1]) || match[2]?.startsWith('_')) return;
    const [,owner,name,kind,number] = match;
    if (!name && !link.matches('.username,:has(img[alt^="@"])') &&
        link.textContent.trim().replace(/^@/,'').toLowerCase() !== owner.toLowerCase()) return;
    if (name && !kind && !link.closest('.markdown-body') && !link.textContent.trim().includes(name) && !link.matches('.repo-link,.gbp-dash-context')) return;
    return {link,key,owner,name,kind,number,repo:owner+'/'+name,url:base+'/'+key};
  }

  const cache = new Map();
  async function load(item,signal) {
    const {key,owner,name,kind,number,repo,url} = item;
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.data;
    const options = {signal,credentials:'same-origin',redirect:'error',cache:'no-store'};
    let data;
    if (!name) {
      // 4.48's users endpoint omits display name and bio. Read only the public
      // identity panel. No markup, email fields or profile URLs enter the card.
      const response = await fetch(url+'?tab=repositories',options);
      if (!response.ok) throw Error();
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      const panel = template.content.querySelector('.main-sidebar .user-panel');
      const info = panel?.querySelector('.info');
      const handle = info?.querySelector('p');
      if (handle?.textContent.trim().toLowerCase() !== owner.toLowerCase()) throw Error();
      handle.remove();
      const details = panel.nextElementSibling;
      data = {
        display:info.textContent.trim() || owner,
        bio:details?.querySelector('p:not(:has(*))')?.textContent.trim(),
        date:details?.querySelector('.octicon-clock')?.parentElement.textContent.match(/\d{4}-\d\d-\d\d/)?.[0],
        group:!!template.content.querySelector('.nav-tabs a[href$="?tab=members"]')
      };
    } else {
      const endpoint = base+'/api/v3/repos/'+repo;
      async function json(path) {
        const res = await fetch(endpoint+path,options);
        if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw Error();
        return res.json();
      }
      data = await json(kind ? (kind === 'pull' ? '/pulls/' : '/issues/')+number : '');
      if (kind === 'issues' && data.pull_request) data = await json('/pulls/'+number);
      if (kind ? String(data.number) !== number || !data.title : data.full_name?.toLowerCase() !== repo.toLowerCase()) throw Error();
    }
    if (signal.aborted) throw Error();
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key,{data,until:Date.now()+60000});
    return data;
  }

  function el(tag,cls,text) {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function icon(name) {
    const node = el('i','gbp-hc-'+name);
    node.setAttribute('aria-hidden','true');
    return node;
  }
  function avatar(login) {
    const image = el('img','gbp-hc-avatar');
    image.src = base+'/'+encodeURIComponent(login)+'/_avatar';
    image.alt = '';
    return image;
  }
  function excerpt(body) {
    return (body || '').slice(0,2000).replace(/```[\s\S]*?```/g,' ')
      .replace(/!?\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/<[^>]*>/g,' ')
      .replace(/^\s*[#>]+\s*/gm,'').replace(/\*\*|`/g,'').replace(/\s+/g,' ').trim().slice(0,400);
  }
  function render(card,item,d) {
    const {owner,name,kind,repo,number,url} = item;
    const title = el('a','gbp-hc-title');
    title.href = url;
    const head = el('div','gbp-hc-head');
    const foot = el('div','gbp-hc-foot');
    const body = el('div','gbp-hc-body');
    const summary = el('p','gbp-hc-summary');
    if (!name) {
      card.dataset.kind = d.group ? 'group' : 'user';
      title.textContent = d.display;
      const identity = el('div','gbp-hc-id');
      identity.append(title,el('div','gbp-hc-meta','@'+owner));
      head.append(avatar(owner),identity);
      if (d.group) foot.append(icon('organization'),'Organization');
      if (d.date) foot.append(icon('calendar'),(d.group ? 'Created ' : 'Joined ')+d.date);
      summary.textContent = d.bio || '';
    } else if (!kind) {
      card.dataset.kind = 'repository';
      title.append(el('span','gbp-hc-owner',owner+' / '),name);
      head.append(icon(d.fork?'repo-forked':'repo'),title,el('span','gbp-hc-badge',d.private?'Private':'Public'));
      summary.textContent = d.description || '';
      if (d.default_branch) foot.append(icon('git-branch'),el('span','gbp-hc-ref',d.default_branch));
      for (const [glyph,total,unit] of [['repo-forked',d.forks_count,'fork'],['eye',d.watchers_count,'watcher']]) {
        if (Number.isInteger(total)) foot.append(icon(glyph),total+' '+unit+(total===1?'':'s'));
      }
    } else {
      const pr = kind === 'pull' || !!d.head;
      const [state,glyph] = !pr ? d.state === 'closed' ? ['Closed','issue-closed'] : ['Open','issue-opened']
        : d.merged ? ['Merged','git-merge'] : d.state === 'closed' ? ['Closed','git-pull-request-closed']
        : d.draft ? ['Draft','git-pull-request-draft'] : ['Open','git-pull-request'];
      card.dataset.kind = pr ? 'pull' : 'issue';
      const status = el('span','gbp-hc-state');
      status.dataset.state = state;
      status.append(icon(glyph),state);
      head.append(el('span','gbp-hc-meta',repo+' #'+number),status);
      title.textContent = d.title;
      if (pr) title.href = base+'/'+repo+'/pull/'+number;
      body.append(title);
      if (d.base?.ref && d.head?.ref) {
        const branches = el('div','gbp-hc-refs');
        branches.append(el('code','',d.base.ref),' ← ',el('code','',d.head.ref));
        body.append(branches);
      }
      summary.textContent = excerpt(d.body);
      if (d.user?.login) {
        foot.append(avatar(d.user.login),el('strong','',d.user.login));
        if (d.created_at) foot.append('opened on '+d.created_at.slice(0,10));
      }
    }
    if (summary.textContent) body.append(summary);
    if (d.labels?.length) {
      const labels = el('div','gbp-hc-labels');
      for (const label of d.labels.slice(0,4)) {
        const pill = el('span','gbp-label-pill',label.name);
        if (/^[a-f\d]{6}$/i.test(label.color)) {
          pill.style.backgroundColor = '#'+label.color;
          primerLabelContrast(pill);
        }
        labels.append(pill);
      }
      if (d.labels.length>4) labels.append('+'+(d.labels.length-4));
      body.append(labels);
    }
    const assigned = d.assignees?.map(a=>a.login).filter(Boolean);
    if (assigned?.length) body.append(el('div','gbp-hc-meta','Assigned to '+assigned.map(n=>'@'+n).join(', ')));
    card.append(head);
    if (body.childNodes.length) card.append(body);
    if (foot.childNodes.length) card.append(foot);
  }

  const narrow = matchMedia('(max-width: 767px), (hover: none)');
  let active, delay, grace;
  function position() {
    if (!active) return;
    const {anchor,card} = active;
    if (!anchor.isConnected || !anchor.getClientRects().length) return hide();
    if (card.isConnected && !card.matches(':modal')) primerPlaceOverlay(anchor,card,hide);
  }
  function hide(restore = false) {
    if (!active) return;
    const {card,anchor,controller,titles} = active;
    active = null;
    clearTimeout(delay);
    clearTimeout(grace);
    controller.abort();
    for (const [node,title] of titles) if (!node.hasAttribute('title')) node.title = title;
    if (card.open) card.close();
    card.remove();
    if (restore && anchor.isConnected) anchor.focus({preventScroll:true});
  }
  function schedule(item,anchor,explicit) {
    hide();
    const card = el(explicit?'dialog':'div','gbp-hc');
    card.setAttribute('aria-label','Preview '+item.key);
    if (!explicit) {
      card.setAttribute('role','region');
      if (card.showPopover) card.popover = 'manual';
    }
    const controller = new AbortController();
    const titles = new Map();
    for (const node of [item.link,...item.link.querySelectorAll('img')]) {
      $(node).data('bs.tooltip')?.disable();
      if (node.title) {
        titles.set(node,node.title);
        node.removeAttribute('title');
      }
    }
    active = {item,anchor,card,controller,titles,explicit};
    const dismiss = el('button','gbp-hc-x');
    dismiss.type = 'button';
    dismiss.setAttribute('aria-label','Close preview');
    dismiss.onclick = () => hide(true);
    card.append(dismiss);
    card.onpointerenter = () => clearTimeout(grace);
    card.onpointerleave = () => leave(card);
    card.oncancel = e=>{ e.preventDefault(); hide(true); };
    function show() {
      if (active?.card !== card) return;
      if (!card.isConnected) {
        document.body.append(card);
        if (explicit) {
          if (narrow.matches) card.showModal();
          else card.show();
        } else card.showPopover?.();
      }
      position();
    }
    async function open() {
      const message = el('div','gbp-hc-meta','Loading preview…');
      message.setAttribute('role','status');
      card.append(message);
      const loading = setTimeout(show,explicit ? 0 : 220);
      const timeout = setTimeout(()=>controller.abort(),6000);
      try {
        const data = await load(item,controller.signal);
        if (active?.card !== card) return;
        message.remove();
        render(card,item,data);
      } catch {
        if (active?.card !== card) return;
        if (!explicit) return hide();
        message.textContent = 'Preview unavailable.';
        card.replaceChildren(dismiss,message);
      } finally {
        clearTimeout(loading);
        clearTimeout(timeout);
      }
      show();
    }
    if (explicit) open();
    else delay = setTimeout(open,500);
  }
  function leave(card) {
    if (card !== active?.card || active.explicit || card.contains(document.activeElement)) return;
    clearTimeout(grace);
    if (!card.isConnected) hide();
    else grace = setTimeout(()=>hide(),180);
  }

  document.addEventListener('pointerover',e=>{
    if (e.pointerType === 'touch' || active?.explicit) return;
    const item = target(e.target);
    if (!item) return;
    if (active?.item.link === item.link) clearTimeout(grace);
    else schedule(item,item.link,false);
  },true);
  document.addEventListener('pointerout',e=>{
    if (active?.item.link.contains(e.target) && !active.item.link.contains(e.relatedTarget)) leave(active.card);
  },true);
  document.addEventListener('pointerdown',e=>{
    if (!active) return;
    const {card,anchor} = active;
    if (anchor.contains(e.target) || card.contains(e.target) && e.target !== card) return;
    const r = card.getBoundingClientRect();
    if (e.target === card && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    hide();
  },true);
  document.addEventListener('focusin',e=>{
    if (active && !active.card.contains(e.target) && !active.anchor.contains(e.target)) hide();
    const item = target(e.target);
    if (item && !item.link.hasAttribute('aria-keyshortcuts')) item.link.setAttribute('aria-keyshortcuts','Alt+ArrowDown');
  });
  document.addEventListener('keydown',e=>{
    if (active && e.key === 'Escape') {
      const restore = active.explicit || active.card.contains(document.activeElement);
      if (restore || active.anchor.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      hide(restore);
    } else if (e.altKey && e.key === 'ArrowDown') {
      const item = target(e.target);
      if (!item) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      schedule(item,item.link,true);
    }
  },true);
  // Only add separate preview actions at known layout slots. Never intercept a tap
  // on a link or add extra buttons to user-authored Markdown.
  const actions = '.headbar .head > a.strong,.gbp-list-main .issue-title,.gbp-person-groups a,.repository-content .block-header a,.gbp-byline a.username,.panel-heading a.username,.gbp-dash-by a,.gbp-org a.username,.gbp-branch-pr';
  const buttons = new Map();
  function mobileActions() {
    for (const [link,button] of buttons) {
      if (link.isConnected && narrow.matches) continue;
      button.remove();
      buttons.delete(link);
    }
    if (!narrow.matches) return;
    for (const link of document.querySelectorAll(actions)) {
      if (buttons.has(link)) continue;
      const item = target(link);
      if (!item) continue;
      const button = el('button','gbp-hc-trigger gbp-hc-eye');
      button.type = 'button';
      button.setAttribute('aria-label','Preview '+item.key);
      button.setAttribute('aria-haspopup','dialog');
      button.onclick = e=>{
        e.stopPropagation();
        const next = target(link);
        if (next) schedule(next,button,true);
      };
      buttons.set(link,button);
      const tools = link.closest('.headbar .head')?.querySelector(':scope > .pull-right');
      if (tools) {
        button.classList.add('btn','btn-default');
        if (!tools.querySelector('.gbp-watch')) button.append('Preview');
        tools.prepend(button);
      } else link.after(button);
    }
  }
  $(function(){
    let frame;
    function refresh() {
      if (!frame) frame = requestAnimationFrame(()=>{frame = null; mobileActions();});
    }
    narrow.addEventListener('change',refresh);
    refresh();
    new MutationObserver(records=>{
      if (active && !active.anchor.isConnected) hide();
      if (narrow.matches && records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(actions) || n.querySelector(actions))))) refresh();
    }).observe(document.body,{childList:true,subtree:true});
  });
  window.addEventListener('resize',position);
  document.addEventListener('scroll',position,true);
  function reset() { hide(); cache.clear(); }
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) reset(); });
  return target;
})();
