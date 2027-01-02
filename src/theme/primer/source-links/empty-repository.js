(() => {
  const root = document.querySelector('.content.body:has(.headbar .head > a.strong)');
  if (!root) return;

  function make(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  }

  const options = root.querySelector(':scope > .empty-repo-options');
  if (!options) {
    // Only enhance the read-only empty state supplied by GitBucket.
    const title = root.querySelector(':scope > .headbar + h3');
    if (title?.textContent.trim() !== 'This is an empty repository') return;
    const blank = make('section', 'gbp-setup-blank');
    title.replaceWith(blank);
    title.textContent = 'This repository is empty';
    blank.append(make('span', 'gbp-setup-repo'), title,
      make('p', '', 'Files will appear here after the first commit.'));
    return;
  }

  const protocols = [...options.querySelectorAll('a.git-protocol-selector[href]')];
  const commands = [...root.querySelectorAll(':scope > pre:has(.live-clone-url)')];
  const branch = commands[0]?.textContent.match(/git push -u origin (\S+)\s*$/)?.[1];
  if (!protocols.length || commands.length !== 2 || !branch ||
      ![options,...commands].every(el => el.previousElementSibling?.matches('h3'))) return;

  const panel = make('section', 'gbp-setup');
  const top = make('header', '');
  const heading = make('h3', '');
  heading.append(make('strong', '', 'Quick setup'), ' — if you’ve done this kind of thing before');
  const group = make('div', 'gbp-setup-url');
  const url = make('input', 'form-control');
  url.readOnly = true;
  url.setAttribute('aria-label', 'Clone URL');
  url.addEventListener('click', () => url.select());
  const status = make('span', 'sr-only');
  status.setAttribute('role', 'status');

  function copy(target, label) {
    const button = make('button', 'btn btn-default gbp-setup-copy');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    let timer;
    button.onclick = async () => {
      const text = target === url ? url.value : target.textContent;
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(text);
        button.classList.replace('gbp-setup-copy', 'gbp-setup-check');
        status.textContent = button.title = 'Copied!';
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.classList.replace('gbp-setup-check', 'gbp-setup-copy');
          if (status.textContent === 'Copied!') status.textContent = '';
          button.title = label;
        }, 2000);
      } catch {
        if (target === url) url.select();
        else window.getSelection().selectAllChildren(target);
        status.textContent = button.title = 'Copy the selected text manually';
        target.focus();
      }
    };
    return button;
  }

  const buttons = protocols.map(link => {
    const button = make('button', 'btn btn-default', link.textContent.trim());
    button.type = 'button';
    button.onclick = () => select(link);
    return button;
  });
  if (buttons.length === 1) group.append(make('span', 'gbp-setup-protocol', buttons[0].textContent));
  else group.append(...buttons);
  group.append(url, copy(url, 'Copy clone URL'));
  top.append(heading, group);
  panel.append(top, status);

  const blocks = commands.map((pre, i) => {
    const section = make('section', '');
    const title = make('h3', '', i ? '…or push an existing repository from the command line' :
      '…or create a new repository on the command line');
    const box = make('div', 'gbp-setup-box');
    const code = make('pre', '');
    code.tabIndex = 0;
    box.append(code, copy(code, i ? 'Copy push commands' : 'Copy setup commands'));
    section.append(title, box);
    panel.append(section);
    return code;
  });

  // Quote unusual ref names and URLs as one shell argument.
  function arg(value) {
    return /^[a-zA-Z0-9_./@:+%-]+$/.test(value) ? value : "'" + value.replaceAll("'", "'\\''") + "'";
  }
  function select(link) {
    buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(protocols[i] === link)));
    url.value = link.getAttribute('href');
    const remote = 'git remote add origin ' + arg(url.value);
    blocks[0].textContent = ['git init -b ' + arg(branch), 'touch README.md', 'git add README.md',
      'git commit -m "first commit"', remote, 'git push -u origin ' + arg(branch)].join('\n');
    // Push the current commit to the configured branch without renaming the local branch.
    blocks[1].textContent = [remote, 'git push -u origin ' + arg('HEAD:refs/heads/' + branch)].join('\n');
  }
  select(protocols.find(link => link.getAttribute('href') === commands[0].querySelector('.live-clone-url').textContent) || protocols[0]);
  options.previousElementSibling.before(panel);
  for (const el of [options, ...commands]) {
    el.previousElementSibling.remove();
    el.remove();
  }
})();
