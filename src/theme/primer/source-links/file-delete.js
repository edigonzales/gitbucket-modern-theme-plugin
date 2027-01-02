// GitBucket 4.48 supplies value on this page, but diffUsingJS reads data-val
// in its jQuery ready handler. Supply both before the native render runs.
$(function () {
  const form = document.querySelector('form[action$="/remove"]');
  const diff = form?.querySelector('#diffText');
  const old = form?.querySelector('#oldText');
  const next = form?.querySelector('#newText');
  if (!diff || !old || !next) return;
  old.dataset.val ??= old.value;
  next.dataset.val ??= next.value;
  form.classList.add('gbp-file-delete');

  function span(name, text) {
    const node = document.createElement('span');
    node.className = name;
    node.textContent = text;
    return node;
  }
  const file = form.querySelector('#fileName').value;
  const path = [form.querySelector('#path').value, file].filter(Boolean).join('/');
  const head = form.querySelector('.head');
  head.prepend(span('gbp-delete-branch', form.querySelector('#branch').value));
  const count = span('gbp-delete-count', '');
  form.querySelector('.box-header .monospace').after(span('gbp-deleted', 'Deleted'), count);
  const observer = new MutationObserver(() => {
    const table = diff.querySelector('table.diff');
    if (!table) return;
    observer.disconnect();
    if (!old.dataset.val) {
      diff.replaceChildren(span('gbp-delete-empty', 'No text preview available. This file may be empty, binary or too large.'));
      return;
    }
    // The renderer adds a spacer and counts a final newline as an extra row.
    const rows = table.querySelectorAll('td.body.delete');
    let total = rows.length;
    if (old.dataset.val.endsWith('\n') && rows[total - 1]?.textContent === '') {
      rows[--total].parentElement.remove();
    }
    count.textContent = '−' + total;
  });
  observer.observe(diff, {childList:true});

  const panel = form.querySelector('.issue-comment-box');
  const message = panel.querySelector('input[name=message]');
  const submit = panel.querySelector('#commitButton');
  const cancel = panel.querySelector('a.btn');
  if (!window.HTMLDialogElement || !message || !submit || !cancel) return;
  const target = span('gbp-delete-target', 'Delete ' + path);
  panel.querySelector('.panel-body > div').replaceChildren(target);
  message.id = 'message';
  const label = document.createElement('label');
  label.htmlFor = message.id;
  message.before(label);
  const suggestion = 'Delete ' + file;
  setupCommitDialog({form, submit, panel, message, cancel, suggest:() => suggestion,
    dirty:() => Boolean(message.value && message.value !== suggestion)});
});
