$(function () {
  const header = document.querySelector('.content.body > table.table-hover th.latest-commit');
  const table = header?.closest('table');
  const bar = table?.previousElementSibling;
  const branch = bar?.querySelector('#branch-control-input')?.closest('.btn-group');
  if (!bar?.matches('.head') || !branch) return;

  function make(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  }
  function icon(name) {
    const glyph = make('i', 'gbp-tree-' + name);
    glyph.setAttribute('aria-hidden','true');
    return glyph;
  }
  function menu(parent, label, cls, glyph) {
    const details = make('details', 'gbp-tree-menu ' + cls);
    const trigger = make('summary', 'btn btn-default');
    trigger.setAttribute('aria-label',label);
    trigger.append(icon(glyph));
    const body = make('div','gbp-tree-dropdown');
    details.append(trigger, body);
    parent.append(details);
    details.addEventListener('keydown', e => {
      if (e.key === 'Escape') { details.open = false; trigger.focus(); }
    });
    document.addEventListener('click', e => {
      if (!details.contains(e.target) || e.target.closest('a[href^="#"]')) details.open = false;
    });
    details.addEventListener('focusout', e => {
      if (e.relatedTarget && !details.contains(e.relatedTarget)) details.open = false;
    });
    return body;
  }
  const actions = make('div','gbp-tree-actions');
  const crumbs = [...branch.parentElement.querySelectorAll(':scope > a')];
  const find = bar.querySelector('a[data-hotkey=t]');
  const history = bar.querySelector('.octicon-history')?.closest('a');
  const zip = bar.querySelector('.octicon-cloud-download')?.closest('a');
  const desktop = bar.querySelector('#repository-clone-url');
  const clone = bar.querySelector('#repository-url')?.closest('.pull-right');
  const add = [...bar.querySelectorAll('a:has(.octicon-plus),a:has(.octicon-cloud-upload)')];
  const ref = branch.querySelector('button.dropdown-toggle');
  if (!ref) return;
  bar.classList.add('gbp-tree-bar');
  table.classList.add('gbp-tree');
  const columns = document.createElement('colgroup');
  for (let i = 0; i < 4; i++) columns.append(document.createElement('col'));
  table.prepend(columns);
  branch.classList.add('gbp-tree-ref');
  bar.prepend(branch);
  if (crumbs.length) {
    const path = make('div','gbp-tree-path');
    const text = crumbs.slice(1).map(a => a.textContent.trim()).join('/');
    crumbs.forEach(a => path.append(a,' / '));
    if (navigator.clipboard && text) {
      const copy = make('button','btn gbp-tree-plain');
      copy.type = 'button';
      copy.setAttribute('aria-label','Copy directory path');
      copy.append(icon('copy'));
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied!'; }
        catch { copy.textContent = 'Copy failed'; }
        setTimeout(() => copy.replaceChildren(icon('copy')), 2000);
      };
      path.append(copy);
    }
    bar.append(path);
  } else {
    for (const type of ['branch','tag']) {
      const count = branch.querySelectorAll('.branch-control-item-' + type).length;
      const text = type === 'branch' ? (count === 1 ? 'Branch' : 'Branches') : (count === 1 ? 'Tag' : 'Tags');
      const button = make('button','gbp-tree-count');
      button.type = 'button';
      button.append(icon(type === 'branch' ? 'git-branch' : 'tag'), count + ' ' + text);
      button.dataset.refTab = type;
      bar.append(button);
    }
  }
  if (find) actions.append(find);
  if (add.length) setupAddMenu();

  function setupAddMenu() {
    const host = make('div','gbp-tree-menu gbp-tree-add');
    const trigger = make('button','btn btn-default');
    trigger.type = 'button';
    trigger.setAttribute('aria-label','Add file');
    trigger.setAttribute('aria-expanded','false');
    trigger.append(icon('plus'),make('span','','Add file'),make('span','caret'));
    const panel = make('dialog','gbp-tree-dropdown');
    panel.id = 'gbp-add-panel';
    panel.setAttribute('aria-label','Add file');
    trigger.setAttribute('aria-controls',panel.id);
    const head = make('header','');
    const close = make('button','');
    close.type = 'button';
    close.setAttribute('aria-label','Close');
    close.append(icon('x'));
    head.append(make('strong','','Add file'),close);
    const list = make('div','');
    list.setAttribute('role','menu');
    list.setAttribute('aria-label','Add file');
    for (const a of add) {
      const upload = a.querySelector('.octicon-cloud-upload');
      a.className = 'gbp-tree-link';
      a.setAttribute('role','menuitem');
      a.replaceChildren(icon(upload ? 'upload' : 'plus'), upload ? 'Upload files' : 'Create new file');
      list.append(a);
    }
    panel.append(head,list);
    host.append(trigger,panel);
    actions.append(host);

    bindPrimerActions({host,trigger,panel,close,list});
  }
  if (zip || clone || desktop) {
    setupCodeMenu({actions, clone, desktop, zip, make, icon});
  }
  // The original groups still carry the hidden SHA shortcut and inline scripts.
  bar.append(actions);
  const latest = header.firstElementChild;
  const sha = header.querySelector('.commit-id');
  const author = header.querySelector('.author-info');
  const date = author?.querySelector('.author > .muted [data-toggle=tooltip]');
  if (latest && sha && author) {
    latest.classList.add('gbp-tree-latest');
    const id = sha.pathname.split('/').pop();
    const match = [...table.querySelectorAll('td a.commit-message')].find(a => a.href === sha.href);
    const subject = make('a','gbp-tree-subject');
    subject.href = sha.href;
    function setTitle(value) {
      subject.title = subject.textContent = value.split('\n')[0];
    }
    if (match) setTitle(match.title || match.textContent.trim());
    else {
      const parts = sha.pathname.match(/^(.*)\/([^/]+\/[^/]+)\/commit\/([a-f0-9]{40})$/);
      if (parts) fetch(parts[1] + '/api/v3/repos/' + parts[2] + '/commits/' + id)
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (data?.sha === id && data.commit?.message) setTitle(data.commit.message); })
        .catch(() => {}); // The SHA remains usable without API access.
    }
    sha.textContent = id.slice(0,7);
    sha.title = id;
    latest.append(author,subject,sha);
    if (date) {
      const muted = date.parentElement;
      const relative = match?.closest('tr').lastElementChild.textContent.trim();
      if (relative) date.textContent = relative;
      muted.replaceChildren(date);
      latest.append(muted);
    }
  }
  if (history) {
    history.classList.add('gbp-tree-history');
    latest.append(history);
  }
  const folder = [...bar.querySelectorAll('.gbp-tree-path > a')].slice(1).map(a=>a.textContent.trim());
  for (const cell of table.querySelectorAll('td.file-icon')) {
    const a = cell.nextElementSibling.querySelector('a');
    if (!a) continue;
    if (a.textContent.trim() === '..') {
      cell.append(icon('arrow-up'));
      a.setAttribute('aria-label','Parent directory');
    } else {
      a.title ||= a.textContent.trim().replace(/\/\s+/g,'/');
      a.dataset.gbpPath = [...folder,a.title].join('/');
    }
  }
  const readme = table.nextElementSibling;
  const doc = readme?.nextElementSibling;
  if (readme?.id !== 'readme' || !doc?.matches('.markdown-body')) return;
  const edit = readme.querySelector('a:has(.octicon-pencil)');
  const title = make('strong','gbp-tree-title','README');
  title.prepend(icon('book'));
  readme.classList.add('gbp-tree-readme');
  readme.replaceChildren(title);
  const headings = doc.querySelectorAll('h1,h2,h3,h4,h5,h6');
  if (headings.length) {
    const toc = menu(readme,'Table of contents','gbp-tree-toc','list-unordered');
    headings.forEach((h,i) => {
      if (!h.id || document.getElementById(h.id) !== h) h.id = 'gbp-readme-section-' + i;
      const a = make('a','gbp-tree-link',h.textContent.trim());
      a.href = '#' + encodeURIComponent(h.id);
      a.style.paddingLeft = 12 + (Number(h.tagName[1])-1)*12 + 'px';
      toc.append(a);
    });
  }
  if (edit) {
    edit.setAttribute('aria-label','Edit README');
    edit.replaceChildren(icon('pencil'));
    readme.append(edit);
  }
});
