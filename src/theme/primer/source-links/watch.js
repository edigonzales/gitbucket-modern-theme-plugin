// Keep GitBucket's three notification IDs. Leave unfamiliar plugin versions intact.
$(function () {
  const host = document.querySelector('.headbar a.watch')?.closest('.btn-group');
  const repo = document.querySelector('.headbar .head > a.strong[href]');
  if (!repo || repo.origin !== location.origin) return;
  const root = repo.pathname.replace(/\/$/,'');
  const account = document.querySelector('.main-header a[href$="/_edit"]');
  const settings = account?.pathname.replace(/_edit$/, '_notifications');

  async function update(path, fields) {
    const response = await fetch(root + path,{
      method:'POST', redirect:'error', headers:{'X-Requested-With':'XMLHttpRequest'},
      body:new URLSearchParams(fields), signal:AbortSignal.timeout(15000)
    });
    // Both plugin endpoints return empty Ok(). A sign-in page isn't success.
    if (!response.ok || (await response.text()).trim()) throw Error('Unexpected notification response');
  }

  function settingsLink() {
    const link = make('a','gbp-email-link');
    link.href = settings;
    link.title = 'Email notification settings';
    link.setAttribute('aria-label',link.title);
    link.append(make('i','gbp-tree-gear'));
    return link;
  }

  // Pull requests share the issue endpoint. The plugin stores the NEXT
  // subscription value on the button, not the current subscription state.
  const thread = location.pathname.slice(root.length).match(/^\/(issues|pull)\/(\d+)(?:\/|$)/);
  const native = document.querySelector('.col-md-3 input.issue-notification');
  const hint = document.getElementById('label-issue-notification');
  const row = native?.closest('.pull-right')?.parentElement;
  if (thread && row && hint && row.nextElementSibling === hint && ['true','false'].includes(native.dataset.subscribed)) {
    const box = make('section','gbp-thread-notifications');
    const heading = make('h3','','Notifications');
    if (settings) heading.append(settingsLink());
    const toggle = make('button','btn btn-default');
    const message = make('div','');
    message.setAttribute('role','status');
    hint.replaceChildren();
    box.append(heading,toggle,hint,message);
    row.replaceWith(box);
    let subscribed = native.dataset.subscribed === 'false';
    const subject = thread[1] === 'pull' ? 'pull request' : 'issue';
    function renderSubscription() {
      toggle.replaceChildren(make('i',subscribed ? 'gbp-tree-bell-slash' : 'gbp-account-bell'),
        subscribed ? 'Unsubscribe' : 'Subscribe');
      hint.textContent = (subscribed ? 'You’re subscribed to this ' : 'You’re not subscribed to this ') + subject + '.';
    }
    renderSubscription();
    toggle.onclick = async () => {
      if (toggle.hasAttribute('aria-busy')) return;
      toggle.setAttribute('aria-busy','true');
      toggle.setAttribute('aria-disabled','true');
      message.textContent = 'Saving…';
      try {
        await update('/issues/' + thread[2] + '/notification',{subscribed:String(!subscribed)});
        subscribed = !subscribed;
        renderSubscription();
        message.textContent = '';
      } catch {
        message.textContent = 'Could not confirm the change. Try again or reload to check.';
      } finally {
        toggle.removeAttribute('aria-busy');
        toggle.removeAttribute('aria-disabled');
      }
    };
    hint.setAttribute('aria-live','polite');
  }
  if (!host) return;
  const options = [
    ['not_watching','Watch','Participating','Notify me when I participate in a conversation.'],
    ['watching','Watching','All conversations','Notify me about all conversations in this repository.'],
    ['ignoring','Ignoring','Ignore','Never notify me about updates in this repository.']
  ];
  const original = [...host.querySelectorAll('a.watch')];
  const checked = original.find(a => a.querySelector('.octicon-check'));
  let current = options.findIndex(([id]) => id === checked?.dataset.id);
  if (current < 0 || original.length !== options.length ||
      !options.every(([id]) => original.some(a => a.dataset.id === id))) return;

  function make(tag, cls, text = '') {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    if (tag === 'button') node.type = 'button';
    if (tag === 'i') node.setAttribute('aria-hidden','true');
    return node;
  }
  const trigger = make('button','btn btn-default btn-sm gbp-watch');
  const panel = make('dialog','gbp-watch-panel');
  panel.id = 'gbp-notifications';
  panel.setAttribute('aria-label','Notifications');
  trigger.setAttribute('aria-controls',panel.id);
  trigger.setAttribute('aria-expanded','false');
  const header = make('header','');
  const close = make('button','');
  close.setAttribute('aria-label','Close');
  close.append(make('i','gbp-tree-x'));
  header.append(make('strong','','Notifications'));
  if (settings) header.append(settingsLink());
  header.append(close);
  const menu = make('div','gbp-watch-options');
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','Notifications');
  const status = make('div','gbp-watch-status');
  status.setAttribute('role','status');
  const rows = options.map(([, , title, description], index) => {
    const row = make('button','');
    row.setAttribute('role','menuitemradio');
    row.append(make('i','gbp-tree-check'),make('span','',title),make('small','',description));
    row.onclick = () => save(index);
    menu.append(row);
    return row;
  });
  panel.append(header,menu,status);
  // Replace the original links so the plugin's click handler cannot post twice.
  host.className = 'gbp-watch-host';
  host.replaceChildren(trigger,panel);
  function render() {
    const [id,label] = options[current];
    trigger.replaceChildren(make('i',id === 'ignoring' ? 'gbp-tree-eye-closed' : 'gbp-tree-eye'),
      make('span','strong',label),make('span','caret'));
    trigger.setAttribute('aria-label','Notifications: ' + label);
    rows.forEach((row,i) => row.setAttribute('aria-checked',String(i === current)));
  }
  render();

  const mobile = matchMedia('(max-width:767px)');
  function position() {
    if (!panel.open || mobile.matches) return;
    const r = trigger.getBoundingClientRect();
    const above = r.top - 14;
    const below = innerHeight - r.bottom - 14;
    const flip = below < panel.scrollHeight + 2 && above > below;
    panel.style.maxHeight = Math.max(0,flip ? above : below) + 'px';
    const width = document.documentElement.clientWidth;
    const left = r.left < width / 2 ? r.left : r.right - panel.offsetWidth;
    panel.style.left = Math.max(8,Math.min(left,width - panel.offsetWidth - 8)) + 'px';
    panel.style.top = (flip ? r.top - panel.offsetHeight - 6 : r.bottom + 6) + 'px';
  }
  function focusRow(index) {
    rows.forEach((row,i) => row.tabIndex = index === i ? 0 : -1);
    rows[index].focus({preventScroll:true});
    rows[index].scrollIntoView({block:'nearest'});
  }
  function open() {
    if (panel.open) return;
    panel.append(status);
    if (mobile.matches) panel.showModal();
    else panel.show();
    trigger.setAttribute('aria-expanded','true');
    position();
    focusRow(current);
  }
  function dismiss(restore = true) {
    if (!panel.open) return;
    panel.close();
    trigger.setAttribute('aria-expanded','false');
    if (restore) trigger.focus({preventScroll:true});
  }
  function mode() {
    dismiss();
    panel.removeAttribute('style');
    close.tabIndex = mobile.matches ? 0 : -1;
    trigger.setAttribute('aria-haspopup',mobile.matches ? 'dialog' : 'menu');
  }
  mode();
  mobile.addEventListener('change',mode);
  window.addEventListener('resize',position);
  window.addEventListener('scroll',position,{passive:true});
  // Keep mouse focus inside the open menu until the toggle click dismisses it.
  trigger.onmousedown = e => { if (panel.open) e.preventDefault(); };
  trigger.onclick = () => panel.open ? dismiss() : open();
  trigger.onkeydown = e => {
    if (['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); open(); }
  };
  panel.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); dismiss(); return; }
    const i = rows.indexOf(e.target);
    if (i < 0) return;
    const n = rows.length;
    const next = {ArrowDown:(i+1)%n, ArrowUp:(i+n-1)%n, Home:0, End:n-1}[e.key];
    if (typeof next === 'number') { e.preventDefault(); focusRow(next); }
  };
  close.onclick = () => dismiss();
  panel.oncancel = () => dismiss();
  panel.onfocusout = e => {
    if (!mobile.matches && e.relatedTarget && !panel.contains(e.relatedTarget)) dismiss(false);
  };
  document.addEventListener('pointerdown', e => {
    if (!panel.open || trigger.contains(e.target)) return;
    const r = panel.getBoundingClientRect();
    if (!panel.contains(e.target) || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss(mobile.matches);
  });

  let pending = false;
  async function save(index) {
    if (pending) return;
    if (index === current) return dismiss();
    pending = true;
    menu.setAttribute('aria-busy','true');
    rows.forEach(row => row.setAttribute('aria-disabled','true'));
    status.textContent = 'Saving…';
    position();
    try {
      await update('/watch',{notification:options[index][0]});
      current = index;
      render();
      status.textContent = '';
      dismiss();
    } catch {
      if (!panel.open) host.append(status);
      status.textContent = 'Could not confirm the change. Choose an option to try again or reload to check.';
      position();
    } finally {
      pending = false;
      menu.removeAttribute('aria-busy');
      rows.forEach(row => row.removeAttribute('aria-disabled'));
    }
  }
});
