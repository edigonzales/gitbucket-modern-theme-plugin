$(function () {
  const form = document.querySelector('form#form[action$="/new"]');
  if (!form?.querySelector('#owner-dropdown') || !form.querySelector('#sourceUrl')) return;
  const { owner, name, sourceUrl } = form.elements;
  const identity = name.closest('fieldset');
  const visibility = form.querySelector('[name=isPrivate]').closest('fieldset');
  const initial = sourceUrl.closest('fieldset');
  const root = form.parentNode;
  root.classList.add('gbp-new');
  function make(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  }
  const icon = key => make('span', 'gbp-new-icon gbp-new-' + key);
  function section(number, text) {
    const heading = make('h3', 'gbp-new-section', text);
    heading.prepend(make('span', '', number));
    return heading;
  }
  identity.before(section(1, 'General'));
  identity.classList.add('gbp-new-identity');
  identity.querySelectorAll('dt').forEach(title => title.append(' *'));
  const ownerButton = identity.querySelector('button');
  ownerButton.type = 'button';
  ownerButton.setAttribute('aria-haspopup', 'true');
  identity.querySelector('dt').id = 'gbp-owner-label';
  ownerButton.id = 'gbp-owner-choice';
  ownerButton.setAttribute('aria-labelledby', 'gbp-owner-label gbp-owner-choice');
  // GitBucket copies the first span into the owner button on selection.
  identity.querySelectorAll('li a').forEach(a => a.prepend(make('b', 'gbp-new-icon gbp-new-check')));
  name.setAttribute('aria-required', 'true');
  const preview = make('output', 'gbp-new-preview');
  preview.htmlFor.value = 'owner name';
  identity.after(preview);
  function updatePath() {
    const value = name.value.trim();
    preview.hidden = !value;
    preview.replaceChildren(icon('repo'), owner.value + ' / ', make('strong', '', value));
  }
  name.addEventListener('input', updatePath);
  identity.addEventListener('click', e => {
    if (e.target.closest('[data-name]')) updatePath();
  });
  window.addEventListener('pageshow', updatePath);
  updatePath();
  const description = form.querySelector('[for=description]');
  description.replaceChildren('Description ', make('span', 'muted', '(optional)'));

  visibility.before(section(2, 'Configuration'));
  visibility.classList.add('gbp-new-visibility');
  const info = make('div', '');
  info.append(make('strong', '', 'Choose visibility'), make('div', 'muted', 'Choose who can see this repository.'));
  visibility.prepend(info);
  const menu = make('details', 'gbp-new-menu');
  const toggle = make('summary', 'btn btn-default');
  const options = make('div', 'gbp-new-options');
  // Retain the original radio inputs, permissions, help text and POST values.
  function updateVisibility() {
    const selected = visibility.querySelector('input:checked');
    if (!selected) return;
    const label = selected.closest('label').querySelector('.strong').textContent.trim();
    toggle.replaceChildren(icon(selected.value === 'true' ? 'lock' : 'repo'), label, make('span', 'caret'));
    toggle.setAttribute('aria-label', 'Visibility, ' + label);
  }
  // WebKit forwards a label click to the radio with detail=0, like a key press.
  let pointerSelection = false;
  options.addEventListener('pointerdown', () => { pointerSelection = true; });
  options.addEventListener('keydown', () => { pointerSelection = false; });
  visibility.querySelectorAll('label.radio').forEach(label => {
    const input = label.querySelector('input');
    label.querySelector('i')?.replaceWith(icon(input.value === 'true' ? 'lock' : 'repo'));
    input.addEventListener('change', updateVisibility);
    input.addEventListener('click', e => {
      if (pointerSelection || e.detail) { menu.open = false; toggle.focus(); }
    });
    options.append(label);
  });
  menu.append(toggle, options);
  visibility.append(menu);
  updateVisibility();
  menu.addEventListener('keydown', e => {
    if (e.key === 'Escape' || (e.key === 'Enter' && e.target !== toggle)) {
      e.preventDefault();
      menu.open = false;
      toggle.focus();
    }
  });
  document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });

  initial.classList.add('gbp-new-init');
  initial.prepend(make('legend', '', 'Initialize repository'));
  const choices = {
    EMPTY: ['repo', 'Empty repository', 'Start without files or commits.'],
    EMPTY_COMMIT: ['git-commit', 'Empty commit', 'Start without files and add your first file in the browser.'],
    README: ['book', 'Add a README', 'Create README.md in the initial commit.'],
    COPY: ['repo-clone', 'Import an existing repository', 'Clone a repository from a Git URL.']
  };
  initial.querySelectorAll('label.radio').forEach(label => {
    const choice = choices[label.querySelector('input').value];
    if (!choice) return;
    label.querySelector('.strong').replaceChildren(icon(choice[0]), choice[1]);
    label.querySelector('.muted').textContent = choice[2];
  });
  const source = make('div', 'gbp-new-source');
  const urlLabel = make('label', '', 'Source Git URL');
  urlLabel.htmlFor = sourceUrl.id;
  source.append(urlLabel, sourceUrl, form.querySelector('#error-sourceUrl'));
  initial.append(source);
  function updateImport() {
    source.hidden = form.elements.initOption.value !== 'COPY';
    sourceUrl.disabled = source.hidden;
    sourceUrl.setAttribute('aria-required', String(!source.hidden));
  }
  // A shortcut must never reset a draft or replace server-side validation.
  if (new URLSearchParams(location.search).get('init') === 'import' && !name.value && !sourceUrl.value) {
    const copy = initial.querySelector('input[name=initOption][value=COPY]:enabled');
    if (copy) copy.checked = true;
  }
  initial.addEventListener('change', updateImport);
  updateImport();
  for (const field of [name, sourceUrl]) {
    const error = form.querySelector('#error-' + field.id);
    error.classList.add('gbp-new-alert');
    error.setAttribute('role', 'alert');
    field.setAttribute('aria-describedby', error.id);
    new MutationObserver(() => field.setAttribute('aria-invalid', String(!!error.textContent)))
      .observe(error, {childList:true});
    field.addEventListener('input', () => { error.textContent = ''; });
  }
});
