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
  function menu(parent, label, cls, glyph, primary = false) {
    const details = make('details', 'gbp-tree-menu ' + cls);
    const trigger = make('summary', 'btn ' + (primary ? 'btn-success' : 'btn-default'));
    trigger.setAttribute('aria-label',label);
    trigger.append(icon(glyph));
    if (parent === actions) trigger.append(make('span','',label), make('span','caret'));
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
  const label = ref.querySelector('.muted');
  const tag = label?.textContent.includes('tag');
  ref.setAttribute('aria-label','Switch branches or tags, current ref ' + (ref.querySelector('.strong') || ref).textContent.trim());
  ref.prepend(icon(tag ? 'tag' : 'git-branch'));
  label?.remove();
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
        setTimeout(() => copy.replaceChildren(icon('copy')), 1600);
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
      button.onclick = e => {
        e.stopPropagation();
        if (!branch.classList.contains('open')) ref.click();
        branch.querySelector(type === 'branch' ? '#nav-item-branches' : '#nav-item-tags')?.click();
        branch.querySelector('input')?.focus();
      };
      bar.append(button);
    }
  }
  if (find) {
    find.append(make('span','','Go to file'));
    find.setAttribute('aria-label','Go to file');
    actions.append(find);
  }
  if (add.length) {
    const body = menu(actions, 'Add file','gbp-tree-add','plus');
    for (const a of add) {
      const upload = a.querySelector('.octicon-cloud-upload');
      a.className = 'gbp-tree-link';
      a.replaceChildren(icon(upload ? 'upload' : 'plus'), upload ? 'Upload files' : 'Create new file');
      body.append(a);
    }
  }
  if (zip || clone || desktop) {
    const body = menu(actions,'Code','gbp-tree-code-menu','code',true);
    if (clone) {
      const url = clone.querySelector('#repository-url').value;
      const protocol = url.match(/^https?(?=:)/i)?.[0].toUpperCase();
      body.append(make('strong','',protocol && !clone.querySelector('.dropdown-toggle') ? 'Clone via ' + protocol : 'Clone'),clone);
      clone.className = 'gbp-tree-clone';
      const copy = clone.querySelector('#repository-url-copy');
      if (copy) {
        copy.tabIndex = 0;
        copy.setAttribute('role','button');
        copy.setAttribute('aria-label','Copy clone URL');
        copy.onkeydown = e => {
          if (['Enter',' '].includes(e.key)) { e.preventDefault(); copy.click(); }
        };
      }
    }
    if (desktop) desktop.append(' Open with GitHub Desktop');
    for (const a of [desktop,zip].filter(Boolean)) {
      a.classList.remove('pc');
      a.classList.add('gbp-tree-link');
      body.append(a);
    }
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
  for (const cell of table.querySelectorAll('td.file-icon')) {
    const a = cell.nextElementSibling.querySelector('a');
    if (!a) continue;
    if (a.textContent.trim() === '..') {
      cell.append(icon('arrow-up'));
      a.setAttribute('aria-label','Parent directory');
    } else {
      a.title ||= a.textContent.trim().replace(/\/\s+/g,'/');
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
