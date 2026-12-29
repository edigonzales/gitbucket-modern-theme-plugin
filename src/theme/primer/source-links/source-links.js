// GitBucket 4.48 renders regular files with Prettify. Keep its syntax spans,
// line IDs, history stack and Blame UI. Renderers and search have other DOMs.
(() => {
  const pre = document.querySelector('.box-content-bottom > pre.prettyprint.blob.no-renderable');
  const shortcut = document.querySelector('.head a[data-hotkey="y"]');
  if (!pre || !shortcut) return;
  const panel = pre.parentElement;
  const group = panel.previousElementSibling?.querySelector('.btn-group.pull-right');
  const blame = group?.querySelector('.blame-action');
  if (!blame) return;

  // The plugin hook runs in the page footer. GitBucket adds its mouse overlay
  // once Prettify is ready, sometimes asynchronously after window.load.
  const ready = new MutationObserver(mount);
  ready.observe(pre, { childList: true });
  mount();

  function mount() {
    if (!pre.querySelector('.source-line-num')) return;
    ready.disconnect();
    const rows = pre.querySelectorAll('ol.linenums > li');
    if (!rows.length || rows[0].id !== 'L1') return;

    const actions = document.createElement('div');
    actions.className = 'gbp-file-actions';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn-default gbp-copy-source';
    copy.setAttribute('aria-live', 'polite');
    group.before(actions);
    actions.append(copy, group);

    pre.classList.add('gbp-source');
    pre.style.setProperty('--gbp-digits', String(rows.length).length + 'ch');
    for (const row of rows) {
      const link = document.createElement('a');
      link.className = 'gbp-line';
      link.href = '#' + row.id;
      link.textContent = row.id.slice(1);
      row.prepend(link);
    }

    const commit = new URL(shortcut.href);
    let anchor;
    let timer;
    function label(copied) {
      const range = commit.hash.slice(1).replace('-', '–');
      const caption = (copied ? 'Link copied' : 'Copy link') + (range ? ' ' + range : '');
      copy.classList.toggle('gbp-copied', copied);
      copy.title = copy.textContent = caption;
      copy.setAttribute('aria-label', caption);
    }

    function select(first, last, push) {
      const start = Math.min(first, last);
      const end = Math.max(first, last);
      const valid = start > 0 && end <= rows.length;
      const hash = valid ? '#L' + start + (end > start ? '-L' + end : '') : '';
      if (push && hash !== location.hash) history.pushState(null, '', hash);
      if (!push && hash && hash !== location.hash) history.replaceState(history.state, '', hash);
      pre.querySelectorAll('li.highlight, li.highlight-dark').forEach(row => {
        row.classList.remove('highlight', 'highlight-dark');
      });
      if (valid) {
        for (let i = start - 1; i < end; i++) rows[i].classList.add('highlight');
      }
      // Use GitBucket's canonical SHA and encoded path, even for refs containing slashes.
      commit.hash = hash;
      shortcut.href = commit.href;
      clearTimeout(timer);
      label(false);
    }
    function restore() {
      const match = location.hash.match(/^#L(\d+)(?:-L(\d+))?$/);
      anchor = Number(match?.[1]);
      select(anchor, Number(match?.[2] ?? anchor), false);
    }

    pre.addEventListener('click', event => {
      const link = event.target.closest('a.gbp-line');
      if (!link || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      const line = Number(link.hash.slice(2));
      if (!event.shiftKey || !rows[anchor - 1]) anchor = line;
      select(anchor, line, true);
    });
    copy.addEventListener('click', async () => {
      const url = commit.href;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        window.prompt('Copy link', url);
        return;
      }
      if (url !== commit.href) return;
      clearTimeout(timer);
      label(true);
      timer = setTimeout(() => label(false), 1800);
    });

    // Native Blame toggles in place via pushState, without a hashchange.
    blame.addEventListener('click', () => {
      restore();
      blame.hash = commit.hash;
    }, true);
    window.addEventListener('popstate', () => {
      const isBlame = /^\/[^/]+\/[^/]+\/blame\//.test(location.pathname);
      if (isBlame !== panel.classList.contains('blame-container')) location.reload();
    });
    window.addEventListener('hashchange', restore);
    restore();
  }
})();
