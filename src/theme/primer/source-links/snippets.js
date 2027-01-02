// Enhance the Gist plugin only. The separate _profile route uses profile.js.
(() => {
  const root = document.querySelector('.gist-content');
  if (!root || location.pathname.endsWith('/_profile')) return;
  root.classList.add('gbp-gist');
  const body = root.querySelector('.content.body');
  if (!body) return;
  const node = (tag, cls, text = '') => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  const icon = name => node('span', 'gbp-gi gbp-gist-' + name);
  function copy(label, read, symbol = 'copy') {
    const button = node('button', 'btn btn-default');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.append(icon(symbol));
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(await read());
        button.replaceChildren(icon('check'));
        button.title = 'Copied';
      } catch {
        button.textContent = 'Copy failed';
      }
      setTimeout(() => {
        button.replaceChildren(icon(symbol));
        button.title = label;
      }, 2000);
    };
    return button;
  }

  // GitBucket's diff renderer expects data-val, Gist supplies textarea contents.
  body.querySelectorAll('textarea[id^="oldText-"], textarea[id^="newText-"]').forEach(field => {
    $(field).data('val', field.value).data('file-name', field.closest('table').querySelector('th').textContent.trim());
  });
  body.querySelectorAll('[id^="diffText-"]').forEach(diff => diff.classList.add('diffText'));

  function heading(head) {
    const time = head.querySelector(':scope > .muted');
    if (time) {
      const original = time.textContent.trim();
      const date = Date.parse(original.replace(/^Created at /, ''));
      if (Number.isFinite(date)) {
        time.title = original;
        const seconds = Math.max(0, (Date.now() - date) / 1000);
        const [unit, scale] = [['year',31536000],['month',2592000],['day',86400],['hour',3600],['minute',60],['second',1]]
          .find(([, size]) => seconds >= size) || ['second',1];
        time.textContent = 'Created ' + new Intl.RelativeTimeFormat('en').format(-Math.floor(seconds / scale), unit);
      }
    }
    const name = node('div', 'gbp-gist-name');
    const actions = head.querySelector(':scope > .pull-right');
    const avatar = head.querySelector(':scope > img');
    for (const child of [...head.childNodes]) {
      if (child !== actions && child !== avatar && child.nodeName !== 'SCRIPT') name.append(child);
    }
    if (time) name.append(time);
    head.classList.add('gbp-gist-heading');
    head.prepend(name);
    if (avatar) head.prepend(avatar);
    return actions;
  }

  const tabs = body.querySelector(':scope > .nav-tabs');
  const head = root.querySelector('.head');
  head.querySelector('a[href$="/_new"]')?.prepend(icon('plus'));
  if (!tabs && !body.querySelector('#editors')) {
    const items = body.querySelectorAll(':scope > .panel');
    if (head.querySelector('img')) heading(head);
    if (!items.length && !body.querySelector('button:not(:disabled)')) {
      body.querySelector(':scope > .btn-group')?.remove();
      if (!body.textContent.trim()) body.append(node('p', 'gbp-gist-empty', 'No snippets yet.'));
    }
    items.forEach(item => {
      item.classList.add('gbp-gist-item');
      const actions = heading(item.querySelector('.panel-heading'));
      const links = [...actions.querySelectorAll('.header-link')];
      links.forEach((link, i) => link.querySelector('i')?.replaceWith(icon(['file-code','repo-forked','comment'][i])));
      actions.replaceChildren(...links);
      const preview = item.querySelector('.list-code, .list-markup');
      if (preview && links.length) {
        const more = node('a', 'gbp-gist-more', 'View full snippet');
        more.href = links[0].href;
        preview.after(more);
      }
    });
    body.querySelectorAll(':scope > .btn-group button').forEach((button, i) => {
      if (i) button.append(icon('chevron-right'));
      else button.prepend(icon('chevron-left'));
    });
  }

  if (tabs || body.querySelector('#editors') && head.querySelector('img')) {
    const actions = heading(head);
    actions?.querySelector('[href$="/edit"]')?.prepend(icon('pencil'));
    actions?.querySelector('#fork-link')?.prepend(icon('repo-forked'));
    const remove = actions?.querySelector('#delete');
    if (remove) {
      const menu = node('details', 'gbp-gist-menu');
      const toggle = node('summary', 'btn btn-default');
      toggle.setAttribute('aria-label', 'More actions');
      toggle.append(icon('kebab-horizontal'));
      remove.prepend(icon('trash'));
      menu.append(toggle, remove);
      actions.append(menu);
      document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
    }
  }
  if (tabs) {
    tabs.querySelectorAll('li > a').forEach((link, i) => {
      if (link.textContent.trim() === 'Revision') link.textContent = 'Revisions';
      link.prepend(icon(['code','history','repo-forked'][i]));
    });
    const tools = body.querySelectorAll(':scope > .pc');
    if (tools.length) {
      const toolbar = node('div', 'gbp-gist-tools');
      tools.forEach(tool => {
        tool.classList.remove('pc', 'pull-right');
        tool.querySelector('i.octicon-cloud-download')?.replaceWith(icon('download'));
        toolbar.prepend(tool);
      });
      tabs.after(toolbar);
    }
    if (tabs.querySelector('.active a[href$="/forks"]')) {
      const forks = body.lastElementChild;
      forks.classList.add('gbp-gist-forks');
      if (!forks.textContent.trim()) forks.append(node('p', 'gbp-gist-empty', 'No forks yet.'));
    }
  }

  body.querySelectorAll('pre.list-code, pre.prettyprint.linenums.blob').forEach(pre => {
    pre.classList.add('gbp-preview','gbp-gist-source');
    const panel = pre.closest('.panel');
    const filename = panel.querySelector('.gbp-gist-name a:last-of-type')?.textContent ||
      panel.querySelector('.panel-heading')?.firstChild.textContent || '';
    const extension = filename.trim().split('.').pop().toLowerCase();
    if (/^(js|sql|py|java|css|html|xml|sh|rb|c|cpp|json)$/.test(extension)) pre.classList.add('lang-' + extension);
  });
  const files = [...body.querySelectorAll('.panel-heading.strong > .pull-right > a[href*="/raw/"]')];
  files.forEach((raw, i) => {
    const bar = raw.closest('.panel-heading');
    bar.classList.add('gbp-gist-file');
    bar.id = 'file-' + (i + 1);
    const filename = node('a', '', bar.firstChild.textContent.trim());
    filename.href = '#' + bar.id;
    bar.firstChild.replaceWith(icon('file-code'), filename);
    const download = node('a', 'btn btn-default');
    download.href = raw.href;
    download.download = filename.textContent;
    download.title = 'Download file';
    download.setAttribute('aria-label', download.title);
    download.append(icon('download'));
    const permalink = copy('Copy link to file or selected lines', () => {
      const hash = location.hash.startsWith('#' + bar.id + '-L') ? location.hash : '#' + bar.id;
      return new URL(hash, location.href).href;
    }, 'link');
    raw.before(permalink);
    raw.after(copy('Copy file', async () => {
      const response = await fetch(raw.href);
      if (!response.ok) throw Error();
      return response.text();
    }), download);
  });

  function selectLines(scroll) {
    const match = /^#file-(\d+)-L(\d+)(?:-L(\d+))?$/.exec(location.hash);
    body.querySelectorAll('.gbp-selected-line').forEach(row => row.classList.remove('gbp-selected-line'));
    if (!match) return;
    const rows = files[Number(match[1])-1]?.closest('.panel').querySelectorAll('.gbp-gist-source ol > li');
    if (!rows) return;
    for (let i = Number(match[2])-1; i < Math.min(rows.length, Number(match[3] || match[2])); i++) {
      rows[i]?.classList.add('gbp-selected-line');
    }
    if (scroll) rows[Number(match[2])-1]?.scrollIntoView({block:'center'});
  }
  $(function () {
    root.querySelectorAll('.gbp-gist-source').forEach(pre => {
      const file = pre.closest('.panel').querySelector('.gbp-gist-file');
      let anchor;
      function number() {
        const rows = pre.querySelectorAll('ol.linenums > li');
        if (!rows.length) return;
        observer.disconnect();
        rows.forEach((row, i) => {
          row.removeAttribute('id');
          const n = i + 1;
          const label = node(file ? 'a' : 'span', 'gbp-gist-number');
          label.dataset.number = n;
          if (file) {
            row.id = file.id + '-L' + n;
            label.href = '#' + row.id;
            label.setAttribute('aria-label', 'Line ' + n);
            label.onclick = e => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              if (!anchor || !e.shiftKey) anchor = n;
              const hash = '#' + file.id + '-L' + Math.min(anchor,n) + (anchor === n ? '' : '-L' + Math.max(anchor,n));
              history.pushState(null, '', hash);
              selectLines(false);
            };
          }
          row.prepend(label);
        });
        if (file && location.hash.startsWith('#' + file.id + '-L')) selectLines(true);
      }
      const observer = new MutationObserver(number);
      observer.observe(pre, {childList:true,subtree:true});
      number();
    });
    if (files.length) window.addEventListener('hashchange', () => selectLines(true));

    body.querySelectorAll('.pull-right > a.monospace').forEach(link => {
      const sha = link.href.split('/').pop();
      if (!/^[a-f0-9]{40}$/.test(sha)) return;
      link.before(copy('Copy revision', () => sha));
      link.closest('.pull-right').parentNode.parentNode.classList.add('gbp-gist-revision');
    });
    body.querySelectorAll('[id^="diffText-"]').forEach(diff => {
      const table = diff.closest('table');
      const details = node('details', 'gbp-gist-diff');
      details.open = true;
      const summary = node('summary', '');
      summary.append(...table.querySelector('th').childNodes);
      table.before(details);
      details.append(summary, ...diff.parentNode.childNodes);
      table.remove();
    });
  });
})();
