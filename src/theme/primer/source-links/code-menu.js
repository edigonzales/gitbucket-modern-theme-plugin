// The native tree toolbar only contains clone controls at the repository root.
function setupCodeMenu({actions, clone, desktop, zip, make, icon}) {
  const repo = document.querySelector('.headbar a.strong')?.pathname.replace(/\/$/, '');
  const host = make('div','gbp-tree-menu gbp-tree-code-menu');
  const button = (cls, label, glyph) => {
    const el = make('button', cls);
    el.type = 'button';
    el.setAttribute('aria-label',label);
    el.append(icon(glyph));
    return el;
  };
  const trigger = button('btn btn-success','Code','code');
  trigger.append('Code',make('span','caret'));
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-expanded','false');
  const panel = make('dialog','gbp-tree-dropdown');
  panel.id = 'gbp-code-panel';
  trigger.setAttribute('aria-controls',panel.id);
  panel.setAttribute('aria-label','Code');
  host.append(trigger,panel);
  actions.append(host);
  const head = make('header','');
  const close = button('gbp-code-close','Close','x');
  const help = button('gbp-code-help','Clone help','question');
  const hint = make('p','gbp-code-hint','Cloning copies the entire repository and its Git history. A ZIP contains only the selected snapshot.');
  hint.id = 'gbp-code-hint';
  hint.hidden = true;
  help.setAttribute('aria-controls',hint.id);
  help.setAttribute('aria-expanded','false');
  help.onclick = () => {
    hint.hidden = !hint.hidden;
    help.setAttribute('aria-expanded', String(!hint.hidden));
  };
  head.append(icon('terminal'),make('strong','','Clone'),help,close);
  const context = make('div','gbp-code-context',decodeURIComponent(repo?.split('/').slice(-2).join(' / ') || ''));
  const controls = make('div','gbp-code-controls');
  const links = make('div','gbp-code-links');
  panel.append(head,context,hint,controls,links);

  function action(link, glyph, label, note) {
    link.className = 'gbp-tree-link';
    link.replaceChildren(glyph,make('span','',label));
    if (note) link.append(make('small','',note));
    links.append(link);
  }
  if (zip) {
    const url = new URL(zip.href);
    const folder = url.searchParams.get('path');
    const ref = decodeURIComponent(url.pathname.split('/').pop().replace(/\.zip$/,'').replace(/\+/g,' '));
    const all = folder ? zip.cloneNode(false) : zip;
    if (folder) {
      url.searchParams.delete('path');
      all.href = url.href;
    }
    action(all,icon('download'),'Download ZIP',ref);
    if (folder) action(zip,icon('file-directory'),'Download directory',folder);
  }

  let loaded = false, loading = false;
  function render(url, ssh, desktopLink) {
    const protocol = new URL(url).protocol.slice(0,-1).toUpperCase();
    const tabs = make('div','gbp-code-tabs');
    tabs.setAttribute('role','tablist');
    tabs.setAttribute('aria-label','Clone method');
    const content = make('div','gbp-code-pane');
    content.setAttribute('role','tabpanel');
    content.id = 'gbp-code-pane';
    const row = make('div','gbp-code-row');
    const field = make('textarea','form-control');
    field.rows = 1;
    field.spellcheck = false;
    function sizeField() {
      if (!panel.open) return;
      field.style.height = 'auto';
      field.style.height = (field.scrollHeight + 2) + 'px';
    }
    let width = 0;
    new ResizeObserver(() => {
      if (panel.clientWidth !== width) {
        width = panel.clientWidth;
        sizeField();
      }
    }).observe(panel);
    field.id = 'repository-url';
    field.readOnly = true;
    field.onclick = () => field.select();
    const copy = button('btn btn-default','Copy clone URL','copy');
    copy.id = 'repository-url-copy';
    const status = make('span','gbp-code-feedback');
    status.setAttribute('role','status');
    const description = make('p','gbp-code-description');
    row.append(field,copy,status);
    content.append(row,description);
    controls.replaceChildren(tabs,content);
    const desktopURL = desktopLink?.getAttribute('href');
    if (desktopURL && /^github-[\w-]+:\/\/openRepo\//i.test(desktopURL)) {
      action(desktopLink,make('i','octicon octicon-desktop-download'),'Open with GitHub Desktop');
      links.prepend(desktopLink);
    }
    let selected = url, timer;
    function reset() {
      clearTimeout(timer);
      status.textContent = '';
      copy.title = copy.getAttribute('aria-label');
      copy.replaceChildren(icon('copy'));
    }
    copy.onclick = async () => {
      const text = field.value;
      reset();
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
        else {
          field.select();
          if (!document.execCommand('copy')) throw Error();
        }
        if (field.value !== text) return;
        copy.replaceChildren(icon('check'));
        copy.title = status.textContent = 'Copied!';
        timer = setTimeout(reset,2000);
      } catch {
        field.focus();
        field.select();
        status.textContent = 'Copy the selected text manually';
      }
    };
    function select(tab) {
      reset();
      for (const item of tabs.children) {
        item.setAttribute('aria-selected',String(tab === item));
        item.tabIndex = tab === item ? 0 : -1;
      }
      content.setAttribute('aria-labelledby',tab.id);
      const cli = tab.textContent === 'Git CLI';
      if (!cli) selected = tab.textContent === 'SSH' ? ssh : url;
      // Preserve the last transport in the CLI tab. Quote shell metacharacters.
      const arg = /^[\w@./:%+~-]+$/.test(selected) ? selected : "'" + selected.replaceAll("'", "'\\''") + "'";
      field.value = cli ? 'git clone ' + arg : selected;
      sizeField();
      field.scrollTop = 0;
      const label = cli ? 'Git command' : 'Clone URL';
      field.setAttribute('aria-label',label);
      copy.title = 'Copy ' + label.toLowerCase();
      copy.setAttribute('aria-label',cli ? 'Copy Git command' : 'Copy clone URL');
      description.textContent = cli ? 'Run this command in a terminal with Git installed.' :
        selected === ssh ? 'Clone with an SSH key registered in GitBucket.' : 'Clone using the repository’s web address.';
      if (desktopURL && desktopLink.isConnected) desktopLink.href = desktopURL.replace(/openRepo\/.*/, () => 'openRepo/' + selected);
    }
    for (const label of [protocol,ssh && 'SSH','Git CLI'].filter(Boolean)) {
      const tab = make('button','',label);
      tab.type = 'button';
      tab.id = 'gbp-code-tab-' + tabs.childElementCount;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',content.id);
      tab.onclick = () => select(tab);
      tabs.append(tab);
    }
    tabs.onkeydown = event => {
      const items = [...tabs.children];
      const i = items.indexOf(event.target);
      const next = {ArrowRight:(i+1)%items.length, ArrowLeft:(i+items.length-1)%items.length, Home:0, End:items.length-1}[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      select(items[next]);
      items[next].focus();
    };
    select(tabs.firstChild);
    if (panel.open && panel.contains(document.activeElement)) tabs.firstChild.focus({preventScroll:true});
    loaded = true;
  }

  async function load() {
    if (loading || loaded) return;
    loading = true;
    controls.textContent = 'Loading clone options…';
    try {
      let source = clone;
      let link = desktop;
      if (!source && repo) {
        const response = await fetch(repo);
        if (!response.ok) throw Error();
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        source = template.content;
        const original = source.querySelector('#repository-clone-url');
        if (original) {
          link = make('a','');
          link.id = original.id;
          link.href = original.getAttribute('href');
        }
      }
      const url = source?.querySelector('#repository-url')?.value;
      if (!/^https?:\/\//i.test(url)) throw Error();
      let ssh;
      if (source.querySelector('#repository-url-ssh')) {
        if (clone) {
          // Use GitBucket's configured SSH host, port and username verbatim.
          $('#repository-url-ssh').triggerHandler('click');
          const value = source.querySelector('#repository-url').value;
          $('#repository-url-http').triggerHandler('click');
          if (value !== url) ssh = value;
        } else {
          const parts = repo.match(/^(.*)\/([^/]+\/[^/]+)$/);
          const response = await fetch(parts[1] + '/api/v3/repos/' + parts[2]).catch(() => null);
          if (response?.ok) ssh = (await response.json().catch(() => null))?.ssh_url;
        }
      }
      clone?.remove();
      render(url,ssh,link);
    } catch {
      controls.textContent = 'Clone options unavailable. ';
      const retry = make('button','btn btn-default btn-sm','Retry');
      retry.type = 'button';
      retry.onclick = load;
      controls.append(retry);
    } finally { loading = false; }
  }

  bindPrimerDialog({host, trigger, panel, close}, () => {
    load();
    panel.querySelector('[aria-selected=true]')?.focus({preventScroll:true});
  });
}
