function setupCommitDialog({form, submit, panel, message, cancel, suggest, dirty, prepare}) {
  const head = form.querySelector('.head');
  form.classList.add('gbp-file-form');
  const actions = document.createElement('div');
  actions.className = 'gbp-file-actions';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'btn btn-success';
  open.textContent = 'Commit changes…';
  open.setAttribute('aria-haspopup', 'dialog');
  cancel.textContent = 'Cancel changes';
  actions.append(cancel, open);
  head.append(actions);
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'gbp-commit-title');
  dialog.innerHTML = '<h3 id="gbp-commit-title">Commit changes</h3>';
  panel.before(dialog);
  dialog.append(panel);
  panel.querySelector('label[for=message]').textContent = 'Commit message';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn-default';
  close.textContent = 'Cancel';
  close.onclick = () => dialog.close();
  dialog.onclose = () => open.focus();
  submit.before(close);
  const sync = () => { open.disabled = submit.disabled; };
  new MutationObserver(sync).observe(submit, { attributes:true, attributeFilter:['disabled'] });
  sync();
  let suggestion = '';
  open.onclick = () => {
    if (submit.disabled || !form.reportValidity()) return;
    if (!message.value || message.value === suggestion) {
      suggestion = suggest();
      message.value = suggestion;
    }
    dialog.showModal();
    message.focus();
    message.select();
  };
  function warn(event) {
    if (dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', warn);
  form.addEventListener('submit', e => {
    if (!dialog.open) { e.preventDefault(); open.click(); return; }
    if (submit.disabled) { e.preventDefault(); return; }
    prepare?.();
    if (!e.defaultPrevented) window.removeEventListener('beforeunload', warn);
  });
  return open;
}
