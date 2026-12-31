(() => {
  const input = document.querySelector('.main-header #navbar-search-input');
  if (!input) return;
  const form = input.form;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'gbp-search-trigger gbp-si gbp-search-search';
  trigger.setAttribute('aria-label', 'Search repositories');
  trigger.setAttribute('aria-controls', form.id);
  trigger.setAttribute('aria-expanded', 'false');
  form.before(trigger);
  input.setAttribute('aria-keyshortcuts', '/');
  input.parentNode.classList.add('gbp-search-field', 'gbp-search-search');
  const key = document.createElement('kbd');
  key.textContent = '/';
  input.after(key);
  const submit = document.createElement('button');
  submit.className = 'btn btn-default gbp-search-submit';
  submit.textContent = 'Search';
  form.append(submit);

  // The global endpoint searches repositories. Offer a separate route to their contents.
  const repo = document.querySelector('.headbar .head > a.strong[href]');
  if (repo) {
    const local = document.createElement('a');
    local.className = 'gbp-search-local gbp-si gbp-search-repo';
    local.textContent = 'Search in ' + repo.textContent.trim();
    function sync() {
      const url = new URL(repo.href);
      url.pathname += '/search';
      url.search = new URLSearchParams({type:'code', q:input.value});
      local.href = url.href;
    }
    sync();
    input.addEventListener('input', sync);
    // WebKit blurs the input on mousedown before dispatching the link click.
    local.addEventListener('mousedown', e => { if (e.button === 0) e.preventDefault(); });
    form.append(local);
  }
  function toggle(open) {
    form.classList.toggle('gbp-search-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    trigger.classList.toggle('gbp-search-x', open);
    trigger.classList.toggle('gbp-search-search', !open);
    if (open) {
      input.focus();
      input.select();
    }
  }
  trigger.onclick = () => toggle(!form.classList.contains('gbp-search-open'));
  document.addEventListener('click', e => {
    if (!trigger.contains(e.target) && !form.contains(e.target)) toggle(false);
  });
  form.addEventListener('focusout', e => {
    if (e.relatedTarget && !form.contains(e.relatedTarget) && e.relatedTarget !== trigger) toggle(false);
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && form.contains(e.target)) {
      e.preventDefault();
      toggle(false);
      if (trigger.offsetWidth) trigger.focus();
      else e.target.blur();
    } else if (e.key === '/' && !e.target.isContentEditable &&
        !e.target.closest('input,textarea,select,[role=textbox],dialog,.modal,.ace_editor,.CodeMirror') &&
        !document.querySelector('dialog[open],.modal.in')) {
      e.preventDefault();
      toggle(true);
    }
  });
})();
