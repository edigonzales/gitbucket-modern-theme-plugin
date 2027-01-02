// Keep GitBucket's field names, validation, status links and date picker.
$(function () {
  const date = document.querySelector('form[validate=true] #dueDate');
  const form = date?.form;
  const title = form?.querySelector('#title');
  const description = form?.querySelector('#description');
  const submit = form?.querySelector('[type=submit]');
  if (!title || !description || !submit) return;
  const list = form.action.replace(/\/(new|\d+\/edit)\/?$/, '');
  const status = form.querySelector('#close, #open');
  const back = list + (status?.id === 'open' ? '?state=closed' : '');
  form.classList.add('gbp-mf');
  const line = form.previousElementSibling;
  if (line?.matches('hr')) {
    if (line.previousElementSibling?.matches('.muted')) line.previousElementSibling.remove();
    if (line.previousElementSibling?.matches('h4')) line.previousElementSibling.remove();
    line.remove();
  }
  form.insertAdjacentHTML('afterbegin', `
    <a class="gbp-ms-heading">Milestones</a>
    <h1>${status ? 'Edit milestone' : 'New milestone'}</h1>`);
  form.querySelector('.gbp-ms-heading').href = back;
  title.insertAdjacentHTML('beforebegin', '<label for="title">Title <span aria-hidden="true">*</span></label>');
  title.setAttribute('aria-required', 'true');
  title.removeAttribute('placeholder');
  for (const control of [title, date, description]) {
    const error = form.querySelector('#error-' + control.id);
    error.setAttribute('role', 'alert');
    control.setAttribute('aria-describedby', error.id);
    new MutationObserver(() => control.setAttribute('aria-invalid', String(!!error.textContent)))
      .observe(error, { childList: true });
  }
  const dueField = date.closest('fieldset');
  const textField = description.closest('fieldset');
  textField.before(dueField);
  dueField.querySelector('label').innerHTML = 'Due date <span>(optional)</span>';
  textField.querySelector('label').innerHTML = 'Description <span>(optional)</span>';

  const group = date.parentElement;
  group.querySelector('.input-group-addon')?.remove();
  group.insertAdjacentHTML('afterbegin', '<button type="button" class="gbp-mf-picker" aria-label="Choose due date"></button>');
  group.insertAdjacentHTML('beforeend', '<button type="button" class="gbp-mf-clear" aria-label="Clear due date"></button>');
  date.placeholder = 'YYYY-MM-DD';
  const picker = $(date).data('DateTimePicker');
  const clear = group.querySelector('.gbp-mf-clear');
  const toggle = group.querySelector('.gbp-mf-picker');
  const dateError = form.querySelector('#error-dueDate');
  let lastDate = date.value;
  const sync = () => {
    clear.hidden = !date.value;
    // Focusing an invalid field can emit picker events without changing its value.
    if (date.value === lastDate) return;
    lastDate = date.value;
    dateError.textContent = '';
  };
  // Keep focus on the input until the picker handles its own toggle.
  toggle.addEventListener('mousedown', event => event.preventDefault());
  if (picker) {
    picker.useCurrent(false);
    picker.useStrict(true);
    picker.keepInvalid(true);
    // Feedback focuses the first invalid field. Keep the message below it visible.
    $(date).off('focus', picker.show).on('focus', () => {
      if (!dateError.textContent) picker.show();
    });
    toggle.addEventListener('click', () => picker.toggle());
    $(date).on('dp.change dp.hide', sync);
  } else toggle.addEventListener('click', () => date.focus());
  date.addEventListener('input', sync);
  clear.addEventListener('click', () => {
    picker?.clear();
    picker?.hide();
    date.value = '';
    sync();
    toggle.focus();
  });
  sync();

  const editor = document.createElement('div');
  editor.className = 'gbp-mf-editor';
  editor.innerHTML = `
    <div class="gbp-mf-tabs">
      <button type="button" aria-pressed="true">Write</button>
      <button type="button" aria-pressed="false">Preview</button>
    </div>
    <div class="gbp-mf-preview markdown-body" aria-live="polite" hidden></div>
    <div class="gbp-mf-hint">Markdown supported</div>`;
  description.before(editor);
  const preview = editor.querySelector('.gbp-mf-preview');
  preview.before(description);
  const [write, show] = editor.querySelectorAll('button');
  let request;
  function switchMode(read) {
    request?.abort();
    write.setAttribute('aria-pressed', String(!read));
    show.setAttribute('aria-pressed', String(read));
    if (read && !description.hidden) preview.style.height = description.offsetHeight + 'px';
    description.hidden = read;
    preview.hidden = !read;
    if (!read) return;
    preview.textContent = 'Nothing to preview';
    if (!description.value.trim()) return;
    preview.textContent = 'Loading preview…';
    // Match the Markdown options used by the milestone list and detail templates.
    request = $.post(list.replace(/\/issues\/milestones$/, '/_preview'), {
      filename: 'temporary.md', content: description.value, enableWikiLink: false,
      enableRefsLink: false, enableLineBreaks: true, enableTaskList: false
    }).done(html => {
      preview.innerHTML = html;
      preview.querySelectorAll('input').forEach(input => { input.disabled = true; });
    }).fail((xhr, reason) => {
      if (reason !== 'abort') preview.textContent = 'Could not load preview. Select Preview to retry.';
    });
  }
  write.addEventListener('click', () => switchMode(false));
  show.addEventListener('click', () => switchMode(true));
  form.querySelector('label[for=description]').addEventListener('click', () => switchMode(false));

  const actions = submit.parentElement;
  actions.classList.add('gbp-mf-actions');
  submit.insertAdjacentHTML('beforebegin', '<a class="btn btn-default">Cancel</a>');
  submit.previousElementSibling.href = back;
  if (status) {
    status.value = status.id === 'close' ? 'Close milestone' : 'Reopen milestone';
    submit.value = 'Save changes';
  }
  const dirty = () => [title, date, description].some(field => field.value !== field.defaultValue);
  function protect(event) {
    if (!dirty()) return;
    event.preventDefault();
    event.returnValue = true;
  }
  window.addEventListener('beforeunload', protect);
  // validation.js submits twice. Only a successful validation should disable the guard.
  $(form).on('submit', event => {
    // GitBucket otherwise normalizes invalid dates such as February 31.
    if (date.value && !moment(date.value, 'YYYY-MM-DD', true).isValid()) {
      event.preventDefault();
      event.stopPropagation();
      picker?.hide();
      dateError.textContent = 'Enter a valid date in YYYY-MM-DD format.';
      date.scrollIntoView({ block: 'nearest' });
      return;
    }
    if ($(form).data('validated')) window.removeEventListener('beforeunload', protect);
  });
});
