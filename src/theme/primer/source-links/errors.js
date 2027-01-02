// Only enhance GitBucket's HTML error template. Leave other responses and reset links alone.
(() => {
  if (document.title !== 'Error') return;
  const content = document.querySelector('.main-center > .content.body');
  const logo = document.querySelector('.main-header a.logo');
  const heading = content?.querySelector(':scope > h1');
  if (!heading || !logo) return;
  const pages = {
    'Bad Request': [400,'alert','Invalid request','Check the address or the information you entered.'],
    'Unauthorized': [401,'key','Sign in required','Sign in to continue to this page.'],
    'Forbidden': [403,'lock','Access denied','Your account does not have access to this page.'],
    'Not Found': [404,'search','Page not found','Check the address. The page may have moved or you may not have access.'],
    'Internal Server Error': [500,'alert','Something went wrong','GitBucket could not complete your request. If the problem persists, contact your administrator.'],
    'Service Unavailable': [503,'clock','Service temporarily unavailable','GitBucket is temporarily unavailable. Please try again later.']
  };
  const page = pages[heading.textContent.trim()];
  if (!Array.isArray(page)) return;
  const [code,icon,title,hint] = page;
  const route = location.pathname.slice(logo.pathname.replace(/\/$/,'').length);
  if (code === 404 && /^\/reset\/form(?:\/[^/]+)?\/?$/.test(route)) return;

  function element(tag,cls,text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function link(href,label) {
    const a = element('a','',label);
    a.href = href;
    return a;
  }
  const root = element('div','gbp-error');
  const h1 = primerStandalone(root,title);
  document.title = code + ' · ' + title + ' · GitBucket';
  h1.before(element('div','gbp-error-code',String(code)));
  const symbol = element('span','gbp-error-icon gbp-error-' + icon);
  symbol.setAttribute('aria-hidden','true');
  h1.prepend(symbol);
  root.append(element('p','',hint));

  // Respect the server's search permissions and context path.
  const search = document.querySelector('.main-header form#search');
  const input = search?.querySelector('input[name=query]');
  if (code === 404 && input) {
    const form = element('form','gbp-error-search-form');
    form.action = search.action;
    form.setAttribute('role','search');
    input.type = 'search';
    input.id = 'gbp-error-query';
    input.required = true;
    input.setAttribute('aria-label','Search repositories');
    input.setAttribute('aria-keyshortcuts','/');
    form.append(input,element('button','btn btn-primary','Search'));
    root.append(form);
    document.addEventListener('keydown',event => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.target === input) return;
      event.preventDefault();
      input.focus();
    });
  }
  if (code >= 500) {
    // An explicit link starts a new GET even if the failed request was a POST.
    const retry = new URL(location.href);
    retry.hash = '';
    const action = link(retry.href,'Try again');
    action.className = 'btn btn-primary';
    root.append(action);
  }
  const links = element('nav','gbp-error-links');
  const repo = content.querySelector('.headbar .head > a.strong[href]');
  if (repo) links.append(link(repo.href,'Back to repository'));
  links.append(link(logo.href,'Go to homepage'));
  const signin = document.querySelector('.main-header #signin');
  if (signin && code < 500) links.append(link(signin.href,'Sign in'));
  root.append(links);

  // GitBucket only emits the exception and stack table for administrators.
  const exception = heading.nextElementSibling;
  const stack = content.querySelectorAll(':scope > h2 + table tbody tr td');
  if (code >= 500 && exception?.matches('h2') && stack.length) {
    const details = element('details','');
    const summary = element('summary','','Technical details');
    summary.prepend(element('span','gbp-error-chevron'));
    const trace = [exception.textContent.trim(), ...Array.from(stack,cell => '    at ' + cell.textContent.trim())].join('\n');
    const pre = element('pre','',trace);
    pre.tabIndex = 0;
    const copy = element('button','btn btn-default gbp-error-copy','Copy details');
    const status = element('span','');
    status.setAttribute('role','status');
    let timer;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(trace);
        status.textContent = 'Copied!';
        timer = setTimeout(() => { status.textContent = ''; },2000);
      } catch {
        window.getSelection().selectAllChildren(pre);
        status.textContent = 'Details selected. Copy manually.';
      }
    });
    details.append(summary,pre,copy,status);
    root.append(details);
  }
  content.replaceChildren(root);
})();
