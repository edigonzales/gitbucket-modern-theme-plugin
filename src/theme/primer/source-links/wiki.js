// Enhance only GitBucket's own wiki controls. Leave Markdown links and permissions intact.
$(function () {
  const body = document.querySelector('.content.body');
  const title = body?.querySelector('h1.body-title');
  if (!title) return;

  function heading(actions) {
    const header = document.createElement('header');
    header.className = 'gbp-w-header';
    title.before(header);
    header.append(title, actions);
    actions.className = 'gbp-w-actions';
    for (const [suffix, icon, label] of [['_edit', 'pencil', 'Edit'], ['_new', 'plus', 'New page'], ['_history', 'history', 'History']]) {
      const link = actions.querySelector('a[href$="/' + suffix + '"]');
      if (link) {
        link.classList.add('gbp-w-' + icon);
        link.textContent = label;
      }
    }
  }

  function markdown(article) {
    article.classList.add('gbp-w-markdown');
    article.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h, i) => {
      if (!h.id) h.id = 'wiki-heading-' + i;
      const link = h.querySelector('a.markdown-anchor-link') || document.createElement('a');
      link.replaceChildren();
      link.className = 'gbp-w-link';
      link.href = '#' + encodeURIComponent(h.id);
      link.ariaLabel = 'Link to ' + h.textContent;
      h.append(link);
    });
    article.querySelectorAll('pre').forEach(pre => {
      const box = document.createElement('div');
      box.className = 'gbp-w-code';
      pre.before(box);
      box.append(pre);
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'btn btn-default gbp-w-copy';
      copy.ariaLabel = 'Copy code';
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText);
          copy.className = 'btn btn-default gbp-w-check';
          setTimeout(() => copy.className = 'btn btn-default gbp-w-copy', 1500);
        } catch {
          window.getSelection().selectAllChildren(pre);
        }
      };
      box.append(copy);
    });
  }

  function reader(main, search, panel) {
    const aside = panel.parentElement;
    const layout = document.createElement('div');
    layout.className = 'gbp-w-layout';
    aside.before(layout);
    aside.className = 'gbp-w-aside';
    aside.removeAttribute('style');
    layout.append(aside, main);
    const actions = document.createElement('div');
    actions.append(...search.querySelectorAll('a.btn'));
    heading(actions);
    const meta = title.parentElement.nextElementSibling;
    meta.classList.add('gbp-w-meta');
    const history = actions.querySelector('.gbp-w-history');
    if (history) {
      history.className = 'gbp-w-history';
      meta.append(history);
    }
    const extras = layout.querySelectorAll('a.button-link:has(.wiki-sidebar-dotted)');
    if (extras.length) {
      actions.insertAdjacentHTML('beforeend', '<div class="dropdown"><button class="btn btn-default gbp-w-kebab-horizontal" data-toggle="dropdown" aria-label="More wiki actions" aria-expanded="false"></button><ul class="dropdown-menu dropdown-menu-right"></ul></div>');
      extras.forEach(a => {
        a.textContent = a.textContent.trim();
        const li = document.createElement('li');
        li.append(a);
        actions.querySelector('ul').append(li);
      });
    }
    const pages = document.createElement('details');
    pages.className = 'gbp-w-pages';
    pages.open = matchMedia('(min-width:768px)').matches;
    pages.innerHTML = '<summary class="gbp-w-chevron-down">Pages </summary>';
    pages.querySelector('summary').append(panel.querySelector('.badge'));
    search.className = 'gbp-w-search';
    search.querySelector('[name=q]').placeholder = 'Search wiki';
    const index = panel.querySelector('#pages-index');
    // GitBucket marks Home as strong even when a different page is open.
    const current = history?.pathname.replace(/\/_history$/, '') || location.pathname.replace(/\/$/, '');
    index.querySelectorAll('.page-link a').forEach(a => {
      a.classList.add('gbp-w-file');
      a.classList.remove('strong');
      if (a.pathname === current || (current.endsWith('/wiki') && a.pathname === current + '/Home')) a.setAttribute('aria-current', 'page');
    });
    pages.append(search, index);
    panel.replaceWith(pages);
    const clone = aside.querySelector('#repository-url-copy');
    if (clone) {
      clone.tabIndex = 0;
      clone.setAttribute('role', 'button');
      clone.ariaLabel = 'Copy wiki URL';
      clone.onkeydown = e => {
        if (['Enter', ' '].includes(e.key)) { e.preventDefault(); clone.click(); }
      };
    }
    layout.querySelectorAll('.wiki-sidebar > a:has(.octicon-pencil)').forEach(link => {
      link.ariaLabel = link.closest('.wiki-footer') ? 'Edit footer' : 'Edit sidebar';
      link.firstElementChild.className = 'gbp-w-pencil pull-right';
    });
    main.querySelectorAll('.markdown-body').forEach(markdown);
  }

  function revisions(compare) {
    heading(title.previousElementSibling);
    title.classList.add('gbp-w-history');
    const table = compare.closest('table');
    table.className = 'gbp-w-revisions';
    const checks = table.querySelectorAll('input[name=commitId]');
    table.querySelector('th .pull-left').insertAdjacentHTML('beforeend', ' <span class="badge">' + checks.length + '</span>');
    for (const check of checks) {
      const [, author, message] = check.closest('tr').cells;
      const time = message.querySelector('[data-toggle=tooltip]');
      if (time) {
        const muted = time.closest('.muted');
        author.append(' · ', time);
        muted?.remove();
        if (message.firstChild?.nodeType === Node.TEXT_NODE) message.firstChild.textContent = message.firstChild.textContent.trimStart();
      }
      const sha = check.value.slice(0, 7);
      check.ariaLabel = 'Revision ' + sha;
      message.insertAdjacentHTML('afterend', '<td></td>');
      message.nextElementSibling.textContent = sha;
    }
    table.querySelector('th').colSpan = 4;
    compare.value = 'Compare revisions';
    function update() {
      compare.disabled = table.querySelectorAll('input[name=commitId]:checked').length !== 2;
      compare.title = compare.disabled ? 'Select two revisions' : '';
    }
    table.addEventListener('change', update);
    window.addEventListener('pageshow', update);
    update();
  }

  function editor(form) {
    const actions = title.previousElementSibling;
    const remove = actions.querySelector('#delete');
    heading(actions);
    const name = form.elements.pageName;
    const save = form.querySelector('#commitButton');
    const bar = form.querySelector('nav');
    const write = form.querySelector('#btn-code');
    const preview = form.querySelector('#btn-preview');
    const tools = form.querySelector('#markdown-toolbar');
    const options = bar.querySelector('.navbar-right');
    form.className = 'gbp-w-form';
    name.id = 'wiki-title';
    if (location.pathname.endsWith('/_new')) {
      const hint = form.querySelector('.clickable');
      if (hint) hint.textContent = 'Save the page before attaching files.';
      title.textContent = 'New page';
    }
    const previewPane = form.querySelector('#preview');
    new MutationObserver(() => {
      const article = previewPane.querySelector('.markdown-body');
      if (article) markdown(article);
    }).observe(previewPane, { childList: true });
    name.insertAdjacentHTML('beforebegin', '<label for="wiki-title">Page title</label>');
    name.setAttribute('aria-describedby', 'error-pageName');
    write.value = 'Write';
    const tabs = write.parentElement;
    tabs.removeAttribute('data-toggle');
    const settings = document.createElement('details');
    settings.innerHTML = '<summary class="btn btn-default gbp-w-gear" aria-label="Editor settings"></summary>';
    options.className = 'gbp-w-options';
    for (const select of options.querySelectorAll('select')) {
      const label = document.createElement('label');
      label.htmlFor = select.id;
      label.textContent = select.getAttribute('aria-label');
      select.before(label);
    }
    settings.append(options);
    bar.className = 'gbp-w-bar';
    bar.replaceChildren(tabs, tools, settings);
    bar.addEventListener('keydown', e => {
      if (e.key === 'Escape' && settings.open) {
        settings.open = false;
        settings.querySelector('summary').focus();
      }
    });
    document.addEventListener('click', e => {
      if (!settings.contains(e.target)) settings.open = false;
    });
    const aceEditor = ace.edit('editor');
    function mode(showPreview) {
      write.classList.toggle('active', !showPreview);
      preview.classList.toggle('active', showPreview);
      write.setAttribute('aria-pressed', !showPreview);
      preview.setAttribute('aria-pressed', showPreview);
      bar.classList.toggle('gbp-w-preview', showPreview);
      if (!showPreview) requestAnimationFrame(() => aceEditor.resize());
    }
    write.addEventListener('click', () => mode(false));
    preview.addEventListener('click', () => mode(true));
    mode(false);
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    function theme() {
      if (localStorage.getItem('gitbucket:editor:theme')) return;
      const select = form.querySelector('#theme');
      select.value = scheme.matches ? 'tomorrow_night' : 'github';
      aceEditor.setTheme('ace/theme/' + select.value);
    }
    theme();
    scheme.addEventListener('change', theme);
    form.querySelector('label[for=message]').textContent = 'Edit message (optional)';
    save.value = 'Save page';
    save.parentElement.className = 'gbp-w-actions';
    const cancel = document.createElement('a');
    cancel.className = 'btn btn-default';
    cancel.textContent = 'Cancel';
    cancel.href = actions.querySelector('.gbp-w-history')?.href.replace(/\/_history$/, '') || form.action.replace(/\/(?:_edit|_new)$/, '');
    save.before(cancel);
    if (remove) {
      remove.classList.add('gbp-w-trash');
      save.parentElement.before(remove);
    }
    const initial = aceEditor.getValue();
    function protect(e) {
      if (name.value !== name.defaultValue || form.elements.message.value || aceEditor.getValue() !== initial) {
        e.preventDefault();
        e.returnValue = '';
      }
    }
    window.addEventListener('beforeunload', protect);
    form.addEventListener('submit', e => {
      form.querySelector('#content').value = aceEditor.getValue();
      if (!e.defaultPrevented) window.removeEventListener('beforeunload', protect);
    });
  }

  const main = body.querySelector('.wiki-main');
  const search = body.querySelector('#search-filter-form');
  const panel = body.querySelector('#pages-index')?.closest('.panel');
  const form = body.querySelector('input[name=pageName]')?.form;
  const compare = body.querySelector('#compare');
  if (main && search && panel) reader(main, search, panel);
  else if (compare) revisions(compare);
  else if (body.querySelector('.diff-outside')) heading(title.previousElementSibling);
  else if (form?.querySelector('#editor')) editor(form);
});
