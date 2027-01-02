// Keep GitBucket's registered providers, caret measurement and insertion events.
// Only the GitBucket reference and emoji strategies use the Primer listbox.
(() => {
  const home = document.querySelector('.main-header a.logo');
  if (!home || !$.fn.textcomplete) return;
  const base = home.pathname.replace(/\/$/,'');
  const repo = location.pathname.slice(base.length).match(/^\/([\w.-]+\/[\w.-]+)\//)?.[1];
  const menu = document.createElement('div');
  menu.className = 'gbp-complete';
  menu.id = 'gbp-complete';
  menu.setAttribute('role','listbox');
  let active, cache;
  const pattern = /(?<![\p{L}\p{M}\d_@#])([@#])((?:[\p{L}\p{M}\d_+.-]+ ){0,4}[\p{L}\p{M}\d_+.-]*)$/u;
  // Start at a word boundary without matching URLs, times or closing colons.
  const emojiPattern = /(?<=^|[\s([{>])(:)([\w+-]*)$/;
  const common = ['+1','-1','smile','tada','heart','rocket','eyes','white_check_mark'];
  let recent = [];
  const providers = new WeakMap();
  let labels = new WeakMap();

  function source(editor) {
    if (providers.has(editor)) return providers.get(editor);
    const entries = {};
    for (const s of editor.strategies) {
      if (!(s.match instanceof RegExp)) continue;
      for (const prefix of ['@','#',':']) {
        if (s.match.source !== '\\B'+prefix+'([\\-+\\w]*)$') continue;
        entries[prefix] = s;
        s.context = () => false;
      }
    }
    providers.set(editor,entries);
    return entries;
  }

  function original(strategy, prefix) {
    if (labels.has(strategy)) return labels.get(strategy);
    const rows = [];
    strategy.search('',options=>{
      if (prefix===':') {
        for (const {value} of options) {
          if (/^[\w+-]+$/.test(value)) rows.push({value,title:':'+value+':'});
        }
        return;
      }
      const fragment = document.createElement('template');
      for (const {value,label} of options) {
        // GitBucket supplies escaped labels with <b>, <img> and Octicon markup.
        // Extract plain text only, never mount the returned HTML.
        fragment.innerHTML = label;
        const content = fragment.content;
        const user = prefix === '@';
        if (user) content.querySelector('b')?.remove();
        const text = content.textContent.trim();
        rows.push(user ? {value,title:text.replace(/^\((.*)\)$/,'$1')} :
          {value,title:text.replace(/^#\d+\s*/,''),pull:!!content.querySelector('.octicon-git-pull-request'),state:'Open'});
      }
    });
    if (rows.length) labels.set(strategy,rows);
    return rows;
  }

  // A user can type before the stock proposal request finishes.
  $(document).on('ajaxComplete',(_,xhr,settings)=>{
    if (!active || active.prefix===':') return;
    if (!settings.url.includes(active.prefix==='@'?'/_user/proposals':'/_issue/proposals')) return;
    labels.delete(active.strategy);
    active.original = original(active.strategy,active.prefix);
    render(active);
  });

  async function references(kind,signal) {
    const rows = [];
    // Bound work on large repositories. 4.48 ignores per_page.
    for (let page=1; page<=5; page++) {
      const response = await fetch(base+'/api/v3/repos/'+repo+'/'+kind+'?state=all&page='+page,
        {signal,mode:'same-origin',redirect:'error',cache:'no-store'});
      if (!response.ok) throw Error();
      const items = await response.json();
      if (!Array.isArray(items)) throw Error();
      for (const item of items) {
        if (!Number.isInteger(item.number) || !item.title) continue;
        rows.push({value:String(item.number),title:item.title,pull:kind==='pulls',
          state:item.merged?'Merged':item.state==='closed'?'Closed':item.draft?'Draft':'Open'});
      }
      if (items.length < 20) break;
    }
    return rows;
  }

  function supplement() {
    if (cache && cache.until>Date.now()) return cache;
    const controller = new AbortController();
    const entry = cache = {controller,until:Date.now()+60000};
    const timer = setTimeout(()=>controller.abort(),6000);
    entry.ready = Promise.allSettled(['issues','pulls'].map(kind=>references(kind,controller.signal)))
      .then(results=>{
        clearTimeout(timer);
        entry.rows = results.flatMap(r=>r.value || []);
        if (results.some(r=>r.status==='rejected')) entry.until = Date.now()+5000;
      });
    return entry;
  }

  function emojiMatches(rows,term) {
    if (!term) {
      const codes = new Set([...recent,...common]);
      return Array.from(codes,code=>rows.find(r=>r.value===code)).filter(Boolean).slice(0,8);
    }
    const hits = [];
    for (const row of rows) {
      const code = row.value.toLowerCase();
      if (!code.includes(term)) continue;
      const score = code===term ? 0 : code.startsWith(term) ? 1 :
        code.includes('_'+term) ? 2 : 3;
      hits.push({row,score});
    }
    return hits.sort((a,b)=>a.score-b.score ||
      (a.score===1 ? a.row.value.length-b.row.value.length : 0) ||
      a.row.value.localeCompare(b.row.value)).slice(0,10).map(h=>h.row);
  }

  function ranked(ctx) {
    const term = ctx.term.toLowerCase();
    if (ctx.prefix===':') return emojiMatches(ctx.original,term);
    const users = ctx.prefix==='@';
    const rows = new Map(ctx.original.map(r=>[r.value,r]));
    for (const row of ctx.extra?.rows || []) rows.set(row.value,row);
    const hits = [];
    for (const row of rows.values()) {
      const id = row.value.toLowerCase();
      const title = row.title.toLowerCase();
      if (!id.startsWith(term) && !title.includes(term)) continue;
      const score = id===term ? -1 :
        (users ? !ctx.people.has(id) : ['Closed','Merged'].includes(row.state))*4 +
        (id.startsWith(term)?0:title.startsWith(term)?1:2);
      hits.push({row,score});
    }
    return hits.sort((a,b)=>a.score-b.score || (users ?
      a.row.value.localeCompare(b.row.value) : b.row.value-a.row.value)).slice(0,10).map(h=>h.row);
  }

  function close() {
    if (!active) return;
    const {field} = active;
    active = null;
    menu.remove();
    menu.replaceChildren();
    for (const attr of ['aria-controls','aria-activedescendant','aria-autocomplete']) field.removeAttribute(attr);
  }

  function position() {
    if (!active || !menu.isConnected) return;
    const {field,editor,prefix} = active;
    if (!field.isConnected || !field.getClientRects().length) return close();
    const caret = editor.adapter.getCaretPosition();
    const v = window.visualViewport;
    const left = (v?.offsetLeft || 0)+8;
    const top = (v?.offsetTop || 0)+8;
    const width = (v?.width || innerWidth)-16;
    const bottom = top+(v?.height || innerHeight)-16;
    const y = caret.top-scrollY;
    // WebKit can resize the visual viewport before it scrolls the caret
    // back into view. Keep the query alive throughout that transition.
    menu.hidden = y<top || y-caret.lineHeight>bottom;
    if (menu.hidden) return;
    const above = y-caret.lineHeight-top-4;
    const below = bottom-y-4;
    const w = Math.min(width,prefix===':'?280:prefix==='@'?320:420);
    menu.style.width = w+'px';
    const up = below < Math.min(menu.scrollHeight+2,320) && above>below;
    menu.style.maxHeight = Math.max(0,Math.min(320,up?above:below))+'px';
    menu.style.left = Math.max(left,Math.min(left+width-w,caret.left-scrollX))+'px';
    menu.style.top = Math.max(top,Math.min(bottom-menu.offsetHeight,
      up?y-caret.lineHeight-4-menu.offsetHeight:y+4))+'px';
  }

  function highlight(index,scroll=true) {
    const ctx = active;
    menu.children[ctx.index]?.setAttribute('aria-selected','false');
    ctx.index = index;
    const item = menu.children[index];
    item.setAttribute('aria-selected','true');
    ctx.field.setAttribute('aria-activedescendant',item.id);
    if (!scroll) return;
    const box = item.getBoundingClientRect(), bounds = menu.getBoundingClientRect();
    if (box.bottom>bounds.bottom-4) menu.scrollTop+=box.bottom-bounds.bottom+4;
    if (box.top<bounds.top+4) menu.scrollTop-=bounds.top-box.top+4;
  }

  function render(ctx) {
    if (ctx!==active) return;
    const keep = ctx.moved && ctx.rows[ctx.index]?.value;
    ctx.rows = ranked(ctx);
    if (!ctx.rows.length) {
      menu.remove();
      ctx.field.removeAttribute('aria-activedescendant');
      ctx.field.removeAttribute('aria-controls');
      ctx.field.removeAttribute('aria-autocomplete');
      return;
    }
    const users = ctx.prefix==='@';
    menu.replaceChildren();
    const emoji = ctx.prefix===':';
    menu.setAttribute('aria-label',emoji?'Insert emoji':users?'Mention a user':'Reference an issue or pull request');
    ctx.rows.forEach(({value,title,state,pull},index)=>{
      const item = document.createElement('div');
      item.id = menu.id+'-'+index;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      if (emoji) {
        const img = document.createElement('img');
        img.className = 'gbp-complete-emoji';
        img.src = base+'/plugin-assets/emoji/'+value+'.png';
        img.alt = '';
        item.append(img);
      } else if (users) {
        const img = document.createElement('img');
        img.src = base+'/'+encodeURIComponent(value)+'/_avatar';
        img.alt = '';
        const name = document.createElement('strong');
        name.textContent = value;
        item.append(img,name);
      } else {
        const icon = document.createElement('i');
        const glyph = pull ? {Open:'git-pull-request',Merged:'git-merge',Closed:'git-pull-request-closed',Draft:'git-pull-request-draft'}[state]
          : state==='Closed'?'issue-closed':'issue-opened';
        icon.className = 'gbp-hc-'+glyph;
        icon.dataset.state = state;
        const number = document.createElement('span');
        number.className = 'gbp-complete-number gbp-complete-meta';
        number.textContent = '#'+value;
        item.append(icon,number);
        item.setAttribute('aria-label',state+(pull?' pull request ':' issue ')+'#'+value+' '+title);
      }
      const text = document.createElement('span');
      if (users) text.className = 'gbp-complete-meta';
      text.textContent = title;
      item.append(text);
      item.onpointermove = e=>{
        if (e.pointerType==='mouse' && index!==ctx.index) { ctx.moved=true; highlight(index,false); }
      };
      item.onclick = e=>choose(index,e);
      menu.append(item);
    });
    if (!menu.isConnected) document.body.append(menu);
    ctx.field.setAttribute('aria-autocomplete','list');
    ctx.field.setAttribute('aria-controls',menu.id);
    position();
    if (active) highlight(Math.max(0,ctx.rows.findIndex(r=>r.value===keep)));
  }

  function update(field) {
    const editor = $(field).data('textComplete');
    if (!editor?.adapter || document.activeElement!==field || field.selectionStart!==field.selectionEnd) return close();
    const before = editor.adapter.getTextFromHeadToCaret();
    const entries = source(editor);
    const match = before.match(emojiPattern) || before.match(pattern);
    // Do not reopen a completed reference when typing the following word.
    if (match?.[2].includes(' ') && (!active || active.field!==field || /^\d+ /.test(match[2]))) return close();
    const strategy = match && entries[match[1]];
    if (!strategy) return close();
    const [,prefix,term] = match;
    if (active?.field!==field || active.strategy!==strategy) close();
    const ctx = active ||= {field,editor,prefix,strategy,rows:[],index:0,
      original:original(strategy,prefix),
      people:new Set(Array.from(document.querySelectorAll('.panel-heading a.username'),
        a=>a.textContent.trim().toLowerCase()))};
    ctx.term = term;
    ctx.before = before;
    ctx.moved = false;
    editor.deactivate();
    if (prefix==='#' && repo && (!ctx.extra || ctx.extra.until<=Date.now())) {
      ctx.extra = supplement();
      if (!ctx.extra.rows) ctx.extra.ready.then(()=>render(ctx));
    }
    render(ctx);
  }

  function choose(index,e) {
    if (!active) return;
    const {editor,strategy,rows,before,prefix} = active;
    close();
    if (before!==editor.adapter.getTextFromHeadToCaret()) return;
    // The stock replacement pattern accepts ASCII only. Extend it for names
    // and Unicode search terms without changing other registered providers.
    const selected = Object.create(strategy);
    selected.match = prefix===':' ? emojiPattern : pattern;
    if (prefix===':') {
      const code = rows[index].value;
      recent = [code,...recent.filter(value=>value!==code)].slice(0,8);
    }
    editor.select(rows[index],selected,e);
  }

  menu.addEventListener('mousedown',e=>e.preventDefault());
  document.addEventListener('input',e=>{
    if (e.target.matches('textarea') && !e.isComposing) update(e.target);
  });
  document.addEventListener('compositionstart',close);
  document.addEventListener('compositionend',e=>{
    if (e.target.matches('textarea')) update(e.target);
  });
  document.addEventListener('keydown',e=>{
    if (!active || active.field!==e.target || e.isComposing || ['Shift','Control','Alt','Meta'].includes(e.key)) return;
    const n = menu.hidden ? 0 : active.rows.length;
    if (e.key==='Escape' && n) close();
    else if (!n || e.metaKey || e.altKey || e.shiftKey) return close();
    else if ((!e.ctrlKey && ['Enter','Tab'].includes(e.key)) || (e.ctrlKey && e.key==='j')) choose(active.index,e);
    else if (['ArrowDown','ArrowUp','PageUp','PageDown'].includes(e.key)) {
      active.moved = true;
      const next = {ArrowDown:(active.index+1)%n,ArrowUp:(active.index+n-1)%n,PageUp:0,PageDown:n-1};
      highlight(next[e.key]);
    } else {
      if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) close();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
  document.addEventListener('selectionchange',()=>{
    if (active && active.editor.adapter.getTextFromHeadToCaret()!==active.before) close();
  });
  document.addEventListener('pointerdown',e=>{ if (!menu.contains(e.target)) close(); },true);
  document.addEventListener('focusout',e=>{ if (active?.field===e.target) close(); });
  document.addEventListener('scroll',e=>{ if (e.target!==menu) position(); },true);
  window.addEventListener('resize',position);
  window.visualViewport?.addEventListener('resize',position);
  window.visualViewport?.addEventListener('scroll',position);
  function reset() { close(); cache?.controller.abort(); cache=null; labels=new WeakMap(); }
  window.addEventListener('pagehide',()=>{ recent=[]; reset(); });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) reset(); });
})();
