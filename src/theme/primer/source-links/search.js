(() => {
  function element(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  }
  const icon = name => element('span', 'gbp-si gbp-search-' + name);
  function field(input, title) {
    const wrap = element('div', 'gbp-search-field gbp-search-search');
    input.before(wrap);
    wrap.append(input);
    input.placeholder = title;
    input.setAttribute('aria-label', title);
  }

  const form = document.querySelector('.content.body > form.form-inline[action$="/search"]');
  if (!form) return;
  const root = form.parentNode;
  root.classList.add('gbp-results');
  const select = form.querySelector('select[name=type]');
  const query = form.querySelector('input[type=text]');
  const type = select?.value || 'repo';
  field(query, select ? 'Search this repository' : 'Search repositories');
  if (select) {
    const tabs = element('nav', 'gbp-search-tabs');
    tabs.setAttribute('aria-label', 'Search categories');
    const icons = {code:'code', issues:'issue-opened', pulls:'git-pull-request', wiki:'book'};
    for (const option of select.options) {
      const a = element('a', '', option.value === 'code' ? 'Code' : option.text.trim());
      a.prepend(icon(icons[option.value] || 'search'));
      if (option.selected) a.setAttribute('aria-current', 'page');
      function sync() {
        const url = new URL(form.action);
        url.search = new URLSearchParams({type:option.value, q:query.value});
        a.href = url.href;
      }
      sync();
      query.addEventListener('input', sync);
      tabs.append(a);
    }
    form.after(tabs);
    // Keep a single type parameter on submit, including for the Files/code alias.
    form.querySelector('input[type=hidden][name=type]')?.remove();
    select.hidden = true;
    const active = tabs.querySelector('[aria-current]');
    if (active && active.offsetLeft + active.offsetWidth > tabs.clientWidth) tabs.scrollLeft = active.offsetLeft;
  }

  const title = root.querySelector(':scope > h4');
  if (title) {
    const count = title.textContent.trim().match(/^(?:We've|We have) found (.+)$/);
    if (count) title.textContent = count[1];
    else if (/^We (?:could not|couldn't) find/.test(title.textContent.trim())) {
      title.className = 'gbp-search-empty';
      title.prepend(icon('search'));
      title.append(element('small', '', 'Try a shorter term or check the spelling.'));
    }
  }

  function lines(pre, link) {
    function annotate() {
      const rows = pre.querySelectorAll('ol.linenums > li');
      if (!rows.length) return;
      observer.disconnect();
      let line = 1;
      for (const row of rows) {
        if (row.hasAttribute('value')) line = row.value;
        row.removeAttribute('id');
        const a = element('a', 'gbp-search-line');
        a.href = link.href + '#L' + line;
        a.dataset.line = String(line);
        a.setAttribute('aria-label', 'Open line ' + line);
        row.prepend(a);
        line++;
      }
    }
    const observer = new MutationObserver(annotate);
    observer.observe(pre, {childList:true, subtree:true});
    annotate();
  }
  for (const item of root.querySelectorAll(':scope > .block, :scope > div:has(> h5 a)')) {
    const heading = item.querySelector('.block-header, h4, h5');
    if (!heading) continue;
    item.classList.add('gbp-hit');
    if (type === 'repo') {
      const locked = item.querySelector('.octicon-lock');
      item.querySelector('.repository-icon')?.replaceWith(icon(locked ? 'lock' : 'repo'));
      heading.querySelector('.octicon-lock')?.remove();
      if (locked) heading.append(element('span','gbp-search-private','Private'));
    } else if (type === 'code') {
      item.classList.add('gbp-code-hit');
      heading.prepend(icon('file-code'));
      const date = item.querySelector('.muted');
      if (date) heading.append(date);
      item.querySelectorAll('pre.prettyprint').forEach(pre => lines(pre, heading.querySelector('a')));
    } else {
      const state = item.querySelector('.pull-right');
      const closed = state?.textContent.includes('Closed');
      const merged = state?.textContent.includes('Merged');
      const symbol = type === 'wiki' ? 'book' : type === 'issues' ?
        (closed ? 'issue-closed' : 'issue-opened') :
        (merged ? 'git-merge' : closed ? 'git-pull-request-closed' : 'git-pull-request');
      item.prepend(icon(symbol));
      if (state) {
        state.classList.remove('pull-right');
        if (!state.querySelector('.label')) state.prepend(element('span','sr-only','Open '));
        item.querySelector('.small.muted')?.prepend(state, ' · ');
      }
      // Wiki excerpts are prose. Prevent Prettify from turning them into source listings.
      item.querySelectorAll('pre').forEach(pre => {
        const text = element('div', 'gbp-search-excerpt');
        text.append(...pre.childNodes);
        pre.replaceWith(text);
      });
    }
  }
})();
