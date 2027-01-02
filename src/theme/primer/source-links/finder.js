(() => {
  const repo = document.querySelector('.headbar a.strong')?.pathname.replace(/\/$/, '');
  if (!repo || typeof string_score_sort !== 'function') return;
  const direct = document.querySelector('#tree-finder-results');
  // Reuse the stock find page's single request. Its ready handler runs before
  // ours and keeps references to its original (detached) controls.
  let pending;
  if (direct) {
    $(document).on('ajaxSend.gbpFinder', (_, xhr, settings) => {
      if (new URL(settings.url, location.href).pathname !== direct.dataset.url) return;
      $(document).off('ajaxSend.gbpFinder');
      pending = xhr;
    });
  }

  $(function () {
    let trigger = document.querySelector('.head a[data-hotkey=t]');
    const commits = repo + '/commits/';
    if (!trigger && location.pathname.startsWith(commits)) {
      const head = document.querySelector('.content.body > .head');
      const root = head?.querySelector('a.strong')?.pathname;
      const ref = root?.startsWith(repo + '/tree/') ? root.slice(repo.length + 6) :
        location.pathname.slice(commits.length);
      if (!head || !ref) return;
      trigger = document.createElement('a');
      trigger.href = repo + '/find/' + ref;
      trigger.className = 'btn btn-default btn-sm pull-right';
      trigger.dataset.hotkey = 't';
      head.prepend(trigger);
    }
    const bar = direct && document.querySelector('.find-input')?.parentElement;
    if (direct ? !bar : !trigger || !window.HTMLDialogElement) return;
    const route = direct ? location.pathname : trigger.pathname;
    if (!route.startsWith(repo + '/find/')) return;
    const ref = route.slice(repo.length + 6);
    const tree = repo + '/tree/' + ref;
    const panel = document.createElement(direct ? 'section' : 'dialog');
    panel.className = 'gbp-finder';
    panel.id = 'gbp-finder';
    panel.setAttribute('aria-labelledby','gbp-find-title');
    panel.innerHTML = `
      <header><strong id="gbp-find-title">Go to file</strong><span class="gbp-find-context"></span>
        <button type="button" class="gbp-search-x" aria-label="Close"></button></header>
      <div class="gbp-search-field gbp-search-search">
        <input id="tree-finder-field" class="form-control" autocomplete="off" spellcheck="false"
          aria-label="Search files and directories" placeholder="Search files and directories…"
          role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="gbp-find-list" autofocus>
        <button type="button" class="gbp-search-x" aria-label="Clear search" hidden></button>
      </div>
      <div id="gbp-find-list" role="listbox" aria-label="Files and directories"></div>
      <div class="gbp-find-info" role="status"></div>
      <footer><span aria-live="polite"></span><div class="gbp-search-help">
        <kbd>↑ ↓</kbd> Navigate <kbd>Enter</kbd> Open <kbd>Esc</kbd> Close
      </div></footer>`;
    panel.querySelector('.gbp-find-context').title = panel.querySelector('.gbp-find-context').textContent =
      decodeURIComponent(repo.split('/').pop()) + ' / ' + decodeURIComponent(ref);
    const input = panel.querySelector('input');
    const clear = panel.querySelector('.gbp-search-field button');
    const list = panel.querySelector('[role=listbox]');
    const info = panel.querySelector('.gbp-find-info');
    const count = panel.querySelector('footer span');
    let paths, cursor, loading = false;

    function select(index) {
      const row = list.children[index];
      if (!row) return;
      const old = list.children[cursor];
      old?.setAttribute('aria-selected','false');
      old?.classList.remove('navigation-focus');
      cursor = index;
      row.classList.add('navigation-focus');
      row.setAttribute('aria-selected','true');
      input.setAttribute('aria-activedescendant',row.id);
      row.scrollIntoView({block:'nearest'});
    }

    function result(match, index) {
      const path = match.string;
      const directory = path.endsWith('/');
      const target = directory ? path.slice(0,-1) : path;
      const link = document.createElement('a');
      link.id = 'gbp-match-' + index;
      link.setAttribute('role','option');
      link.setAttribute('aria-selected','false');
      link.tabIndex = -1;
      link.href = (directory ? tree : repo + '/blob/' + ref) + '/' + target.split('/').map(encodeURIComponent).join('/');
      link.className = 'gbp-path';
      const icon = document.createElement('i');
      icon.className = directory ? 'gbp-search-file-directory-fill' : 'gbp-search-file';
      icon.setAttribute('aria-hidden','true');
      link.append(icon);
      const positions = new Set(match.matchingPositions);
      const split = target.lastIndexOf('/') + 1;
      function part(start, end, cls) {
        if (start === end) return;
        const span = document.createElement('span');
        span.className = cls;
        for (let i = start; i < end;) {
          const first = i++, bold = positions.has(first);
          while (i < end && positions.has(i) === bold) i++;
          const text = path.slice(first,i);
          if (bold) {
            const b = document.createElement('b');
            b.textContent = text;
            span.append(b);
          } else span.append(text);
        }
        link.append(span);
      }
      part(0,split,'gbp-directory');
      part(split,path.length,'gbp-leaf');
      return link;
    }

    function render() {
      clear.hidden = !input.value;
      if (!paths) return;
      const query = input.value.trim();
      const hits = query ? string_score_sort(query, paths, paths.length) :
        paths.slice(0,50).map(string => ({string,matchingPositions:[]}));
      if (query) {
        const lower = query.toLowerCase();
        for (const hit of hits) {
          const path = hit.string.toLowerCase().replace(/\/$/,'');
          hit.rank = path === lower ? 2 : path.slice(path.lastIndexOf('/') + 1) === lower ? 1 : 0;
        }
        hits.sort((a,b) => b.rank - a.rank);
      }
      const total = query ? hits.length : paths.length;
      const shown = hits.slice(0,50);
      count.textContent = (total > shown.length ? shown.length + ' of ' : '') + total + (total === 1 ? ' result' : ' results');
      input.removeAttribute('aria-activedescendant');
      list.replaceChildren(...shown.map(result));
      info.textContent = !paths.length ? 'This tree is empty.' : total ? '' : 'No matching files or directories. Try another name or path.';
      list.scrollTop = 0;
      select(0);
    }

    async function load() {
      if (loading) return;
      if (paths) return render();
      loading = true;
      info.textContent = 'Loading files…';
      try {
        let endpoint = direct?.dataset.url;
        if (!endpoint) {
          // GitBucket resolves branches (including slashes), tags and SHAs
          // to an immutable tree ID on the native finder page.
          const response = await fetch(route);
          if (!response.ok) throw Error();
          const template = document.createElement('template');
          template.innerHTML = await response.text();
          endpoint = template.content.querySelector('#tree-finder-results')?.dataset.url;
        }
        if (!endpoint?.startsWith(repo + '/tree-list/')) throw Error();
        const data = await (pending || $.getJSON(endpoint));
        if (!Array.isArray(data.paths)) throw Error();
        const folders = new Set();
        for (const file of data.paths) {
          for (let i = file.indexOf('/'); i >= 0; i = file.indexOf('/',i+1)) folders.add(file.slice(0,i+1));
        }
        paths = [...data.paths,...folders];
        render();
      } catch {
        paths = null;
        info.textContent = 'Could not load files. ';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn-default btn-sm';
        retry.textContent = 'Retry';
        retry.onclick = () => { input.focus(); load(); };
        info.append(retry);
      } finally {
        pending = null;
        loading = false;
      }
    }

    input.oninput = render;
    clear.onclick = () => { input.value = ''; render(); input.focus(); };
    const close = () => direct ? location.assign(tree) : panel.close();
    panel.querySelector('header button').onclick = close;
    panel.onkeydown = event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.target !== input) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        select(cursor + (event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const link = list.children[cursor];
        if (!link) return;
        if (event.ctrlKey || event.metaKey) window.open(link.href,'_blank','noopener');
        else link.click();
      }
    };
    if (direct) {
      if (bar.nextElementSibling?.matches('.alert-info')) bar.nextElementSibling.remove();
      bar.replaceWith(panel);
      direct.remove();
      input.focus();
      load();
      return;
    }
    document.body.append(panel);
    trigger.classList.add('gbp-find-trigger');
    trigger.setAttribute('aria-label','Go to file');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',panel.id);
    trigger.setAttribute('aria-keyshortcuts','t');
    trigger.title = 'Go to file (t)';
    // Mobile browsers may shrink only the visual viewport for the keyboard.
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport) return;
      panel.style.setProperty('--finder-height', viewport.height + 'px');
      panel.style.setProperty('--finder-top', viewport.offsetTop + 'px');
    }
    trigger.innerHTML = '<i class="gbp-search-search" aria-hidden="true"></i><span>Go to file</span><kbd>t</kbd>';
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (document.querySelector('dialog[open]')) return;
      input.value = '';
      fit();
      viewport?.addEventListener('resize', fit);
      viewport?.addEventListener('scroll', fit);
      panel.showModal();
      input.focus();
      load();
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 't' || event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
          event.target.isContentEditable || event.target.closest('input,textarea,select,[role=textbox],dialog[open]')) return;
      event.preventDefault();
      event.stopPropagation();
      trigger.click();
    }, true);
    panel.onclose = () => {
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
      trigger.focus({preventScroll:true});
    };
    panel.onclick = event => {
      if (event.target !== panel) return;
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
    };
  });
})();
