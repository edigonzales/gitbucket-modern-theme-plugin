function primerPlaceOverlay(anchor,box,close) {
  const r = anchor.getBoundingClientRect();
  const w = document.documentElement.clientWidth, h = window.innerHeight;
  if (r.bottom < 0 || r.top > h || r.right < 0 || r.left > w) return close();
  const clamp = (v,max) => Math.max(12,Math.min(v,max-12));
  const x = (r.left+r.right-box.offsetWidth)/2;
  const y = r.bottom+6+box.offsetHeight <= h-12 || r.top < h-r.bottom
    ? r.bottom+6 : r.top-6-box.offsetHeight;
  box.style.left = Math.round(clamp(x,w-box.offsetWidth))+'px';
  box.style.top = Math.round(clamp(y,h-box.offsetHeight))+'px';
}

// One delegated surface for GitBucket, AJAX fragments and the INTERLIS viewer.
(() => {
  const excluded = '.gbp-rx-picker, .gbp-hc, .gbp-hc-trigger, .markdown-body, .markdown-content, pre, code, .ace_editor, [contenteditable=true], .gbp-tooltip, .gbp-info';
  const timeSelector = 'span[data-toggle=tooltip],time[title]';
  const infoSelector = '[data-toggle=popover][data-content]:not([data-html=true])';
  const triggers = 'a[href*="/commit/"],[title],[data-original-title],button[aria-label],a[aria-label],summary[aria-label],interlis-viewer [data-action=export],.gbp-time-info';
  const titleOf = node => node.title || node.dataset.originalTitle || '';
  const skip = node => node.closest(excluded) && !node.closest('interlis-viewer button,button.gbp-mm-button');
  const create = (tag,cls,text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  let current, showTimer, leaveTimer, restoring, touch = false;
  const tip = create('div','gbp-tooltip');
  tip.id = 'gbp-tooltip';
  tip.setAttribute('role','tooltip');
  if (tip.showPopover) tip.popover = 'manual';

  function position() {
    if (!current) return;
    const {anchor,box} = current;
    if (!anchor.isConnected || !anchor.getClientRects().length) return close();
    if (!box.isConnected || box.matches(':modal')) return;
    primerPlaceOverlay(anchor,box,close);
  }

  function close(restore = false) {
    if (!current) return;
    const {anchor,box,title,described} = current;
    current = null;
    clearTimeout(showTimer);
    showTimer = null;
    clearTimeout(leaveTimer);
    changes.disconnect();
    if (title && !anchor.hasAttribute('title')) anchor.title = title;
    if (described) {
      const ids = (anchor.getAttribute('aria-describedby') || '').split(/\s+/).filter(id=>id && id !== tip.id);
      if (ids.length) anchor.setAttribute('aria-describedby',ids.join(' '));
      else anchor.removeAttribute('aria-describedby');
    }
    if (box !== tip) {
      anchor.setAttribute('aria-expanded','false');
      restoring = anchor;
      box.close();
    }
    box.remove();
    if (restore && anchor.isConnected) anchor.focus({preventScroll:true});
    restoring = null;
  }

  function label(node) {
    if (node.matches('interlis-viewer [data-action=export]')) {
      return ({de:'Exportformat auswählen',fr:'Choisir le format d’export',it:'Scegli il formato di esportazione'})
        [node.closest('interlis-viewer').lang] || 'Choose export format';
    }
    if (node.matches('a[href*="/commit/"]') && /^[0-9a-f]{7,12}$/.test(node.textContent.trim())) {
      const sha = node.pathname.match(/\/commit\/([0-9a-f]{40})$/)?.[1];
      if (sha) return sha;
    }
    return titleOf(node) || node.getAttribute('aria-label') || '';
  }
  function render() {
    const {anchor} = current;
    const text = anchor.dataset.gbpPath || current.title || label(anchor);
    const visible = anchor.innerText?.trim().replace(/\s+/g,' ');
    if (!text || ((anchor.dataset.gbpPath || text === visible) && anchor.scrollWidth <= anchor.clientWidth && anchor.scrollHeight <= anchor.clientHeight)) {
      tip.remove();
      return;
    }
    const shortcut = text === 'Go to file (t)';
    tip.textContent = shortcut ? 'Go to file' : text;
    if (shortcut) tip.append(create('kbd','','T'));
    if (!tip.isConnected) {
      (anchor.closest('dialog[open]') || document.body).append(tip);
      tip.showPopover?.();
      if (!current.described && anchor.getAttribute('aria-label') !== text) {
        const ids = anchor.getAttribute('aria-describedby') || '';
        anchor.setAttribute('aria-describedby',(ids+' '+tip.id).trim());
        current.described = true;
      }
    }
    position();
  }

  // Copy actions update their titles asynchronously. Only suppress the native
  // title while active, leaving the latest value available to GitBucket.
  const changes = new MutationObserver(() => {
    if (!current || current.box !== tip) return;
    const {anchor} = current;
    if (anchor.hasAttribute('title')) {
      current.title = anchor.title;
      anchor.removeAttribute('title');
    }
    if (!showTimer) render();
  });

  function enter(event) {
    if (touch || restoring === event.target || (current && current.box !== tip) || tip.contains(event.target)) return;
    const target = event.target;
    if (primerPreviewTarget(target)) {
      if (current?.box === tip) close();
      return;
    }
    // The title is temporarily absent while hovering. Re-entering during
    // the bridge to the popup must still find the original control.
    let anchor = current?.anchor.contains(target) ? current.anchor : target.closest(triggers);
    if (!anchor && target.matches('a,button')) anchor = target.querySelector('img[data-toggle=tooltip]');
    if (!(anchor instanceof HTMLElement) || skip(anchor)) return;
    if (anchor.matches(infoSelector)) {
      $(anchor).data('bs.popover')?.disable();
      return;
    }
    if (anchor.matches('[data-toggle=popover],button[aria-expanded=true]')) return;
    if (current?.anchor === anchor) {
      clearTimeout(leaveTimer);
      if (event.type === 'focusin') {
        clearTimeout(showTimer);
        showTimer = null;
        render();
      }
      return;
    }
    if (!label(anchor)) return;
    close();
    $(anchor).data('bs.tooltip')?.disable();
    current = {anchor,box:tip,title:anchor.title};
    if (anchor.title) {
      if (anchor.matches('button,a') && !anchor.textContent.trim() && !anchor.matches('[aria-label],[aria-labelledby],:has(img[alt])')) {
        anchor.setAttribute('aria-label',anchor.title);
      }
      anchor.removeAttribute('title');
    }
    changes.observe(anchor,{attributes:true,attributeFilter:['title','aria-label','data-original-title']});
    if (event.type === 'focusin') render();
    else showTimer = setTimeout(()=>{ showTimer = null; render(); },400);
  }
  function leave(event) {
    if (current?.box !== tip || !current.anchor.contains(event.target) || current.anchor.contains(event.relatedTarget)) return;
    if (!tip.isConnected) return close();
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(()=>close(),120);
  }
  tip.onpointerenter = () => clearTimeout(leaveTimer);
  tip.onpointerleave = () => close();
  document.addEventListener('mouseover',enter,true);
  document.addEventListener('mouseout',leave,true);
  document.addEventListener('focusin',enter,true);
  document.addEventListener('focusout',leave,true);
  document.addEventListener('pointerover',e=>{
    touch = e.pointerType === 'touch';
    if (touch) {
      if (current?.box === tip) close();
      const node = e.target.closest('[data-toggle=tooltip]');
      if (node) $(node).data('bs.tooltip')?.disable();
    }
  },true);

  // Preserve the exact time provided by GitBucket, including a zone only when supplied.
  function enhance(root) {
    const selector = timeSelector+','+infoSelector;
    for (const node of [root,...root.querySelectorAll(selector)]) {
      if (!node.matches(selector) || skip(node)) continue;
      if (node.matches(timeSelector)) {
        if (node.closest('a,button') || !/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d/.test(titleOf(node))) continue;
        node.classList.add('gbp-time-info');
      }
      if (!node.matches('button,a[href]')) {
        node.tabIndex = 0;
        node.setAttribute('role','button');
      }
      node.setAttribute('aria-haspopup','dialog');
      node.setAttribute('aria-expanded','false');
    }
  }
  $(function(){
    enhance(document.body);
    new MutationObserver(records=>{
      for (const record of records) for (const node of record.addedNodes)
        if (node.nodeType === 1 && node.isConnected && node !== tip) enhance(node);
      if (current && !current.anchor.isConnected) close();
    }).observe(document.body,{childList:true,subtree:true});
  });

  document.addEventListener('click',event=>{
    // An open control must not leave a hint covering its newly revealed actions.
    if (current?.box === tip && current.anchor.matches('button[aria-expanded]') &&
        current.anchor.contains(event.target)) close();
    const anchor = event.target.closest('.gbp-time-info,'+infoSelector);
    if (!(anchor instanceof HTMLElement) || skip(anchor)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const toggle = current?.anchor === anchor && current.box !== tip;
    const title = current?.anchor === anchor && current.title || titleOf(anchor);
    close();
    if (toggle) return;
    const time = anchor.matches('.gbp-time-info');
    const box = create('dialog','gbp-info');
    const heading = create('h2','',time ? 'Date and time' : title || 'Details');
    heading.id = 'gbp-info-heading';
    box.setAttribute('aria-labelledby',heading.id);
    const dismiss = create('button','gbp-info-close');
    dismiss.type = 'button';
    dismiss.setAttribute('aria-label','Close');
    dismiss.onclick = () => close(true);
    box.append(heading,dismiss,create('div','',time ? title : anchor.dataset.content));
    current = {anchor,box};
    anchor.setAttribute('aria-expanded','true');
    (anchor.closest('dialog[open]') || document.body).append(box);
    if (matchMedia('(max-width: 600px)').matches) box.showModal();
    else box.show();
    position();
  },true);
  document.addEventListener('pointerdown',e=>{
    if (!current) return;
    const {box,anchor} = current;
    if (anchor.contains(e.target) || (box.contains(e.target) && box !== e.target)) return;
    if (box === e.target && e.target.matches(':modal')) {
      const r = box.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right) return;
    }
    close();
  },true);
  document.addEventListener('keydown',event=>{
    touch = false;
    if (event.key === 'Escape' && current) {
      // Let open menus and diagram dialogs handle Escape when a control has a hint.
      const menu = event.target.closest('.gbp-tree-menu dialog[open], details.gbp-tree-menu[open], .gbp-code-menu, .gbp-md-extra, :is(.gbp-md-table,.gbp-math):has(.gbp-mm-kebab-horizontal[aria-expanded=true]), .gbp-mm-dialog[open]');
      if (current.box === tip && (menu || !tip.isConnected || !current.anchor.contains(event.target) ||
          event.target.closest('[aria-expanded=true]'))) {
        close();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      close(current.box !== tip);
    } else if (['Enter',' '].includes(event.key) && event.target.matches(':is(.gbp-time-info,'+infoSelector+')[role=button]:not(button,a[href])')) {
      event.preventDefault();
      event.target.click();
    }
  },true);
  document.addEventListener('focusin',event=>{
    if (current?.box === tip || !current || current.box.contains(event.target) || current.anchor.contains(event.target)) return;
    close();
  });
  window.addEventListener('resize',position);
  document.addEventListener('scroll',position,true);
})();
