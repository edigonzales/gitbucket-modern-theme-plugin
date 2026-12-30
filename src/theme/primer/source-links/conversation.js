(() => {
  const tab = document.querySelector('#pullreq-tab + .tab-content');
  const issue = document.querySelector('.col-md-9 > .issue-comment-box > #issueContent');
  const column = issue?.closest('.col-md-9');
  const root = tab || column?.parentElement;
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
