(() => {
  function prepareForm(title, pull) {
    const main = title.closest('.col-md-9');
    const row = main?.parentElement;
    const aside = row?.querySelector(':scope > .col-md-3');
    const editor = main?.querySelector('.tabbable');
    const description = editor?.querySelector('textarea[name=content]');
    const submit = main?.querySelector(pull ? '#submit-button' : '.align-right input[type=submit]');
    if (!description || !submit || (pull && !submit.closest('.text-right'))) return;

    row.classList.add('gbp-new-issue');
    if (pull) {
      title.id ||= 'gbp-pr-title';
      submit.removeAttribute('tabindex');
      const toggle = submit.parentElement.querySelector('.dropdown-toggle');
      toggle?.setAttribute('aria-label', 'Pull request type');
      const choices = submit.parentElement.querySelectorAll('#pull-request, #draft-request');
      const select = draft => choices.forEach(choice =>
        choice.setAttribute('aria-pressed', String((choice.id === 'draft-request') === draft)));
      select(row.querySelector('#is-draft')?.value === 'true');
      for (const choice of choices) {
        choice.tabIndex = 0;
        choice.setAttribute('role', 'button');
        choice.addEventListener('click', () => select(choice.id === 'draft-request'));
        choice.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            choice.click();
            toggle?.focus();
          }
        });
      }
      submit.closest('.text-right').classList.add('align-right');
    } else {
      const heading = document.createElement('h1');
      heading.textContent = 'Create new issue';
      row.before(heading);
      submit.value = 'Create issue';
    }
    function label(field, before, text) {
      const el = document.createElement('label');
      el.htmlFor = field.id;
      el.textContent = text;
      before.before(el);
    }
    label(title, main.querySelector('#error-title') || title, 'Add a title');
    label(description, editor, 'Add a description');
    description.removeAttribute('aria-label');
    description.placeholder = 'Type your description here…';
    // Keep the original form controls and the same tab order at every width.
    aside?.after(submit.closest('.align-right'));
    for (const button of aside?.querySelectorAll('button.dropdown-toggle') || []) {
      const name = button.closest('.pull-right')?.parentElement.querySelector('span.strong')?.textContent.trim();
      if (name) {
        button.title = 'Edit ' + name;
        button.setAttribute('aria-label', button.title);
      }
    }

    // Preview hides the toolbar as well as the attachment hint. Reserve the
    // full editor height only in preview, so Write can still shrink on resize.
    new ResizeObserver(() => {
      if (description.offsetHeight) editor.style.setProperty('--write-height', editor.offsetHeight + 'px');
    }).observe(editor);
    return row;
  }

  const title = document.querySelector('form[action$="/issues/new"] #issue-title');
  const pull = document.querySelector('#pull-request-form input[name=title]');
  const form = (title || pull) && prepareForm(title || pull, Boolean(pull));
  const tab = document.querySelector('#pullreq-tab + .tab-content');
  const issue = document.querySelector('.col-md-9 > .issue-comment-box > #issueContent');
  const column = issue?.closest('.col-md-9');
  const root = form || tab || column?.parentElement;
  if (!root) return;

  // Issues render the discussion directly in the column, before the reply form.
  if (!tab && column) {
    root.classList.add('gbp-issue-detail');
    const thread = document.createElement('div');
    thread.className = 'gbp-thread';
    issue.parentElement.before(thread);
    thread.append(...column.querySelectorAll(':scope > :is(.issue-comment-box,.discussion-item)'));

    const summary = document.querySelector('.issue-status')?.parentElement;
    summary?.classList.add('gbp-issue-summary');
    const count = summary?.querySelector('.muted [data-toggle=tooltip]')?.nextSibling;
    if (count?.nodeType === Node.TEXT_NODE) count.data = count.data.replace(/^\s*-\s*/, ' · ');
  }

  if (!tab) {
    // GitBucket replaces the priority link after editing the sidebar.
    const priority = root.querySelector('#label-priority');
    if (priority) {
      const syncPriority = () => {
        const link = priority.querySelector('.issue-priority');
        if (link?.style.backgroundColor) link.style.setProperty('--priority-color', link.style.backgroundColor);
      };
      syncPriority();
      new MutationObserver(syncPriority).observe(priority, { childList: true });
    }
  }

  const comments = root.querySelector('#comment-list, .gbp-thread');
  if (!comments) return;

  const labels = root.querySelector('.col-md-3 > .label-list');
  if (labels) {
    const syncLabels = () => {
      const colors = new Map(Array.from(labels.querySelectorAll('.issue-label'),
        label => [label.textContent.trim(), label.style]));
      for (const code of comments.querySelectorAll('.discussion-item-add-label > .discussion-item-header > code')) {
        const style = colors.get(code.textContent.trim());
        code.classList.toggle('gbp-event-label', Boolean(style?.backgroundColor));
        code.style.backgroundColor = style?.backgroundColor || '';
        code.style.color = style?.color || '';
      }
    };
    syncLabels();
    const observer = new MutationObserver(syncLabels);
    observer.observe(labels, { childList: true });
    observer.observe(comments, { childList: true });
  }

  // GitBucket replaces the guide after its conflict check. Preserve all
  // distinct details, including permission messages and links.
  const guide = tab?.querySelector('.check-conflict');
  if (!guide) return;
  const checkSummary = () => {
    const title = guide.querySelector('#merge-pull-request .merge-indicator-success + .strong');
    const detail = title?.nextElementSibling;
    if (detail?.matches('.small') && !detail.childElementCount &&
        title.textContent.trim() === detail.textContent.trim()) detail.hidden = true;
  };
  checkSummary();
  new MutationObserver(checkSummary).observe(guide, { childList: true });
})();
