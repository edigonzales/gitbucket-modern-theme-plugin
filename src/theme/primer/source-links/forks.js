$(function () {
  const form = document.querySelector('.headbar #fork-form');
  if (!form) return;
  const source = new URL(form.action).pathname.replace(/\/fork$/, '');
  const parts = source.split('/');
  const name = decodeURIComponent(parts.pop());
  const owner = decodeURIComponent(parts.pop());
  const base = parts.join('/');
  const network = source + '/network/members';
  const bar = form.parentElement;
  const link = bar.querySelector('.octicon-repo-forked')?.closest('a');
  function make(tag, cls, text = '') {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  }
  function icon(key) {
    const node = make('i','gbp-tree-' + key);
    node.setAttribute('aria-hidden','true');
    return node;
  }
  function anchor(path, text) {
    const a = make('a','',text);
    a.href = path;
    return a;
  }
  function button(cls, text) {
    const node = make('button',cls,text);
    node.type = 'button';
    return node;
  }
  if (location.pathname.replace(/\/$/,'') === network) renderNetwork();
  if (!link) return;
  const count = link.querySelector('.muted');
  if (count) count.textContent = count.textContent.replace(/^:\s*/, '');
  link.classList.add('gbp-fork-trigger');
  // Preserve the sign-in redirect for visitors. Replace only the Facebox trigger.
  if (link.pathname !== source + '/fork') return;
  const trigger = button(link.className,'');
  trigger.append(...link.childNodes,make('span','caret'));
  trigger.setAttribute('aria-haspopup','dialog');
  link.replaceWith(trigger);
  const dialog = make('dialog','gbp-fork');
  dialog.setAttribute('aria-labelledby','gbp-fork-title');
  const head = make('header','');
  const title = make('h2','','Create a new fork');
  title.id = 'gbp-fork-title';
  const close = button('','');
  close.setAttribute('aria-label','Close');
  close.append(icon('x'));
  const cancel = button('btn btn-default','Cancel');
  const submit = button('btn btn-success','Create fork');
  const main = make('div','gbp-fork-body');
  const status = make('div','gbp-fork-status');
  status.setAttribute('role','status');
  const footer = make('footer','');
  footer.append(anchor(network,'View forks'),cancel,submit);
  head.append(icon('repo-forked'),title,close);
  dialog.append(head,main,footer);
  document.body.append(dialog);
  let request;
  let selected;
  close.onclick = cancel.onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
  dialog.onclose = () => {
    request?.abort();
    trigger.focus({preventScroll:true});
  };
  function message(state, ...content) {
    status.dataset.state = state;
    status.replaceChildren(...content);
    submit.disabled = state !== 'ready' && state !== 'unknown';
  }
  async function fragment(url, signal) {
    const response = await fetch(url,{signal,redirect:'error'});
    if (!response.ok) throw Error('Unavailable');
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    return template.content;
  }
  async function check(account) {
    request?.abort();
    request = new AbortController();
    const {signal} = request;
    selected = account;
    const path = account + '/' + name;
    const target = base + '/' + encodeURIComponent(account) + '/' + encodeURIComponent(name);
    message('loading','Checking ' + path + '…');
    try {
      const res = await fetch(base + '/api/v3/repos' + target.slice(base.length),{signal,redirect:'error'});
      const data = await res.json();
      if (signal.aborted) return;
      if (res.status === 404 && data.message === 'Not Found') {
        message('ready',icon('check'),'Your fork will be created at ' + path + '.');
        return;
      }
      if (!res.ok || !data.full_name) throw Error('Unavailable');
      // The API fork flag alone cannot identify forks of unrelated repositories.
      let label = 'View repository';
      let reason = path + ' already exists. ';
      if (data.fork) {
        try {
          const tree = await fragment(network,signal);
          if ([...tree.querySelectorAll('.body-title ~ .block span a')].some(a => a.getAttribute('href') === target)) {
            reason = path + ' is already a fork in this network. ';
            label = 'View existing fork';
          }
        } catch { /* A known name collision still blocks creation. */ }
      }
      if (!signal.aborted) message('conflict',reason,anchor(target,label));
    } catch {
      if (!signal.aborted) message('unknown','Could not verify ' + path + '. GitBucket will check when you continue and may open an existing repository.');
    }
  }
  trigger.onclick = async () => {
    request = new AbortController();
    const {signal} = request;
    selected = null;
    const from = make('p','','Forking from ');
    from.append(anchor(source,owner + '/' + name));
    main.replaceChildren(make('p','','A fork is a copy of a repository where you can make your own changes.'),from,status);
    message('loading','Loading owners…');
    dialog.showModal();
    try {
      const fragmentRoot = await fragment(form.action,signal);
      if (signal.aborted) return;
      const select = make('select','form-control');
      const avatar = make('img','');
      avatar.alt = '';
      const avatars = new Map();
      for (const row of fragmentRoot.querySelectorAll('#fork .block')) {
        const account = row.textContent.trim().replace(/^@/,'');
        if (!account) continue;
        const reason = account === owner ? 'Source owner' : row.querySelector('a.js-fork-owner-select-target') ? '' : 'No permission';
        const option = new Option(account + (reason ? ' — ' + reason : ''),account);
        option.disabled = !!reason;
        select.add(option);
        avatars.set(account,row.querySelector('img')?.getAttribute('src'));
      }
      if (!select.length) throw Error('No accounts');
      const available = [...select.options].find(o => !o.disabled);
      select.disabled = !available;
      select.value = available?.value || select.options[0].value;
      const fields = make('div','gbp-fork-fields');
      const who = make('label','','Owner');
      const picker = make('span','');
      picker.append(avatar,select);
      who.append(picker);
      const repo = make('label','','Repository name');
      const input = make('input','form-control');
      input.readOnly = true;
      input.value = name;
      repo.append(input);
      fields.append(who,make('span','','/'),repo);
      status.before(fields);
      select.onchange = () => {
        avatar.src = avatars.get(select.value) || '';
        if (available) check(select.value);
        else message('empty','No eligible owners. Choose a different source or ask a group manager for access.');
      };
      select.onchange();
      if (available && document.activeElement === close) select.focus();
    } catch {
      if (!signal.aborted) message('error','Could not load owners. Close this dialog and try again.');
    }
  };
  submit.onclick = () => {
    if (submit.disabled || !selected) return;
    form.elements.account.value = selected;
    submit.disabled = true;
    submit.textContent = 'Creating…';
    form.requestSubmit();
  };

  function renderNetwork() {
    const heading = document.querySelector('.content.body > .body-title');
    const rows = [...document.querySelectorAll('.content.body > .body-title ~ .block')];
    if (!heading || !rows.length) return;
    const list = make('section','gbp-network');
    heading.before(list);
    const total = rows.length - 1;
    heading.append(make('span','gbp-fork-count',String(total)));
    list.append(heading);
    // GitBucket exposes the origin and a flat list of network members.
    rows.forEach((row,i) => {
      const links = row.querySelector('span');
      if (!links) return;
      const avatar = row.querySelector('a:has(img), img');
      links.classList.remove('highlight');
      const active = [...links.querySelectorAll('a')].some(a => a.pathname === source);
      row.replaceChildren();
      if (i) row.append(icon('repo-forked'));
      if (avatar) row.append(avatar);
      row.append(links);
      if (!i) row.append(make('small','','Origin'));
      if (active) {
        row.setAttribute('aria-current','page');
        row.append(make('small','','Current'));
      }
      list.append(row);
    });
    if (!total) {
      const empty = make('div','gbp-fork-empty');
      empty.append(icon('repo-forked'),make('strong','','No forks yet'),make('span','','Forks of this repository will appear here.'));
      list.append(empty);
    }
  }
});
